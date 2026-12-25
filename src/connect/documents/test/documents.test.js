import test from 'node:test';
import assert from 'node:assert/strict';
import { dietToDocument } from '../dietDoc.js';
import { microPer } from '../micro.js';
import { validateMessage } from '../../sync/message.js';
import { trainingToDocument } from '../trainingDoc.js';
import { buildPut, buildParti, forbiddenTermsOf } from '../outgoing.js';
import { secondaria, unisci } from '../parti.js';
import { encodeMessage } from '../../sync/message.js';

const MAX = 1024 * 1024;
const days = [{ id: 'x', title: 'Giorno 1', meals: [{ id: 'm', title: 'Colazione', items: [{ id: 'i', name: 'Avena', weight: 40.5, kcal: 372, p: 13, c: 60, f: 7 }, { id: 'j', name: '', weight: 10 }] }, { id: 'v', title: 'Vuoto', items: [] }] }];
const sets = (a) => ({ serie: `${a.length} × 8`, load: '60', pct: '', rpe: '8', tempo: '', rec: '90"', notes: [] });

test('dieta: solo voci utili, numeri interi, nessun dato clinico', () => {
    const d = dietToDocument({ days, targets: { isConfigured: true, kcal: 1800.4, p: 20, c: 50, f: 30 }, calcData: { weight: 80, sex: 'M' } });
    assert.deepEqual(d.body.obiettivo, { kcal: 1800, p: 90, c: 225, f: 60 }); // percentuali del piano → grammi sul telefono
    assert.equal(d.body.giorni[0].pasti.length, 1);
    assert.deepEqual(d.body.giorni[0].pasti[0].voci, [{ n: 'Avena', g: 41, kcal: 151, mm: { p: 13, c: 60, f: 7 } }]);
    assert.equal(d.body.obiettivo.kcal, 1800);
    assert.ok(!JSON.stringify(d).includes('weight'));
    assert.doesNotThrow(() => encodeMessage(buildPut({ doc: d, forbidden: [], maxBytes: MAX }).msg, MAX));
    assert.throws(() => dietToDocument({ days: [], targets: null }));
});

test('dieta: alternative, indicazioni e integratori arrivano; il «perché» dell’integratore no', () => {
    const item = { name: 'Pasta', weight: 80, kcal: 350, subs: [{ name: 'Riso', weight: '75,5', kcal: 360 }, { name: '', weight: 10, kcal: 100 }] };
    const d = dietToDocument({ days: [{ meals: [{ title: 'Pranzo', items: [{ name: '' }, item] }] }], targets: null, notes: 'Bevi acqua\n\n Mangia piano ', supplements: [{ name: 'Vitamina D', dose: '2000 UI', when: 'colazione', why: 'carenza' }, { name: ' ' }] });
    assert.deepEqual(d.body.giorni[0].pasti[0].alternative, [{ i: 0, n: 'Riso', g: 76, kcal: 272 }]);
    assert.deepEqual(d.body.indicazioni, ['Bevi acqua', 'Mangia piano']);
    assert.deepEqual(d.body.integratori, [{ nome: 'Vitamina D', dose: '2000 UI', quando: 'colazione' }]);
    assert.ok(!JSON.stringify(d).includes('carenza'));
    assert.doesNotThrow(() => encodeMessage(buildPut({ doc: d, forbidden: [], maxBytes: MAX }).msg, MAX));
    assert.throws(() => buildPut({ doc: d, forbidden: ['piano'], maxBytes: MAX }), (e) => e.code === 'IDENTIFIERS'); // il controllo nomi vale anche per le indicazioni
});

test('scheda: niente cliente/obiettivo; esercizi vuoti scartati', () => {
    const scheda = { titolo: 'Forza A', cliente: 'Mario Rossi', obiettivo: 'dimagrire', weeks: [{ title: '', kind: 'deload', days: [{ title: '', exercises: [{ name: 'Squat', sets: [{}, {}, {}], note: 'ok' }, { name: ' ', sets: [] }] }] }] };
    const d = trainingToDocument({ scheda, summarizeSets: sets });
    const s = JSON.stringify(d);
    assert.ok(!s.includes('Mario') && !s.includes('dimagrire'));
    assert.equal(d.body.settimane[0].scarico, true);
    assert.equal(d.body.settimane[0].giorni[0].esercizi.length, 1);
    assert.equal(d.body.settimane[0].giorni[0].esercizi[0].serie, '3 × 8');
    assert.equal(d.title, 'Forza A');
    assert.ok(!('sesso' in d.body));   // non scritto in anagrafica: non si inventa
    assert.equal(trainingToDocument({ scheda, summarizeSets: sets, sesso: 'F' }).body.sesso, 'F');
    assert.ok(!('sesso' in trainingToDocument({ scheda, summarizeSets: sets, sesso: 'altro' }).body));
    assert.throws(() => trainingToDocument({ scheda: { weeks: [] }, summarizeSets: sets }));
});

