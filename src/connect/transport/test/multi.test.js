import test from 'node:test';
import assert from 'node:assert/strict';
import { createMultiRelay } from '../multiRelay.js';
import { createMqttRelay } from '../mqtt/mqttRelay.js';
import { createFakeBroker } from '../mqtt/test/fakeBroker.js';
import { createTransport, isRelayUrl } from '../index.js';
import { hostOf } from '../urls.js';
import { diProva, maxDocumentOf } from '../services.js';
import { buildExplainPrompt } from '../../help/explain.js';
import { randomBytes } from '../../crypto/random.js';
import { b64u } from '../../crypto/bytes.js';

const topic = () => b64u.enc(randomBytes(32));
const mqtt = (b) => createMqttRelay({ url: 'wss://broker.example.org/mqtt', WebSocketImpl: b.WebSocket, fallbackMs: 50, graceMs: 5, timeoutMs: 1500 });
const pair = (a, b, o) => createMultiRelay([{ host: 'a', relay: mqtt(a) }, { host: 'b', relay: mqtt(b) }], o);
const bytes = (items) => items.map((i) => Array.from(i.data));

test('due servizi: si scrive su entrambi, si legge una volta sola, entrambi si svuotano', async () => {
    const a = createFakeBroker(), b = createFakeBroker(), r = pair(a, b), t = topic();
    await r.put(t, Uint8Array.from([1, 2]));
    await new Promise((res) => setTimeout(res, 30));
    assert.equal(a.retained.size, 1); assert.equal(b.retained.size, 1);
    assert.deepEqual(bytes(await r.fetchNew(t)), [[1, 2]]);
    assert.equal(a.retained.size, 0); assert.equal(b.retained.size, 0);
});

test('un servizio giù, che non conserva o svuotato da un estraneo: il messaggio arriva lo stesso', async () => {
    for (const bad of [createFakeBroker({ rejectConnect: true }), createFakeBroker({ dropRetained: true }), createFakeBroker()]) {
        const good = createFakeBroker(), r = pair(bad, good), t = topic();
        await r.put(t, Uint8Array.from([7]));
        await new Promise((res) => setTimeout(res, 30));
        bad.retained.clear();                                       // chi ascolta tutto il broker può cancellare
        assert.deepEqual(bytes(await r.fetchNew(t)), [[7]]);
        await r.check();
    }
});

test('salute e guasto totale: si dice quale servizio non va; se non va nessuno è un errore, non un silenzio', async () => {
    const r = pair(createFakeBroker({ dropRetained: true }), createFakeBroker());
    assert.deepEqual(await r.health(), [{ host: 'a', ok: false }, { host: 'b', ok: true }]);
    const dead = pair(createFakeBroker({ rejectConnect: true }), createFakeBroker({ rejectConnect: true }));
    await assert.rejects(dead.put(topic(), Uint8Array.from([1])), /rifiutato/);
    await assert.rejects(dead.fetchNew(topic()), /rifiutato/);
    await assert.rejects(dead.check(), /Nessun servizio di scambio risponde/);
});

test('un servizio lento non fa perdere ciò che consegna dopo; un rinvio voluto passa', async () => {
    let now = 0;
    const one = (items, ms) => ({ put: async () => 'x', fetchNew: async () => new Promise((res) => setTimeout(() => res(items.splice(0)), ms)) });
    const slow = [{ id: '000000000000002-b', data: Uint8Array.of(2) }];
    const r = createMultiRelay([{ host: 'a', relay: one([], 0) }, { host: 'b', relay: one(slow, 80) }], { lateMs: 10, now: () => now });
    const t = topic();
    assert.deepEqual(await r.fetchNew(t), []);                       // non si aspetta il lento
    await new Promise((res) => setTimeout(res, 120));
    assert.deepEqual(bytes(await r.fetchNew(t)), [[2]]);             // ma ciò che ha letto non va perso
    await new Promise((res) => setTimeout(res, 120));
    const again = () => slow.push({ id: '000000000000003-b', data: Uint8Array.of(2) });
    again(); now = 60_000; await r.fetchNew(t); await new Promise((res) => setTimeout(res, 120));
    assert.deepEqual(await r.fetchNew(t), []);                       // copia doppia a ridosso: scartata
    await new Promise((res) => setTimeout(res, 120));
    again(); now = 6 * 60_000; await r.fetchNew(t); await new Promise((res) => setTimeout(res, 120));
    assert.deepEqual(bytes(await r.fetchNew(t)), [[2]]);             // rinvio dopo minuti: passa (lo giudica l'anti-replay)
});

