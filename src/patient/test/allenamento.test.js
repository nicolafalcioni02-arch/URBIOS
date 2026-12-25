// L'allenamento dal vivo, la parte che si può provare senza schermo: pesi, serie, recuperi, conti e scrittura nel diario.
import test from 'node:test';
import assert from 'node:assert/strict';
import { trainingToDocument } from '../../connect/documents/trainingDoc.js';
import { summarizeSets } from '../../components/patient/training/logic/trainingModel.js';
import { durataFatta, parseSets, parseRest, leggiReps, leggiCarico, pesoDaCui, avanti, frontiera, mancanti, dayStatus, sessionKey, segnaSerie, cambiaSerie, togliSerie, togliSeduta, workoutSummary, ymd } from '../ui/logic.js';

const oggi = ymd(), key = sessionKey('t', 0, 0, oggi), diario = () => ({ sessions: {}, hist: {}, last: {}, tools: {} });
const giorno = (...es) => ({ esercizi: es.map(([nome, serie]) => ({ nome, serie })) });
const lista = (...es) => es.map(([name, n, extra]) => ({ name, n, reps: '10', ...extra }));

test('A2: il numero del professionista vince sempre, anche in scarico', () => {
    const hist = { Squat: [{ date: '2026-01-01', sets: [{ kg: 70, rpe: 7 }, { kg: 100, rpe: 7 }] }] };
    assert.equal(pesoDaCui({ hist, nome: 'Squat', carico: '70' }).kg, 70);
    assert.equal(pesoDaCui({ hist, nome: 'Squat', carico: '49', scarico: true }).kg, 49);
    // senza numero: la stessa serie dell'ultima volta, mai di più; in scarico nessuna proposta
    assert.equal(pesoDaCui({ hist, nome: 'Squat', carico: '', serie: 0 }).kg, 70);
    assert.equal(pesoDaCui({ hist, nome: 'Squat', carico: '', serie: 1 }).kg, 100);
    assert.equal(pesoDaCui({ hist, nome: 'Squat', carico: '', scarico: true }).kg, null);
    // una serie per volta: «40 / 50 / 60»
    assert.deepEqual([0, 1, 2].map((serie) => pesoDaCui({ hist, nome: 'Squat', carico: '40 / 50 / 60', serie, fatte: [{ kg: 45 }] }).kg), [40, 50, 60]);
});

test('B12: riprendendo si riparte dal peso usato oggi', () => {
    assert.equal(pesoDaCui({ hist: {}, nome: 'Squat', carico: '70', serie: 2, fatte: [{ kg: 75 }, { kg: 65 }] }).kg, 65);
});

test('B3: il testo del professionista resta scritto', () => {
    assert.deepEqual(leggiCarico('bilanciere vuoto'), { kg: null, testo: 'Bilanciere vuoto' });
    assert.deepEqual(leggiCarico('', '75'), { kg: null, testo: '75% del massimo' });
    assert.deepEqual(leggiCarico('20 kg per mano'), { kg: 20, testo: 'per mano' });
    assert.equal(leggiCarico('0').testo, 'Corpo libero');
    assert.deepEqual(pesoDaCui({ hist: {}, nome: 'Piegamenti', carico: '' }), { kg: null, testo: 'Corpo libero' });
    assert.deepEqual(pesoDaCui({ hist: {}, nome: 'Panca piana', carico: '' }), { kg: null, testo: '' });
});

test('B2: «max» e «8-10» chiedono quante se ne sono fatte, un numero solo no', () => {
    assert.deepEqual(['max', '8-10', '8', '12 per gamba'].map((x) => leggiReps(x).chiedi), [true, true, false, false]);
    assert.equal(leggiReps('8-10').n, 8);
    assert.deepEqual(leggiReps('12 per gamba'), { n: 12, dopo: 'per gamba', tempo: false, chiedi: false });
    assert.deepEqual(['40s', '20 min', '1:30', "1'30"].map((x) => [leggiReps(x).tempo, leggiReps(x).n]), [[true, 40], [true, 1200], [true, 90], [true, 90]]);
});

