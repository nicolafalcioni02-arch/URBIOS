// Il giro intero, come succede davvero: piano del professionista → telefono → diario → messaggio cifrato → archivio → telefono nuovo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPatientVault, unlockPatientVault, startPatient } from '../runtime.js';
import { memoryKv } from '../../connect/persist/kv.js';
import { impacchetta } from '../../connect/offline/formato.js';
import { dietToDocument } from '../../connect/documents/dietDoc.js';
import { trainingToDocument } from '../../connect/documents/trainingDoc.js';
import { buildParti } from '../../connect/documents/outgoing.js';
import { vociScambio } from '../../connect/scambio/perPiano.js';
import { summarizeSets } from '../../components/patient/training/logic/trainingModel.js';
import { nuovaChiave } from '../../connect/scambio/chiavi.js';
import { apriMessaggi, applicaRapporti } from '../../connect/scambio/smista.js';
import { allenamenti, giornate, pesi, tutteLeNote } from '../../connect/scambio/letture.js';
import { sessionKey, mealKey, segnaSerie, cambiaSerie, togliSerie, togliSeduta, vociBase, metti, bozza, toolsOf, ymd } from '../ui/logic.js';

const PASS = 'passphrase di prova lunga', G = 86400000, ORA = Date.now(), fa = (n) => ymd(ORA - n * G);
const telefono = async (pass = PASS) => {
    const kv = memoryKv(), v = await createPatientVault(kv, pass, { terms: true, sync: true });
    const rt = await startPatient({ master: v.master, kv, consent: v.consent, iterazioni: 1000 });
    return { rt, riapri: async () => { await rt.stop(); return startPatient({ master: await unlockPatientVault(kv, pass), kv, iterazioni: 1000 }); } };
};
const serie = (n, reps, load, extra = {}) => Array.from({ length: n }, () => ({ reps, load, ...extra }));
const cibo = (name, weight, kcal, p, c, f) => ({ name, weight, kcal, p, c, f });
const scheda = { titolo: 'Forza', weeks: [{ title: 'Prima', days: [
    { title: 'Giorno A', exercises: [{ name: 'Panca piana', sets: [...serie(2, '8', '60'), { reps: '10', load: '40', tipo: 'drop' }] }, { name: 'Plank', sets: serie(2, '40 s', '') }, { name: 'Trazioni', sets: serie(2, 'max', '0') }] },
    { title: 'Giorno B', exercises: [{ name: 'Panca piana', sets: serie(2, '12', '50') }] },
] }] };
const giorniDieta = [
    { title: 'Allenamento', meals: [{ title: 'Colazione', items: [cibo('Avena', 60, 370, 13, 60, 7), cibo('Latte', 200, 46, 3, 5, 2)] }, { title: 'Pranzo', items: [cibo('Riso', 80, 350, 7, 79, 1), cibo('Pollo', 150, 110, 23, 0, 1)] }] },
    { title: 'Riposo', meals: [{ title: 'Colazione', items: [cibo('Pane', 50, 270, 9, 50, 3)] }, { title: 'Pranzo', items: [cibo('Farro', 80, 340, 15, 67, 2)] }] },
];
// come offline/prepara.js, che in Node non si carica (importa pezzi dell'interfaccia)
const S = 'c1.' + 's'.repeat(22), D = 'c1.' + 'd'.repeat(22);
const pacco = async (db, conDati = false) => impacchetta([
    ...[[S, trainingToDocument({ scheda, summarizeSets })], [D, dietToDocument({ days: giorniDieta })]].flatMap(([docId, doc]) => buildParti({ doc, link: { docId }, maxBytes: 60 * 1024, now: ORA }).msgs),
    ...(await vociScambio({ db, patient: db.pazienti[0], conDati, now: ORA })),
]);
const archivio = () => ({ scambio: { chiavi: [nuovaChiave()] }, pazienti: [{ id: 'p1', nome: 'Mario', cognome: 'Bianchi' }], appPaziente: { telefono: '3331234567', nome: 'Studio Rossi' }, utente: {} });
const collega = async (t, db) => { await t.rt.importa(await pacco(db)); await t.rt.scambio.impostaRipristino(PASS); };
// manda, incolla nell'archivio e segna inviato. → { db, esito, dati }
const invia = async (rt, db, now) => {
    const m = await rt.scambio.rapporto({ now }), aperti = await apriMessaggi(db, 'Ciao!\n' + m.testo);
    await rt.scambio.inviato(m);
    const r = applicaRapporti(db, aperti, now);
    return { db: r.db, esito: r.esiti[0], dati: aperti[0].dati };
};