test('più argomenti in una connessione sola', async () => {
    const b = createFakeBroker(), r = mqtt(b), ts = [topic(), topic(), topic()];
    await r.put(ts[0], Uint8Array.of(1)); await r.put(ts[2], Uint8Array.of(3));
    const before = b.log.connects, got = await r.fetchMany(ts);
    assert.equal(b.log.connects - before, 1);
    assert.deepEqual(ts.map((t) => bytes(got.get(t))), [[[1]], [], [[3]]]);
});

test('solo caratteri che ogni broker accetta; piano grande: passa dal servizio che lo regge', async () => {
    const b = createFakeBroker(), r = mqtt(b), t = topic();
    await r.put(t, Uint8Array.of(1)); await r.fetchNew(t);
    for (const p of b.log.published) assert.match(p.topic, /^[A-Za-z0-9_\/-]+$/);
    const two = ['wss://broker.hivemq.com:8884/mqtt', 'wss://public:public@public.cloud.shiftr.io'];
    assert.equal(maxDocumentOf(two), 80 * 1024);
    assert.equal(maxDocumentOf([two[1]]), 50 * 1024);
    const small = createFakeBroker(), big = createFakeBroker(), t2 = topic();
    const both = createMultiRelay([{ host: 'piccolo', relay: createMqttRelay({ url: 'wss://x.example.org', WebSocketImpl: small.WebSocket, fallbackMs: 50, graceMs: 5, maxMessageBytes: 1000 }) }, { host: 'grande', relay: mqtt(big) }]);
    await both.put(t2, new Uint8Array(5000).fill(4));
    assert.equal((await both.fetchNew(t2))[0].data.length, 5000);
    assert.equal(small.retained.size, 0);
});

test('credenziali nell\'indirizzo: vanno nel CONNECT, non nell\'indirizzo del WebSocket', async () => {
    const b = createFakeBroker(), seen = [];
    class Spy extends b.WebSocket {
        constructor(url, proto) { super(url, proto); seen.push({ url }); }
        send(d) { if (d[0] === 0x10) seen.at(-1).connect = d.slice(); super.send(d); }
    }
    await createMqttRelay({ url: 'wss://utente:segreta@broker.example.org:9/mqtt', WebSocketImpl: Spy }).put(topic(), Uint8Array.of(1));
    assert.equal(seen[0].url, 'wss://broker.example.org:9/mqtt');
    const text = new TextDecoder().decode(seen[0].connect);
    assert.ok(text.includes('utente') && text.includes('segreta'));
    assert.equal(seen[0].connect[9], 0xC2);
});

test('indirizzi ammessi e rifiutati', () => {
    for (const ok of ['https://relay.example.org/x', 'wss://a.example.org:8884/mqtt', 'wss://a.example.org wss://u:p@b.example.org']) assert.ok(isRelayUrl(ok), ok);
    for (const no of ['', 'ws://a.example.org', 'http://a.example.org', 'https://u:p@a.example.org', 'https://a.example.org https://b.example.org', 'wss://a.example.org wss://a.example.org', 'wss://a.org wss://b.org wss://c.org wss://d.org', 'wss://a.org  wss://b.org', 'wss://a.example.org/?x=1', 'wss://' + 'a'.repeat(300)]) assert.ok(!isRelayUrl(no), no);
    assert.equal(hostOf('wss://u:p@broker.example.org:8884/mqtt'), 'broker.example.org');
});

test('i servizi di prova sono riconosciuti; la spiegazione per l\'AI non porta credenziali', async () => {
    for (const si of ['wss://broker.hivemq.com:8884/mqtt', 'wss://public:public@public.cloud.shiftr.io', 'wss://a.example.org wss://broker.hivemq.com/mqtt']) assert.ok(diProva(si), si);
    for (const no of ['', 'wss://mio.example.org', 'wss://mio.shiftr.io', 'https://nonbroker.hivemq.community']) assert.ok(!diProva(no), no);
    const out = buildExplainPrompt({ relayUrl: 'wss://utente:segreta@mio.example.org', online: true });
    assert.ok(!out.includes('segreta') && !out.includes('mio.example.org'));
    assert.ok(out.includes('indirizzo del professionista') && out.includes('12 cifre'));
    const t = createTransport({ url: 'https://relay.example.org', fetchImpl: async () => ({ ok: false, status: 500 }) });
    assert.deepEqual(await t.health(), [{ host: 'relay.example.org', ok: false }]);
});
