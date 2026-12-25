// Backup (D-27): il file si rilegge uguale, i numeri crescono sempre, quello più vecchio si riconosce, un file storto non entra.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nomeFile, leggiBackup, creaBackup } from '../backup.js';
import { createPatientVault, apriTelefono, startPatient } from '../runtime.js';
import { memoryKv } from '../../connect/persist/kv.js';
import { impacchetta } from '../../connect/offline/formato.js';
import { segnaSerie } from '../ui/logic.js';

const GIORNO = 86400000, id = 'c1.' + 'd'.repeat(22);
const telefono = async () => {
    const kv = memoryKv(), v = await createPatientVault(kv, { terms: true, sync: true });
    return { kv, rt: await startPatient({ master: v.master, kv, consent: v.consent }), riapri: async () => startPatient({ master: await apriTelefono(kv), kv }) };
};
const dieta = (rev, titolo) => ({ v: 1, t: 'doc.put', ref: 'r'.repeat(22), docId: id, kind: 'diet', rev, parentRev: null, title: titolo, at: rev, body: { giorni: [{ titolo: 'Lunedì', pasti: [{ nome: 'Pranzo', voci: [{ n: 'Riso', g: 80, kcal: 100 }] }] }] } });
const riempi = (rt) => rt.log.update((l) => {
    l.weights.push({ date: '2026-12-01', kg: 70.4, at: 1 });
    l.meals[`${id}|0|0|2026-12-02`] = { items: [90], list: [{ n: 'Farro', g: 90, b: 80, kcal: 100, p: 80, mm: { p: 1, c: 2, f: 3 } }], kcal: 113, at: 5 };
    l.extras['2026-12-03'] = [{ n: 'Gelato', g: 100, kcal: 200, at: 6 }];
    segnaSerie(l, { key: 't|0|0|2026-12-04', ex: 0, nome: 'Panca piana', date: '2026-12-04' }, { kg: 60, reps: 8 }, 600);
    l.tools.notes.push({ t: 'Mal di schiena', at: 7 }); l.tools.visit = '2027-01-10';
});
const copia = (x) => JSON.parse(JSON.stringify(x));

test('nome del file: numero, nome e data', () => {
    const at = new Date(2026, 11, 25, 10).getTime();
    assert.equal(nomeFile(1, 'Nicola', at), '1)URBIOS_Nicola_backup_25-12-2026.json');
    assert.equal(nomeFile(12, ' Zoë / D’Amico ', at), '12)URBIOS_Zoë-D-Amico_backup_25-12-2026.json');
    assert.equal(nomeFile(2, '', at), '2)URBIOS_backup_25-12-2026.json');
});

test('telefono nuovo: torna tutto, resta dopo la riapertura, e la numerazione continua', async () => {
    const uno = await telefono(); await uno.rt.importa(await impacchetta([dieta(10, 'Dieta')])); await riempi(uno.rt);
    const b = uno.rt.backup.prepara('Nicola'); assert.equal(b.n, 1);
    assert.equal(uno.rt.backup.ultimo(), null);   // annullato: il numero non è preso
    await uno.rt.backup.fatto(b); assert.equal(uno.rt.backup.prepara('').n, 2);

    const due = await telefono(), letto = leggiBackup(b.testo);
    assert.deepEqual(due.rt.backup.confronta(letto), { vecchio: false, pieno: false, ultimo: null });
    await due.rt.backup.carica(letto); await due.rt.stop();
    const dopo = await due.riapri();
    assert.deepEqual(copia(dopo.log.get()), copia(uno.rt.log.get()));
    assert.equal(dopo.docs.list()[0].title, 'Dieta');
    assert.equal(dopo.backup.prepara('').n, 2);
    assert.equal(dopo.scambio.stato().studio, null);
});

