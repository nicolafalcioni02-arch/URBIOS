// Logica dell'app paziente (senza UI, testabile in Node). Un solo professionista collegato.
// Dati: cassaforte con passphrase (stesso schema di storage/cryptoVault: PBKDF2 600k + AES-GCM) → DEK → tutto lo stato cifrato.
// Il paziente NON ha nome: l'identità è un id opaco di dispositivo. Nessun endpoint nel codice: il relay arriva dal QR.
import { createVault, unlockVault } from '../storage/cryptoVault.js';
import { hkdfSha256 } from '../connect/crypto/kdf.js';
import { utf8 } from '../connect/crypto/bytes.js';
import { loadIdentity } from '../connect/identity/store.js';
import { createPersistence } from '../connect/persist/persistence.js';
import { createTransport } from '../connect/transport/index.js';
import { createPeerRegistry } from '../connect/peers/registry.js';
import { createDocStore } from '../connect/sync/docStore.js';
import { secondaria, unisci } from '../connect/documents/parti.js';
import { startPatientPairing } from '../connect/pairing/flow.js';
import { loadConfig } from '../connect/config/load.js';
import { decodeOffer } from '../connect/pairing/qrPayload.js';
import { apri } from '../connect/offline/formato.js';
import { diProva } from '../connect/transport/services.js';

export const CONSENT_VERSION = '2026-12-v2';
const dec = (b) => JSON.parse(new TextDecoder().decode(b));
// Mittente dei piani presi dal QR o dal messaggio: nessun dispositivo in rete può chiamarsi così (gli id sono impronte).
const DAL_TELEFONO = 'locale';

export const hasVault = async (kv) => !!(await kv.get('vault'));

// Crea la cassaforte con passphrase e registra il consenso (versione, data, voci). Ritorna la chiave master (solo memoria).
export const createPatientVault = async (kv, passphrase, consent, now = Date.now()) => {
    if (typeof passphrase !== 'string' || passphrase.length < 12) throw new Error('PASSPHRASE_TROPPO_CORTA');
    if (!consent || !consent.terms || !consent.sync) throw new Error('CONSENSO_MANCANTE');
    const { master, keyBlock } = await createVault(passphrase);
    await kv.put('vault', utf8(JSON.stringify({ keyBlock })));
    return { master, consent: { version: CONSENT_VERSION, at: now, terms: true, sync: true } };
};

export const unlockPatientVault = async (kv, passphrase) => {
    const raw = await kv.get('vault');
    if (!raw) throw new Error('NO_VAULT');
    return unlockVault(dec(raw).keyBlock, passphrase, 'pwd'); // lancia WRONG_SECRET
};

