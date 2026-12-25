// Pasti e dieta: segnare, annullare, cambiare giorno di dieta, i cambi non segnati, quanto è piena la sfera, gli allergeni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { riepilogo, mealKey, pastoSegnato, pastiDelGiorno, vociPasto, metti, bozza, togliPasto, grammiAlPosto, pienezza, nextMeal, toolsOf, dietDayToday } from '../ui/logic.js';
import { allergeni, punteggi } from '../foodlookup.js';

const OGGI = '2026-12-25', v = (n, g, kcal) => ({ n, g, kcal });
const giorni = [
    { titolo: 'Giorno allenamento', pasti: [{ nome: 'Colazione', voci: [v('Pancake', 120, 300), v('Noci', 20, 130)] }, { nome: 'Spuntino', voci: [v('Mela', 150, 78)] }, { nome: 'Spuntino', voci: [v('Yogurt', 170, 100)] }, { nome: 'Cena', voci: [v('Pollo', 160, 260)] }] },
    { titolo: 'Giorno riposo', pasti: [{ nome: 'colazione ', voci: [v('Avena', 60, 220)] }, { nome: 'Spuntino', voci: [v('Mela', 150, 78)] }, { nome: 'Cena', voci: [v('Merluzzo', 200, 160)] }] },
];
const diario = () => ({ meals: {}, extras: {}, sessions: {}, hist: {}, weights: [], last: {} });
const dieta = [{ docId: 'd1', kind: 'diet' }], prendi = () => ({ body: { giorni } });
const segna = (l, d, m) => { const k = mealKey('d1', d, m, OGGI); metti(l, k, vociPasto(l, k, giorni[d].pasti[m])); };

test('cambiando giorno di dieta i pasti segnati restano segnati, ognuno una volta sola', () => {
    const l = diario(); segna(l, 0, 0); segna(l, 0, 1);
    assert.deepEqual(pastiDelGiorno(l, 'd1', giorni, 1, OGGI).map((x) => !!x), [true, true, false]);
    assert.deepEqual(pastoSegnato(l, 'd1', giorni, 1, 0, OGGI).key, mealKey('d1', 0, 0, OGGI));
    assert.equal(pastoSegnato(l, 'd1', giorni, 0, 2, OGGI), null, 'il secondo Spuntino non è il primo');
    togliPasto(l, pastoSegnato(l, 'd1', giorni, 1, 0, OGGI).key);
    assert.equal(pastoSegnato(l, 'd1', giorni, 0, 0, OGGI), null);
    assert.equal(pastoSegnato(l, 'd1', giorni, 1, 0, '2026-12-24'), null);
});

test('il diario di prima (senza elenco) resta leggibile e conta; un giorno passato si apre sul giorno di dieta giusto', () => {
    const l = diario(), ieri = '2026-12-23'; [0, 1, 2].forEach((m) => { l.meals[mealKey('d1', 1, m, ieri)] = { items: [60], kcal: 200, at: 1 }; });
    const d = dietDayToday(l, 'd1', giorni, ieri);
    assert.equal(d, 1); assert.ok(pastiDelGiorno(l, 'd1', giorni, d, ieri).every(Boolean));
});

test('la sfera si riempie coi pasti segnati: calorie e fuori piano non contano', () => {
    const l = diario(), p = () => pienezza(dieta, prendi, l, OGGI);
    toolsOf(l).dietDay = { date: OGGI, docId: 'd1', d: 0 };
    const vuota = p(); l.extras[OGGI] = [{ n: 'Pizza', g: 300, kcal: 900, at: 1 }]; assert.equal(p(), vuota);
    segna(l, 0, 0); const uno = p(); assert.ok(uno > vuota);
    l.meals[mealKey('d1', 0, 0, OGGI)].kcal = 5000; assert.equal(p(), uno);
    [1, 2, 3].forEach((m) => segna(l, 0, m)); assert.equal(p(), 1);
    assert.equal(nextMeal(dieta, prendi, l, OGGI), null);
});

test('i cambi non segnati restano pronti; annullando si toglie solo il segno; se il piano cambia si riparte da lui', () => {
    const l = diario(), k = mealKey('d1', 0, 0, OGGI), base = vociPasto(l, k, giorni[0].pasti[0]);
    bozza(l, k, base); assert.deepEqual(toolsOf(l).bozze, {}, 'niente di cambiato: niente bozza');
    const mia = [base[0], { ...base[1], g: 35 }]; bozza(l, k, mia);
    assert.equal(vociPasto(l, k, giorni[0].pasti[0])[1].g, 35);
    metti(l, k, vociPasto(l, k, giorni[0].pasti[0])); assert.equal(l.meals[k].items[1], 35); assert.equal(toolsOf(l).bozze[k], undefined);
    togliPasto(l, k); assert.equal(l.meals[k], undefined); assert.equal(vociPasto(l, k, giorni[0].pasti[0])[1].g, 35);
    assert.equal(vociPasto(l, k, { nome: 'Colazione', voci: [v('Toast', 80, 200)] })[0].n, 'Toast');
    bozza(l, mealKey('d1', 0, 0, '2026-12-26'), mia); assert.deepEqual(Object.keys(toolsOf(l).bozze), [mealKey('d1', 0, 0, '2026-12-26')], 'le bozze di ieri si buttano');
});

