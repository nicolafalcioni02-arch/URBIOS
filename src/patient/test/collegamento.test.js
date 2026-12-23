// Studio ⇄ telefono nelle condizioni vere: conferme non simultanee, app chiusa per giorni, messaggi persi,
// ricollegamento, blocco a metà ricezione. Ogni caso qui sotto era un difetto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPatientVault, startPatient } from '../runtime.js';
import { startRuntime } from '../../connect/runtime.js';
import { memoryKv } from '../../connect/persist/kv.js';
import { createMemoryRelay } from '../../connect/transport/memoryRelay.js';
import { createPersistence } from '../../connect/persist/persistence.js';
import { newOpaqueId } from '../../connect/identity/opaqueId.js';
import { randomBytes } from '../../connect/crypto/random.js';
import { b64u } from '../../connect/crypto/bytes.js';
import { createFakeBroker } from '../../connect/transport/mqtt/test/fakeBroker.js';
import { buildParti } from '../../connect/documents/outgoing.js';

const consent = { terms: true, sync: true }, PASS = 'una frase lunga e solida 2026';
const docMaster = randomBytes(32), deriveKey = async () => docMaster.slice();
const DAY = 24 * 3600e3;
const nap = () => new Promise((r) => setTimeout(r, 20));
const put = (docId, rev = 1, at = 1) => ({ v: 1, t: 'doc.put', ref: b64u.enc(randomBytes(16)), docId, kind: 'diet', rev, parentRev: rev > 1 ? rev - 1 : null, title: 'P', body: { giorni: [] }, at });

const world = async () => {
    let skip = 0;
    const now = () => Date.now() + skip;
    const relay = createMemoryRelay({ now }), docKv = memoryKv(), patKv = memoryKv();
    const studio = (relayUrl = 'https://relay.example.org', kv = docKv, fetchImpl = relay.fetch) => startRuntime({ settings: { relayUrl }, deriveKey, kv, fetchImpl, pumpEveryMs: 0, now });
    const { master, consent: c } = await createPatientVault(patKv, PASS, consent);
    const phone = () => startPatient({ master: master.slice(), kv: patKv, consent: c, fetchImpl: relay.fetch, pumpEveryMs: 0, now });
    return { relay, studio, phone, doc: await studio(), pat: await phone(), later: (ms) => { skip += ms; } };
};
const scan = async (w) => { const d = await w.doc.pairing.start(); const p = await w.pat.beginPairing(new TextDecoder().decode(d.qr)); await p.poll(); await d.poll(); return { d, p }; };
const pair = async (w) => { const { d, p } = await scan(w); await d.confirmSas(true); await p.confirmSas(true); await d.poll(); await p.poll(); assert.equal(d.state, 'done'); assert.equal(p.state, 'done'); return d.patientId; };
const send = async (w, pid, msg) => { await w.doc.peers.sendDocument(pid, msg); await w.doc.pumpAll(); };

test('conferme non simultanee: chi preme per primo non blocca il collegamento', async () => {
    for (const studioFirst of [true, false]) {
        const w = await world();
        const { d, p } = await scan(w);
        const [a, b] = studioFirst ? [d, p] : [p, d];
        await a.confirmSas(true); await b.poll(); await b.poll(); await b.confirmSas(true);
        await d.poll(); await p.poll(); await d.poll();
        assert.equal(d.state, 'done'); assert.equal(p.state, 'done');
    }
});

test('il telefono riapre dopo giorni: il piano arriva; lo studio riapre dopo giorni: la conferma arriva', async () => {
    const w = await world(), pid = await pair(w), id = newOpaqueId('c');
    await send(w, pid, put(id));
    w.later(5 * DAY); await w.pat.sync();
    assert.ok(w.pat.docs.get(id));
    w.later(5 * DAY); await w.doc.pumpAll();
    assert.equal(w.doc.peers.list()[0].queued, 0);
});

test('primo messaggio perso per sempre: il collegamento non resta rotto', async () => {
    const w = await world(), pid = await pair(w);
    await send(w, pid, put(newOpaqueId('c')));
    w.relay.boxes.clear(); w.later(8 * DAY);
    const id = newOpaqueId('c');
    await send(w, pid, put(id));
    assert.equal(w.doc.peers.list()[0].failedRefs.length, 1);   // quello scaduto si vede
    await w.pat.sync();
    assert.ok(w.pat.docs.get(id));
});

test('rete assente dallo studio per ore: non si consuma nulla, parte quando torna', async () => {
    const w = await world(), pid = await pair(w), id = newOpaqueId('c');
    await w.doc.stop();
    let off = true;
    const d = await w.studio(undefined, undefined, (...a) => (off ? Promise.reject(new Error('offline')) : w.relay.fetch(...a)));
    await d.peers.sendDocument(pid, put(id));
    for (let i = 0; i < 30; i++) { w.later(6 * 60e3); await d.pumpAll(); }
    assert.ok(d.peers.list()[0].sendError);
    assert.equal(d.peers.list()[0].failedRefs.length, 0);
    off = false; w.later(60e3); await d.pumpAll(); await w.pat.sync();
    assert.ok(w.pat.docs.get(id));
});

