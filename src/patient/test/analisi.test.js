// I conti di Analisi: giorni, settimane, forza, schede, serie fatte. Si prova anche col cambio dell'ora (fuso di Roma).
process.env.TZ = 'Europe/Rome';
import test from 'node:test';
import assert from 'node:assert/strict';
import { sinceDate, weekly, giorniInPalestra, delGiorno, setsByMuscle, muscoliTop, fatica, carichi, schedeDi, fattoDi, serieFatte } from '../ui/muscles.js';

const il = (a, m, g, h = 12, min = 0) => new Date(a, m - 1, g, h, min).getTime();
const serie = (n, x = {}) => Array.from({ length: n }, () => ({ kg: 40, ...x }));

test('cambio dell’ora di marzo: nessun giorno sparisce e le settimane partono di lunedì', () => {
    const now = il(2026, 4, 1), hist = { Squat: [{ date: '2026-03-29', sets: serie(2) }] }, w = weekly(hist, 6, now);
    w.forEach((x) => assert.equal(new Date(x.from + 'T12:00').getDay(), 1, x.from));
    assert.deepEqual([w[4].from, w[4].to, w[4].sets, w[5].from], ['2026-03-23', '2026-03-29', 2, '2026-03-30']);
    const g = giorniInPalestra({ hist }, now);
    assert.equal(new Set(g.celle.map((c) => c.d)).size, 28);
    assert.equal(g.celle[0].d, '2026-03-09'); assert.equal(g.quanti, 1);
    assert.equal(sinceDate(7, il(2026, 3, 30, 0, 30)), '2026-03-24');
});

test('cambio dell’ora di ottobre: 28 giorni diversi', () => {
    const g = giorniInPalestra({ hist: {} }, il(2026, 10, 28));
    assert.equal(new Set(g.celle.map((c) => c.d)).size, 28);
    assert.deepEqual([g.celle[0].d, g.celle[27].d], ['2026-10-05', '2026-11-01']);
    assert.equal(sinceDate(7, il(2026, 10, 25, 23, 30)), '2026-10-19');
});

test('giorni in palestra: storico e sedute dello stesso giorno contano una volta', () => {
    const log = { hist: { Squat: [{ date: '2026-12-21', sets: serie(3) }], Plank: [{ date: '2026-12-21', sets: serie(2) }] }, sessions: { 't|0|0|2026-12-21': { sets: { 0: serie(3) } }, 't|0|1|2026-12-23': { sets: { 0: serie(1) } }, 't|0|2|2026-12-24': { sets: { 0: [] } } } };
    const g = giorniInPalestra(log, il(2026, 12, 25));
    assert.equal(g.quanti, 2); assert.equal(g.tutte, false);
    assert.deepEqual(delGiorno(log, '2026-12-21'), { serie: 5, esercizi: ['Squat', 'Plank'] });
    assert.deepEqual(delGiorno(log, '2026-12-23'), { serie: 1, esercizi: [] });
});

test('muscoli: i pari merito stanno insieme, i nomi sconosciuti non contano', () => {
    const now = il(2026, 12, 25), h = (n) => [{ date: '2026-12-24', sets: serie(n) }];
    assert.deepEqual(muscoliTop(setsByMuscle({ 'Calf in piedi': h(4), Plank: h(4), 'Boh': h(9) }, 7, now)).primi, ['calves', 'abs']);
    assert.deepEqual(muscoliTop({}).primi, []);
});

test('fatica: tre gruppi, e niente frase con poche serie', () => {
    const now = il(2026, 12, 25), h = (sets) => ({ A: [{ date: '2026-12-24', sets }] });
    assert.deepEqual(fatica(h([{ rpe: 6 }, { rpe: 7 }, { rpe: 8 }, { rpe: 8.5 }, { rpe: 9 }, {}]), 30, now), [2, 2, 1]);
    assert.equal(fatica(h([{ rpe: 6 }, { rpe: 7 }]), 30, now), null);
});

test('forza: conta gli esercizi in salita, il massimo resta quello della prima volta', () => {
    const v = (...x) => x.map(([date, kg]) => ({ date, sets: [{ kg }] }));
    const l = carichi({ Su: v(['2026-12-10', 45], ['2026-12-01', 40]), Fermo: v(['2026-12-01', 50], ['2026-12-20', 50]), Libero: v(['2026-12-20', 0]), Una: v(['2026-12-21', 30]) });
    assert.deepEqual(l.map((x) => [x.name, x.sale]), [['Su', true], ['Una', false], ['Fermo', false]]);
    assert.deepEqual(l[2].max, { date: '2026-12-01', kg: 50 });
});

const doc = (...giorni) => ({ body: { settimane: [{ giorni: giorni.map((n) => ({ titolo: 'G', esercizi: [{ serie: n + 'x8' }] })) }] } });
const oggi = new Date().toLocaleDateString('sv');
test('altre schede: iniziandone un’altra, la precedente si raggiunge sempre', () => {
    const libro = { forza: doc(1, 3), mobilita: doc(3), vuota: doc() }, docs = Object.keys(libro).map((docId) => ({ docId, kind: 'training' }));
    const chi = (sedute) => { const r = schedeDi(docs, (id) => libro[id], { hist: {}, sessions: Object.fromEntries(Object.entries(sedute).map(([k, n]) => [k, { sets: { 0: serie(n) } }])) }); return [r.attiva.meta.docId, ...r.altre.map((a) => a.meta.docId)]; };
    assert.deepEqual(chi({}), ['forza', 'mobilita']);
    assert.deepEqual(chi({ [`mobilita|0|0|${oggi}`]: 1 }), ['mobilita', 'forza']);
    assert.deepEqual(chi({ [`mobilita|0|0|${oggi}`]: 3 }), ['forza', 'mobilita']);
    assert.deepEqual(chi({ 'forza|0|0|2026-10-01': 1, 'forza|0|1|2026-10-02': 3, 'mobilita|0|0|2026-10-03': 3 }), ['mobilita', 'forza']);
});

test('tabella: «fatto il» solo se è finito davvero', () => {
    const day = { esercizi: [{ serie: '4x10' }, { serie: '3x8' }] }, log = (sets) => ({ sessions: { 't|0|0|2026-12-10': { sets } } });
    assert.equal(fattoDi(log({ 0: serie(2) }), 't', 0, 0, day).testo, '2 di 7 serie, il 10/12');
    assert.equal(fattoDi(log({ 0: serie(4), 1: serie(3) }), 't', 0, 0, day).testo, 'fatto il 10/12');
    assert.equal(fattoDi(log({}), 't', 0, 0, day), null);
});

test('tabella: serie uguali insieme, drop compresi, niente ripetizioni inventate', () => {
    assert.equal(serieFatte([{ kg: 70 }, { kg: 70 }, { kg: 65, reps: 8 }], '3x10'), '2 volte 70 kg × 10; 65 kg × 8');
    assert.equal(serieFatte([{ kg: 12, drop: [{ kg: 10, reps: 30 }, { kg: 7.5 }] }], '3x12'), '12 kg × 12, poi 10 kg × 30, poi 7,5 kg');
    assert.equal(serieFatte([{ kg: 20 }, { kg: 20 }], '3x8-10'), '2 volte 20 kg');
    assert.equal(serieFatte([{ kg: 0 }, { kg: 0 }, { kg: 0 }], '3xmax'), '3 serie');
    assert.equal(serieFatte([{ kg: 0, reps: 14 }], '3xmax'), '14 ripetizioni');
});