test('giro ricco: ogni cosa arriva giusta, si corregge, non raddoppia e torna su un telefono nuovo', async () => {
    const t = await telefono(), { rt } = t;
    let db = archivio();
    await collega(t, db);
    const dieta = rt.docs.get(D).body.giorni;
    const A = sessionKey(S, 0, 0, fa(2)), B = sessionKey(S, 0, 1, fa(2)), rifatta = sessionKey(S, 0, 1, fa(1));
    const a = (ex, nome, date = fa(2)) => ({ key: A, ex, nome, date }), b = { key: B, ex: 0, nome: 'Panca piana', date: fa(2) }, r = { key: rifatta, ex: 0, nome: 'Panca piana', date: fa(1) };
    const pranzo = mealKey(D, 0, 1, fa(1));
    await rt.log.update((l) => {
        segnaSerie(l, a(0, 'Panca piana'), { kg: 60, reps: 8 }, 60);
        segnaSerie(l, a(0, 'Panca piana'), { kg: 62.5, reps: 7 }, 120);
        cambiaSerie(l, a(0, 'Panca piana'), 1, (x) => { x.drop = [{ kg: 40, reps: 10 }]; x.rpe = 9; });
        segnaSerie(l, a(1, 'Plank'), { kg: 0, reps: 40 }, 200);
        segnaSerie(l, a(1, 'Plank'), { kg: 0, reps: 45 }, 300);
        togliSerie(l, a(1, 'Plank'), 0);
        segnaSerie(l, a(2, 'Trazioni', fa(1)), { kg: 0, reps: 6 }, 400);          // già passata la mezzanotte
        segnaSerie(l, b, { kg: 50, reps: 12 }, 60);                                // stesso esercizio, stesso giorno, altra seduta
        segnaSerie(l, r, { kg: 30, reps: 12 }, 60);
        togliSeduta(l, rifatta, ['Panca piana']);
        segnaSerie(l, r, { kg: 55, reps: 10 }, 90);
        const tl = toolsOf(l);
        metti(l, mealKey(D, 1, 0, fa(1)), vociBase(dieta[1].pasti[0], tl));         // la colazione dell'altro giorno di dieta
        tl.prods = { 80: { ean: '80', n: 'Riso rosso', br: 'Marca', kcal: 340, p: 7.5, c: 76, f: 2.8 } }; tl.links = { Riso: '80' };
        const voci = vociBase(dieta[0].pasti[1], tl); voci[1].g = 100;
        metti(l, pranzo, [...voci, { n: 'Noci', g: 20, b: 100, kcal: 650, p: null, mm: { p: 15, c: 7, f: 65 } }]);
        bozza(l, mealKey(D, 0, 0, fa(0)), [{ ...vociBase(dieta[0].pasti[0], tl)[0], g: 999, n: 'BOZZA' }]);
        l.extras[fa(1)] = [{ n: 'Gelato', g: 100, kcal: 200, when: 'Sera', at: ORA - G, mm: { p: 4, c: 25, f: 10 } }];
        l.weights.push({ date: fa(2), kg: 8.5, at: ORA - 2 * G });
        tl.notes.push({ t: 'Venerdì fuori', at: ORA - G });
        tl.notePiano.push({ id: 'n1', il: ORA - G, tipo: 'esercizio', su: 'Panca piana', testo: 'spalla' });
        tl.urbios = { nome: 'SEGRETO', giorni: { [fa(1)]: { umore: 'SEGRETO' } } };
        tl.buys = [{ id: 1, n: 'SPESA' }]; tl.info = { Riso: { note: 'SPESA' } };
    });
    const app = await t.riapri();
    const uno = await invia(app, db, ORA);
    db = uno.db;
    const d1 = db.pazienti[0].dallApp;
    assert.deepEqual(uno.esito.nuovi, { allenamenti: 3, pasti: 2, extra: 1, pesi: 1, note: 2 });
    const sedute = Object.fromEntries(allenamenti(d1).map((x) => [x.id, x]));
    assert.deepEqual(sedute[A], { id: A, data: fa(2), scheda: 'Forza', giorno: 'Giorno A', sett: 1, min: 7, esercizi: [
        { n: 'Panca piana', i: 0, serie: [{ kg: 60, reps: 8 }, { kg: 62.5, reps: 7, rpe: 9, drop: [{ kg: 40, reps: 10 }] }] },
        { n: 'Plank', i: 1, serie: [{ kg: 0, reps: 45 }] },
        { n: 'Trazioni', i: 2, serie: [{ kg: 0, reps: 6 }] },
    ] });
    assert.deepEqual(sedute[rifatta].esercizi, [{ n: 'Panca piana', i: 0, serie: [{ kg: 55, reps: 10 }] }]);
    const [ieri] = giornate(d1), pr = ieri.pasti.find((x) => x.id === pranzo);
    assert.deepEqual(ieri.pasti.map((x) => [x.giorno, x.pasto]).sort(), [['Allenamento', 'Pranzo'], ['Riposo', 'Colazione']]);
    assert.deepEqual(pr.voci.map((v) => [v.n, v.g, v.was, v.a, v.p]), [['Riso rosso · Marca', 80, 'Riso', undefined, undefined], ['Pollo', 100, undefined, undefined, 150], ['Noci', 20, undefined, true, undefined]]);
    assert.equal(pr.kcal, 272 + 110 + 130);
    assert.deepEqual(pesi(d1), [{ data: fa(2), kg: 8.5 }]);
    assert.deepEqual(tutteLeNote(d1).map((n) => [n.tipo, n.su, n.testo]).sort(), [['esercizio', 'Panca piana', 'spalla'], ['generale', '', 'Venerdì fuori']]);

    // corregge e rimanda: si aggiorna, niente doppioni
    await app.log.update((l) => {
        l.weights = [{ date: fa(2), kg: 85, at: ORA }];
        togliSerie(l, a(0, 'Panca piana'), 0);
        metti(l, pranzo, l.meals[pranzo].list.slice(0, 2));
    });
    const due = await invia(app, db, ORA + 1000);
    db = due.db;
    const d2 = db.pazienti[0].dallApp;
    assert.deepEqual(due.esito.nuovi, { allenamenti: 0, pasti: 0, extra: 0, pesi: 0, note: 0 });
    assert.deepEqual(pesi(d2), [{ data: fa(2), kg: 85 }]);
    assert.equal(d2.allenamenti[A].esercizi[0].serie.length, 1);
    assert.equal(d2.pasti[pranzo].voci.length, 2);
    assert.equal(Object.keys(d2.allenamenti).length, 3);

    // telefono nuovo
    const nuovo = await telefono('un’altra passphrase nuova');
    await nuovo.rt.importa(await pacco(db, true));
    await nuovo.rt.scambio.ripristina(PASS);
    const vecchio = app.log.get(), log = nuovo.rt.log.get(), senzaIl = (l) => l.map(({ il, ...x }) => x);
    assert.deepEqual(Object.keys(log.sessions).sort(), Object.keys(vecchio.sessions).sort());
    for (const k of Object.keys(vecchio.sessions)) for (const [i, s] of Object.entries(vecchio.sessions[k].sets)) assert.deepEqual(log.sessions[k].sets[i], senzaIl(s));
    for (const k of Object.keys(vecchio.meals)) assert.deepEqual([log.meals[k].list, log.meals[k].items, log.meals[k].kcal], [vecchio.meals[k].list, vecchio.meals[k].items, vecchio.meals[k].kcal]);
    assert.deepEqual(log.extras, vecchio.extras);
    assert.deepEqual(log.weights.map((w) => [w.date, w.kg]), [[fa(2), 85]]);
    assert.deepEqual([log.tools.notes, log.tools.notePiano], [vecchio.tools.notes, vecchio.tools.notePiano]);
    // le due sedute dello stesso giorno stanno tutte e due nello storico della panca
    assert.deepEqual(log.hist['Panca piana'].map((h) => [h.date, h.sets.map((s) => s.kg)]), [[fa(2), [62.5, 50]], [fa(1), [55]]]);

    // e il diario ritrovato si usa subito: una serie in più è una sola, e il professionista non vede doppioni
    await nuovo.rt.log.update((l) => { segnaSerie(l, r, { kg: 57.5, reps: 8 }, 120); });
    assert.deepEqual([log.sessions[rifatta].sets[0].length, log.hist['Panca piana'][1].sets.length], [2, 2]);
    const tre = await invia(nuovo.rt, db, ORA + 2000);
    assert.deepEqual(tre.esito.nuovi, { allenamenti: 0, pasti: 0, extra: 0, pesi: 0, note: 0 });
    assert.equal(tre.db.pazienti[0].dallApp.allenamenti[rifatta].esercizi[0].serie.length, 2);
});

