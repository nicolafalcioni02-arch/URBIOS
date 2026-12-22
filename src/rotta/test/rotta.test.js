// Prove della logica di Rotta. Il codice dell'app importa senza estensioni: si impacchetta con esbuild (già incluso in Vite) e si lancia.
//   npx esbuild src/rotta/test/rotta.test.js --bundle --platform=node --format=esm --external:node:* --log-level=error | node --input-type=module -
import test from 'node:test';
import assert from 'node:assert/strict';
import demo from '../../../archivio_demo/URBIOS_demo.json';
import { kcalPer, simula, statoPeso } from '../logic/peso';
import { conKcal, grammi, kcalMenu, riscriviMenu, salvaPiano, spostaMacro } from '../logic/piatto';
import { fascia, levePer, manico, proietta, salvaScheda, statoCarico } from '../logic/carico';
import { base, giro, proposteCarico, proposteDieta, verdettoCarico, verdettoPeso } from '../logic/proposte';
import { interpreta } from '../logic/comando';
import { applicaLeva, controllaTesto, creaPacchetto, DOMANDE, leggiRisposta } from '../logic/ponte';
import { computeTdee } from '../../components/patient/diet/guided/guidedLogic';

const OGGI = new Date('2026-12-22T10:00').getTime();
const db = JSON.parse(JSON.stringify(demo.data));
const [pino, giulia] = db.pazienti;

