// I conti mostrati al paziente: ogni prova è un difetto visto davvero (numero o nome sbagliato). Fuso di Roma per l'ora legale.
process.env.TZ = 'Europe/Rome';
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { addProd, avanti, dayStatus, frontiera, mancanti, ordine, pienezza, segnaSerie, ymd } from '../ui/logic.js';
import { carichi, fattoDi, giornoPiu, muscleOf, schedeDi, serieFatte, setsByMuscle, weekly } from '../ui/muscles.js';
import { buildSummaryPdf, collectSummary } from '../ui/summaryPdf.js';
import { conti, diSettimana, disposizione, parole as paroleUniverso } from '../ui/universo.js';
import { applica, etichetta, raccogli } from '../diario.js';

const req = createRequire(import.meta.url);
const schermata = async (file) => {
    const { outputFiles } = await build({ entryPoints: [fileURLToPath(new URL('../ui/' + file, import.meta.url))], bundle: true, write: false, outdir: '/', format: 'cjs', platform: 'node', jsx: 'automatic', external: ['react', 'react-dom', 'react/jsx-runtime'], loader: { '.css': 'empty' }, logLevel: 'silent' });
    const m = { exports: {} }; new Function('module', 'exports', 'require', outputFiles[0].text)(m, m.exports, req); return m.exports;
};
const vuoto = () => ({ sessions: {}, meals: {}, extras: {}, weights: [], hist: {}, last: {}, tools: {} });
const ex = (nome, serie = '3 × 10', x = {}) => ({ nome, serie, ...x });
const scheda = (...settimane) => ({ kind: 'training', title: 'Scheda', body: { settimane: settimane.map((esercizi) => ({ giorni: [{ titolo: 'A', esercizi }] })) } });
const rt = (log, docs) => ({ log: { get: () => log }, docs: { list: () => Object.entries(docs).map(([docId, d]) => ({ docId, kind: d.kind, title: d.title })), get: (id) => docs[id] } });
const segna = (log, key, i, nome, date, n = 3, kg = 60) => { for (let k = 0; k < n; k++) segnaSerie(log, { key, ex: i, nome, date }, { kg, reps: 10 }); };
const scritte = (r) => [...Buffer.from(buildSummaryPdf(r)).toString('latin1').matchAll(/Td \(((?:\\.|[^)\\])*)\) Tj/g)].map((m) => m[1]);
const serieDi = (r) => Object.fromEntries(Object.entries(collectSummary(r).byDate).map(([d, l]) => [d, l.map((e) => `${e.name} ${e.sets.length}`)]));

test('sei settimane, tre volte a settimana: nessuna serie e nessun massimo si perde', () => {
    const log = vuoto(), now = new Date(2026, 11, 25, 12).getTime();
    for (let g = 41, k = 0; g >= 0; g--) { const d = giornoPiu(now, -g), dt = ymd(d); if ([1, 3, 5].includes(d.getDay())) segna(log, `t|${k}|0|${dt}`, 0, 'Panca', dt, 3, k++ ? 60 : 100); }
    assert.deepEqual(weekly(log.hist, 6, now).map((x) => x.sets), [9, 9, 9, 9, 9, 9]);
    assert.equal(carichi(log.hist)[0].max.kg, 100);
});

test('riassunto: una seduta ripresa il giorno dopo si conta una volta', () => {
    const log = vuoto(), k = 't|0|0|2026-12-21'; segna(log, k, 0, 'Panca', '2026-12-21'); segna(log, k, 1, 'Squat', '2026-12-22');
    assert.deepEqual(serieDi(rt(log, { t: scheda([ex('Panca'), ex('Squat')]) })), { '2026-12-21': ['Panca 3'], '2026-12-22': ['Squat 3'] });
});

test('scheda cambiata: il fatto resta dell’esercizio di allora, nel riassunto e in tabella', () => {
    const log = vuoto(), k = 't|0|0|2026-12-10', poi = scheda([ex('Squat', '5 × 5')]); segna(log, k, 0, 'Panca', '2026-12-10'); etichetta(log, () => scheda([ex('Panca')]));
    assert.deepEqual(serieDi(rt(log, { t: poi })), { '2026-12-10': ['Panca 3'] });
    assert.equal(fattoDi(log, 't', 0, 0, poi.body.settimane[0].giorni[0]), null);
    log.hist = {};   // anche senza storico il nome è quello scritto nella seduta
    assert.deepEqual(serieDi(rt(log, { t: poi })), { '2026-12-10': ['Panca 3'] });
});

