import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { buildSummaryPdf } from '../ui/summaryPdf.js';
import { ymd } from '../ui/logic.js';

// i conti stanno accanto alle loro schermate (.jsx): si impacchettano al volo, senza React
const carica = async (file) => {
    const { outputFiles } = await build({ entryPoints: [fileURLToPath(new URL('../ui/' + file, import.meta.url))], bundle: true, write: false, outdir: '/', format: 'cjs', platform: 'node', jsx: 'automatic', external: ['react', 'react-dom', 'react/jsx-runtime'], loader: { '.css': 'empty' }, logLevel: 'silent' });
    const m = { exports: {} }; new Function('module', 'exports', 'require', outputFiles[0].text)(m, m.exports, createRequire(import.meta.url)); return m.exports;
};
const { ordinati, strani, strada, parole, giorno } = await carica('Andamento.jsx');
const g = (n) => ymd(new Date(2026, 5, 1 + n, 12).getTime()), serie = (...kg) => kg.map((k, i) => ({ date: g(i * 7), kg: k }));
const oggi = new Date(2026, 11, 25, 12).getTime();

test('Peso: in ordine, uno per data, senza valori rotti', () => {
    assert.deepEqual(ordinati([{ date: g(7), kg: 70 }, { date: g(0), kg: 71 }, { date: g(7), kg: 69 }, { date: 'boh', kg: 3 }, { date: g(1), kg: NaN }, null]).map((x) => x.kg), [71, 69]);
    assert.deepEqual(ordinati(undefined), []);
});

test('Peso: uno sbagliato si riconosce ovunque, un cambiamento vero no', () => {
    const chi = (...kg) => strani(serie(...kg)).map((x) => x.kg);
    assert.deepEqual(chi(85, 84.5, 8.5, 84, 83.8), [8.5]);
    assert.deepEqual(chi(8.5, 85, 84.6), [8.5]);
    assert.deepEqual(chi(85, 84.6, 850), [850]);
    assert.deepEqual(chi(85, 8.5), []);                    // con due non si può dire quale
    assert.deepEqual(chi(100, 99, 78, 77, 76), []);       // tornato dopo mesi
    assert.deepEqual(chi(72, 73.5, 71, 74), []);
});

test('Peso: la strada regge con zero, uno, due e 200 pesi', () => {
    assert.deepEqual(strada([]).punti, []);
    assert.deepEqual(strada(serie(70)).punti.map((p) => p.x), [-1]);
    const due = strada(serie(70, 70)).punti; assert.deepEqual(due.map((p) => p.x), [-1, 1]);
    const tanti = strada(Array.from({ length: 200 }, (_, i) => ({ date: g(i), kg: i === 150 ? 8.5 : 85 - i * .03 + Math.sin(i) }))), { punti, dubbi } = tanti;
    assert.equal(punti.length, 199); assert.deepEqual(dubbi.map((d) => d.kg), [8.5]);
    assert.ok(punti.every((p) => Math.abs(p.x) <= 1));
    assert.equal(punti[0].kg, 85);
});

test('Peso: parole calme, senza segni né giudizi', () => {
    assert.deepEqual(parole([], oggi), ['Si parte quando vuoi']);
    assert.deepEqual(parole(serie(70), oggi), ['Qui comincia la tua strada']);
    assert.deepEqual(parole(serie(74, 72.4), oggi), ['La tua strada da giugno', 'da 74 a 72,4 kg']);
    assert.deepEqual(parole(serie(72.4, 74), oggi), ['La tua strada da giugno', 'da 72,4 a 74 kg']);
    assert.equal(parole(serie(72.4, 72.8), oggi)[0], 'Stabile da giugno');
    assert.equal(parole(serie(72, 74), new Date(2026, 5, 20).getTime())[0], 'La tua strada di questo mese');
    assert.equal(parole(serie(72, 74), new Date(2027, 1, 1).getTime())[0], 'La tua strada da giugno 2026');
    assert.equal(giorno('2025-12-18', oggi), '18 dicembre 2025'); assert.equal(giorno('2026-12-18', oggi), '18 dicembre');
});

test('Controllo: le scorciatoie non cadono mai di sabato o domenica', async () => {
    const { addDays } = await carica('Tools.jsx');
    assert.equal(addDays(30, oggi), '2027-01-25');   // sarebbe domenica 24
    for (let i = 0; i < 14; i++) for (const n of [14, 30, 60, 90]) assert.ok(![0, 6].includes(new Date(addDays(n, oggi + i * 864e5) + 'T12:00:00').getDay()));
});

test('Riassunto: controllo passato «Da fissare», niente spesa, data di qui', () => {
    const pdf = (visit, adesso) => {
        const rt = { log: { get: () => ({ weights: [], hist: {}, sessions: {}, meals: {}, extras: {}, tools: { visit } }) }, docs: { list: () => [{ docId: 'd', kind: 'diet', title: 'Dieta' }], get: () => ({ body: { giorni: [{ pasti: [{ nome: 'Pranzo', voci: [{ n: 'Riso', g: 90, kcal: 320 }] }] }] } }) } };
        const Vera = Date; if (adesso) globalThis.Date = class extends Vera { constructor(...a) { super(...(a.length ? a : [adesso])); } static now() { return adesso; } };
        try { return Buffer.from(buildSummaryPdf(rt)).toString('latin1'); } finally { globalThis.Date = Vera; }
    };
    assert.match(pdf('2020-01-01'), /Da fissare/); assert.doesNotMatch(pdf('2020-01-01'), /Lista della spesa|LISTA DELLA SPESA|Riso/);
    assert.match(pdf('2999-03-02'), /02\/03\/2999/); assert.match(pdf(null), /Non impostato/);
    assert.match(pdf(null, new Date(2026, 11, 25, 0, 20).getTime()), /25\/12\/2026/);   // venti minuti dopo mezzanotte è già oggi
});