test('peso: calibrazione, previsione e gesto inverso', () => {
    const st = statoPeso(pino, OGGI);
    console.log({ mant: st.mant, rmr: st.rmr, scarto: st.cal, oggi: st.kgOggi, lim: st.limiti }, verdettoPeso(st), '|', base(st));
    console.log(proposteDieta(st));
    assert.equal(st.cal.tratti, 2);
    const meta = kcalPer(st, { kg: 82, giorni: 84, laf: st.laf });
    assert.ok(Math.abs(simula(st, { kcal: meta.kcal, laf: st.laf, giorni: 84 }).kg - 82) < 0.15);
    assert.ok(kcalPer(st, { kg: 60, giorni: 84, laf: st.laf }).fermo);
});
test('peso: chi è fragile non può scendere', () => {
    const st = statoPeso(giulia, OGGI);
    console.log(verdettoPeso(st), '|', base(st), st.imc, st.protetto, st.limiti, proposteDieta(st));
    const sotto = statoPeso({ ...giulia, bozza: { peso: '50' }, bozzaAt: new Date(OGGI).toISOString() }, OGGI);
    assert.equal(sotto.protetto, 'sottopeso');
    assert.ok(simula(sotto, { kcal: sotto.limiti.min, laf: sotto.laf, giorni: 60 }).kg > sotto.kgOggi - 0.2);
    assert.ok(proposteDieta(sotto).every((x) => x.bozza.kcal >= sotto.base.kcal));
});
test('paziente vuoto: nessun errore, dice cosa manca', () => {
    const st = statoPeso({ id: 'x', nome: 'A', cognome: 'B', sesso: 'F', visite: [] }, OGGI);
    assert.deepEqual(st.manca, ['peso', 'altezza', 'eta']);
    assert.ok(statoCarico({ id: 'x' }, OGGI).vuoto);
    assert.deepEqual(proposteDieta(st), []);
});
test('menù riscritto: kcal vicine, macro nel verso giusto', () => {
    const st = statoPeso(pino, OGGI);
    const b = { ...st.base, kcal: 1650, macro: spostaMacro(st.base.macro, 'p', 30) };
    const g = riscriviMenu(st.attuale.giorni, st.base.kcal, b);
    console.log(kcalMenu(st.attuale.giorni), '→', kcalMenu(g), g[0].meals.map((m) => m.items.map((i) => `${i.name} ${i.weight}`)));
    assert.ok(Math.abs(kcalMenu(g) - 1650) < 90);
    assert.equal(b.macro.p + b.macro.c + b.macro.f, 100);
});
test('salva una versione nuova e la toglie', () => {
    let d = db;
    const up = (f) => { d = f(d); };
    const st = statoPeso(pino, OGGI);
    const b = { ...st.base, kcal: 1650 };
    const r = salvaPiano({ st, bozza: b, giorni: riscriviMenu(st.attuale.giorni, 1800, b), arrivo: { t: OGGI + 84 * 864e5, kg: 81 }, onUpdateDb: up });
    const v = d.pazienti[0].visite[0];
    assert.equal(d.pazienti[0].visite.length, pino.visite.length + 1);
    assert.equal(v.dettagli.diet_targets.kcal, 1650);
    assert.ok(Math.abs(computeTdee(v.dettagli.diet_calc_data) - 1650) <= 3);
    assert.equal(statoPeso(d.pazienti[0], OGGI + 864e5).attuale.kcal, 1650);
    r.annulla();
    assert.deepEqual(d.pazienti[0].visite, pino.visite);
    const s2 = statoCarico(pino, OGGI);
    const r2 = salvaScheda({ st: s2, weeks: proietta(s2, s2.base).weeks, onUpdateDb: up });
    assert.equal(d.pazienti[0].allenamento.schede.length, 3);
    r2.annulla();
    assert.deepEqual(d.pazienti[0].allenamento, pino.allenamento);
});
test('confermare un piano oggi non cambia il peso stimato oggi', () => {
    let d = { pazienti: [pino] };
    const st = statoPeso(pino, OGGI);
    salvaPiano({ st, bozza: { ...st.base, laf: 1.8, kcal: 2100 }, giorni: st.attuale.giorni, arrivo: { t: OGGI + 84 * 864e5, kg: 80 }, onUpdateDb: (f) => { d = f(d); } });
    const v = d.pazienti[0].visite[0];
    v.data = '2026-12-22';
    const dopo = statoPeso(d.pazienti[0], OGGI + 864e5 / 2);
    assert.equal(dopo.attuale.laf, 1.8);
    assert.ok(Math.abs(dopo.kgOggi - st.kgOggi) < 0.1, `${st.kgOggi} → ${dopo.kgOggi}`);
});
test('tirando la linea le proteine restano in grammi', () => {
    const st = statoPeso(pino, OGGI);
    const b = { ...st.base, ...conKcal(st, st.base, 1500) };
    assert.ok(Math.abs(grammi(b.kcal, b.macro).p - grammi(st.base.kcal, st.base.macro).p) < 5);
    assert.equal(conKcal(st, b, st.base.kcal).macro, st.base.macro);
});
test('carico: progressione, fascia e gesto inverso', () => {
    const st = statoCarico(pino, OGGI);
    const p = proietta(st, st.base);
    console.log(verdettoCarico(st), p.punti, fascia(st, p.punti), proposteCarico(st), p.avvisi.slice(0, 3));
    assert.equal(p.weeks.length, 4);
    const l = levePer(st, st.base, { y: p.picco * 1.05, t: st.inizio + 5 * 7 * 864e5 });
    const arrivo = manico(proietta(st, l).punti).y;
    assert.ok(Math.abs(arrivo / (p.picco * 1.05) - 1) < 0.03);
    assert.equal(l.settimane, 7);
});
test('comando rapido', () => {
    const c = { peso: statoPeso(pino, OGGI), carico: statoCarico(pino, OGGI), pazienti: db.pazienti, faccia: 'peso' };
    const uno = (s) => interpreta(s, c)[0];
    assert.equal(uno('83,4').peso, 83.4);
    assert.equal(uno('-200').bozza.kcal, 1600);
    assert.equal(uno('1.650').bozza.kcal, 1650);
    assert.equal(uno('80 kg in 12 settimane').bozza.settimane, 12);
    assert.ok(uno('prot 1,8').bozza.macro.p > 30);
    assert.equal(uno('+3%').bozza.pct, 3);
    assert.equal(uno('6 settimane').bozza.settimane, 6);
    assert.equal(uno('giul').paziente, giulia.id);
    assert.equal(uno('impost').azione, 'impostazioni');
});
test('ponte: non esce nulla di personale', () => {
    const c = { peso: statoPeso(pino, OGGI), carico: statoCarico(pino, OGGI), paziente: pino, db };
    for (const d of DOMANDE) {
        const { testo, errore } = creaPacchetto({ ...c, domanda: d, faccia: d.faccia });
        assert.equal(errore, undefined);
        if (d.id === 'stallo') console.log(testo);
        for (const k of ['Pino', 'Citosi', '84.6', '84,6', '180 cm', '1988', 'Milano', 'rediabete', '2026', 'Panca', 'sovrappeso']) assert.ok(!testo.includes(k), k);
    }
    for (const t of ['Chiedo per Pino', 'pesa 84 kg', 'ha una dislipidemia', 'soffre di celiachia', 'è incinta', 'vive a milano', 'mia cugina Marta', 'scrivi a x@y.it']) assert.ok(controllaTesto(t, { paziente: pino, db }), t);
    assert.equal(controllaTesto('Conviene alzare prima le proteine o le uscite a piedi?', { paziente: pino, db }), '');
    assert.ok(creaPacchetto({ ...c, peso: { ...c.peso, eta: 15 }, domanda: DOMANDE[0], faccia: 'peso' }).errore);
});
test('ponte: risposte sporche', () => {
    const a = leggiRisposta('Ecco!\n```json\n{"proposte":[{"leva":"kcal_pct","valore":-6,"motivo":"x"},{"leva":"proteine_g_kg","valore":"1,8 g/kg",},{"leva":"magia","valore":3}],"avviso":"ok"}\n``` Ciao');
    assert.deepEqual(a.capite.map((x) => [x.leva, x.valore]), [['kcal_pct', -6], ['proteine_g_kg', 1.8]]);
    assert.equal(a.scartate.length, 1);
    const b = leggiRisposta('- Ridurrei le calorie del 5%\n- Porta le proteine a 1,8 g/kg\n- Bevi di più, 3 litri');
    assert.deepEqual(b.capite.map((x) => [x.leva, x.valore]), [['kcal_pct', -5], ['proteine_g_kg', 1.8]]);
    const t = leggiRisposta('{"proposte":[{"leva":"kcal_pct","valore":-6,"motivo":"x"},{"leva":"prot');
    assert.equal(t.capite.length, 1);
    assert.equal(leggiRisposta('non saprei').capite.length, 0);
    assert.equal(leggiRisposta('{"proposte":[{"leva":"kcal_pct","valore":-60}]}').capite.length, 0);
    const c = { peso: statoPeso(pino, OGGI), carico: statoCarico(pino, OGGI) };
    assert.equal(applicaLeva(a.capite[0], c).kcal, 1690);
});
test('ordine dei pazienti', () => assert.equal(giro(db, OGGI).length, 2));