test('ricollegare lo stesso studio; un QR nuovo non completato non stacca quello in uso', async () => {
    const w = await world();
    await pair(w);
    const pid = await pair(w), id = newOpaqueId('c');
    await send(w, pid, put(id)); await w.pat.sync();
    assert.ok(w.pat.docs.get(id));
    const other = await w.studio('https://altro.example.org', memoryKv());
    const d = await other.pairing.start();
    await w.pat.beginPairing(new TextDecoder().decode(d.qr));
    assert.equal(w.pat.status().relayUrl, 'https://relay.example.org');
});

test('blocco del telefono a metà ricezione: il piano non si perde', async () => {
    const w = await world(), pid = await pair(w), id = newOpaqueId('c');
    await send(w, pid, put(id));
    const running = w.pat.sync();
    await w.pat.stop(); await running;
    assert.ok((await w.phone()).docs.get(id));
});

test('il più recente per primo; un ritiro arrivato prima del documento vale lo stesso', async () => {
    const w = await world(), pid = await pair(w), oldId = newOpaqueId('c'), newId = newOpaqueId('c'), gone = newOpaqueId('c');
    await send(w, pid, put(oldId, 1, 100)); await send(w, pid, put(newId, 1, 200));
    await send(w, pid, { v: 1, t: 'doc.withdraw', ref: b64u.enc(randomBytes(16)), docId: gone, rev: 1 });
    await send(w, pid, put(gone, 1, 300));
    await nap(); await w.pat.sync();
    assert.deepEqual(w.pat.docs.list().map((d) => d.docId), [newId, oldId]);
});

test('salvataggi sovrapposti: su disco resta l\'ultimo stato', async () => {
    const kv = memoryKv(), dek = randomBytes(32);
    let value = 'x'.repeat(8e6), loaded = null;
    const parts = { a: { sessionBound: false, snapshot: () => value, restore: (v) => { loaded = v; }, reset: () => {} } };
    const p = createPersistence({ kv, parts, getDek: () => dek });
    const first = p.save(); await Promise.resolve(); value = 'ultimo';
    await Promise.all([first, p.save()]);
    await createPersistence({ kv, parts, getDek: () => dek }).load();
    assert.equal(loaded, 'ultimo');
});

test('due servizi: collegati, poi uno sparisce, il piano e la conferma viaggiano lo stesso', async () => {
    const a = createFakeBroker(), b = createFakeBroker(), down = { a: false };
    class Dead { constructor() { setTimeout(() => this.onerror(), 0); } close() {} }
    const Net = function (url, proto) { return url.includes('a.example') ? (down.a ? new Dead() : new a.WebSocket(url, proto)) : new b.WebSocket(url, proto); };
    const patKv = memoryKv(), { master, consent: c } = await createPatientVault(patKv, PASS, consent);
    const w = {
        doc: await startRuntime({ settings: { relayUrl: 'wss://a.example.org/mqtt wss://b.example.org/mqtt' }, deriveKey, kv: memoryKv(), WebSocketImpl: Net, pumpEveryMs: 0 }),
        pat: await startPatient({ master: master.slice(), kv: patKv, consent: c, WebSocketImpl: Net, pumpEveryMs: 0 }),
    };
    const pid = await pair(w);
    down.a = true;
    await send(w, pid, put('c1.' + 'D'.repeat(22)));
    await w.pat.sync();
    assert.equal(w.pat.docs.list().length, 1);
    await w.doc.pumpAll();
    assert.equal(w.doc.peers.list()[0].queued, 0);              // conferma arrivata
    assert.deepEqual((await w.doc.health()).map((x) => x.ok), [false, true]);
    await w.doc.stop(); await w.pat.stop();
});

test('scheda troppo lunga per un messaggio: arriva divisa in parti e sul telefono è una sola, intera', async () => {
    const w = await world(), pid = await pair(w);
    const esercizi = Array.from({ length: 10 }, (_, i) => ({ nome: 'Distensioni su panca inclinata ' + i, serie: '4 × 8-10', note: 'Controlla la discesa e tieni le scapole addotte' }));
    const settimane = Array.from({ length: 16 }, (_, k) => ({ titolo: 'Settimana ' + (k + 1), giorni: Array.from({ length: 6 }, () => ({ titolo: 'G', esercizi })) }));
    const { msgs, link } = buildParti({ doc: { kind: 'training', title: 'Scheda', body: { settimane } }, maxBytes: 80 * 1024 });
    assert.ok(msgs.length > 1);
    for (const m of msgs) await send(w, pid, m);
    await w.pat.sync(); await w.doc.pumpAll();
    assert.deepEqual(w.pat.docs.list().map((d) => d.docId), [link.docId]);      // un piano solo
    assert.deepEqual(w.pat.docs.get(link.docId).body.settimane, settimane);
    assert.equal(w.doc.peers.list()[0].queued, 0);                              // tutte le parti confermate
});