test('invio: revisioni crescenti con lo stesso docId; il nome del paziente blocca', () => {
    const doc = dietToDocument({ days, targets: null });
    const a = buildPut({ doc, link: null, maxBytes: MAX });
    const b = buildPut({ doc, link: a.link, maxBytes: MAX });
    assert.ok(b.msg.rev > a.msg.rev); assert.equal(b.msg.parentRev, a.msg.rev); assert.deepEqual([a.link.n, b.link.n], [1, 2]);
    assert.equal(a.msg.docId, b.msg.docId); assert.notEqual(a.msg.ref, b.msg.ref);
    const forbidden = forbiddenTermsOf({ nome: 'Mario', cognome: 'Rossi' });
    const bad = dietToDocument({ days: [{ title: 'Dieta Rossi', meals: [{ title: 'Pranzo', items: [{ name: 'Pasta', weight: 80, kcal: 350 }] }] }], targets: null });
    assert.throws(() => buildPut({ doc: bad, forbidden, maxBytes: MAX }), (e) => e.code === 'IDENTIFIERS');
    assert.throws(() => buildPut({ doc, maxBytes: 20 }));
});

test('scheda: i drop set viaggiano con l\'esercizio e il messaggio resta entro la profondità ammessa', () => {
    const scheda = { titolo: 'Drop', weeks: [{ days: [{ exercises: [{ name: 'Curl', sets: [{ reps: '12', load: '12' }, { tipo: 'drop', reps: '10', load: '8' }, { tipo: 'drop', reps: '10', load: '6' }] }, { name: 'Squat', sets: [{}] }] }] }] };
    const d = trainingToDocument({ scheda, summarizeSets: sets });
    const [curl, squat] = d.body.settimane[0].giorni[0].esercizi;
    assert.equal(curl.drop, '0|10|8;0|10|6');
    assert.ok(!('drop' in squat));
    assert.doesNotThrow(() => encodeMessage(buildPut({ doc: d, link: null, maxBytes: MAX }).msg));
});

test('vitamine e minerali: una volta per alimento, ricette pesate, dentro i limiti del messaggio', () => {
    const db = { Pasta: { iron: 1.5, calcium: 20 }, Pomodoro: { vitamin_c: 24, calcium: 10 } };
    const items = [
        { name: 'Pasta', weight: 80, kcal: 350 },
        { name: 'Sugo', weight: 100, kcal: 60, recipeBase: 200, recipeParts: [{ name: 'Pomodoro', grams: 150 }, { name: 'Pasta', grams: 50 }] },
        { name: 'Sconosciuto', weight: 10, kcal: 1 },
    ];
    const giorno = { title: 'G', meals: [{ title: 'Pranzo', items }, { title: 'Cena', items }] };
    const d = dietToDocument({ days: Array.from({ length: 7 }, () => giorno), targets: null, foodOf: (n) => db[n] });
    assert.deepEqual(d.body.micro.map((x) => x.n), ['Pasta', 'Sugo']);
    const sugo = microPer(d.body.micro[1].v, 100);
    assert.equal(sugo.find((x) => x.nome === 'Vitamina C').q, 18);
    assert.equal(sugo.find((x) => x.nome === 'Calcio').q, 12.5);
    assert.equal(microPer(d.body.micro[0].v, 80).find((x) => x.nome === 'Ferro').q, 1.2);
    validateMessage({ v: 1, t: 'doc.put', kind: 'diet', docId: 'c1.' + 'a'.repeat(22), ref: 'b'.repeat(22), rev: 1, parentRev: null, title: d.title, at: 1, body: d.body });
    assert.equal(dietToDocument({ days: [giorno], targets: null }).body.micro, undefined);
});

