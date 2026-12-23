// Prove delle unità del Report grafico:  node --test src/components/patient/diet/test/reportModel.test.js
// Nel database gli aminoacidi sono per 100 g di proteine e gli acidi grassi in % dei grassi: il report mostra grammi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildReport } from '../smartReport/reportModel.js';

const foodDB = JSON.parse(readFileSync(new URL('../data/foodDB.json', import.meta.url), 'utf8'));
const POLLO = 'Pollo, petto, crudo'; // proteine 23,3 · grassi 0,8
const OLIO = 'Olio di oliva extra vergine'; // grassi 99,9

const report = (metric, items, db = foodDB) =>
    buildReport({ config: { metric, scope: 'allDays' }, dietDays: [{ id: 1, meals: [{ items }] }], foodDB: db, patientTargets: {} });
const vicino = (valore, atteso) => assert.ok(Math.abs(valore - atteso) < 1e-6, `${valore} invece di ${atteso}`);

const CASI = [
    // leucina 8,39 × proteine 23,3 / 100 = 1,95487 g per 100 g → 200 g
    ['leu', POLLO, 200, 3.90974],
    // monoinsaturi 28,27 × grassi 0,8 / 100 → 200 g
    ['mufa', POLLO, 200, 0.45232],
    // oleico 76,13 × grassi 99,9 / 100 → 10 g
    ['oleic', OLIO, 10, 7.605387],
    // saturi: il totale manca, si sommano le catene 11,27 + 3,24 + 0,81 = 15,32 × 99,9 / 100 → 10 g
    ['sfa', OLIO, 10, 1.530468],
];

for (const [metrica, nome, grammi, atteso] of CASI) {
    test(`${metrica}: ${grammi} g di ${nome}`, () => vicino(report(metrica, [{ name: nome, weight: grammi }]).series[0].values[0], atteso));
}

// il farro ha 2,4 g di grassi ma nessun acido grasso nel database; la rapa non ha grassi
const SENZA_PROFILO = 'Farro perlato, crudo';

test('grassi senza profilo: dato mancante, non zero', () => {
    assert.equal(report('mufa', [{ name: SENZA_PROFILO, weight: 100 }]).empty, true);
});

test('profilo mancante in parte del piano: il valore resta e il report lo dice', () => {
    for (const metrica of ['sfa', 'mufa', 'pufa', 'oleic']) {
        const r = report(metrica, [{ name: OLIO, weight: 10 }, { name: SENZA_PROFILO, weight: 90 }]);
        assert.ok(r.series[0].values[0] > 0);
        assert.match(r.notes.join(' '), /10% del peso/);
    }
});

test('alimento senza grassi: zero vero, nessun avviso', () => {
    for (const metrica of ['mufa', 'epa']) {
        const r = report(metrica, [{ name: 'Rape, crude', weight: 100 }]);
        assert.deepEqual([r.empty, r.series[0].values[0], r.notes], [false, 0, []]);
    }
});

test('i pannelli convertono come le metriche singole', () => {
    const serie = report('amino_panel', [{ name: POLLO, weight: 200 }]).series;
    vicino(serie.find((s) => s.id === 'leu').values[0], 3.90974);
});

test('alimento con solo p: si usa quello', () => {
    const db = [{ name: 'mio', p: 20, leucine: 8 }];
    vicino(report('leu', [{ name: 'mio', weight: 100 }], db).series[0].values[0], 1.6);
});

test('senza proteine la quantità non si conosce: non è zero', () => {
    const db = [{ name: 'mio', leucine: 8 }];
    assert.equal(report('leu', [{ name: 'mio', weight: 100 }], db).empty, true);
});