test('al posto di un alimento: stesse calorie, ma con un tetto alle quantità', () => {
    assert.deepEqual(grammiAlPosto(130, 46, 20), { g: 200, pari: 280 });   // 20 g di noci in mela
    assert.deepEqual(grammiAlPosto(100, 50, 150), { g: 200 });
    assert.deepEqual(grammiAlPosto(400, 100, 250), { g: 400 });
    assert.deepEqual(grammiAlPosto(100, 0, 20), { g: 100 });
});

test('allergeni: i 14 di legge in italiano, gli altri si mostrano come sono scritti', () => {
    const legge = ['gluten', 'crustaceans', 'eggs', 'fish', 'peanuts', 'soybeans', 'milk', 'nuts', 'celery', 'mustard', 'sesame-seeds', 'sulphur-dioxide-and-sulphites', 'lupin', 'molluscs'];
    const r = allergeni(legge.map((x) => 'en:' + x)); assert.equal(r.noti.length, 14); assert.deepEqual(r.altri, []);
    assert.deepEqual(allergeni(['en:milk', 'it:grano-saraceno', 'fr:<b>kiwi</b>', 'en:none', 'en:milk']), { noti: ['latte'], altri: ['grano saraceno', 'bkiwi/b'] });
    assert.deepEqual(allergeni(undefined), { noti: [], altri: [] });
});

test('il riepilogo di un giorno: cosa è segnato, i grammi veri, e i macro solo se ci sono tutti', () => {
    const mm = { p: 10, c: 20, f: 5 }, days = [{ titolo: 'A', pasti: [{ nome: 'Colazione', voci: [{ n: 'Riso', g: 100, kcal: 200, mm }] }, { nome: 'Cena', voci: [] }] }];
    const log = { meals: { [mealKey('d', 0, 0, '2026-01-02')]: { items: [50], list: [], kcal: 100 } }, extras: {}, tools: {} };
    const r = riepilogo(log, 'd', days, 0, '2026-01-02');
    assert.equal(r.pasti[0].voci[0].g, 50); assert.equal(r.pasti[1].voci, null); assert.equal(r.kcal, 100); assert.deepEqual(r.macro, { p: 5, c: 10, f: 2.5 });
    log.extras['2026-01-02'] = [{ n: 'Biscotto', kcal: 80 }];
    const x = riepilogo(log, 'd', days, 0, '2026-01-02'); assert.equal(x.kcal, 180); assert.equal(x.macro, null);
});

test('i punteggi del catalogo: quello che manca o è strano resta vuoto', () => {
    assert.deepEqual(punteggi({ nutriscore_grade: 'e', nova_group: 4, ecoscore_grade: 'a-plus', additives_tags: ['en:e322', 'en:e322i', 'en:strano'] }),
        { nutri: 'E', nova: 4, eco: 'A+', additivi: ['E322', 'E322i'] });
    assert.deepEqual(punteggi({ nutriscore_grade: 'unknown', nova_group: 'x', ecoscore_grade: 'not-applicable' }), { nutri: null, nova: null, eco: null, additivi: [] });
});

test('il giorno di dieta di oggi si sceglie da solo dal nome', () => {
    const di = (titoli, data) => dietDayToday({ meals: {}, tools: {} }, 'x', titoli.map((titolo) => ({ titolo })), data), LUN = '2026-11-09', MER = '2026-11-11', DOM = '2026-11-15';
    assert.deepEqual([LUN, MER, DOM].map((g) => di(['Domenica', 'Mercoledì', 'Lunedì'], g)), [2, 1, 0]);
    assert.deepEqual([LUN, MER, DOM].map((g) => di(['Riposo: mar gio sab dom', 'Lun, Mer e Ven'], g)), [1, 1, 0]);
    assert.deepEqual([LUN, MER, DOM].map((g) => di(['Sabato e domenica', 'Lun-Ven'], g)), [1, 1, 0]);
    assert.deepEqual([LUN, MER, DOM].map((g) => di(['Weekend', 'Dal lunedì al venerdì'], g)), [1, 1, 0]);
    assert.deepEqual([LUN, MER, DOM].map((g) => di(['Lun-Gio', 'Mar-Ven', 'Mer-Sab', 'Domenica'], g)), [0, 2, 3]);   // coppie, non «da… a…»: vince chi lo nomina
    assert.equal(di(['Giorno allenamento', 'Giorno riposo'], MER), 0);
    assert.equal(di(Array.from({ length: 7 }, (_, i) => 'Giorno ' + (i + 1)), MER), 2);
    assert.equal(di(['Marmellata', 'Riposo'], '2026-11-10'), 0);
});
