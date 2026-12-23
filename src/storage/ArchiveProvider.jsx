// Gestione dell'archivio: aprire, creare, salvare, bloccare, uscire.
// Il database vive in memoria (`db`). Il browser tiene solo una copia di lavoro (cifrata se l'archivio è cifrato)
// e il FILE scaricato resta la fonte di verità.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createVault, unlockVault, rewrapPassword, rewrapRecovery, isCryptoAvailable } from './cryptoVault';
import { connectManager } from '../connect/manager';
import { buildEncryptedText, buildPlainText, parseArchiveText, openEncrypted } from './archiveFile';
import { createEmptyDb, normalizeDb } from './schema';
import { saveWorking, loadWorking, clearWorking } from './workingCopy';
import { saveTextFile } from './fileIO';
import { allow, allowed, folderSupported, pickFolder, pickNewFolder, readFolder, rememberFolder, savedFolder, writeFolder, writeText, MAIN } from './folder';
import { hasLegacyData, readLegacyDb, wipeLegacy } from './legacy';
import { freshExample, splitExample, stripExample, withExample } from './example/example';
import { useMacSync, SYNC_ON } from './sync/useMacSync';
import { usePhoneSync, PHONE_SYNC } from './sync/usePhoneSync';
import { splitSync, stamp } from './sync/lineage';
import { merge3, equal } from './sync/merge';

const ArchiveContext = createContext(null);
export const useArchive = () => useContext(ArchiveContext);

// hash veloce (cyrb53) per capire se il db è cambiato rispetto all'ultimo file salvato
const hashString = (str) => {
    let h1 = 0xdeadbeef,
        h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
        const ch = str.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
};
const dbHash = (d) => hashString(JSON.stringify(d));

const STALE = '__da_salvare__'; // forza "modifiche non salvate" (es. cambio password)

