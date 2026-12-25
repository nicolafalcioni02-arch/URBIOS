import test from 'node:test';
import assert from 'node:assert/strict';
import { accade, proposta, momentoDi, ripartenza, allenamentiFatti, conTraguardo, QUANDO } from '../ui/legame.js';
import { salutoDi, segna, dopoAllenamento } from '../ui/chiacchiera.js';
import { HYPE_END } from '../ui/logic.js';
import { raccogli } from '../diario.js';

const il = (d, h = 9, m = 0) => new Date(2026, 11, d, h, m).getTime();
// un telefono con la scheda s1, aperto nei giorni indicati
const telefono = (giorni, dati = {}) => { const t = { notes: [] }; giorni.forEach((d) => { segna(t, { visto: true, ...dati }, il(d)); accade(t, { scheda: 's1' }, il(d)); }); return t; };
const chiede = (t, d, h, c = { scheda: 's1' }) => proposta(t.urbios, c, il(d, h));
const vuoto = (tools = { notes: [] }) => ({ sessions: {}, meals: {}, extras: {}, weights: [], hist: {}, last: {}, tools });

test('legame: «Quando ti alleni?» dal secondo giorno, una volta sola per scheda', () => {
    assert.equal(proposta(undefined, { scheda: 's1' }, il(1)), null);
    const t = telefono([1]);
    assert.equal(chiede(t, 1, 20), null);               // primo giorno
    assert.equal(chiede(t, 2), QUANDO);
    assert.equal(chiede(t, 2), QUANDO);                 // finché non l'ha detto può ancora dirlo
    accade(t, { detta: true }, il(2));
    for (let d = 2; d <= 31; d++) assert.equal(chiede(t, d, 21), null, `giorno ${d}`);   // ignorata: non torna
    accade(t, { scheda: 's2' }, il(12));
    assert.equal(chiede(t, 12, 9, { scheda: 's2' }), null);   // scheda nuova: non il giorno in cui arriva
    assert.equal(chiede(t, 13, 9, { scheda: 's2' }), QUANDO);
});

test('legame: tace se c’è qualcosa in sospeso, senza allenamento, o se la giornata è storta', () => {
    const t = telefono([1]);
    assert.equal(chiede(t, 2, 9, {}), null);
    assert.equal(chiede(t, 2, 9, { scheda: 's1', occupato: true }), null);
    for (const umore of ['meh', 'male']) assert.equal(chiede(telefono([1, 2], { umore }), 2), null);
    accade(t, { ritorno: true }, il(9));
    assert.equal(chiede(t, 9), null);                   // il giorno del ritorno
    assert.equal(chiede(t, 10), QUANDO);
});

test('legame: una proposta al giorno, mai due giorni di fila, e la mezzanotte conta', () => {
    const t = telefono([1]);
    t.urbios.legame.detta = '2026-12-05'; accade(t, { scheda: 's2' }, il(4));
    const c = { scheda: 's2' };
    assert.equal(proposta(t.urbios, c, il(5, 23, 59)), null);
    assert.equal(proposta(t.urbios, c, il(6, 0, 1)), null);
    assert.equal(proposta(t.urbios, c, il(6, 23, 59)), null);
    assert.equal(proposta(t.urbios, c, il(7, 0, 0)), QUANDO);
});

test('legame: due «Non ora» e tace 30 giorni; un sì azzera il conto', () => {
    const t = telefono([1]);
    accade(t, { no: true }, il(1)); accade(t, { quando: 'sera' }, il(1)); accade(t, { no: true }, il(1));
    assert.equal(t.urbios.legame.zitta, undefined);
    accade(t, { no: true }, il(1));
    accade(t, { scheda: 's2' }, il(2));
    const fra = (n) => proposta(t.urbios, { scheda: 's2' }, new Date(2026, 11, 1 + n, 9).getTime());
    assert.equal(fra(5), null); assert.equal(fra(29), null); assert.equal(fra(30), QUANDO);
});

test('legame: orologio spostato, avanti o indietro', () => {
    const t = telefono([1]);
    accade(t, { scheda: 's2' }, il(2));
    t.urbios.legame.detta = '2026-12-11';               // detta «domani»: si è tornati indietro di poco
    assert.equal(proposta(t.urbios, { scheda: 's2' }, il(10)), null);
    Object.assign(t.urbios.legame, { detta: '2027-12-31', zitta: '2027-12-31' });   // l'orologio era un anno avanti
    assert.equal(proposta(t.urbios, { scheda: 's2' }, il(10)), QUANDO);
    assert.equal(proposta({ giorni: { '2027-01-01': { visto: true } } }, { scheda: 's1' }, il(10)), null);
});