test('scheda lunga: divisa in parti che passano tutte, ricomposta intera e nello stesso ordine', () => {
    const esercizi = Array.from({ length: 10 }, (_, i) => ({ nome: 'Distensioni su panca inclinata ' + i, serie: '4 × 8-10', carico: '62,5', note: 'Controlla la discesa e tieni le scapole addotte' }));
    const settimane = Array.from({ length: 12 }, (_, w) => ({ titolo: 'Settimana ' + (w + 1), giorni: Array.from({ length: 6 }, () => ({ titolo: 'G', esercizi })) }));
    const doc = { kind: 'training', title: 'Scheda', body: { settimane } };
    const max = 80 * 1024, uno = buildParti({ doc, maxBytes: max, now: 1e12 });
    assert.ok(uno.msgs.length > 1);
    for (const m of uno.msgs) assert.ok(encodeMessage(m, max).length <= 40 * 1024);
    assert.equal(new Set(uno.msgs.map((m) => m.rev)).size, 1);
    const arrivati = [...uno.msgs].reverse();                               // l'ordine di arrivo non conta
    const capo = arrivati.find((m) => !secondaria(m));
    assert.deepEqual(unisci(capo, arrivati).body, { settimane });
    const primaSola = unisci(capo, [capo]).body.settimane;                  // parti mancanti: le prime settimane, senza buchi
    assert.deepEqual(primaSola, settimane.slice(0, primaSola.length));
    const due = buildParti({ doc, link: uno.link, maxBytes: max, now: 1e12 });
    assert.deepEqual(due.msgs.map((m) => m.docId), uno.msgs.map((m) => m.docId));
    assert.ok(due.msgs[0].rev > uno.msgs[0].rev);
    const corta = buildParti({ doc: { ...doc, body: { settimane: settimane.slice(0, 1) } }, link: due.link, maxBytes: max });
    assert.equal(corta.msgs.length, 1);
    assert.equal(corta.msgs[0].body.parte, undefined);
});

test('carico calcolato da percentuale e massimale: parte il numero, non il massimale; quello scritto resta', () => {
    const sets = (s) => ({ serie: `${s.length} serie`, load: s.map((x) => x.load || '').join('/'), rec: '' });
    const scheda = { titolo: 'S', weeks: [{ days: [{ exercises: [{ name: 'Panca', sets: [{ pct: '75' }, { pct: '80', load: '70' }, {}] }] }] }] };
    const d = trainingToDocument({ scheda, summarizeSets: sets, caricoDi: (nome, pct) => (nome === 'Panca' ? Number(pct) : null) });
    assert.equal(d.body.settimane[0].giorni[0].esercizi[0].carico, '75/70/');
    assert.equal(scheda.weeks[0].days[0].exercises[0].sets[0].load, undefined);   // la scheda del professionista non cambia
});

test('riscaldamento e defaticamento partono con ripetizioni, carico ed esercizio', () => {
    const sets = () => ({ serie: '1 serie', load: '', rec: '' });
    const scheda = { titolo: 'S', weeks: [{ days: [{ exercises: [{ name: 'Squat', sets: [{ tipo: 'riscaldamento', reps: '10', load: '20' }, { tipo: 'riscaldamento', reps: '8', ex: 'Cyclette' }, { reps: '10' }, { tipo: 'defaticamento', reps: '5', ex: 'Camminata' }] }] }] }] };
    const e = trainingToDocument({ scheda, summarizeSets: sets, minuti: (n) => n === 'Camminata' }).body.settimane[0].giorni[0].esercizi[0];
    assert.equal(e.risc, '10|20|;8||Cyclette');
    assert.equal(e.defat, '5 min||Camminata');
});

test('scheda divisa: una parte di un\'altra versione non si mescola con quella corrente', () => {
    const esercizi = Array.from({ length: 10 }, (_, i) => ({ nome: 'Distensioni su panca inclinata ' + i, serie: '4 × 8-10', note: 'Controlla la discesa e tieni le scapole addotte' }));
    const fai = (carico) => Array.from({ length: 16 }, () => ({ giorni: Array.from({ length: 6 }, () => ({ titolo: 'G', esercizi: esercizi.map((e) => ({ ...e, carico })) })) }));
    const uno = buildParti({ doc: { kind: 'training', title: 'S', body: { settimane: fai('50') } }, maxBytes: 80 * 1024, now: 1e12 });
    const due = buildParti({ doc: { kind: 'training', title: 'S', body: { settimane: fai('30') } }, link: uno.link, maxBytes: 80 * 1024, now: 2e12 });
    for (const [capo, altre] of [[due.msgs[0], uno.msgs.slice(1)], [uno.msgs[0], due.msgs.slice(1)]]) {
        const visto = unisci(capo, [capo, ...altre]).body.settimane;
        assert.deepEqual(visto, capo.body.settimane);                       // solo la sua prima parte, niente dell'altra
    }
});