test('dal telefono non escono: ciò che ricorda URBIOS, le bozze, la spesa, l’ora di ogni serie', async () => {
    const { raccogli } = await import('../diario.js');
    const log = { sessions: { 'x|0|0|2026-12-20': { v: 2, pos: { ex: 0 }, sets: { 0: [{ kg: 0, reps: 40, il: 1766200000000 }] } } }, meals: {}, extras: {}, weights: [{ date: '2026-12-20', kg: 70, at: 5 }], hist: { X: [] }, last: {},
        tools: { nome: 'NO', urbios: { a: 'NO' }, bozze: { k: [{ n: 'NO' }] }, buys: [{ n: 'NO' }], prods: { 1: { n: 'NO' } }, info: { x: 'NO' }, notes: [], notePiano: [], visit: null } };
    const fuori = raccogli({ log, documento: () => null, cosa: { allenamenti: true, pasti: true, pesi: true, note: true } });
    assert.deepEqual(Object.keys(fuori).sort(), ['allenamenti', 'controllo', 'extra', 'note', 'pasti', 'pesi']);
    assert.ok(!/NO|1766200000000/.test(JSON.stringify(fuori)));
});

test('recupero: lo storico di un esercizio tiene tutti gli allenamenti, non solo gli ultimi 12', async () => {
    const { applica } = await import('../diario.js');
    const log = { sessions: {}, meals: {}, extras: {}, weights: [], hist: {}, last: {}, tools: {} }, giorni = Array.from({ length: 18 }, (_, i) => fa(i * 2));
    applica(log, { allenamenti: giorni.map((data) => ({ id: `s|0|0|${data}`, data, esercizi: [{ n: 'Panca piana', i: 0, serie: [{ kg: 60, reps: 8 }] }] })), pasti: [], extra: [], pesi: [], note: [] });
    assert.deepEqual(log.hist['Panca piana'].map((h) => h.date), giorni.reverse());
});

