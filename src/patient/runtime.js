// Logica dell'app paziente (senza UI, testabile in Node). Nessun collegamento: i piani entrano dal QR o dal messaggio (D-23).
// Dati: chiave casuale tenuta sul telefono (D-26) → DEK → tutto lo stato cifrato (AES-GCM).
// Il paziente NON ha nome: quello scritto nell'app resta nel telefono.
import { unlockVault } from '../storage/cryptoVault.js';
import { hkdfSha256 } from '../connect/crypto/kdf.js';
import { b64u, utf8 } from '../connect/crypto/bytes.js';
import { randomBytes } from '../connect/crypto/random.js';
import { createPersistence } from '../connect/persist/persistence.js';
import { createDocStore } from '../connect/sync/docStore.js';
import { secondaria, unisci } from '../connect/documents/parti.js';
import { apri } from '../connect/offline/formato.js';
import { creaScambio } from './scambio.js';
import { etichetta } from './diario.js';
import { creaBackup } from './backup.js';

export const CONSENT_VERSION = '2026-12-v5';
const dec = (b) => JSON.parse(new TextDecoder().decode(b));
// L'unico mittente ammesso dall'archivio documenti: il QR o il messaggio letti su questo telefono.
const DAL_TELEFONO = 'locale';

export const hasVault = async (kv) => !!(await kv.get('vault'));

// «Elimina tutto» e «Ricomincio da capo»: le voci in chiaro dell'app paziente, una per una. Mai `clear()`:
// sullo stesso indirizzo c'è il programma del professionista.
const IN_CHIARO = ['urbios_pt_nome', 'urbios_pt_ingresso', 'urbios_pt_installa', 'urbios_pt_momento', 'urbios_pt_aperture', 'urbios_pt_schermo', 'pt-sex', 'urbios-aspetto'];
export const scordaTelefono = (archivio) => { try { const a = archivio || localStorage; IN_CHIARO.forEach((k) => a.removeItem(k)); } catch { /* senza archivio non c'è niente da togliere */ } };

// D-26: niente passphrase. La chiave è casuale e resta su questo telefono, accanto ai dati: li protegge il blocco del telefono.
const metti = (kv, master) => kv.put('vault', utf8(JSON.stringify({ v: 2, chiave: b64u.enc(master) })));

// Crea la chiave e registra il consenso (versione, data, voci). Ritorna la chiave master.
export const createPatientVault = async (kv, consent, now = Date.now()) => {
    if (!consent || !consent.terms || !consent.sync) throw new Error('CONSENSO_MANCANTE');
    if (await kv.get('vault')) throw new Error('ACCESSO_GIA_PRESENTE');   // non si scrive mai sopra un accesso esistente
    const master = randomBytes(32);
    // resti senza la loro chiave (nessuno li può più aprire) bloccherebbero il primo avvio
    for (const k of ['state', 'anchor', 'identity']) await kv.delete(k);
    await metti(kv, master);
    return { master, consent: { version: CONSENT_VERSION, at: now, terms: true, sync: true } };
};

// La chiave di questo telefono, oppure null: l'accesso è di quando c'era la passphrase, e va scritta un'ultima volta.
export const apriTelefono = async (kv) => {
    const raw = await kv.get('vault');
    if (!raw) throw new Error('NO_VAULT');
    const { chiave } = dec(raw);
    return chiave ? b64u.dec(chiave) : null;
};

// Accesso di prima: si apre con la passphrase e da lì in poi non serve più.
export const unlockPatientVault = async (kv, passphrase) => {
    const raw = await kv.get('vault');
    if (!raw) throw new Error('NO_VAULT');
    const master = await unlockVault(dec(raw).keyBlock, passphrase, 'pwd'); // lancia WRONG_SECRET
    await metti(kv, master).catch(() => {});   // memoria piena: si entra lo stesso, la si richiede la prossima volta
    return master;
};