test('riassunto: «Prescritto» è della settimana fatta, e l’unità del carico non si ripete', () => {
    const d = { t: scheda([ex('Panca', '3 × 10', { carico: '60' })], [ex('Panca', '5 × 5', { carico: '20 kg per mano' })]) }, log = vuoto(); segna(log, 't|1|0|2026-12-21', 0, 'Panca', '2026-12-21');
    const s = scritte(rt(log, d)), i = s.indexOf('Prescritto');
    assert.match(s[i + 1], /^5 .* 5$/); assert.ok(s.includes('20 kg per mano'), s.slice(i, i + 5).join());
});

test('riassunto: due esercizi con lo stesso nome, senza storico', () => {
    const log = vuoto(); log.sessions['t|0|0|2026-12-01'] = { sets: { 0: [{ kg: 10 }], 1: [{ kg: 12 }, { kg: 12 }] } };
    assert.deepEqual(serieDi(rt(log, { t: scheda([ex('Curl'), ex('Curl')]) })), { '2026-12-01': ['Curl 3'] });
});

test('diario recuperato (serie senza `il`): stesso riassunto e stesse Analisi', (prova) => {
    prova.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-25T12:00:00+01:00') });   // ogni esercizio in un momento diverso, come davvero
    const d = { t: scheda([ex('Panca', '3 × 10'), ex('Curl'), ex('Curl')], [ex('Panca', '5 × 5'), ex('Curl'), ex('Curl')]) }, log = vuoto(), now = new Date(2026, 11, 25, 12).getTime();
    [['t|0|0|2026-12-14', '2026-12-14'], ['t|1|0|2026-12-21', '2026-12-21'], ['t|0|0|2026-12-21', '2026-12-21']].forEach(([k, dt]) => { segna(log, k, 0, 'Panca', dt); prova.mock.timers.tick(60000); segna(log, k, 1, 'Curl', dt, 2, 10); prova.mock.timers.tick(60000); segna(log, k, 2, 'Curl', dt, 3, 12); prova.mock.timers.tick(60000); });
    etichetta(log, (id) => d[id]);
    const fuori = raccogli({ log, documento: (id) => d[id], cosa: { allenamenti: true, pasti: true, pesi: true, note: true } }), nuovo = vuoto();
    fuori.allenamenti.forEach((a) => a.esercizi.forEach((e) => { e.serie = e.serie.map(({ il, ...x }) => x); }));
    applica(nuovo, structuredClone(fuori));
    assert.ok(!/"il"/.test(JSON.stringify(nuovo.hist)));
    assert.deepEqual(serieDi(rt(nuovo, d)), { '2026-12-14': ['Panca 3', 'Curl 5'], '2026-12-21': ['Panca 6', 'Curl 10'] });
    assert.deepEqual(scritte(rt(nuovo, d)), scritte(rt(log, d)));
    assert.deepEqual(weekly(nuovo.hist, 6, now), weekly(log.hist, 6, now));
    assert.deepEqual(setsByMuscle(nuovo.hist, 30, now), setsByMuscle(log.hist, 30, now));
    assert.deepEqual(carichi(nuovo.hist), carichi(log.hist));
    // si continua ad allenarsi: serie con e senza `il` nella stessa seduta
    segna(nuovo, 't|1|0|2026-12-21', 0, 'Panca', '2026-12-21', 2);
    assert.deepEqual(serieDi(rt(nuovo, d))['2026-12-21'], ['Panca 8', 'Curl 10']);
    // storico più corto delle sedute: si aggiunge solo quello che manca, e il diario non si tocca
    nuovo.hist.Curl = [{ date: '2026-12-21', sets: [{ kg: 10 }, { kg: 10 }] }];
    assert.deepEqual(serieDi(rt(nuovo, d))['2026-12-21'], ['Panca 8', 'Curl 10']); assert.equal(nuovo.hist.Curl[0].sets.length, 2);
});