test('ciò che il professionista ha escluso non esce: senza note, neanche il prossimo controllo', async () => {
    const { raccogli } = await import('../diario.js');
    const log = { sessions: {}, meals: {}, extras: {}, weights: [], tools: { visit: '2027-01-10', notes: [{ t: 'x', at: 1 }], notePiano: [] } };
    const con = (note) => raccogli({ log, documento: () => null, cosa: { allenamenti: true, pasti: true, pesi: true, note } });
    assert.equal(con(true).controllo, '2027-01-10');
    assert.deepEqual([con(false).controllo, con(false).note], [null, []]);
});

test('un diario della versione online (578097b) si legge, si manda e si continua', async () => {
    const t = await telefono(), db = archivio(), key = sessionKey(S, 0, 0, fa(3)), s1 = { kg: 60, reps: 8, rpe: 7 };
    await collega(t, db);
    await t.rt.log.update((l) => {
        l.sessions[key] = { sets: { 0: [s1] }, started: ORA - 3 * G, pos: { ex: 0 }, secs: 600 };
        l.hist['Panca piana'] = [{ date: fa(3), sets: [s1] }]; l.last['Panca piana'] = 60;
        l.meals[mealKey(D, 0, 0, fa(3))] = { items: [70, 200], list: [{ n: 'Avena', kcal: 222, b: 60, g: 70 }, { n: 'Latte', kcal: 92, b: 200, g: 200 }], kcal: 351, at: ORA - 3 * G };
    });
    const app = await t.riapri();
    await app.log.update((l) => cambiaSerie(l, { key, ex: 0, nome: 'Panca piana' }, 0, (x) => { x.kg = 65; }));
    assert.equal(app.log.get().hist['Panca piana'][0].sets[0].kg, 65);
    const { esito, dati } = await invia(app, db, ORA);
    assert.deepEqual([esito.nuovi.allenamenti, esito.nuovi.pasti], [1, 1]);
    assert.deepEqual(dati.allenamenti[0].esercizi, [{ n: 'Panca piana', i: 0, serie: [{ kg: 65, reps: 8, rpe: 7 }] }]);
    assert.deepEqual([dati.pasti[0].pasto, dati.pasti[0].kcal, dati.pasti[0].voci.map((v) => v.g)], ['Colazione', 351, [70, 200]]);
});