// data e ora locali, senza i due punti (non ammessi nei nomi dei file): 2026-12-20_15-42
const todayStamp = () => {
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}`;
};

export const ArchiveProvider = ({ children }) => {
    const [status, setStatus] = useState('start'); // start | locked | open
    const [db, setDbState] = useState(null);
    const [encrypted, setEncryptedState] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [lastSavedAt, setLastSavedAt] = useState(null);
    const [fileName, setFileName] = useState('');
    const [ephemeral, setEphemeral] = useState(false); // demo: niente copia nel browser
    const [resumeInfo, setResumeInfo] = useState(null); // c'è una copia di lavoro nel browser
    const [legacyFound, setLegacyFound] = useState(false);
    const [pendingRecoveryCode, setPendingRecoveryCode] = useState(null);
    const [exitDialogOpen, setExitDialogOpen] = useState(false);
    const [ready, setReady] = useState(false);
    const [folderActive, setFolderActive] = useState(false); // salvataggio automatico nella cartella
    const [folderProblem, setFolderProblem] = useState(null); // manca | cambiato | permesso | errore
    const [folderWelcome, setFolderWelcome] = useState(false);
    const [folderOffer, setFolderOffer] = useState(false); // aperto da un file sciolto: si propone la cartella
    const [hasFolder, setHasFolder] = useState(false); // c'è una cartella ricordata
    const folderRef = useRef(null); // { dir, mtime }
    const chainRef = useRef(Promise.resolve()); // una scrittura alla volta
    const syncRef = useRef({}); // da quali versioni discende l'archivio (vedi sync/lineage.js): sta nel file, non nel db

    const masterRef = useRef(null);
    const keyBlockRef = useRef(null);
    const handleRef = useRef(null);
    const fileHashRef = useRef(null);
    const dbRef = useRef(null);
    const encryptedRef = useRef(false);
    const ephemeralRef = useRef(false);
    const fileNameRef = useRef('');
    dbRef.current = db;

    const setEncrypted = (v) => {
        encryptedRef.current = v;
        setEncryptedState(v);
    };

    // paziente e ricette di esempio: l'app li vede in ogni archivio, ma restano fuori dal db salvato (vedi example/example.js)
    const [example, setExampleState] = useState(null);
    const exampleRef = useRef(null);
    const view = useMemo(() => withExample(db, example), [db, example]);

    // l'app modifica la vista: la parte vera va nel db (e nel file), quella di esempio resta in memoria
    const setDb = useCallback(
        (upd) =>
            setDbState((prev) => {
                const next = typeof upd === 'function' ? upd(withExample(prev, exampleRef.current)) : upd;
                const parts = splitExample(next, prev);
                exampleRef.current = parts.ex;
                setExampleState(parts.ex);
                return parts.db;
            }),
        []
    );

    // ---- connettività (src/connect): sottochiave derivata dalla chiave master, mai la master stessa ----
    const deriveKey = useCallback(async (purpose) => {
        if (!masterRef.current) return null; // archivio non cifrato o bloccato: connect non parte
        const base = await crypto.subtle.importKey('raw', masterRef.current, 'HKDF', false, ['deriveBits']);
        const bits = await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: new TextEncoder().encode(`urbios/v1/${purpose}`) }, base, 256);
        return new Uint8Array(bits);
    }, []);
    const connCfg = db && db.connect;
    useEffect(() => {
        // Online solo con archivio aperto, cifrato e interruttore acceso; in ogni altro caso tutto si ferma (anche su Blocca/Esci).
        if (status === 'open' && encrypted && connCfg && connCfg.mode === 'online' && connCfg.relayUrl) connectManager.start({ settings: connCfg, deriveKey });
        else connectManager.stop();
    }, [status, encrypted, connCfg && connCfg.mode, connCfg && connCfg.relayUrl, deriveKey]);

    // ---- avvio: c'è qualcosa da riprendere? ----
    useEffect(() => {
        (async () => {
            try {
                const rec = await loadWorking();
                if (rec) setResumeInfo({ encrypted: rec.encrypted, savedAt: rec.savedAt, fileName: rec.fileName, dirty: rec.fileHash !== rec.currentHash });
            } catch {
                /* IndexedDB non disponibile: si lavora senza copia di lavoro */
            }
            setLegacyFound(hasLegacyData());
            if (folderSupported()) setHasFolder(!!(await savedFolder()));
            setReady(true);
        })();
    }, []);

    // ---- attivazione di una sessione ----
    const activate = ({ db: newDb, enc, master = null, keyBlock = null, fileHash, name = '', handle = null, eph = false }) => {
        masterRef.current = master;
        keyBlockRef.current = keyBlock;
        handleRef.current = handle;
        folderRef.current = null;
        setFolderActive(false);
        setFolderProblem(null);
        fileHashRef.current = fileHash;
        ephemeralRef.current = eph;
        fileNameRef.current = name;
        setEncrypted(enc);
        setFileName(name);
        setEphemeral(eph);
        // un archivio che contiene già l'esempio (es. l'archivio demo) lo perde qui: l'esempio arriva sempre fresco
        const { data, sync } = splitSync(newDb);
        syncRef.current = sync;
        mac.reset();
        phone.reset();
        const clean = stripExample(data);
        if (fileHash && fileHash === dbHash(newDb)) fileHashRef.current = dbHash(clean);
        const ex = freshExample();
        exampleRef.current = ex;
        setExampleState(ex);
        setDbState(clean);
        setStatus('open');
    };

    // ---- persistenza della copia di lavoro + calcolo "da salvare" ----
    const persistNow = useCallback(async (d) => {
        if (!d) return;
        const h = dbHash(d);
        setDirty(h !== fileHashRef.current);
        if (ephemeralRef.current) return;
        try {
            const full = { ...d, sync: syncRef.current };
            const text = encryptedRef.current ? await buildEncryptedText(full, masterRef.current, keyBlockRef.current) : buildPlainText(full);
            await saveWorking({ text, fileHash: fileHashRef.current, currentHash: h, savedAt: Date.now(), fileName: fileNameRef.current, encrypted: encryptedRef.current, folder: !!folderRef.current, mtime: folderRef.current ? folderRef.current.mtime : null });
        } catch (e) {
            console.error('Copia di lavoro non salvata', e);
        }
    }, []);

    useEffect(() => {
        if (status !== 'open' || !db) return;
        const t = setTimeout(() => persistNow(db), 300);
        return () => clearTimeout(t);
    }, [db, status, encrypted, persistNow]);

    // quando la pagina sta per chiudersi/nascondersi: salva subito la copia di lavoro
    useEffect(() => {
        const flush = () => {
            if (status === 'open' && dbRef.current) persistNow(dbRef.current);
        };
        const onVis = () => document.visibilityState === 'hidden' && flush();
        window.addEventListener('pagehide', flush);
        document.addEventListener('visibilitychange', onVis);
        return () => {
            window.removeEventListener('pagehide', flush);
            document.removeEventListener('visibilitychange', onVis);
        };
    }, [status, persistNow]);

    // ---- blocco prima di chiudere/aggiornare con modifiche non salvate ----
    useEffect(() => {
        if (!(status === 'open' && dirty && !ephemeral)) return;
        const guard = (e) => {
            e.preventDefault();
            e.returnValue = ''; // il browser mostra il suo avviso standard (il testo non è personalizzabile)
            return '';
        };
        window.addEventListener('beforeunload', guard);
        return () => window.removeEventListener('beforeunload', guard);
    }, [status, dirty, ephemeral]);

    // ================= CARTELLA =================
    const attachFolder = (dir, mtime) => {
        folderRef.current = { dir, mtime };
        fileNameRef.current = MAIN;
        setFileName(MAIN);
        setFolderActive(true);
        setFolderProblem(null);
        setFolderOffer(false);
        setHasFolder(true);
        rememberFolder(dir);
    };

    // Legge dalla cartella ricordata (o da una scelta ora). Va chiamata subito dopo un clic.
    const readFromFolder = async (choose) => {
        let dir = choose ? null : await savedFolder();
        if (dir) await allow(dir);
        else dir = await pickFolder();
        const info = await readFolder(dir);
        rememberFolder(dir);
        setHasFolder(true);
        return info;
    };

    // Apre quanto letto; se l'archivio è danneggiato o manca, usa la riserva (e mette da parte quello rotto).
    const openFromFolder = async (info, secret, which = 'pwd') => {
        let backupUsed = false;
        let res;
        try {
            if (info.testo == null) throw new Error('CORRUPTED');
            res = await openFileText(info.testo, MAIN, secret, which);
        } catch (e) {
            if (!['CORRUPTED', 'NOT_URBIOS'].includes(e.message) || !info.riserva) throw e;
            res = await openFileText(info.riserva, MAIN, secret, which);
            backupUsed = true;
        }
        if (res.needsSecret) return res;
        if (backupUsed) {
            if (info.testo != null) await writeText(info.dir, `URBIOS_danneggiato_${Date.now()}.json`, info.testo);
            fileHashRef.current = STALE;
            alert('L’archivio era danneggiato o mancante: ho aperto la copia di riserva. Controlla che ci sia tutto.');
        }
        attachFolder(info.dir, info.mtime);
        return res;
    };

    const writeToFolder = () => {
        const job = chainRef.current.then(async () => {
            const d = dbRef.current;
            const f = folderRef.current;
            if (!d || !f) return { ok: false };
            try {
                if (SYNC_ON) await mac.save(d, f);
                else {
                    const full = { ...d, sync: syncRef.current };
                    const text = encryptedRef.current ? await buildEncryptedText(full, masterRef.current, keyBlockRef.current) : buildPlainText(full, { pretty: true });
                    f.mtime = await writeFolder(f.dir, text, f.mtime);
                }
            } catch (e) {
                if (SYNC_ON && e.code === 'CAMBIATO') { mac.check(); return { ok: false }; } // c'è da unire, non da sovrascrivere
                console.error('Salvataggio nella cartella non riuscito', e);
                setFolderProblem(e.code === 'MANCA' || e.name === 'NotFoundError' ? 'manca' : e.code === 'CAMBIATO' ? 'cambiato' : e.name === 'NotAllowedError' ? 'permesso' : 'errore');
                return { ok: false };
            }
            fileHashRef.current = dbHash(d);
            setLastSavedAt(Date.now());
            setDirty(dbHash(dbRef.current) !== fileHashRef.current);
            await persistNow(dbRef.current);
            return { ok: true, name: MAIN, method: 'folder' };
        });
        chainRef.current = job.catch(() => {});
        return job;
    };

    // Mac: unione con ciò che arriva dagli altri dispositivi (iCloud Drive)
    const mac = useMacSync({
        status, folderActive, folderProblem, setFolderProblem, folderRef, chainRef, syncRef, dbRef, masterRef, keyBlockRef, encryptedRef,
        // `before` = ciò che è stato unito: se intanto è stato scritto altro, resta e risulta da salvare
        applied: async (before, merged, changed) => {
            fileHashRef.current = dbHash(changed ? merged : before);
            let now = dbRef.current;
            if (changed) {
                now = now === before ? merged : merge3(before, now, merged).data;
                dbRef.current = now;
                setDbState(now);
            }
            setLastSavedAt(Date.now());
            setDirty(dbHash(now) !== fileHashRef.current);
            await persistNow(now);
        },
    });

    // iPhone: invio al Mac e ricezione
    const phone = usePhoneSync({
        syncRef, dbRef, masterRef, keyBlockRef, encryptedRef, ephemeralRef,
        sent: async (data) => {
            fileHashRef.current = dbHash(data);
            setLastSavedAt(Date.now());
            setDirty(dbHash(dbRef.current) !== fileHashRef.current);
            await persistNow(dbRef.current);
        },
        received: async (before, after, pending) => {
            const data = equal(before, after) ? before : after;
            fileHashRef.current = pending ? STALE : dbHash(data);
            if (data !== before) { dbRef.current = data; setDbState(data); }
            setDirty(pending);
            await persistNow(data);
        },
    });

    // salva da solo poco dopo ogni modifica
    useEffect(() => {
        if (status !== 'open' || !dirty || !folderActive || folderProblem) return undefined;
        const t = setTimeout(writeToFolder, 1200);
        return () => clearTimeout(t);
    }, [db, dirty, status, folderActive, folderProblem]);

    // il tasto dell'avviso (ha bisogno del clic)
    const fixFolder = async () => {
        const f = folderRef.current;
        if (['illeggibile', 'chiave', 'versione', 'altro'].includes(folderProblem)) {
            setFolderProblem(null);
            await mac.check();
            return;
        }
        if (folderProblem === 'permesso') await allow(f.dir);
        if (folderProblem === 'cambiato') {
            const other = await readFolder(f.dir);
            if (other.testo != null) await writeText(f.dir, `URBIOS_messo_da_parte_${Date.now()}.json`, other.testo);
            f.mtime = null;
        }
        if (folderProblem === 'manca') {
            const dir = await pickFolder();
            let found = null;
            try { found = await readFolder(dir); } catch (e) { if (e.code !== 'VUOTA') throw e; }
            // stessa cartella spostata = stessa data del file; altrimenti è un altro archivio
            // su Mac decide l'unione (stesso archivio? che cosa è cambiato?), quindi la data può essere diversa
            if (!SYNC_ON && found && found.mtime !== f.mtime) throw Object.assign(new Error('ALTRO_ARCHIVIO'), { code: 'ALTRO_ARCHIVIO' });
            attachFolder(dir, found ? (SYNC_ON ? f.mtime : found.mtime) : null);
        }
        setFolderProblem(null);
        await writeToFolder();
    };

    const adoptFolder = async () => {
        const dir = await pickNewFolder();
        attachFolder(dir, null);
        setFolderWelcome(true);
        await writeToFolder();
    };

    // ================= AZIONI =================

    const createArchive = async ({ encrypt, password, dir = null }) => {
        const d = createEmptyDb();
        if (encrypt) {
            if (!isCryptoAvailable()) throw new Error('NO_CRYPTO');
            const v = await createVault(password);
            activate({ db: d, enc: true, master: v.master, keyBlock: v.keyBlock, fileHash: STALE });
            setPendingRecoveryCode(v.recoveryCode);
        } else {
            activate({ db: d, enc: false, fileHash: STALE });
        }
        if (dir) {
            attachFolder(dir, null);
            setFolderWelcome(true);
        }
    };

    // Apre il testo di un file. Se è cifrato e manca `secret` restituisce { needsSecret:true }.
    const openFileText = async (text, name, secret, which = 'pwd') => {
        const parsed = parseArchiveText(text);
        if (parsed.encrypted) {
            if (!secret) return { needsSecret: true };
            const { db: raw, master, keyBlock } = await openEncrypted(parsed, secret, which);
            const d = normalizeDb(raw);
            activate({ db: d, enc: true, master, keyBlock, fileHash: dbHash(d), name });
            if (PHONE_SYNC) await phone.setBase(stripExample(splitSync(d).data));
            return { ok: true };
        }
        const d = normalizeDb(parsed.data);
        activate({ db: d, enc: false, fileHash: dbHash(d), name });
        if (PHONE_SYNC) await phone.setBase(stripExample(splitSync(d).data));
        return { ok: true, legacy: !!parsed.legacy };
    };

    // Recupero con codice: apre e imposta subito una nuova password.
    const recoverFromText = async (text, name, recoveryCode, newPassword) => {
        const parsed = parseArchiveText(text);
        if (!parsed.encrypted) throw new Error('NOT_ENCRYPTED');
        const { db: raw, master, keyBlock } = await openEncrypted(parsed, recoveryCode, 'rec');
        const kb = await rewrapPassword(keyBlock, master, newPassword);
        const d = normalizeDb(raw);
        activate({ db: d, enc: true, master, keyBlock: kb, fileHash: STALE, name });
    };

    const resumeWorking = async (secret, which = 'pwd') => {
        const rec = await loadWorking();
        if (!rec) throw new Error('NO_WORKING');
        // se si lavorava nella cartella, si chiede il permesso subito (serve il clic)
        const dir = rec.folder && folderSupported() ? await savedFolder() : null;
        const denied = dir ? await allow(dir).then(() => false, () => true) : false;
        const parsed = parseArchiveText(rec.text);
        let d, master = null, keyBlock = null;
        if (parsed.encrypted) {
            if (!secret) return { needsSecret: true };
            const o = await openEncrypted(parsed, secret, which);
            d = normalizeDb(o.db);
            master = o.master;
            keyBlock = o.keyBlock;
        } else {
            d = normalizeDb(parsed.data);
        }
        activate({ db: d, enc: parsed.encrypted, master, keyBlock, fileHash: rec.fileHash, name: rec.fileName || '' });
        if (PHONE_SYNC) await phone.load(master);
        if (dir) {
            attachFolder(dir, rec.mtime);
            if (denied) setFolderProblem('permesso');
        }
        return { ok: true };
    };

    const recoverWorking = async (recoveryCode, newPassword) => {
        const rec = await loadWorking();
        if (!rec) throw new Error('NO_WORKING');
        const parsed = parseArchiveText(rec.text);
        const { db: raw, master, keyBlock } = await openEncrypted(parsed, recoveryCode, 'rec');
        const kb = await rewrapPassword(keyBlock, master, newPassword);
        activate({ db: normalizeDb(raw), enc: true, master, keyBlock: kb, fileHash: STALE, name: rec.fileName || '' });
    };

    const importLegacy = async () => {
        const raw = readLegacyDb();
        if (!raw) throw new Error('NO_LEGACY');
        const d = normalizeDb(raw);
        activate({ db: d, enc: false, fileHash: STALE });
        await saveWorking({ text: buildPlainText(d), fileHash: STALE, currentHash: dbHash(d), savedAt: Date.now(), fileName: '', encrypted: false });
        wipeLegacy(); // da qui in poi i dati stanno solo nell'archivio
        setLegacyFound(false);
    };

    // demo: l'archivio di esempio completo (profilo, pazienti, agenda); nulla viene salvato
    const enterDemo = async () => {
        try {
            const demo = await import('../../archivio_demo/URBIOS_demo.json');
            activate({ db: normalizeDb((demo.default || demo).data), enc: false, fileHash: null, eph: true });
        } catch {
            activate({ db: createEmptyDb(), enc: false, fileHash: null, eph: true });
        }
    };

    // Salva su file (sovrascrive lo stesso file dove possibile, altrimenti scarica)
    const saveFile = async () => {
        const d = dbRef.current;
        if (!d) return { ok: false };
        if (folderRef.current) return writeToFolder();
        if (PHONE_SYNC && !ephemeralRef.current) { phone.open(); return { ok: false, cancelled: true }; } // su iPhone si manda al Mac
        const name = `URBIOS_${todayStamp()}${encryptedRef.current ? '_cifrato' : ''}.json`;
        syncRef.current = stamp(syncRef.current, d); // così il Mac sa da che versione era partito questo file
        const full = { ...d, sync: syncRef.current };
        const text = encryptedRef.current ? await buildEncryptedText(full, masterRef.current, keyBlockRef.current) : buildPlainText(full, { pretty: true });
        const res = await saveTextFile(text, { suggestedName: name, handle: handleRef.current });
        if (!res.ok) return res;
        handleRef.current = res.handle;
        fileHashRef.current = dbHash(d);
        fileNameRef.current = res.name;
        setFileName(res.name);
        setLastSavedAt(Date.now());
        setDirty(false);
        await persistNow(d);
        return res;
    };

    // Blocca (solo archivi cifrati): toglie la chiave dalla memoria; i dati restano cifrati nel browser.
    const lock = async () => {
        if (!encryptedRef.current) return;
        await persistNow(dbRef.current);
        const rec = await loadWorking().catch(() => null);
        masterRef.current = null;
        keyBlockRef.current = null;
        mac.reset();
        setDbState(null);
        setStatus('locked');
        if (rec) setResumeInfo({ encrypted: true, savedAt: rec.savedAt, fileName: rec.fileName, dirty: rec.fileHash !== rec.currentHash });
    };

    // Esci: cancella TUTTO dal browser (copia di lavoro + eventuali residui). Il chiamante deve aver già offerto di salvare.
    const logout = async () => {
        sessionStorage.setItem('urbios_uscito', '1'); // dopo "Esci" non si riapre da solo
        try {
            await clearWorking();
        } catch {
            /* niente */
        }
        wipeLegacy();
        masterRef.current = null;
        keyBlockRef.current = null;
        handleRef.current = null;
        folderRef.current = null;
        syncRef.current = {};
        mac.reset();
        phone.reset();
        setFolderActive(false);
        setFolderProblem(null);
        setFolderWelcome(false);
        setFolderOffer(false);
        fileHashRef.current = null;
        setDbState(null);
        setEncrypted(false);
        setDirty(false);
        setFileName('');
        setLastSavedAt(null);
        setEphemeral(false);
        setResumeInfo(null);
        setPendingRecoveryCode(null);
        setExitDialogOpen(false);
        setStatus('start');
    };

    // ---- impostazioni di sicurezza ----
    const markStale = () => {
        syncRef.current = { ...syncRef.current, keysRev: (syncRef.current.keysRev || 0) + 1 }; // la password più nuova vince sugli altri dispositivi
        mac.reset();
        fileHashRef.current = STALE;
        setDirty(true);
    };

    const verifyPassword = async (password) => {
        await unlockVault(keyBlockRef.current, password, 'pwd'); // lancia WRONG_SECRET
    };

    const enableEncryption = async (password) => {
        if (!isCryptoAvailable()) throw new Error('NO_CRYPTO');
        const v = await createVault(password);
        masterRef.current = v.master;
        keyBlockRef.current = v.keyBlock;
        setEncrypted(true);
        if (PHONE_SYNC) await phone.persist();
        markStale();
        setPendingRecoveryCode(v.recoveryCode);
    };

    const disableEncryption = async (password) => {
        await verifyPassword(password);
        masterRef.current = null;
        keyBlockRef.current = null;
        setEncrypted(false);
        if (PHONE_SYNC) await phone.persist();
        markStale();
    };

    const changePassword = async (oldPassword, newPassword) => {
        await verifyPassword(oldPassword);
        keyBlockRef.current = await rewrapPassword(keyBlockRef.current, masterRef.current, newPassword);
        markStale();
    };

    const regenerateRecoveryCode = async (password) => {
        await verifyPassword(password);
        const r = await rewrapRecovery(keyBlockRef.current, masterRef.current);
        keyBlockRef.current = r.keyBlock;
        markStale();
        setPendingRecoveryCode(r.recoveryCode);
    };

    const value = {
        ready,
        status,
        db: view,
        setDb,
        encrypted,
        dirty,
        lastSavedAt,
        fileName,
        ephemeral,
        resumeInfo,
        legacyFound,
        pendingRecoveryCode,
        acknowledgeRecoveryCode: () => setPendingRecoveryCode(null),
        exitDialogOpen,
        openExitDialog: () => setExitDialogOpen(true),
        closeExitDialog: () => setExitDialogOpen(false),
        cryptoAvailable: isCryptoAvailable(),
        verifyPassword,
        createArchive,
        openFileText,
        recoverFromText,
        resumeWorking,
        recoverWorking,
        importLegacy,
        enterDemo,
        saveFile,
        folderSupported: folderSupported(),
        hasFolder,
        folderAllowed: allowed,
        folderActive,
        folderProblem,
        folderWelcome,
        folderOffer,
        syncNews: mac.news,
        closeSyncNews: mac.closeNews,
        mergeEpoch: mac.epoch + phone.epoch,
        phone,
        phoneSync: PHONE_SYNC,
        setAsideAndExit: async () => { await mac.setAside(); await logout(); }, // se la copia non riesce, non si esce
        syncNotice: mac.notice,
        closeSyncNotice: mac.closeNotice,
        closeFolderWelcome: () => setFolderWelcome(false),
        offerFolder: () => setFolderOffer(true),
        dismissFolderOffer: () => setFolderOffer(false),
        pickEmptyFolder: pickNewFolder,
        readFromFolder,
        openFromFolder,
        attachFolder,
        fixFolder,
        adoptFolder,
        lock,
        logout,
        enableEncryption,
        disableEncryption,
        changePassword,
        regenerateRecoveryCode,
    };

    return <ArchiveContext.Provider value={value}>{children}</ArchiveContext.Provider>;
};