test('riassunto: portato a 0 g non è mangiato, e l’obiettivo è quello del giorno', () => {
    const log = vuoto(), giorno = (titolo, kcal) => ({ titolo, obiettivo: { kcal }, pasti: [{ nome: 'Pranzo', voci: [] }] });
    log.meals['d|1|0|2026-12-21'] = { kcal: 300, list: [{ n: 'Riso', g: 0, b: 90, kcal: 300, p: 90 }, { n: 'Pollo', g: 150, b: 150, kcal: 300, p: 150 }, { n: 'Sale', g: 0, b: 0, kcal: 0, p: 0 }] };
    const s = scritte(rt(log, { d: { kind: 'diet', title: 'D', body: { obiettivo: { kcal: 2400 }, giorni: [giorno('Allenamento', 2400), giorno('Riposo', 1800)] } } }));
    assert.ok(s.includes('Pollo 150 g, Sale')); assert.ok(s.some((x) => x.endsWith('300 kcal su 1800')));
});

test('muscoli: macchine, kickback e polpacci', () => {
    const primo = (n) => { const m = muscleOf(n); return m && Object.keys(m)[0]; };
    assert.deepEqual(['Chest press macchina', 'Shoulder press macchina', 'Abduttori (macchina)', 'Adduttori (macchina)', 'Kickback tricipiti', 'Tricipiti kick back', 'Kickback al cavo', 'Calf alla pressa', 'Leg press', 'Chin-up', 'Sollevamento gambe alle parallele'].map(primo),
        ['chest', 'shoulders', 'glutes', null, 'triceps', 'triceps', 'glutes', 'calves', 'quads', 'lats', 'abs']);
});

test('ricerca: ogni alimento si trova col suo nome', async () => {
    const { findFoods, loadFoods } = await schermata('foods.js'), l = await loadFoods();
    assert.deepEqual(l.filter((f) => !findFoods(l, f.n.slice(0, 40)).length).map((f) => f.n), []);
    assert.equal(findFoods(l, 'olio d’oliva')[0].n, "Olio d'oliva");
});

test('tabella: un esercizio a tempo si scrive in secondi o minuti', () => {
    assert.equal(serieFatte([{ kg: 0, reps: 25 }], '3 × 40 s'), '25 s');
    assert.equal(serieFatte([{ kg: 0, reps: 600 }], '20 min'), '10 min');
    assert.equal(serieFatte([{ kg: 10, reps: 25 }], '3 × 40 s'), '10 kg × 25 s');
});

test('altre schede: un allenamento lasciato a metà tempo fa conta come iniziata, con la sua data', () => {
    const docs = { o: scheda([ex('Z')]), t: scheda([ex('A'), ex('B')]) }, log = vuoto(); segna(log, 't|0|0|2026-01-10', 0, 'A', '2026-01-10');
    const [a] = schedeDi(rt(log, docs).docs.list(), (id) => docs[id], log).altre;
    assert.deepEqual([a.meta.docId, a.iniziata, a.fatti, a.last], ['t', true, 0, '2026-01-10']);
});

test('il prodotto numero 201 resta, anche col codice a 8 cifre', () => {
    const log = vuoto(); for (let i = 0; i < 200; i++) addProd(log, { ean: '80000000' + (10000 + i) });
    addProd(log, { ean: '80012345' });
    assert.ok(log.tools.prods[80012345]); assert.equal(Object.keys(log.tools.prods).length, 200);
});

test('ora legale: una seduta a metà si riprende per due giorni di calendario', (t) => {
    const stato = (adesso, data) => { mock.timers.enable({ apis: ['Date'], now: new Date(adesso) }); try { return dayStatus({ sessions: { ['t|0|0|' + data]: { sets: { 0: [{}] } } } }, 't', 0, 0, { esercizi: [ex('A')] }).state; } finally { mock.timers.reset(); } };
    assert.equal(stato('2026-10-26T23:30:00+01:00', '2026-10-24'), 'part');
    assert.equal(stato('2026-03-31T00:30:00+02:00', '2026-03-28'), 'todo');
    assert.equal(stato('2026-03-31T00:30:00+02:00', '2026-03-29'), 'part');
});

test('sfera: le serie in più di un esercizio non coprono quelle di un altro', () => {
    const d = { t: scheda([ex('A', '4 × 8'), ex('B', '3 × 8')]) }, log = vuoto(); log.sessions['t|0|0|2026-12-21'] = { sets: { 0: Array(7).fill({}) } };
    const p = (l) => pienezza(rt(l, d).docs.list(), (id) => d[id], l, '2026-12-21');
    assert.ok(Math.abs(p(log) - (.12 + .88 * 4 / 7)) < 1e-9);
    log.sessions['t|0|0|2026-12-21'].sets[1] = Array(3).fill({}); assert.equal(p(log), 1);
});