export const startPatient = async ({ master, kv, consent, onChange = () => {}, iterazioni }) => {
    const dek = hkdfSha256(master, { purpose: 'patient/dek-v1' });
    try {
        const docs = createDocStore({ allowedSenders: new Set([DAL_TELEFONO]) });
        let consentRec = consent || null;
        // Diario di allenamenti e pasti: SOLO su questo telefono (cifrato come il resto), non viene mai inviato al professionista.
        const normLog = (x) => ({ sessions: (x && x.sessions) || {}, meals: (x && x.meals) || {}, extras: (x && x.extras) || {}, weights: (x && Array.isArray(x.weights)) ? x.weights : [], hist: Object.assign(Object.create(null), x && x.hist), last: Object.assign(Object.create(null), x && x.last), tools: { ...((x && x.tools) || {}), visit: (x && x.tools && x.tools.visit) || null, notes: (x && x.tools && Array.isArray(x.tools.notes)) ? x.tools.notes : [], shop: (x && x.tools && x.tools.shop) || {}, cfg: (x && x.tools && x.tools.cfg) || { days: 7, people: 1 }, dietDay: (x && x.tools && x.tools.dietDay) || null, notePiano: (x && x.tools && Array.isArray(x.tools.notePiano)) ? x.tools.notePiano : [] } });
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
        const vitamine = new Map((await import('./data/micro.js').catch(() => ({ default: [] }))).default);   // se non arriva si entra lo stesso
        const conVitamine = (d) => {
            if (d?.kind !== 'diet') return d;
            const gia = new Set((d.body.micro || []).map((x) => x.n));
            const nomi = new Set((d.body.giorni || []).flatMap((g) => (g.pasti || []).flatMap((p) => [...(p.voci || []), ...(p.alternative || [])].map((v) => v.n))));
            const extra = [...nomi].filter((n) => !gia.has(n) && vitamine.has(n)).map((n) => ({ n, v: vitamine.get(n) }));
            return extra.length ? { ...d, body: { ...d.body, micro: [...(d.body.micro || []), ...extra] } } : d;
        };
        // wiped: la chiave è azzerata, niente più salvataggi.
        let wiped = false, nonSalvato = false;
        const save = () => (wiped ? Promise.resolve() : persistence.save().then(() => { nonSalvato = false; }));
        await save().catch(save).catch(() => { nonSalvato = true; });   // memoria piena: si entra lo stesso, con l'avviso

        // Il diario si salva in locale PRIMA di tutto il resto.
        const aggiorna = async (fn) => {
            fn(logData); etichetta(logData, piano);
            // memoria piena: si riprova una volta, poi lo si dice (`App.jsx`); intanto resta tutto in memoria
            await save().catch(save).catch(() => { nonSalvato = true; });
            onChange();
        };
        const backup = creaBackup({ log: () => logData, aggiorna, limite: scambio.api.limite, riprendi: scambio.api.riprendi,
            documenti: () => docs.list().map((d) => docs.current(d.docId)).filter(Boolean),
            aggiungi: (m) => { const ora = docs.current(m.docId); if (!ora || m.rev > ora.rev) docs.apply(m, DAL_TELEFONO); } });

        return {
            persistStatus: loaded.status,
            status: () => ({ consent: consentRec, nonSalvato }),
            docs: {
                // Il più recente per primo: la dieta e la scheda proposte sono quelle aggiunte per ultime.
                list: () => docs.list().map((d) => ({ ...d, ...(docs.current(d.docId) || {}), body: undefined })).filter((d) => docs.current(d.docId) && !secondaria(docs.current(d.docId))).sort((a, b) => b.at - a.at || b.rev - a.rev),
                // un piano lungo arriva in più parti: qui torna intero
                get: (id) => conVitamine(unisci(docs.current(id), docs.list().map((d) => docs.current(d.docId)).filter(Boolean))),
                conflicts: () => docs.conflicts(),
            },
            log: { get: () => logData, update: aggiorna },
            backup,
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
                const superato = !altro && msgs.some((m) => m.t === 'doc.put' && docs.current(m.docId)?.rev > m.rev);   // un messaggio vecchio non riporta indietro telefono e scelte
                if (studio && !superato && !(altro && destinatario === 'lascia')) { const { t, ...dati } = studio; scambio.api.imposta(dati); }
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
                await save().catch(save).catch(() => { nonSalvato = true; }); onChange();
                return { nuovi, vecchi, kinds: [...kinds], ripristino: scambio.api.stato().ripristinoInAttesa };
            },
            // via d'uscita se un piano non si riesce a mostrare: si tolgono i piani, il diario resta
            async togliPiani() { docs.restore({ docs: [] }); await save(); onChange(); },
            async forgetAll() {
                wiped = true;
                try {
                    await persistence.wipe(); await kv.delete('identity'); await kv.delete('vault');   // 'identity': resto delle versioni con collegamento
                } catch (e) {
                    // non è riuscito: l'app resta com'era e torna a salvare
                    wiped = false;
                    await save().catch(() => { nonSalvato = true; });
                    onChange();
                    throw e;
                }
                dek.fill(0);
            },
            // prima si chiude la porta a nuovi salvataggi, poi si aspetta l'ultimo, solo allora si azzera la chiave
            async stop() { const fine = save(); wiped = true; try { await fine; } finally { dek.fill(0); } },
        };
    } catch (e) { dek.fill(0); throw e; }
};
