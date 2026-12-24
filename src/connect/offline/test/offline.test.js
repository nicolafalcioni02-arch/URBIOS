import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { impacchetta, apri, pezziQr, ePezzo, creaRaccolta, inTesto, daTesto, PEZZO } from '../formato.js';
import { microTesto } from '../../documents/micro.js';
import tabella from '../../../patient/data/micro.js';

const msg = (extra = {}) => ({ v: 1, t: 'doc.put', ref: 'r'.repeat(22), docId: 'c1.' + 'd'.repeat(22), kind: 'diet', rev: 5, parentRev: null, title: 'Piano alimentare', body: { giorni: [{ titolo: 'Lunedì', pasti: [] }] }, at: 5, ...extra });

test('andata e ritorno: QR in qualsiasi ordine e messaggio incollato', async () => {
    const lista = [msg({ body: { giorni: [], note: Array.from({ length: 300 }, () => randomBytes(24).toString('base64')) } })];
    const bytes = await impacchetta(lista);
    const pezzi = pezziQr(bytes);
    assert.ok(pezzi.length > 3 && pezzi.every((p) => ePezzo(p) && p.length <= PEZZO + 8));
    const r = creaRaccolta();
    let esito;
    for (const p of [...pezzi].reverse()) { esito = r.aggiungi(p); r.aggiungi(p); }   // doppio passaggio: non conta due volte
    assert.deepEqual(await apri(esito.bytes), lista);
    const incollato = `Ciao! Ecco il piano.\n\n${inTesto(bytes)}\n`;
    assert.deepEqual(await apri(daTesto(incollato)), lista);
    assert.equal(daTesto('ciao'), null);
});

test('un altro foglio ricomincia la raccolta, senza mescolare', () => {
    const a = pezziQr(randomBytes(2 * PEZZO + 200)), b = pezziQr(randomBytes(2 * PEZZO + 200));
    const r = creaRaccolta();
    r.aggiungi(a[0]); r.aggiungi(a[1]);
    assert.equal(r.aggiungi(b[2]).presi, 1);
});

test('entra solo un piano: ritiri, scollegamenti e dati rovinati sono rifiutati', async () => {
    for (const cattivo of [[{ v: 1, t: 'peer.unlink', ref: 'r'.repeat(22) }], [{ v: 1, t: 'doc.withdraw', ref: 'r'.repeat(22), docId: 'c1.' + 'd'.repeat(22), rev: 5 }], [], [msg({ kind: 'altro' })]])
        await assert.rejects(async () => apri(await impacchetta(cattivo)));
    await assert.rejects(() => apri(randomBytes(400)), /PIANO_NON_VALIDO/);
});

test('la tabella delle vitamine del telefono è quella del database di serie', () => {
    const db = JSON.parse(readFileSync(new URL('../../../components/patient/diet/data/foodDB.json', import.meta.url)));
    assert.deepEqual(tabella, db.map((f) => [f.name, microTesto(f)]).filter((x) => x[1]));
});

test('un piano scritto male non entra', async () => {
    for (const body of [null, { giorni: 5 }, { giorni: [null] }, { giorni: [{ pasti: [{ voci: [{ n: {} }] }] }] }, { giorni: [{ pasti: {} }] }])
        await assert.rejects(async () => apri(await impacchetta([msg({ body })])));
    await assert.rejects(async () => apri(await impacchetta([msg({ kind: 'training', body: { settimane: [null] } })])));
});