test('peso fermo senza segno, mezzo chilo è stabile, 0 g in spesa resta senza quantità', async () => {
    const [{ WeightTrend }, { parole }, { shopItems }] = await Promise.all(['Progress.jsx', 'Andamento.jsx', 'Tools.jsx'].map(schermata));
    const pesi = (...l) => l.map((kg, i) => ({ date: `2026-12-${10 + i * 7}`, kg })), oggi = new Date(2026, 11, 25).getTime();
    const html = (l) => req('react-dom/server').renderToStaticMarkup(req('react').createElement(WeightTrend, { weights: l })).replace(/<[^>]+>/g, '');
    assert.match(html(pesi(80, 80)), /kg0 \/ sett/); assert.match(html(pesi(80, 79)), /kg−1 \/ sett/); assert.match(html(pesi(80, 81)), /kg\+1 \/ sett/);
    assert.equal(parole(pesi(63.9, 64.4), oggi)[0], 'Stabile questo mese'); assert.match(parole(pesi(63.9, 64.5), oggi)[0], /strada/);
    const spesa = (g) => shopItems([{ docId: 'd', kind: 'diet' }], () => ({ body: { giorni: [{ pasti: [{ voci: [{ n: 'X', g }] }] }] } }), 1, 1)[0].g;
    assert.deepEqual([spesa(0), spesa(1), spesa(10), spesa(11)], [0, 10, 10, 20]);
});

test('superserie: ogni serie una volta sola, a giri, anche con numeri di serie diversi', () => {
    const casi = [[[3, 'A'], [3, 'A']], [[2, 'A'], [4, 'A'], [1, 'A']], [[2, ''], [3, 'A'], [2, 'A'], [1, 'B'], [2, 'B'], [1, '']], [[1, 'A']], [[2, 'A'], [1, ''], [2, 'A']]];
    for (const c of casi) {
        const list = c.map(([n, ss]) => ({ n, ss })), f = list.map(() => 0), fatte = (j) => f[j], tot = list.reduce((t, e) => t + e.n, 0);
        let q = frontiera(list, fatte), giri = 0;
        while (q) { assert.equal(q.set, f[q.ex]); f[q.ex]++; giri++; const n = avanti(list, fatte, q.ex, q.set); if (n && !n.riposo) assert.ok(n.set === q.set && list[n.ex].ss === list[q.ex].ss && list[q.ex].ss); q = n; }
        assert.equal(giri, tot); assert.deepEqual(mancanti(list, fatte), []);
    }
    assert.deepEqual(ordine([{ n: 2, ss: 'A' }, { n: 3, ss: 'A' }], 1), [[0, 0], [1, 0], [0, 1], [1, 1], [1, 2]]);
});

test('Universo: casi di confine', () => {
    const tappa = (w, d, state, done = 0) => ({ w, d, day: { titolo: 'G', esercizi: [ex('A')] }, st: { state, done, date: state === 'todo' ? undefined : '2026-12-31' } });
    assert.deepEqual(conti([], 0), { stati: [], fatti: 0, saltati: 0, daFare: 0, tot: 0 });
    const uno = [tappa(0, 0, 'done', 3)]; assert.equal(paroleUniverso(uno, 0, conti(uno, 1)).sotto, 'Fatto il 31/12, settimana 1');
    const l = [tappa(0, 0, 'todo'), tappa(2, 0, 'part', 1), tappa(2, 1, 'todo')], c = conti(l, 1);
    assert.deepEqual(c.stati, ['saltato', 'oggi', 'dafare']); assert.equal(paroleUniverso(l, 1, c).sotto, 'Sei qui, 1 di 3 serie fatte');
    assert.deepEqual([diSettimana(l, 0, 1), diSettimana(l, 1, 1), diSettimana(l, 2, 1)], [0, -1, 1]);
    for (const p of [[1], [3, 0, 2], Array(52).fill(7), [10]]) {
        const r = disposizione(p, 375, 400);
        assert.equal(r.posti.length, p.reduce((a, b) => a + b, 0)); assert.ok([r.u, r.traguardo.x, r.traguardo.y, ...r.posti.flatMap((q) => [q.x, q.y, q.z])].every(Number.isFinite));
    }
});
