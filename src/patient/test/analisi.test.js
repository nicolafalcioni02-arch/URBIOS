// I conti di Analisi: giorni, settimane, forza, schede, serie fatte. Si prova anche col cambio dell'ora (fuso di Roma).
process.env.TZ = 'Europe/Rome';
import test from 'node:test';
import assert from 'node:assert/strict';
import { sinceDate, weekly, giorniInPalestra, delGiorno, giornata, setsByMuscle, muscoliTop, fatica, carichi, ripetizioni, aTempo, schedeDi, fattoDi, serieFatte } from '../ui/muscles.js';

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
    assert.equal(g.quanti, 2); assert.equal(g.tutte, false); assert.equal(g.prima, false);
    const p = giorniInPalestra({ hist: { Squat: [{ date: '2026-11-29', sets: serie(3) }, { date: '2026-11-01', sets: serie(3) }] } }, il(2026, 12, 25), 1);   // la pagina prima finisce il giorno prima di questa
    assert.deepEqual([p.celle[0].d, p.celle[27].d, p.quanti, p.prima], ['2026-11-02', '2026-11-29', 1, true]); assert.ok(p.celle.every((c) => !c.oggi && !c.dopo));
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
test('kg della settimana: peso per ripetizioni, scalate comprese, niente esercizi a tempo', () => {
    const now = il(2026, 12, 25), g = (sets) => [{ date: '2026-12-24', sets }];
    const hist = { Squat: g([{ kg: 100, reps: 5, drop: [{ kg: 60, reps: 10 }] }, { kg: 100 }]), Piegamenti: g([{ kg: 0, reps: 20 }]), Camminata: g([{ kg: 20, reps: 40 }]) };
    const docs = [{ docId: 'a', kind: 'training' }, { docId: 'x', kind: 'diet' }], getDoc = (id) => (id === 'a' ? { body: { settimane: [{ giorni: [{ esercizi: [{ nome: 'Camminata', serie: '3 x 40s' }, { nome: 'Squat', serie: '3 x 5' }] }] }] } } : null);
    const tempo = aTempo(docs, getDoc); assert.deepEqual([...tempo], ['Camminata']);
    assert.deepEqual([weekly(hist, 6, now, tempo)[5].kg, weekly(hist, 6, now, tempo)[5].sets, weekly(hist, 6, now, tempo)[4].kg], [1100, 4, 0]);
    assert.deepEqual(ripetizioni(hist, tempo).map((x) => x.name).sort(), ['Piegamenti', 'Squat']);
});

test('ripetizioni: si confrontano solo con lo stesso peso', () => {
    const v = (...l) => l.map(([date, kg, ...reps]) => ({ date, sets: reps.map((r) => ({ kg, reps: r })) }));
    const l = ripetizioni({ Su: v(['2026-12-08', 40, 10, 11], ['2026-12-01', 40, 8, 9], ['2026-12-15', 45, 6]), Fermo: v(['2026-12-01', 50, 5], ['2026-12-20', 50, 5]), Libero: v(['2026-12-02', 0, 12]), Muto: [{ date: '2026-12-02', sets: [{ kg: 40 }] }] });
    assert.deepEqual(l.map((x) => [x.name, x.kg, x.pts.map((p) => p.reps), x.sale]), [['Su', 40, [9, 11], true], ['Fermo', 50, [5, 5], false], ['Libero', 0, [12], false]]);
    assert.deepEqual(ripetizioni({}), []);
});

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

test('un giorno aperto: nomi di allora, ripetizioni dalla scheda solo se è lo stesso esercizio, niente si perde', () => {
    const doc = { body: { settimane: [{ giorni: [{ titolo: 'Gambe', esercizi: [{ nome: 'Squat', serie: '3x10' }, { nome: 'Pressa', serie: '3x12' }] }] }] } }, g = '2026-12-21';
    const log = { sessions: { [`t|0|0|${g}`]: { secs: 2880, nomi: { giorno: 'Gambe', es: { 1: 'Affondi' } }, sets: { 0: [{ kg: 70, rpe: 7 }, { kg: 70, rpe: 9 }], 1: [{ kg: 20 }] } }, 't|0|0|2026-12-22': { sets: { 0: serie(1) } } },
        hist: { Squat: [{ date: g, sets: serie(2) }], Affondi: [{ date: g, sets: serie(1) }], Plank: [{ date: g, sets: [{ kg: 0, reps: 12 }] }] } };
    const [a, b, c] = giornata(log, g, (id) => (id === 't' ? doc : null));
    assert.deepEqual([a.titolo, a.serie, a.min], ['Gambe', 3, 48]);
    assert.deepEqual(a.esercizi, [{ n: 2, nome: 'Squat', testo: '2 volte 70 kg × 10', fatica: 'da 7 a 9' }, { n: 1, nome: 'Affondi', testo: '20 kg', fatica: '' }]);
    assert.deepEqual(b.esercizi.map((x) => [x.nome, x.testo]), [['Plank', '12 ripetizioni']]); assert.equal(c, undefined);
    assert.deepEqual(giornata(log, '2026-12-20', () => null), []);
    assert.equal(giornata(log, '2026-12-22', () => null)[0].esercizi[0].nome, 'Esercizio');
});
