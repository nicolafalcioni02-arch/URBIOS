// Prove di Rotta. Il codice importa senza estensioni: si impacchetta con esbuild (già dentro Vite) e si lancia con il test runner di Node.
//   npx esbuild src/rotta/test/rotta.test.jsx --bundle --platform=node --format=cjs --jsx=automatic --log-level=error --loader:.txt=text --loader:.obj=text --loader:.css=empty | node -
import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import demo from '../../../archivio_demo/URBIOS_demo.json';
import cibo from '../esempi/diario-alimentare.txt?raw';
import sala from '../esempi/diario-allenamento.txt?raw';
import { dieci, importa, OGGI } from './pazienti';
import * as C from '../logic/calcoli';
import { daPliche, indici } from '../logic/corpo';
import { aggiornaDettagli, archivioAlimenti, nuovaVersione, nuovoPiano, pianiDieta, scriviObiettivi, voceDa } from '../logic/dieta';
import { aggiornaScheda, archivioEsercizi, esercizioDa, nuovaScheda, schedeDi, versioneScheda } from '../logic/scheda';
import { contestoDiario, giorniDiario } from '../logic/diario';
import { conMemoria, memoria, salvaAppunto, salvaEsterno, salvaImportazione, togliImportazione } from '../logic/memoria';
import { barre, indicatori, variazione } from '../logic/quadro';
import { creaPacchetto } from '../logic/ponte';
import { ACCETTA, leggiFile, leggiTesto } from '../lettori/index';
import { abbina, voceDaRiga } from '../lettori/abbina';
import { leggiEsercizio } from '../lettori/esercizi';
import { Persona } from '../viste/Persona';
import { Gente } from '../viste/Gente';
import { Tempo } from '../viste/Tempo';
import { Cibo } from '../viste/Cibo';
import { Lavoro } from '../viste/Lavoro';
import { capisci, leggiMisure } from '../logic/riga';
import { corpi, scriviVisita, togliVisita } from '../logic/visita';
import { disegna, rapporti, riempi } from '../logic/figura';
import { leggiSerie, testoSerie } from '../logic/scheda';
import { Diario } from '../viste/Diario';
import { availability, buildHtml } from '../../components/reports/printCenter/catalog';
import { buildSummaryPdf } from '../../patient/ui/summaryPdf';

