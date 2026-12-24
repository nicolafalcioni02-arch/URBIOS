// Logica dell'app paziente (senza UI, testabile in Node). Nessun collegamento: i piani entrano dal QR o dal messaggio (D-23).
// Dati: cassaforte con passphrase (stesso schema di storage/cryptoVault: PBKDF2 600k + AES-GCM) → DEK → tutto lo stato cifrato.
// Il paziente NON ha nome: quello scritto nell'app resta nel telefono.
import { createVault, unlockVault } from '../storage/cryptoVault.js';
import { hkdfSha256 } from '../connect/crypto/kdf.js';
import { utf8 } from '../connect/crypto/bytes.js';
import { createPersistence } from '../connect/persist/persistence.js';
import { createDocStore } from '../connect/sync/docStore.js';
import { secondaria, unisci } from '../connect/documents/parti.js';
import { apri } from '../connect/offline/formato.js';
import { creaScambio } from './scambio.js';
import { etichetta } from './diario.js';

export const CONSENT_VERSION = '2026-12-v4';
const dec = (b) => JSON.parse(new TextDecoder().decode(b));
// L'unico mittente ammesso dall'archivio documenti: il QR o il messaggio letti su questo telefono.
const DAL_TELEFONO = 'locale';

export const hasVault = async (kv) => !!(await kv.get('vault'));

// Crea la cassaforte con passphrase e registra il consenso (versione, data, voci). Ritorna la chiave master (solo memoria).
export const createPatientVault = async (kv, passphrase, consent, now = Date.now()) => {
    if (typeof passphrase !== 'string' || passphrase.length < 12) throw new Error('PASSPHRASE_TROPPO_CORTA');
    if (!consent || !consent.terms || !consent.sync) throw new Error('CONSENSO_MANCANTE');
    if (await kv.get('vault')) throw new Error('ACCESSO_GIA_PRESENTE');   // non si scrive mai sopra un accesso esistente
    const { master, keyBlock } = await createVault(passphrase);
    // resti senza la loro chiave (nessuno li può più aprire) bloccherebbero il primo avvio
    for (const k of ['state', 'anchor', 'identity']) await kv.delete(k);
    await kv.put('vault', utf8(JSON.stringify({ keyBlock })));
    return { master, consent: { version: CONSENT_VERSION, at: now, terms: true, sync: true } };
};

export const unlockPatientVault = async (kv, passphrase) => {
    const raw = await kv.get('vault');
    if (!raw) throw new Error('NO_VAULT');
    return unlockVault(dec(raw).keyBlock, passphrase, 'pwd'); // lancia WRONG_SECRET
};

