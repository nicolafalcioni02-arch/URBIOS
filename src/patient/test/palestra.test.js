import test from 'node:test';
import assert from 'node:assert/strict';
import { prossimoAllenamento } from '../ui/logic.js';

// due schede, la più nuova per prima; ogni giorno ha una serie sola (tre per «C», che si può lasciare a metà)
const doc = (...giorni) => ({ body: { settimane: [{ giorni: giorni.map((serie) => ({ titolo: 'Giorno', esercizi: [{ serie: serie + 'x8' }] })) }] } });
const schede = { nuova: doc(1, 1), vecchia: doc(1, 3) }, docs = Object.keys(schede).map((docId) => ({ docId, kind: 'training' }));
const chi = (sedute) => {
    const sessions = Object.fromEntries(Object.entries(sedute).map(([k, n]) => [k, { sets: { 0: Array(n).fill({}) } }]));
    const p = prossimoAllenamento(docs, (id) => schede[id], { sessions }); return [p.meta.docId, p.di, p.st.state].join(' ');
};
const oggi = new Date().toLocaleDateString('sv');

test('Palestra: la scheda in corso è la più nuova, o quella iniziata', () => {
    assert.equal(chi({}), 'nuova 0 todo');
    assert.equal(chi({ 'nuova|0|0|2026-12-01': 1 }), 'nuova 1 todo');
    assert.equal(chi({ [`vecchia|0|1|${oggi}`]: 1 }), 'vecchia 1 part');
});

test('Palestra: finite tutte, resta quella fatta per ultima', () => {
    const v = { 'vecchia|0|0|2026-10-01': 1, 'vecchia|0|1|2026-10-02': 3 };
    assert.equal(chi({ ...v, 'nuova|0|0|2026-12-01': 1, 'nuova|0|1|2026-12-03': 1 }), 'nuova 1 done');
    assert.equal(chi({ ...v, 'nuova|0|0|2026-09-01': 1, 'nuova|0|1|2026-09-03': 1 }), 'vecchia 1 done');
});