const db = JSON.parse(JSON.stringify(demo.data)), foodDB = archivioAlimenti(db), exDB = archivioEsercizi(db);
const tutti = dieci(demo), oggi = new Date(`${OGGI}T12:00`).getTime();
const vuoto = () => ({ id: 'x', nome: 'Prova', cognome: 'Uno', sesso: 'F', dataNascita: '1990-01-01', visite: [] });
const vicino = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg || ''} atteso ${b}, trovato ${a}`);
const stampa = (type, p, opts) => buildHtml({ type, opts }, { patient: p, db, prof: db.utente, professional: db.utente });

// ---------------------------------------------------------------- formule
test('metabolismo a riposo: valori calcolati a mano dalle formule pubblicate', () => {
    const r = Object.fromEntries(C.metabolismi({ sesso: 'M', eta: 40, peso: 80, altezza: 180, fm: 20 }).map((x) => [x.id, x.kcal]));
    vicino(r.mifflin, 10 * 80 + 6.25 * 180 - 5 * 40 + 5, 1, 'Mifflin');
    vicino(r.katch, 370 + 21.6 * 64, 1, 'Katch');
    vicino(r.harris, 88.362 + 13.397 * 80 + 4.799 * 180 - 5.677 * 40, 1, 'Harris (Roza e Shizgal)');
    vicino(r.fao, 11.6 * 80 + 879, 1, 'FAO/OMS/UNU 1985, uomo 30-60');
    const f = Object.fromEntries(C.metabolismi({ sesso: 'F', eta: 25, peso: 60, altezza: 165, fm: null }).map((x) => [x.id, x.kcal]));
    vicino(f.mifflin, 600 + 1031.25 - 125 - 161, 1, 'Mifflin donna');
    vicino(f.fao, 14.7 * 60 + 496, 1, 'FAO/OMS/UNU 1985, donna 18-30');
    assert.ok(!f.katch, 'senza massa grassa Katch–McArdle non si calcola');
});
test('fabbisogno, macro e scenari sono aritmetica e tornano al contrario', () => {
    const t = C.fabbisogno({ rmr: 1700, laf: 1.5, variazione: -300 });
    assert.equal(Math.round(t.tot), 2250);
    const m = C.ripartisci({ modo: 'pct', kcal: 2000, kg: 70, c: 50, p: 20, f: 30 });
    assert.deepEqual(['c', 'p', 'f'].map((k) => Math.round(m.g[k] * 10) / 10), [250, 100, 66.7]); assert.equal(Math.round(m.tot), 2000);
    vicino(C.daEnergia(-500, 4), (-500 * 28) / 7700, 0.001);
    vicino(C.daPeso(C.daEnergia(-500, 4), 4), -500, 0.01);
});
test('composizione corporea: Jackson–Pollock a tre pliche e indici', () => {
    // uomo, 30 anni, somma 60 mm: densità 1,10938 − 0,0008267·60 + 0,0000016·3600 − 0,0002574·30, poi Siri
    const d = 1.10938 - 0.0008267 * 60 + 0.0000016 * 3600 - 0.0002574 * 30, r = daPliche('jp3', { pl_pettorale: 20, pl_addome: 20, pl_coscia: 20 }, 'M', 30);
    vicino(r.fm, 495 / d - 450, 0.15);
    assert.equal(daPliche('jp3', { pl_pettorale: 20, pl_addome: 20 }, 'M', 30), null, 'con una plica mancante non si calcola');
    const x = indici({ peso: 80, altezza: 180, fm: 20, vita: 90, fianchi: 100 });
    vicino(x.imc, 24.69, 0.01); vicino(x.whtr, 0.5, 0.001); vicino(x.whr, 0.9, 0.001); vicino(x.ffmi, 64 / 3.24, 0.01); vicino(x.fmi, 16 / 3.24, 0.01);
});
test('allenamento: massimale, percentuali, zone', () => {
    const r = C.massimale(100, 5);
    vicino(Object.entries(r.byFormula).find(([k]) => /epley/i.test(k))[1], 116.7, 0.1); vicino(Object.entries(r.byFormula).find(([k]) => /brzycki/i.test(k))[1], 112.5, 0.1);
    assert.equal(C.percentuale(100, 82, 2.5), 82.5);
    vicino(C.zone({ eta: 40, formula: 'tanaka' }).max, 180, 0.5);
});

// ---------------------------------------------------------------- compatibilità con archivio e centro stampa
test('un piano creato in Rotta si apre e si stampa nel centro stampa esistente', () => {
    let [p, id] = nuovoPiano(vuoto(), { kcal: 1800, nome: 'Piano di prova' });
    p = aggiornaDettagli(p, id, (d) => ({ ...scriviObiettivi(d, { kcal: 1800, macro: { c: 50, p: 20, f: 30 } }), diet_notes: ['Pesare a crudo'] }));
    const riso = foodDB.find((f) => /^Riso, brillato/.test(f.name));
    p = aggiornaDettagli(p, id, (d) => ({ diet_plan_data: d.diet_plan_data.map((g, i) => (i ? g : { ...g, meals: g.meals.map((m, j) => (j ? m : { ...m, items: [voceDa(riso, 80)] })) })) }));
    assert.equal(availability('dieta', { patient: p, db }).ok, true);
    const h = stampa('dieta', p, { visitId: String(id) });
    assert.ok(h.includes('Riso, brillato') && h.includes('80') && h.includes('Piano di prova') && h.includes('Pesare a crudo'));
    const [p2, id2] = nuovaVersione(p, pianiDieta(p)[0]);
    assert.equal(pianiDieta(p2).length, 2); assert.notEqual(String(id), String(id2));
    assert.ok(stampa('dieta', p2, { visitId: String(id) }).includes('Riso, brillato'), 'la versione precedente resta stampabile');
});
test('una scheda creata in Rotta si apre e si stampa nel centro stampa esistente', () => {
    let [p, id] = nuovaScheda(vuoto());
    const e = esercizioDa(leggiEsercizio('panca piana 4x8 60 rec 90', { scheda: true }), exDB);
    p = aggiornaScheda(p, id, (s) => ({ ...s, titolo: 'Forza', weeks: s.weeks.map((w) => ({ ...w, days: w.days.map((d, i) => (i ? d : { ...d, exercises: [e] })) })) }));
    assert.equal(availability('training', { patient: p, db }).ok, true);
    const h = stampa('training', p, { schedaId: id });
    assert.ok(/Panca piana/i.test(h) && h.includes('60') && h.includes('Forza'));
    const [p2] = versioneScheda(p, id);
    assert.equal(schedeDi(p2).length, 2);
});
test('dati esterni e diario non cambiano di una virgola le stampe', () => {
    const p = db.pazienti[0], con = importa(importa(salvaEsterno(salvaAppunto(p, 'x'), { id: 'e', ambito: 'dieta', da: '2026-01-01', kcal: 2100 }), cibo, db), sala, db), id = String(pianiDieta(p)[0].id), s = schedeDi(p)[0].id;
    assert.equal(stampa('dieta', con, { visitId: id }), stampa('dieta', p, { visitId: id }));
    assert.equal(stampa('training', con, { schedaId: s }), stampa('training', p, { schedaId: s }));
    assert.equal(stampa('visita', con, {}), stampa('visita', p, {}));
    assert.equal(stampa('andamento', con, {}), stampa('andamento', p, {}));
    assert.deepEqual([con.visite, con.allenamento], [p.visite, p.allenamento], 'il diario non tocca piani e schede');
});

// ---------------------------------------------------------------- dati parziali
test('ogni vista regge con un ambito solo, dati esterni, diario parziale, niente', () => {
    const f = () => {};
    [...tutti, vuoto(), { id: 'y', nome: 'Solo' }, salvaEsterno(vuoto(), { id: 'e', ambito: 'allenamento', da: '2026-12-01', tipo: 'Corsa', sedute: 2 }), salvaAppunto(vuoto(), 'ciao'), nuovoPiano(vuoto())[0], nuovaScheda(vuoto())[0]].forEach((p) => {
        const html = [
            ...[{}, { aperta: true }, { aperta: true, visita: 'nuova', set: 'pliche' }, { aperta: true, set: 'indici' }].map((v) => <Persona p={p} oggi={oggi} inds={indicatori(p, oggi)} v={v} setV={f} modifica={f} vai={f} avvisa={f} />),
            <Persona p={p} oggi={oggi} inds={indicatori(p, oggi)} v={{}} bozza={{ peso: 80, cm_vita_min: 90 }} setV={f} modifica={f} vai={f} avvisa={f} />, <Gente pazienti={[p]} ore={new Map()} filtro="" onApri={f} nuovo={f} />, <Tempo p={p} oggi={oggi} inds={indicatori(p, oggi)} v={{}} setV={f} vai={f} apri={f} togliAppunto={f} />,
            <Cibo p={p} db={db} setScelto={f} modifica={f} nuovo={f} versione={f} apri={f} elimina={f} />, <Lavoro p={p} db={db} setScelto={f} modifica={f} nuova={f} versione={f} apri={f} elimina={f} />, <Diario p={p} setScelto={f} importa={f} togliImportazione={f} togliVoce={f} />,
        ].map((x) => renderToStaticMarkup(x)).join('');
        assert.ok(!/NaN|undefined|Infinity|\[object/.test(html), `${p.cognome || p.id}: ${html.match(/.{60}(?:NaN|undefined|Infinity|\[object).{40}/)?.[0]}`);
    });
});
test('la riga legge una visita intera, un dato esterno, un nome, e non perde ciò che non capisce', () => {
    const m = leggiMisure('peso 81,2 vita 88 plica addome 18 braccio dx 33 stanco');
    assert.deepEqual(m.misure, { peso: 81.2, cm_vita_min: 88, pl_addome: 18, circ_braccio_dx: 33 }); assert.equal(m.resto, 'stanco');
    assert.equal(leggiMisure('altezza 1,78').misure.altezza, 178); assert.equal(leggiMisure('BIA 22').misure.bia, 22);
    assert.deepEqual(leggiMisure('peso 810').misure, {}, 'un valore impossibile non diventa una misura');
    const c = (t) => capisci(t, { pazienti: tutti, voci: [], conPaziente: true });
    assert.equal(c('2100 kcal c250 p120 g65')[0].dati.kcal, 2100); assert.equal(c('corsa 3 volte 45 min')[0].dati.minuti, 45);
    assert.equal(c('Bianca')[0].tipo, 'paziente'); assert.equal(c('oggi ha raccontato di aver cambiato lavoro')[0].tipo, 'nota');
    assert.ok(c('qualsiasi cosa zxq').some((x) => x.tipo === 'nota'), 'c’è sempre la nota');
});
test('una visita scritta dalla riga ha la stessa forma di sempre e si toglie', () => {
    const [p, id] = scriviVisita(vuoto(), null, { peso: 81.2, altezza: 180, cm_vita_min: 88 }), v = p.visite.find((x) => x.id === id);
    assert.equal(v.dettagli.cm_vita_min, '88'); assert.equal(corpi(p).slice(-1)[0].peso, 81.2);
    const [q, id2] = scriviVisita(p, null, { cm_fianchi_max: 100 });
    assert.equal(id2, id, 'la seconda misura del giorno entra nella stessa visita'); assert.equal(q.visite.find((x) => x.id === id).dettagli.cm_vita_min, '88');
    assert.equal(togliVisita(q, q.visite.find((x) => x.id === id)).visite.length, vuoto().visite?.length || 0);
});
test('la figura è in scala con le misure e non si spezza se mancano', () => {
    const f = (vita) => disegna(riempi(rapporti({ cm_vita_min: vita }, 180, 'M')), 'M').tratto('cm_vita_min')[0], l = (x) => x[2] - x[1];
    vicino(l(f(100)) / l(f(80)), 1.25, 0.001, 'vita 100 è larga 1,25 volte vita 80');
    ['M', 'F'].forEach((s) => assert.ok(disegna(riempi(rapporti({}, null, s)), s).fili.flat().every(Number.isFinite)));
});
test('una serie scritta come testo si rilegge identica', () => {
    const e = esercizioDa(leggiEsercizio('panca piana 4x8 60 rec 90', { scheda: true }), archivioEsercizi(db)), t = testoSerie(e), n = leggiSerie(e, t);
    assert.equal(testoSerie(n), t); const m = leggiSerie(e, '5x5 72,5 rec 120');
    assert.equal(m.sets.length, 5); assert.ok(m.sets.every((x) => String(x.reps) === '5' && Number(x.load) === 72.5)); assert.equal(m.name, e.name);
    assert.equal(leggiSerie(e, 'boh'), null);
});
test('i dati esterni stanno sulla stessa scala dei piani, marcati come esterni', () => {
    const p = tutti.find((x) => x.id === 't-nutri-est'), b = barre(p, oggi);
    assert.ok(b.some((x) => x.esterno) && b.some((x) => !x.esterno));
    assert.equal(memoria(p).esterni.length, 1);
});
test('un peso riportato dal paziente non si sottrae a uno misurato in visita', () => {
    const peso = indicatori(tutti[0], oggi).find((x) => x.id === 'peso'), x = variazione(peso, peso.punti[0].t, oggi);
    assert.equal(x.b.origine, 'paziente'); vicino(x.delta, 84.6 - 94.5, 0.01); assert.equal(x.fino.v, 84.6);
});
test('il giorno di diario con voci non calcolate è dichiarato parziale', () => {
    const g = giorniDiario(tutti[0]).filter((x) => x.alimenti);
    assert.ok(g.length >= 4);
    g.forEach((x) => { const t = x.alimenti.tot; assert.ok(t.calcolate <= t.voci); if (t.calcolate < t.voci) assert.equal(t.completo, false); });
});

// ---------------------------------------------------------------- lettura del diario
const righe = (t) => leggiTesto(t, { oggi: OGGI }).righe;
const parole = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z]{4,}/g) || [];
test('diari scritti male: nessuna parola va persa', () => {
    const casi = {
        ordinato: cibo, sala,
        disordinato: 'lunedi\ncolaz: caffe e 2 biscotti\npranzo ho mangiato fuori pasta al pomodoro un piatto grande e poi un po di insalata\nnn ho cenato\nmart\nstanco morto oggi',
        refusi: '8/12 pranzp: risso 80 gr, polo 150g, zuchine\ncna: merluzo 200',
        senzaDate: 'colazione yogurt 125g\npranzo pasta 90g con tonno 80g\npalestra panca 4x8 60kg, squat 3x10 80',
        occhio: '10 dicembre\ncena: un pugno di riso, una manciata di noci, mezza mela, bicchiere di vino',
        strano: '12/12/26\nzxqw blorf\n???\nemoji felice\npizza quattro stagioni enorme divisa con mio fratello',
    };
    Object.entries(casi).forEach(([k, t]) => {
        const r = righe(t), dentro = new Set(parole(r.map((x) => [x.testo, x.nome, x.nota, x.pasto, x.seduta, x.misura].join(' ')).join(' ')));
        const scarto = /^(?:lune|mart|merc|giov|vene|saba|dome|genn|febb|marz|apri|magg|giug|lugl|agos|sett|otto|nove|dice|cola|pran|cena|spun|mere|mangiato|pesi|peso|palestra|allena|note|nota|sedut|sched|durat|ore|cola)/;
        const perse = [...new Set(parole(t))].filter((w) => !dentro.has(w) && !scarto.test(w));
        assert.deepEqual(perse, [], `${k}: ${perse.join(', ')}`);
    });
});
test('quantità, serie e carichi', () => {
    const a = (t) => righe(`10/12\npranzo: ${t}`).filter((x) => x.tipo === 'alimento');
    assert.deepEqual(a('riso 80 g, pollo 150gr, olio 1 cucchiaio').map((x) => x.grammi), [80, 150, 10]);
    const e = (t) => leggiEsercizio(t);
    assert.deepEqual(e('panca 4x8 60').serie.map((s) => [s.reps, s.kg]), Array(4).fill([8, 60]));
    assert.deepEqual(e('lat machine 3x10-12 @45').serie[0], { reps: '10-12', kg: 45 });
    assert.equal(righe('10/12\nPranzo (13:15) riso 80 g')[0].ora, '13:15');
});
test('abbreviazioni, pasti saltati e più esercizi sulla stessa riga', () => {
    const r = leggiTesto('lun 14/12 - colaz. yogurt greco 170 + 2 fette bisc, caffe\npranzo: pasta 90 g\nnotte: fame, dormito male\nmartedì\nsaltata colazione, ero in treno\npalestra: panca 4x8 70, squat 5x5 90 kg, blorf 3x10, bene', { oggi: '2026-12-20' }).righe;
    assert.deepEqual(r.map((x) => [x.tipo, x.pasto || x.seduta]), [['alimento', 'Colazione'], ['alimento', 'Colazione'], ['alimento', 'Colazione'], ['alimento', 'Pranzo'], ['nota', ''], ['saltato', 'Colazione'], ['esercizio', 'Allenamento'], ['esercizio', 'Allenamento'], ['esercizio', 'Allenamento']]);
    assert.deepEqual(r.filter((x) => x.tipo === 'esercizio').map((x) => [x.nome, x.serie.length, x.serie[0].kg ?? null]), [['panca', 4, 70], ['squat', 5, 90], ['blorf', 3, null]]);
    assert.equal(r.find((x) => x.tipo === 'saltato').nota, 'ero in treno'); assert.ok(r[r.length - 1].testo.includes('bene'));
});
test('sera senza due punti, stati d’animo e «un po di»', () => {
    const r = leggiTesto('lun 14 dic\ncolaz. yogurt greco 170 e un po di miele\nsera pizza con amici\nmi sentivo stanca', { oggi: '2026-12-20' }).righe;
    assert.deepEqual(r.map((x) => [x.tipo, x.pasto, x.nome || x.nota]), [['alimento', 'Colazione', 'yogurt greco'], ['alimento', 'Colazione', 'miele'], ['alimento', 'Cena', 'pizza con amici'], ['nota', 'Cena', 'mi sentivo stanca']]);
});
test('una voce non riconosciuta resta testo e non entra nei totali', () => {
    const p = importa(vuoto(), '10/12\npranzo: riso brillato 80 g, zxqwblorf 200 g, biscotti della nonna', db), g = giorniDiario(p)[0].alimenti;
    assert.equal(g.tot.voci, 3); assert.equal(g.tot.completo, false);
    assert.ok(g.tot.kcal < 330, `il totale conta solo il riso: ${g.tot.kcal}`);
    assert.ok(g.pasti.flatMap((x) => x.voci).some((v) => /zxqwblorf/.test(v.nome)));
});
test('ogni importazione si annulla in blocco e lascia tutto come prima', () => {
    const p = importa(vuoto(), cibo, db), prima = memoria(p), q = importa(p, sala, db), ultima = memoria(q).diario.importazioni.find((i) => !prima.diario.importazioni.some((y) => y.id === i.id));
    assert.deepEqual(memoria(togliImportazione(q, ultima.id)), prima);
});
test('CSV: colonne in qualsiasi ordine, stessa uscita', () => {
    const r = leggiTesto('Alimento;Grammi;Data;Pasto;Note\nRiso brillato;80;10/12/2026;Pranzo;\nMela;150;10/12/2026;Spuntino;tardi', { oggi: OGGI });
    assert.equal(r.id, 'csv'); assert.equal(r.righe.length, 2); assert.equal(r.righe[0].data, '2026-12-10'); assert.equal(r.righe[0].grammi, 80); assert.ok(r.righe[1].nota.includes('tardi'));
});
test('PDF generato davvero dall’app paziente: pesi, sedute, pasti, note', async () => {
    const log = { weights: [{ date: '2026-12-07', kg: 84.2 }, { date: '2026-12-14', kg: 83.6 }], tools: { notes: [{ t: 'Il giovedì mangio fuori', at: new Date('2026-12-10T12:00').getTime() }] }, sessions: {}, extras: { '2026-12-10': [{ n: 'Gelato', g: 100, kcal: 200 }] },
        hist: { 'Panca piana bilanciere': [{ date: '2026-12-10', sets: [{ kg: 60, rpe: 7 }, { kg: 62.5, note: 'pesante' }] }] }, meals: { 'd|0|0|2026-12-10': { kcal: 350, list: [{ n: 'Riso, brillato, crudo', g: 80 }, { n: 'Olio di oliva extra vergine', g: 10 }] } } };
    const dieta = { body: { giorni: [{ pasti: [{ nome: 'Pranzo', voci: [] }] }], obiettivo: { kcal: 2000, p: 100, c: 250, f: 60 } } };
    const bytes = buildSummaryPdf({ log: { get: () => log }, docs: { list: () => [{ docId: 'd', kind: 'diet', title: 'Piano' }], get: () => dieta } });
    const file = new File([bytes], 'riassunto.pdf'), r = await leggiFile(file, { oggi: OGGI }), di = (t) => r.righe.filter((x) => x.tipo === t);
    assert.equal(r.id, 'pdf-app');
    assert.deepEqual(di('peso').map((x) => [x.data, x.kg]), [['2026-12-07', 84.2], ['2026-12-14', 83.6]]);
    assert.deepEqual(di('esercizio').map((x) => [x.nome, x.serie.map((s) => s.kg)]), [['Panca piana bilanciere', [60, 62.5]]]);
    assert.deepEqual(di('alimento').map((x) => [x.data, x.nome, x.grammi]), [['2026-12-10', 'Riso, brillato, crudo', 80], ['2026-12-10', 'Olio di oliva extra vergine', 10], ['2026-12-10', 'Gelato', 100]]);
    assert.ok(di('nota').some((x) => /giovedì/.test(x.nota)));
});
test('un PDF qualsiasi viene rifiutato con una spiegazione, mai letto a metà', async () => {
    await assert.rejects(leggiFile(new File(['%PDF-1.4 altro'], 'a.pdf'), {}), /incollalo/);
    assert.ok(ACCETTA.includes('.txt') && ACCETTA.includes('.csv'));
});

// ---------------------------------------------------------------- ponte
test('dal ponte non esce niente del paziente', () => {
    const p = tutti[0], c = (testo) => creaPacchetto({ uso: 'studio', testo, paziente: p, db: { ...db, pazienti: tutti } });
    ['Aldo mangia poco', 'Cosa fare con 84 kg?', 'Un paziente con diabete', 'Scrivi a pino.citosi@example.com', 'Vive in via dei Mitocondri'].forEach((t) => assert.ok(c(t).errore, t));
    const ok = c('Quali sono le differenze tra le equazioni per la massa grassa da pliche?');
    assert.ok(ok.testo);
    const diario = memoria(p).diario.voci;
    assert.ok(diario.length > 20);
    assert.ok(!diario.some((v) => v.nota && v.nota.length > 8 && ok.testo.includes(v.nota)));
});
test('i testi liberi del paziente hanno chiavi che la redazione dell’app riconosce', () => {
    const voci = memoria(tutti[0]).diario.voci;
    voci.forEach((v) => Object.entries(v).forEach(([k, x]) => { if (typeof x === 'string' && x.length > 40) assert.ok(/^nota/.test(k), `${k}: ${x}`); }));
});
test('conMemoria non tocca il resto della cartella', () => {
    const p = db.pazienti[0], q = conMemoria(p, () => ({ appunti: [] })), { rotta, ...resto } = q, { rotta: _, ...prima } = p;
    assert.deepEqual(resto, prima);
    const { p: z } = salvaImportazione(p, { formato: 'Testo', voci: abbina(righe(cibo), { foodDB, exDB, piano: contestoDiario(p).alimenti, scheda: contestoDiario(p).esercizi }).map(voceDaRiga) });
    assert.equal(z.visite, p.visite);
});
