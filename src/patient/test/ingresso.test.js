import test from 'node:test';
import assert from 'node:assert/strict';
import { browser, leggiPasso, segnaPasso } from '../ui/ingresso.js';

const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9';

test('browser: Safari e Chrome veri non sono finestre interne', () => {
    assert.deepEqual(browser(IOS + 'Version/18.5 Mobile/15E148 Safari/604.1'), { iphone: true, interno: false });
    assert.deepEqual(browser(ANDROID + ') AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'), { iphone: false, interno: false });
});
test('browser: Instagram, Facebook, altri browser su iPhone e finestre interne di Android', () => {
    assert.equal(browser(IOS + 'Mobile/15E148 Instagram 380.0.0.29').interno, true);
    assert.equal(browser(IOS + 'Mobile/15E148 [FBAN/FBIOS;FBAV/500.0]').interno, true);
    assert.equal(browser(IOS + 'Mobile/15E148').interno, true);
    assert.equal(browser(IOS + 'CriOS/143.0 Mobile/15E148 Safari/604.1').interno, true);
    assert.equal(browser(ANDROID + '; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0 Mobile Safari/537.36').interno, true);
});
test('passo: si ricorda, si cancella, e senza archivio non si rompe', () => {
    assert.equal(leggiPasso(), '');   // in Node localStorage può non esserci
    const m = new Map();
    const prima = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) } });
    segnaPasso('giochi'); assert.equal(leggiPasso(), 'giochi');
    segnaPasso(''); assert.equal(leggiPasso(), ''); assert.equal(m.size, 0);
    if (prima) Object.defineProperty(globalThis, 'localStorage', prima); else delete globalThis.localStorage;
});