test('un anno di diario: il messaggio sta nel limite e dice da che giorno parte', async () => {
    const t = await telefono(), db = archivio();
    await collega(t, db);
    let n = 7; const caso = (a, b) => a + (n = (n * 16807) % 2147483647) % (b - a + 1);
    await t.rt.log.update((l) => {
        const dieta = t.rt.docs.get(D).body.giorni;
        for (let g = 365; g >= 0; g--) {
            for (let m = 0; m < 2; m++) metti(l, mealKey(D, g % 2, m, fa(g)), vociBase(dieta[g % 2].pasti[m], toolsOf(l)).map((v) => ({ ...v, g: caso(3, 30) * 10 })));
            l.extras[fa(g)] = [0, 1].map((k) => ({ n: 'Fuori ' + caso(1, 90), g: caso(20, 300), kcal: caso(50, 900), when: 'Sera', at: ORA - g * G + k }));
            l.weights.push({ date: fa(g), kg: caso(700, 760) / 10, at: ORA - g * G });
            for (let e = 0; e < 3; e++) for (let s = 0; s < 4; s++) segnaSerie(l, { key: sessionKey(S, 0, 0, fa(g)), ex: e, nome: ['Panca piana', 'Plank', 'Trazioni'][e], date: fa(g) }, { kg: caso(8, 40) * 2.5, reps: caso(5, 15), rpe: caso(5, 10) }, 3000);
        }
    });
    const m = await t.rt.scambio.rapporto({ now: ORA });
    assert.ok(m.testo.length <= 60000 && m.tagliato, `${m.testo.length} ${m.tagliato}`);
    await t.rt.scambio.inviato(m);
    const [aperto] = await apriMessaggi(db, m.testo), arch = applicaRapporti(db, [aperto], ORA).db.pazienti[0].dallApp;
    assert.equal(arch.tagliato, m.tagliato);
    assert.equal(Object.values(arch.allenamenti).map((x) => x.data).sort()[0], m.tagliato);
    assert.equal((await t.rt.scambio.rapporto({ now: ORA + G })).tagliato, null);   // il secondo non ripete l'avviso
});