test('A4: si va alla prima serie che manca davvero, e un salto non si perde', () => {
    const l = lista(['a', 2], ['b', 2], ['c', 2]), fatte = [2, 1, 2];
    assert.deepEqual(avanti(l, (i) => fatte[i], 1, 0), { ex: 1, set: 1, riposo: true });
    fatte[1] = 2; fatte[0] = 1;
    assert.equal(avanti(l, (i) => fatte[i], 1, 1), null);            // il terzo è già finito: non torna
    assert.deepEqual(mancanti(l, (i) => fatte[i]), [{ ex: 0, serie: 1 }]);   // A3: quindi non è «completato»
    assert.deepEqual(frontiera(l, (i) => fatte[i]), { ex: 0, set: 1 });
    // un esercizio rimandato si salta finché c'è altro
    assert.deepEqual(avanti(l, () => 0, 0, 1, [1]), { ex: 0, set: 0, riposo: true });
    assert.deepEqual(avanti(l, (i) => [2, 0, 0][i], 0, 1, [1]), { ex: 2, set: 0, riposo: true });
});

test('A4: superserie, una serie a testa e riposo a fine giro', () => {
    const l = lista(['a', 2, { ss: 'A' }], ['b', 2, { ss: 'A' }]), fatte = [1, 0];
    assert.deepEqual(avanti(l, (i) => fatte[i], 0, 0), { ex: 1, set: 0, riposo: false });
    fatte[1] = 1; assert.deepEqual(avanti(l, (i) => fatte[i], 1, 0), { ex: 0, set: 1, riposo: true });
});

test('A3, A4: «fatto» solo con tutte le serie; una in più non ne copre una che manca', () => {
    const g = giorno(['a', '4x10'], ['b', '3x10']), log = diario();
    log.sessions[key] = { v: 2, sets: { 0: Array(5).fill({ kg: 1 }), 1: Array(2).fill({ kg: 1 }) } };
    assert.deepEqual([dayStatus(log, 't', 0, 0, g).state, dayStatus(log, 't', 0, 0, g).done], ['part', 6]);
    log.sessions[key].sets[1].push({ kg: 1 });
    assert.equal(dayStatus(log, 't', 0, 0, g).state, 'done');
});

test('Le sedute già salvate contano come prima', () => {
    const log = diario(); log.sessions['t|0|0|2026-01-05'] = { sets: { 0: Array(12).fill({ kg: 20 }) }, started: 1 };
    // «15 × 3» prima si fermava a 12 serie: quella seduta era finita, e lo resta
    assert.deepEqual([dayStatus(log, 't', 0, 0, giorno(['a', '15 × 3'])).state, dayStatus(log, 't', 0, 0, giorno(['a', '15 × 3'])).date], ['done', '2026-01-05']);
    // serie senza ora: si correggono e si tolgono anche dallo storico
    const l = diario(); l.sessions[key] = { sets: { 0: [{ kg: 50 }, { kg: 60 }] } }; l.hist.a = [{ date: oggi, sets: [{ kg: 50 }, { kg: 60 }] }];
    cambiaSerie(l, { key, ex: 0, nome: 'a' }, 1, (x) => { x.kg = 65; });
    assert.deepEqual([l.sessions[key].sets[0][1].kg, l.hist.a[0].sets[1].kg], [65, 65]);
    togliSerie(l, { key, ex: 0, nome: 'a' }, 0);
    assert.deepEqual([l.sessions[key].sets[0].length, l.hist.a[0].sets.map((x) => x.kg)], [1, [65]]);
});

test('A6: togliere una serie la toglie dai due posti, anche con lo stesso esercizio due volte', () => {
    const log = diario(), q = (ex) => ({ key, ex, nome: 'Curl' });
    segnaSerie(log, q(0), { kg: 10 }, 5); segnaSerie(log, q(2), { kg: 12 }, 9); segnaSerie(log, q(0), { kg: 11 }, 12);
    cambiaSerie(log, q(0), 1, (x) => { x.rpe = 8; });
    assert.deepEqual(log.hist.Curl[0].sets.map((x) => [x.kg, x.rpe]), [[10, undefined], [12, undefined], [11, 8]]);
    togliSerie(log, q(2), 0);
    assert.deepEqual(log.hist.Curl[0].sets.map((x) => x.kg), [10, 11]);
    togliSerie(log, q(0), 1); togliSerie(log, q(0), 0);
    assert.deepEqual([log.sessions, log.hist], [{}, {}]);   // tolte tutte: la seduta non c'è mai stata
});