test('legame: il momento scelto si dice finché ha senso, e solo per quella scheda', () => {
    const t = telefono([1]);
    assert.equal(momentoDi(t.urbios, 's1', il(2)), null);
    accade(t, { quando: 'mattino' }, il(2));
    assert.equal(momentoDi(t.urbios, 's1', il(3, 8)), 'Al mattino…');
    assert.equal(momentoDi(t.urbios, 's1', il(3, 15)), null);
    accade(t, { quando: 'lavoro' }, il(2));
    assert.equal(momentoDi(t.urbios, 's1', il(3, 20)), 'Dopo il lavoro…');
    assert.equal(momentoDi(t.urbios, 's2', il(3, 20)), null);
    assert.equal(momentoDi(undefined, null), null);
});

test('legame: chi torna trova «Si riparte da oggi!», e il cuore batte una volta sola', () => {
    const t = telefono([1], { umore: 'bene' }), log = vuoto(t);
    const s = salutoDi(t.urbios, il(9));
    assert.equal(s.dice[0], 'Si riparte da oggi!'); assert.equal(s.risposte.length, 0);
    accade(t, s.accade, il(9)); segna(t, { visto: true, umore: 'bene' }, il(9));
    assert.equal(ripartenza(log, il(9)), null);         // non ha ancora segnato niente
    log.meals['d1|0|0|2026-12-09'] = { kcal: 1 };
    const n = ripartenza(log, il(9));
    assert.deepEqual(n.dice, ['E si riparte!!']);
    assert.equal(ripartenza(log, il(10)), null);
    accade(t, n.accade, il(9));
    assert.equal(ripartenza(log, il(9)), null);
    // via di nuovo e di nuovo qui entro una settimana: il saluto di sempre, senza ripetersi
    assert.equal(salutoDi(t.urbios, il(14)).accade, undefined);
    assert.ok(!salutoDi(t.urbios, il(14)).dice.includes('Si riparte da oggi!'));
    // chi non sta bene non viene festeggiato
    const m = vuoto(telefono([1])); accade(m.tools, { ritorno: true }, il(9)); segna(m.tools, { umore: 'meh' }, il(9)); m.meals['d1|0|0|2026-12-09'] = {};
    assert.equal(ripartenza(m, il(9)), null);
});

test('legame: i traguardi contano solo gli allenamenti della scheda finiti, e non tornano indietro', () => {
    const giorno = { esercizi: [{ serie: '2x10' }] }, piano = { body: { settimane: Array.from({ length: 6 }, () => ({ giorni: [giorno, giorno] })) } };
    const log = vuoto(), fai = (w, d, data, serie = 2) => { log.sessions[`s1|${w}|${d}|${data}`] = { sets: { 0: Array.from({ length: serie }, () => ({ kg: 1 })) } }; };
    const base = dopoAllenamento(0), dopo = (doc = piano) => conTraguardo(base, log, () => doc);
    assert.equal(dopo(), base);
    fai(0, 0, '2026-12-01', 1); assert.equal(dopo(), base);   // a metà
    fai(0, 0, '2026-12-02');
    assert.deepEqual(dopo().dice, ['La prima è fatta!!', 'E resta tua!', base.dice[1]]);
    accade(log.tools, dopo().accade); assert.equal(dopo(), base);
    fai(0, 0, '2026-12-03'); assert.equal(allenamentiFatti(log, () => piano), 1);   // lo stesso rifatto non conta due volte
    fai(0, 1, '2026-12-04'); fai(1, 0, '2026-12-05'); fai(1, 1, '2026-12-06'); assert.equal(dopo(), base);
    fai(2, 0, '2026-12-07'); assert.equal(dopo().dice[0], '5 volte palestra!!');
    accade(log.tools, dopo().accade);
    assert.equal(allenamentiFatti(log, () => null), 5);   // scheda tolta: ciò che è fatto resta
    assert.equal(log.tools.urbios.legame.traguardo, 5);
    log.sessions = {}; fai(0, 0, '2026-12-02'); assert.equal(dopo(), base);
    accade(log.tools, { traguardo: 1 }); assert.equal(log.tools.urbios.legame.traguardo, 5);
});

test('legame: parole corte, al massimo tre risposte, niente genere né promesse, e niente parte per il professionista', () => {
    const giro = (n) => { assert.ok(n.risposte.length <= 3); n.dice.forEach((d) => { assert.ok(d.length <= 24, d); assert.doesNotMatch(d, /bravissim|manca|dovevi|saltat|giorni|registr/i); }); n.risposte.forEach((x) => giro(x.poi)); };
    giro(QUANDO);
    assert.ok(QUANDO.risposte.some((x) => x.accade?.no));
    HYPE_END.forEach((x) => assert.doesNotMatch(x, /bravissim|risultati/i));
    const t = telefono([1]);
    for (const e of [{ detta: true }, { quando: 'SEGRETO' }, { no: true }, { ritorno: true }, { traguardo: 10 }]) accade(t, e, il(2));
    const d = JSON.stringify(raccogli({ log: vuoto(t), documento: () => null, cosa: { allenamenti: true, pasti: true, pesi: true, note: true } }));
    assert.ok(!d.includes('SEGRETO') && !d.includes('legame') && !d.includes('traguardo'));
});