export const startPatient = async ({ master, kv, consent, fetchImpl = globalThis.fetch && globalThis.fetch.bind(globalThis), WebSocketImpl, now = () => Date.now(), pumpEveryMs = 30000, onChange = () => {} }) => {
    const dek = hkdfSha256(master, { purpose: 'patient/dek-v1' });
    try {
        const identity = await loadIdentity(kv, dek);
        const cfg = loadConfig({ mode: 'online', relayUrl: 'https://placeholder.example/' });
        let relayUrl = null, rc = null;
        const relay = {   // client creato quando l'indirizzo è noto (dal QR, poi dallo stato salvato)
            put: (...a) => client().put(...a), fetchNew: (...a) => client().fetchNew(...a),
            get fetchMany() { return relayUrl && client().fetchMany ? (...a) => client().fetchMany(...a) : undefined; },
        };
        const connectTo = (url) => createTransport({ url, fetchImpl, WebSocketImpl, now });
        const client = () => { if (!relayUrl) throw new Error('relay non configurato'); return rc || (rc = connectTo(relayUrl)); };
        const allowed = new Set();
        const docs = createDocStore({ allowedSenders: allowed });
        let unlinkedAt = null, consentRec = consent || null, lastSync = null, lastError = null;
        const registry = createPeerRegistry({ cfg, getSelf: () => identity, relay, now, role: 'patient',
            onMessage: async (m, from, peer) => {
                if (m.t === 'peer.unlink') {   // il medico chiude il collegamento: autentico (firmato) ⇒ si toglie il collegamento, i piani già ricevuti restano
                    if (allowed.has(from)) { unlinkedAt = now(); registry.remove(peer.pid); syncAllowed(); onChange(); }
                    return;
                }
                const { status } = docs.apply(m, from);
                if (m.ref && !['unauthorized', 'limit', 'kind-mismatch'].includes(status)) await peer.sendAck(m.ref);   // niente «ricevuto» per ciò che è stato rifiutato
                onChange();
            } });
        // Diario di allenamenti e pasti: SOLO su questo telefono (cifrato come il resto), non viene mai inviato al professionista.
        const normLog = (x) => ({ sessions: (x && x.sessions) || {}, meals: (x && x.meals) || {}, extras: (x && x.extras) || {}, weights: (x && Array.isArray(x.weights)) ? x.weights : [], hist: (x && x.hist) || {}, last: (x && x.last) || {}, tools: { visit: (x && x.tools && x.tools.visit) || null, notes: (x && x.tools && Array.isArray(x.tools.notes)) ? x.tools.notes : [], shop: (x && x.tools && x.tools.shop) || {}, cfg: (x && x.tools && x.tools.cfg) || { days: 7, people: 1 }, dietDay: (x && x.tools && x.tools.dietDay) || null } });
        let logData = normLog(null);
        const parts = {
            meta: { sessionBound: false, snapshot: () => ({ consent: consentRec, relayUrl, unlinkedAt }), restore: (s) => { consentRec = s.consent || consentRec; relayUrl = s.relayUrl || null; unlinkedAt = s.unlinkedAt || null; rc = null; }, reset: () => {} },
            docs: { sessionBound: false, snapshot: () => docs.snapshot(), restore: (s) => docs.restore(s), reset: () => docs.restore({ docs: [] }) },
            log: { sessionBound: false, snapshot: () => logData, restore: (x) => { logData = normLog(x); }, reset: () => { logData = normLog(null); } },
            peers: registry.part,
        };
        const persistence = createPersistence({ kv, parts, getDek: () => dek });
        const loaded = await persistence.load();
        if (diProva(relayUrl)) { relayUrl = null; registry.all().forEach((p) => registry.remove(p.pid)); }   // D-22
        // le vitamine degli alimenti di serie non viaggiano nei QR: le mette il telefono
        const vitamine = new Map((await import('./data/micro.js')).default);
        const conVitamine = (d) => {
            if (d?.kind !== 'diet') return d;
            const gia = new Set((d.body.micro || []).map((x) => x.n));
            const nomi = new Set((d.body.giorni || []).flatMap((g) => (g.pasti || []).flatMap((p) => [...(p.voci || []), ...(p.alternative || [])].map((v) => v.n))));
            const extra = [...nomi].filter((n) => !gia.has(n) && vitamine.has(n)).map((n) => ({ n, v: vitamine.get(n) }));
            return extra.length ? { ...d, body: { ...d.body, micro: [...(d.body.micro || []), ...extra] } } : d;
        };
        const syncAllowed = () => { allowed.clear(); allowed.add(DAL_TELEFONO); registry.all().forEach((p) => allowed.add(p.peerRecord.deviceId)); };
        syncAllowed();
        // stopped: niente nuovi giri. wiped: la chiave è azzerata, niente più salvataggi.
        let stopped = false, wiped = false, current = null;
        const save = () => (wiped ? Promise.resolve() : persistence.save());
        await save();

        // Un giro alla volta: chi chiede mentre è in corso aspetta quello (così stop() non lo lascia a metà).
        const sync = () => {
            if (stopped) return Promise.resolve();
            return current || (current = syncInner().finally(() => { current = null; }));
        };
        const syncInner = async () => {
            if (!relayUrl) return;
            try {
                let changed = false;
                const fetch = registry.batchFetch();
                for (const p of registry.all()) { const r = await p.pump(save, fetch); changed = changed || r.received > 0 || r.rejected > 0 || r.sent > 0; lastError = r.errors[0] || null; }
                lastSync = now();
                if (changed) { await save(); onChange(); }
            } catch (e) { lastError = e.message; }
        };
        const timer = pumpEveryMs > 0 ? setInterval(sync, pumpEveryMs) : null;
        // Ferma i giri e aspetta quello in corso: ciò che ha già tolto dal broker deve finire su disco.
        const halt = async () => { stopped = true; if (timer) clearInterval(timer); try { await current; } catch { /* si ferma comunque */ } };

        return {
            persistStatus: loaded.status, deviceId: identity.record.deviceId,
            status: () => ({ linked: registry.all().length > 0, unlinkedAt, relayUrl, lastSync, lastError, consent: consentRec }),
            docs: {
                // Il più recente per primo: la dieta e la scheda proposte sono quelle dell'ultimo invio.
                list: () => docs.list().map((d) => ({ ...d, ...(docs.current(d.docId) || {}), body: undefined })).filter((d) => docs.current(d.docId) && !secondaria(docs.current(d.docId))).sort((a, b) => b.at - a.at || b.rev - a.rev),
                // un piano lungo arriva in più parti: qui torna intero
                get: (id) => conVitamine(unisci(docs.current(id), docs.list().map((d) => docs.current(d.docId)).filter(Boolean))),
                conflicts: () => docs.conflicts(),
            },
            // Il diario si salva in locale PRIMA di tutto il resto (anche senza rete).
            log: { get: () => logData, async update(fn) { fn(logData); await save(); onChange(); } },
            sync,
            // Piano dai QR stampati o dal messaggio incollato (connect/offline): solo aggiunte, stesse regole di versione.
            async importa(bytes) {
                const msgs = await apri(bytes);
                const kinds = new Set();
                let nuovi = 0, vecchi = 0;
                for (const m of msgs) {
                    const ora = docs.current(m.docId);
                    if (ora && ora.rev >= m.rev) { if (ora.rev > m.rev) vecchi++; continue; }   // già preso
                    if (docs.apply(m, DAL_TELEFONO).status === 'applied') { nuovi++; kinds.add(m.kind); }
                }
                await save(); onChange();
                return { nuovi, vecchi, kinds: [...kinds] };
            },
            // QR (testo) → controller di pairing (stati: waiting-record → confirm-sas → waiting-peer → done | failed)
            async beginPairing(qrText) {
                const qr = utf8(qrText);
                const offer = decodeOffer(qr, now());           // valida forma, scadenza, https del relay
                // L'indirizzo nuovo vale solo a collegamento riuscito: un tentativo fallito non deve staccare quello in uso.
                const c = await startPatientPairing({ relay: connectTo(offer.rl), qr, identity, now });
                let registered = false;
                return {
                    get state() { return c.state; }, get sas() { return c.sas; }, get error() { return c.error; },
                    async poll() {
                        const st = await c.poll();
                        if (st === 'done' && !registered) {
                            registered = true;
                            unlinkedAt = null; lastError = null;
                            await current;                                            // il giro in corso usa ancora il vecchio collegamento
                            registry.all().forEach((p) => registry.remove(p.pid));    // un solo professionista: il nuovo sostituisce (anche lo stesso)
                            relayUrl = offer.rl; rc = null;
                            registry.add({ pid: c.result.doctorRecord.deviceId, peerRecord: c.result.doctorRecord, sid: c.result.sid, seed: c.result.seed });
                            syncAllowed(); await save(); onChange();
                        }
                        return st;
                    },
                    confirmSas: (ok) => c.confirmSas(ok),
                };
            },
            async forgetAll() {
                await halt(); wiped = true;
                await persistence.wipe(); await kv.delete('identity'); await kv.delete('vault');
                dek.fill(0);
            },
            async stop() { await halt(); try { await save(); } finally { wiped = true; dek.fill(0); } },
        };
    } catch (e) { dek.fill(0); throw e; }
};