test('A1: rifare toglie la seduta vecchia con le sue serie, non quelle degli altri giorni', () => {
    const log = diario(); log.hist.a = [{ date: '2026-01-01', sets: [{ kg: 40 }] }];
    segnaSerie(log, { key, ex: 0, nome: 'a' }, { kg: 50 }, 1); segnaSerie(log, { key, ex: 0, nome: 'a' }, { kg: 50 }, 2);
    togliSeduta(log, key, ['a']);
    assert.deepEqual([log.sessions, log.hist.a], [{}, [{ date: '2026-01-01', sets: [{ kg: 40 }] }]]);
});

test('B1, C10: alla fine si contano le serie; un esercizio a tempo non fa record', () => {
    const log = diario(), l = [{ name: 'Plank', n: 1, reps: '40s' }, { name: 'Stacco', n: 2, reps: '8' }];
    log.hist = { Plank: [{ date: '2026-01-01', sets: [{ kg: 5 }] }], Stacco: [{ date: '2026-01-01', sets: [{ kg: 45 }] }] };
    segnaSerie(log, { key, ex: 0, nome: 'Plank' }, { kg: 10, reps: 45 }, 1); segnaSerie(log, { key, ex: 1, nome: 'Stacco' }, { kg: 50, reps: 8 }, 2);
    const s = workoutSummary(log, 't', 0, 0, l, oggi);
    assert.deepEqual([s.sets, s.tot, s.finito, s.records, s.vol], [2, 3, false, [{ name: 'Stacco', kg: 50 }], undefined]);
    segnaSerie(log, { key, ex: 1, nome: 'Stacco' }, { kg: 50, reps: 8 }, 3);
    assert.equal(workoutSummary(log, 't', 0, 0, l, oggi).finito, true);
});

test('B9: i recuperi si leggono come sono scritti', () => {
    const casi = { '90': 90, "90''": 90, '1 min 30 s': 90, '1:30': 90, '1min30': 90, "1'30": 90, '2 min': 120, "2'": 120, '1,5 min': 90, '0': 0, 'nessuno': 0, '': 60, '35s': 35 };
    assert.deepEqual(Object.fromEntries(Object.keys(casi).map((k) => [k, parseRest(k)])), casi);
    assert.deepEqual([0, 1, 2].map((i) => parseRest('90 / 120', i)), [90, 120, 120]);
});

test('B10: le serie si leggono come sono scritte', () => {
    assert.deepEqual(parseSets('15 × 3'), { n: 15, reps: '3' });
    assert.deepEqual(parseSets('20 min'), { n: 1, reps: '20 min' });
    assert.deepEqual(parseSets('2-3x10'), { n: 3, reps: '10' });
    assert.deepEqual(parseSets('4x10'), { n: 4, reps: '10' });
});

test('recuperi diversi serie per serie: il documento ne porta uno per serie', () => {
    const rec = (...v) => trainingToDocument({ summarizeSets, scheda: { weeks: [{ days: [{ exercises: [{ name: 'Squat', sets: v.map((x) => ({ reps: '8', rec: x })) }] }] }] } }).body.settimane[0].giorni[0].esercizi[0].rec;
    assert.equal(rec('60', '60', '60', '120'), '60 / 60 / 60 / 120');
    assert.equal(rec('90', '90', '90'), '90');
    assert.equal(rec('90', '', ''), '90');   // scritto una volta sola: vale per tutte
    assert.deepEqual([0, 1, 2, 3].map((i) => parseRest(rec('60', '60', '60', '120'), i, 4)), [60, 60, 60, 120]);
});

test('recuperi dei piani già consegnati: valori diversi in numero diverso dalle serie, vale il primo', () => {
    assert.deepEqual([0, 1, 2, 3].map((i) => parseRest('60 / 120', i, 4)), [60, 60, 60, 60]);
    assert.deepEqual([0, 1].map((i) => parseRest('60 / 120', i, 2)), [60, 120]);
});

test('una durata fatta si scrive come durata', () => {
    assert.deepEqual([1, 40, 60, 90, 1200].map(durataFatta), ['1 s', '40 s', '1 min', '1:30 min', '20 min']);
});