test('un backup più vecchio si riconosce, non riporta indietro i numeri né i piani', async () => {
    const { rt } = await telefono(); await rt.importa(await impacchetta([dieta(10, 'Vecchia')])); await riempi(rt);
    const uno = rt.backup.prepara('', 1000 * GIORNO); await rt.backup.fatto(uno);
    await rt.importa(await impacchetta([dieta(20, 'Nuova')]));
    await rt.log.update((l) => { l.weights.push({ date: '2026-12-20', kg: 69, at: 2 }); });
    const due = rt.backup.prepara('', 1001 * GIORNO); await rt.backup.fatto(due);
    assert.equal(rt.backup.confronta(leggiBackup(due.testo)).vecchio, false);
    const c = rt.backup.confronta(leggiBackup(uno.testo)); assert.deepEqual([c.vecchio, c.pieno, c.ultimo.n], [true, true, 2]);
    await rt.backup.carica(leggiBackup(uno.testo));
    assert.equal(rt.log.get().weights.length, 1); assert.equal(rt.docs.list()[0].title, 'Nuova'); assert.equal(rt.backup.prepara('').n, 3);
});

test('il file non porta chiavi', async () => {
    const { rt } = await telefono(); await riempi(rt);
    const x = JSON.parse(rt.backup.prepara('Nicola').testo);
    assert.deepEqual(Object.keys(x).sort(), ['at', 'docs', 'limite', 'log', 'n', 'nome', 'tipo', 'v']);
    assert.deepEqual(Object.keys(x.log).sort(), ['extras', 'hist', 'last', 'meals', 'sessions', 'tools', 'weights']);
});

test('file sbagliati, tagliati o scritti apposta', async () => {
    const { rt } = await telefono(); await riempi(rt);
    const { testo } = rt.backup.prepara('Nicola'), x = JSON.parse(testo), con = (y) => leggiBackup(JSON.stringify({ ...x, ...y }));
    for (const t of ['', 'ciao', '[]', 'null', '{"a":1}']) assert.throws(() => leggiBackup(t), /NON_BACKUP/);
    assert.throws(() => leggiBackup(testo.slice(0, -40)), /ROVINATO/);
    assert.throws(() => con({ v: 2 }), /PIU_NUOVO/);
    for (const y of [{ n: 0 }, { n: '3' }, { at: null }, { log: [] }, { docs: null }]) assert.throws(() => con(y), /ROVINATO/);
    const s = con({ docs: [{ docId: id, kind: 'diet', rev: 1, title: 'x', at: 1, body: { giorni: 'no' } }], log: { ...x.log, weights: [{ date: 'ieri', kg: 70 }, { date: '2026-12-01', kg: 'tanto' }, { date: '2026-12-02', kg: 71 }],
        sessions: { 't|0|0|2026-12-04': { sets: { 0: [{ kg: { a: 1 } }] } }, 't|0|0|2026-12-05': { sets: { 0: [{ kg: 50 }] } }, boh: { sets: {} } }, hist: { Panca: 'x' }, tools: { notes: 'x', shop: { a: true } } } });
    assert.deepEqual(s.docs, []); assert.deepEqual(s.log.weights, [{ date: '2026-12-02', kg: 71 }]);
    assert.deepEqual(Object.keys(s.log.sessions), ['t|0|0|2026-12-05']); assert.deepEqual(Object.keys(s.log.hist), []); assert.deepEqual(s.log.tools, { shop: { a: true } });
    leggiBackup(testo.replace('"tools":{', '"tools":{"__proto__":{"rotto":true},')); assert.equal({}.rotto, undefined);
});

test('il promemoria: dopo 14 giorni, un giorno su tre, solo se c’è qualcosa di nuovo', () => {
    const log = { sessions: {}, meals: {}, extras: {}, weights: [], tools: {} }, b = creaBackup({ log: () => log, aggiorna: () => {}, documenti: () => [] }), t0 = Date.parse('2026-12-01');
    const quando = (da, n) => Array.from({ length: n }, (_, i) => i).filter((i) => b.daFare(da + i * GIORNO));
    assert.deepEqual(quando(t0, 40), []);
    log.weights.push({ date: '2026-12-01', kg: 70 });
    assert.deepEqual(quando(t0, 22), [14, 17, 20]);
    log.tools.backup = [{ n: 1, at: t0 + 14 * GIORNO }];
    assert.deepEqual(quando(t0 + 14 * GIORNO, 30), []);
    log.weights.push({ date: '2026-12-20', kg: 70 });
    assert.deepEqual(quando(t0 + 14 * GIORNO, 18), [14, 17]);
});
