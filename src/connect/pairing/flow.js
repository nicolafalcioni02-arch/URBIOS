// Pairing su relay (SEC-30..34): il QR porta il segreto; record, risposta e conferme viaggiano, CIFRATI (box.js),
// su caselle derivate da quel segreto. Due controller: medico (genera il QR) e paziente (lo scansiona).
// Macchina a stati: tutto ciò che arriva dal relay è DATO NON FIDATO (validato da pairing/*Session.js).
import { canonicalBytes } from '../crypto/canonical.js';
import { b64u } from '../crypto/bytes.js';
import { pairingTopic } from '../transport/topics.js';
import { decodeOffer } from './qrPayload.js';
import { createBox } from './box.js';
import { sameCode } from './transcript.js';
import { createDoctorPairing } from './doctorSession.js';
import { createPatientPairing } from './patientSession.js';

const MAX_MSG = 64 * 1024;
const TYPES = ['record', 'response', 'confirm'];
const enc = (o) => canonicalBytes(o);
const dec = (bytes) => {
    if (bytes.length > MAX_MSG) throw new Error('messaggio troppo grande');
    const m = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!m || typeof m !== 'object' || !TYPES.includes(m.t)) throw new Error('messaggio non valido');
    return m;
};

// Un solo controllo alla volta: l'interfaccia interroga ogni 2 s, una lettura sul broker può durarne di più.
const single = (fn) => { let busy = null; return () => busy || (busy = fn().finally(() => { busy = null; })); };

// Legge i nuovi messaggi di una casella ignorando quelli già visti e quelli malformati.
const makeReader = (relay, topic, box) => {
    const seen = new Set();
    return async () => {
        const out = [];
        for (const i of await relay.fetchNew(topic, '')) {
            if (seen.has(i.id)) continue;
            seen.add(i.id);
            if (i.data.length > MAX_MSG) continue;
            try { out.push(dec(await box.open(i.data))); } catch { /* spazzatura o non cifrato con il segreto del QR: ignorato */ }
        }
        return out;
    };
};

export const startDoctorPairing = async ({ relay, doctor, cfg, now = () => Date.now() }) => {
    const p = createDoctorPairing({ doctorRecord: doctor.record, cfg, now: now() });
    const offer = decodeOffer(p.qr, now());
    const ps = b64u.dec(offer.ps), out = pairingTopic(ps, offer.pid, 'd2p'), inn = pairingTopic(ps, offer.pid, 'p2d');
    const read = makeReader(relay, inn, createBox(ps, offer.pid, 'p2d'));
    const box = createBox(ps, offer.pid, 'd2p'), send = async (m) => relay.put(out, await box.seal(enc(m)));
    await send({ t: 'record', record: doctor.record });
    const c = { state: 'waiting-patient', sas: null, result: null, error: null };
    const fail = (e) => { c.state = 'failed'; c.error = e; };
    // La conferma dell'altro lato può arrivare PRIMA della nostra: si tiene da parte, non si butta (la casella la consegna una volta sola).
    let peerToken = null, wrong = 0;
    return Object.assign(c, {
        qr: p.qr, patientId: p.patientId, expiresAt: offer.exp,
        poll: single(async () => {
            if (['done', 'failed'].includes(c.state)) return c.state;
            if (now() > offer.exp) { fail('scaduto'); return c.state; }
            for (const m of await read()) {
                try {
                    if (m.t === 'confirm') peerToken = m.token;
                    else if (c.state === 'waiting-patient' && m.t === 'response') { c.sas = p.receiveResponse(m, now()); c.state = 'confirm-sas'; }
                } catch { if (p.state === 'dead') fail('tentativi esauriti'); }
            }
            if (c.state === 'waiting-peer' && peerToken) {
                const token = peerToken; peerToken = null;
                try { p.receivePeerConfirm(token, now()); c.result = p.finish(now()); c.state = 'done'; }
                catch { if (p.state === 'dead') fail('conferma non valida'); }
            }
            return c.state;
        }),
        // Il professionista SCRIVE il codice letto sul telefono del paziente: un «è identico» si potrebbe cliccare senza guardare.
        // Sbagliato troppe volte ⇒ forse sta rispondendo un altro telefono: collegamento annullato.
        async checkCode(typed) {
            if (c.state !== 'confirm-sas') return false;
            if (!sameCode(c.sas, typed)) { if (++wrong >= cfg.pairingMaxAttempts) await c.confirmSas(false); return false; }
            await c.confirmSas(true);
            return true;
        },
        // matches: l'utente ha confrontato la SAS con quella del paziente
        async confirmSas(matches) {
            if (c.state !== 'confirm-sas') return;
            try { const token = p.confirmLocal(matches, now()); await send({ t: 'confirm', token }); c.state = 'waiting-peer'; }
            catch { fail(matches ? 'errore' : 'codice non coincide'); }
        },
        cancel() { fail('annullato'); },
    });
};

export const startPatientPairing = async ({ relay, qr, identity, now = () => Date.now() }) => {
    const offer = decodeOffer(qr, now());
    const ps = b64u.dec(offer.ps), out = pairingTopic(ps, offer.pid, 'p2d'), inn = pairingTopic(ps, offer.pid, 'd2p');
    const read = makeReader(relay, inn, createBox(ps, offer.pid, 'd2p'));
    const box = createBox(ps, offer.pid, 'p2d'), send = async (m) => relay.put(out, await box.seal(enc(m)));
    let p = null;
    const c = { state: 'waiting-record', sas: null, result: null, error: null };
    const fail = (e) => { c.state = 'failed'; c.error = e; };
    // Il record si tiene finché la risposta non è partita (se l'invio fallisce si riprova), la conferma finché non tocca a noi.
    let record = null, peerToken = null;
    return Object.assign(c, {
        patientId: offer.patient,
        poll: single(async () => {
            if (['done', 'failed'].includes(c.state)) return c.state;
            if (now() > offer.exp) { fail('scaduto'); return c.state; }
            for (const m of await read()) {
                if (m.t === 'confirm') peerToken = m.token;
                else if (m.t === 'record' && c.state === 'waiting-record') record = m.record;
            }
            if (c.state === 'waiting-record' && record) {
                let next = null;
                try { next = createPatientPairing({ qr, doctorRecord: record, identity, now: now() }); } // verifica hash del QR
                catch { record = null; }                                                                 // falso: si aspetta quello giusto
                if (next) {
                    await send({ t: 'response', ...next.response });
                    p = next; c.sas = p.sas; c.state = 'confirm-sas';
                }
            }
            if (c.state === 'waiting-peer' && peerToken) {
                const token = peerToken; peerToken = null;
                try { p.receivePeerConfirm(token, now()); c.result = p.finish(now()); c.state = 'done'; }
                catch { if (p.state === 'dead') fail('conferma non valida'); }
            }
            return c.state;
        }),
        async confirmSas(matches) {
            if (c.state !== 'confirm-sas') return;
            try { const token = p.confirmLocal(matches, now()); await send({ t: 'confirm', token }); c.state = 'waiting-peer'; }
            catch { fail(matches ? 'errore' : 'codice non coincide'); }
        },
    });
};
