// Il pairing contro chi ascolta o scrive sul servizio di scambio, e contro chi ha fotografato il QR.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startDoctorPairing, startPatientPairing } from '../flow.js';
import { decodeOffer } from '../qrPayload.js';
import { sameCode } from '../transcript.js';
import { loadConfig } from '../../config/load.js';
import { generateDeviceIdentity } from '../../identity/deviceKeys.js';
import { createMemoryRelay } from '../../transport/memoryRelay.js';
import { createRelayClient } from '../../transport/relayClient.js';
import { pairingTopic } from '../../transport/topics.js';
import { b64u, utf8 } from '../../crypto/bytes.js';

const cfg = loadConfig({ mode: 'online', relayUrl: 'https://relay.example.org' });
const world = async () => {
    const store = createMemoryRelay(), relay = createRelayClient({ baseUrl: cfg.relayUrl, fetchImpl: store.fetch });
    const doc = await startDoctorPairing({ relay, doctor: generateDeviceIdentity(), cfg });
    const patient = () => startPatientPairing({ relay, qr: doc.qr, identity: generateDeviceIdentity() });
    const offer = decodeOffer(doc.qr, Date.now());
    const topics = ['d2p', 'p2d'].map((d) => pairingTopic(b64u.dec(offer.ps), offer.pid, d));
    return { store, relay, doc, patient, topics };
};

test('il servizio di scambio non legge nulla del pairing', async () => {
    const w = await world(), pat = await w.patient();
    await pat.poll(); await w.doc.poll(); await pat.confirmSas(true);
    const all = [...w.store.boxes.values()].flat().map((i) => new TextDecoder().decode(i.data)).join('\n');
    assert.ok(w.store.size() >= 3);
    for (const word of ['record', 'response', 'confirm', 'kemPk', 'deviceId', 'd1.']) assert.ok(!all.includes(word), word);
});

test('chi vede gli argomenti ma non il QR non può far fallire il collegamento', async () => {
    const w = await world(), pat = await w.patient();
    const junk = ['{"t":"confirm","token":"AAAA"}', '{"t":"response","pid":"x"}', '{"t":"record","record":{}}', 'spazzatura'];
    for (let i = 0; i < 5; i++) for (const t of w.topics) for (const j of junk) await w.relay.put(t, utf8(j));
    await pat.poll(); await w.doc.poll();
    assert.equal(w.doc.state, 'confirm-sas');
    await pat.confirmSas(true);
    assert.equal(await w.doc.checkCode(pat.sas), true);
    await w.doc.poll(); await pat.poll();
    assert.equal(w.doc.state, 'done'); assert.equal(pat.state, 'done');
});

test('il codice va scritto giusto: un errore si corregge, tre annullano', async () => {
    const w = await world(), pat = await w.patient();
    await pat.poll(); await w.doc.poll();
    const wrong = pat.sas.startsWith('0') ? '1111-1111-1111' : '0000-0000-0000';
    assert.equal(await w.doc.checkCode(wrong), false);
    assert.equal(w.doc.state, 'confirm-sas');
    assert.equal(await w.doc.checkCode(pat.sas.replaceAll('-', ' ')), true);

    const x = await world(), p2 = await x.patient();
    await p2.poll(); await x.doc.poll();
    for (let i = 0; i < 3; i++) assert.equal(await x.doc.checkCode('123'), false);
    assert.equal(x.doc.state, 'failed'); assert.equal(x.doc.error, 'codice non coincide');
    assert.equal(await x.doc.checkCode(p2.sas), false);
});

test('chi ha fotografato il QR e risponde per primo non passa: il codice del paziente vero non coincide', async () => {
    const w = await world();
    const thief = await w.patient();
    await thief.poll(); await w.doc.poll();                     // il medico riceve la risposta dell'intruso
    const real = await w.patient();
    await real.poll();                                          // il telefono del paziente vero mostra il SUO codice
    assert.notEqual(thief.sas, real.sas);
    assert.equal(await w.doc.checkCode(real.sas), false);
});

test('confronto del codice: solo 12 cifre uguali', () => {
    assert.ok(sameCode('1234-5678-9012', '123456789012'));
    for (const no of ['', '1234-5678-901', '1234-5678-90123', '1234-5678-9013', 'abcd-efgh-ijkl', null, undefined]) assert.ok(!sameCode('1234-5678-9012', no), String(no));
});