export const startPatient = async ({ master, kv, consent, onChange = () => {}, iterazioni }) => {
    const dek = hkdfSha256(master, { purpose: 'patient/dek-v1' });
    try {
        const docs = createDocStore({ allowedSenders: new Set([DAL_TELEFONO]) });
        let consentRec = consent || null;
        // Diario di allenamenti e pasti: SOLO su questo telefono (cifrato come il resto), non viene mai inviato al professionista.
        const normLog = (x) => ({ sessions: (x && x.sessions) || {}, meals: (x && x.meals) || {}, extras: (x && x.extras) || {}, weights: (x && Array.isArray(x.weights)) ? x.weights : [], hist: (x && x.hist) || {}, last: (x && x.last) || {}, tools: { ...((x && x.tools) || {}), visit: (x && x.tools && x.tools.visit) || null, notes: (x && x.tools && Array.isArray(x.tools.notes)) ? x.tools.notes : [], shop: (x && x.tools && x.tools.shop) || {}, cfg: (x && x.tools && x.tools.cfg) || { days: 7, people: 1 }, dietDay: (x && x.tools && x.tools.dietDay) || null, notePiano: (x && x.tools && Array.isArray(x.tools.notePiano)) ? x.tools.notePiano : [] } });
        let logData = normLog(null);
        // lo scambio col professionista: usa il diario e i piani interi
        const piano = (id) => unisci(docs.current(id), docs.list().map((d) => docs.current(d.docId)).filter(Boolean));
        const scambio = creaScambio({ log: () => logData, documento: piano, salva: () => save().then(onChange), iterazioni });
        const parts = {
            meta: { sessionBound: false, snapshot: () => ({ consent: consentRec }), restore: (s) => { consentRec = s.consent || consentRec; }, reset: () => {} },
            docs: { sessionBound: false, snapshot: () => docs.snapshot(), restore: (s) => docs.restore(s), reset: () => docs.restore({ docs: [] }) },
            log: { sessionBound: false, snapshot: () => logData, restore: (x) => { logData = normLog(x); }, reset: () => { logData = normLog(null); } },
            scambio: scambio.parte,
        };
        const persistence = createPersistence({ kv, parts, getDek: () => dek });
        const loaded = await persistence.load();
        // le vitamine degli alimenti di serie non viaggiano nei QR: le mette il telefono
        const vitamine = new Map((await import('./data/micro.js')).default);
        const conVitamine = (d) => {
            if (d?.kind !== 'diet') return d;
            const gia = new Set((d.body.micro || []).map((x) => x.n));
            const nomi = new Set((d.body.giorni || []).flatMap((g) => (g.pasti || []).flatMap((p) => [...(p.voci || []), ...(p.alternative || [])].map((v) => v.n))));
            const extra = [...nomi].filter((n) => !gia.has(n) && vitamine.has(n)).map((n) => ({ n, v: vitamine.get(n) }));
            return extra.length ? { ...d, body: { ...d.body, micro: [...(d.body.micro || []), ...extra] } } : d;
        };
        // wiped: la chiave è azzerata, niente più salvataggi.
        let wiped = false;
        const save = () => (wiped ? Promise.resolve() : persistence.save());
        await save();

        return {
            persistStatus: loaded.status,
            status: () => ({ consent: consentRec }),
            docs: {
                // Il più recente per primo: la dieta e la scheda proposte sono quelle aggiunte per ultime.
                list: () => docs.list().map((d) => ({ ...d, ...(docs.current(d.docId) || {}), body: undefined })).filter((d) => docs.current(d.docId) && !secondaria(docs.current(d.docId))).sort((a, b) => b.at - a.at || b.rev - a.rev),
                // un piano lungo arriva in più parti: qui torna intero
                get: (id) => conVitamine(unisci(docs.current(id), docs.list().map((d) => docs.current(d.docId)).filter(Boolean))),
                conflicts: () => docs.conflicts(),
            },
            // Il diario si salva in locale PRIMA di tutto il resto.
            log: { get: () => logData, async update(fn) { fn(logData); etichetta(logData, piano); await save(); onChange(); } },
            scambio: scambio.api,
            // l'informativa è cambiata dopo la creazione dell'accesso: la si riaccetta prima di mandare qualcosa
            consensoDaRinnovare: () => consentRec?.version !== CONSENT_VERSION,
            async rinnovaConsenso() { consentRec = { ...(consentRec || {}), version: CONSENT_VERSION, at: Date.now() }; await save(); onChange(); },
            // Piano dai QR stampati o dal messaggio incollato (connect/offline): solo aggiunte, stesse regole di versione.
            // Se arriva da un professionista diverso da quello di prima non si applica nulla finché il paziente non sceglie
            // (`destinatario`: 'nuovo' = da ora si risponde a lui · 'lascia' = si aggiunge il piano, si risponde a chi c'era).
            async importa(bytes, { destinatario } = {}) {
                const msgs = await apri(bytes);
                const studio = msgs.find((m) => m.t === 'studio'), rip = msgs.find((m) => m.t === 'ripristino');
                const altro = scambio.api.diverso(studio);
                if (altro && !destinatario) return { nuovi: 0, vecchi: 0, kinds: [], cambio: { tipo: altro, nome: studio.nome, tel: studio.tel, prima: scambio.api.stato().studio } };
                if (studio && !(altro && destinatario === 'lascia')) { const { t, ...dati } = studio; scambio.api.imposta(dati); }
                // il diario da riavere tiene le sue chiavi: resta leggibile anche se si continua a rispondere a un altro
                if (studio && rip && !(destinatario === 'lascia' && scambio.api.stato().ripristinoInAttesa)) scambio.api.attendi(rip.box, studio);
                etichetta(logData, piano);   // prima che il piano cambi, il diario già scritto tiene i nomi di adesso
                const kinds = new Set();
                let nuovi = 0, vecchi = 0;
                for (const m of msgs.filter((x) => x.t === 'doc.put')) {
                    const ora = docs.current(m.docId);
                    if (ora && ora.rev >= m.rev) { if (ora.rev > m.rev) vecchi++; continue; }   // già preso
                    if (docs.apply(m, DAL_TELEFONO).status === 'applied') { nuovi++; kinds.add(m.kind); }
                }
                await save(); onChange();
                return { nuovi, vecchi, kinds: [...kinds], ripristino: scambio.api.stato().ripristinoInAttesa };
            },
            // via d'uscita se un piano non si riesce a mostrare: si tolgono i piani, il diario resta
            async togliPiani() { docs.restore({ docs: [] }); await save(); onChange(); },
            async forgetAll() {
                wiped = true;
                await persistence.wipe(); await kv.delete('identity'); await kv.delete('vault');   // 'identity': resto delle versioni con collegamento
                dek.fill(0);
            },
            // prima si chiude la porta a nuovi salvataggi, poi si aspetta l'ultimo, solo allora si azzera la chiave
            async stop() { const fine = save(); wiped = true; try { await fine; } finally { dek.fill(0); } },
        };
    } catch (e) { dek.fill(0); throw e; }
};
