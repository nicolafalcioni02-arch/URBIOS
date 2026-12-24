import test from 'node:test';
import assert from 'node:assert/strict';
import { seal, open } from '../aead.js';
import { pad, unpad } from '../padding.js';
import { hkdfSha256 } from '../kdf.js';
import { equal, utf8 } from '../bytes.js';
import * as kem from '../kem.js';
import { daPassphrase } from '../pwkdf.js';
import { randomBytes } from '../random.js';

test('AES-GCM: andata e ritorno; AAD, chiave o byte diversi ⇒ rifiuto', async () => {
    const k = randomBytes(32), aad = utf8('a'), box = await seal(k, utf8('ciao'), aad);
    assert.equal(new TextDecoder().decode(await open(k, box, aad)), 'ciao');
    await assert.rejects(open(k, box, utf8('b')));
    await assert.rejects(open(randomBytes(32), box, aad));
    box[20] ^= 1; await assert.rejects(open(k, box, aad));
});

test('padding: lunghezza a blocchi e ritorno', () => {
    const p = pad(utf8('x'.repeat(300)), 256);
    assert.equal(p.length, 512);
    assert.equal(unpad(p, 256).length, 300);
    assert.throws(() => unpad(p.subarray(0, 100), 256));
});

test('HKDF: scopo obbligatorio e separazione fra scopi', () => {
    const k = randomBytes(32);
    assert.throws(() => hkdfSha256(k, {}));
    assert.ok(!equal(hkdfSha256(k, { purpose: 'a' }), hkdfSha256(k, { purpose: 'b' })));
});

test('X-Wing: stesso segreto ai due capi; dal seme sempre la stessa coppia', () => {
    const seme = randomBytes(32), a = kem.generateKeys(seme), b = kem.generateKeys(seme);
    assert.ok(equal(a.publicKey, b.publicKey));
    const { cipherText, sharedSecret } = kem.encapsulate(a.publicKey);
    assert.ok(equal(kem.decapsulate(cipherText, b.secretKey), sharedSecret));
    assert.ok(!equal(kem.decapsulate(cipherText, kem.generateKeys().secretKey), sharedSecret));
});

test('PBKDF2 da passphrase: ripetibile, legata al sale', async () => {
    const sale = randomBytes(16);
    assert.ok(equal(await daPassphrase('frase lunga di prova', sale, 1000), await daPassphrase('frase lunga di prova', sale, 1000)));
    assert.ok(!equal(await daPassphrase('frase lunga di prova', sale, 1000), await daPassphrase('frase lunga di prova', randomBytes(16), 1000)));
    await assert.rejects(daPassphrase('x', new Uint8Array(4)));
});
