// App paziente (logica): cassaforte, piani dal QR o dal messaggio, scambio col professionista, ripristino.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPatientVault, apriTelefono, unlockPatientVault, startPatient, hasVault, scordaTelefono, CONSENT_VERSION } from '../runtime.js';
import { createVault } from '../../storage/cryptoVault.js';
import { utf8 } from '../../connect/crypto/bytes.js';
import { memoryKv } from '../../connect/persist/kv.js';
import { impacchetta, apri } from '../../connect/offline/formato.js';
import { nuovaChiave } from '../../connect/scambio/chiavi.js';
import { vociScambio } from '../../connect/scambio/perPiano.js';
import { trovaRapporti, apriRapporto } from '../../connect/scambio/rapporto.js';
import { unisciRapporto } from '../../connect/scambio/unisci.js';
import { pulisci } from '../../connect/scambio/validare.js';

const PASS = 'passphrase di prova lunga';
const consenso = { terms: true, sync: true };
const telefono = async () => {
    const kv = memoryKv(), v = await createPatientVault(kv, consenso);
    const apriApp = async () => startPatient({ master: await apriTelefono(kv), kv, iterazioni: 1000 });
    return { kv, rt: await startPatient({ master: v.master, kv, consent: v.consent, iterazioni: 1000 }), apriApp };
};
const doc = (rev, titolo, kcal = 100) => ({ v: 1, t: 'doc.put', ref: 'r'.repeat(22), docId: 'c1.' + 'd'.repeat(22), kind: 'diet', rev, parentRev: null, title: titolo, at: rev,
    body: { giorni: [{ titolo: 'Lunedì', pasti: [{ nome: 'Pranzo', voci: [{ n: 'Riso', g: 80, kcal }] }] }] } });
const studioDb = () => ({ scambio: { chiavi: [nuovaChiave()] }, pazienti: [{ id: 'p1' }], appPaziente: { telefono: '3331234567', nome: 'Studio Rossi' }, utente: {} });
const pacco = async (db, patient, docs = [doc(1, 'Dieta')], conDati = false) => impacchetta([...docs, ...(await vociScambio({ db, patient, conDati }))]);

test('accesso: serve il consenso, poi si entra senza scrivere niente', async () => {
    const kv = memoryKv();
    await assert.rejects(createPatientVault(kv, { terms: true }), /CONSENSO/);
    assert.equal(await hasVault(kv), false);
    const v = await createPatientVault(kv, consenso);
    assert.equal(v.consent.version, CONSENT_VERSION);
    assert.deepEqual(await apriTelefono(kv), v.master);
    assert.notDeepEqual((await createPatientVault(memoryKv(), consenso)).master, v.master);
});

test('chi aveva la passphrase la scrive un’ultima volta e ritrova il diario', async () => {
    const kv = memoryKv(), { master, keyBlock } = await createVault(PASS);
    await kv.put('vault', utf8(JSON.stringify({ keyBlock })));
    const prima = await startPatient({ master, kv, consent: { version: '2026-12-v4', at: 1, terms: true, sync: true } });
    await prima.log.update((l) => { l.weights.push({ date: '2026-12-20', kg: 70, at: 1 }); });
    await prima.stop();
    assert.equal(await apriTelefono(kv), null);
    await assert.rejects(unlockPatientVault(kv, 'sbagliata sbagliata'), /WRONG_SECRET/);
    assert.equal(await apriTelefono(kv), null);
    await unlockPatientVault(kv, PASS);
    const dopo = await startPatient({ master: await apriTelefono(kv), kv });
    assert.equal(dopo.log.get().weights[0].kg, 70);
    assert.ok(dopo.consensoDaRinnovare());
});

test('piano dal QR: entra, non raddoppia, l’aggiornamento sostituisce, resta dopo la riapertura', async () => {
    const { rt, apriApp } = await telefono();
    const uno = await impacchetta([doc(10, 'Prima')]);
    assert.deepEqual((await rt.importa(uno)).kinds, ['diet']);
    assert.equal((await rt.importa(uno)).nuovi, 0);
    await rt.importa(await impacchetta([doc(20, 'Seconda')]));
    assert.equal((await rt.importa(uno)).vecchi, 1);
    await rt.stop();
    const dopo = await apriApp();
    assert.equal(dopo.docs.list().length, 1);
    assert.equal(dopo.docs.list()[0].title, 'Seconda');
});

test('giro completo: piano → diario → messaggio → archivio → telefono nuovo → diario ritrovato', async () => {
    const db = studioDb(), paziente = db.pazienti[0];
    const uno = await telefono();
    await uno.rt.importa(await pacco(db, paziente));
    await uno.rt.scambio.impostaRipristino(PASS);
    assert.equal(uno.rt.scambio.stato().studio.tel, '393331234567');
    const oggi = new Date().toISOString().slice(0, 10), id = 'c1.' + 'd'.repeat(22);
    await uno.rt.log.update((l) => {
        l.meals[`${id}|0|0|${oggi}`] = { items: [90], list: [{ n: 'Farro', g: 90, b: 80, kcal: 100, was: 'Riso' }], kcal: 113, at: Date.now() };
        l.weights.push({ date: oggi, kg: 70.4, at: Date.now() });
        l.sessions[`t|0|0|${oggi}`] = { sets: { 0: [{ kg: 40, reps: 8, rpe: 7, note: 'spalla' }] }, secs: 600 };
        l.tools.notes.push({ t: 'Venerdì fuori casa', at: Date.now() });
        l.tools.notePiano.push({ id: 'n1', il: Date.now(), tipo: 'pasto', su: 'Pranzo', testo: 'troppo abbondante' });
        l.tools.prods = { 800: { n: 'Yogurt' } };
    });
    const msg = await uno.rt.scambio.rapporto({ messaggio: 'Tutto ok' });
    assert.deepEqual(msg.conteggi, { allenamenti: 1, pasti: 1, pesi: 1, note: 2 });
    assert.ok(!msg.testo.includes('Farro'));
    await uno.rt.scambio.inviato(msg);
    const r = await apriRapporto(db, trovaRapporti(msg.testo)[0]);
    const { dallApp } = unisciRapporto(null, r.dati);
    assert.equal(dallApp.messaggi[0].testo, 'Tutto ok');
    assert.equal(Object.values(dallApp.pasti)[0].pasto, 'Pranzo');
    assert.equal(Object.values(dallApp.pasti)[0].voci[0].was, 'Riso');
    assert.ok(dallApp.rp);
    await uno.rt.stop();
    const riaperto = await uno.apriApp();
    assert.deepEqual(riaperto.log.get().tools.prods, { 800: { n: 'Yogurt' } });

    // telefono nuovo: il professionista ridà piano e diario in un messaggio
    const due = await telefono();
    const paz = { ...paziente, dallApp };
    const esito = await due.rt.importa(await pacco(db, paz, [doc(1, 'Dieta')], true));
    assert.ok(esito.ripristino);
    await assert.rejects(due.rt.scambio.ripristina('un’altra passphrase nuova'), /PASSPHRASE/);
    assert.ok(await due.rt.scambio.ripristina(PASS) >= 5);
    const log = due.rt.log.get();
    assert.equal(log.weights[0].kg, 70.4);
    assert.equal(log.meals[`${id}|0|0|${oggi}`].kcal, 113);
    assert.equal(log.sessions[`t|0|0|${oggi}`].sets[0][0].note, 'spalla');
    assert.equal(log.tools.notePiano[0].testo, 'troppo abbondante');
    assert.equal(due.rt.scambio.stato().ripristinoInAttesa, false);
});

test('un altro professionista non diventa destinatario senza conferma', async () => {
    const a = studioDb(), b = studioDb(), t = await telefono();
    await t.rt.importa(await pacco(a, a.pazienti[0]));
    const pk = t.rt.scambio.stato().studio.pk;
    const falso = await pacco(b, b.pazienti[0], [doc(99, 'Altro')]);
    const esito = await t.rt.importa(falso);
    assert.ok(esito.cambio);
    assert.equal(t.rt.docs.list()[0].title, 'Dieta');
    await t.rt.importa(falso, { destinatario: 'lascia' });
    assert.equal(t.rt.scambio.stato().studio.pk, pk);
    assert.equal(t.rt.docs.list()[0].title, 'Altro');
    await t.rt.importa(falso, { destinatario: 'nuovo' });
    assert.notEqual(t.rt.scambio.stato().studio.pk, pk);
});

test('stesso studio, scheda di un’altra persona: il destinatario non cambia da solo', async () => {
    const db = { ...studioDb(), pazienti: [{ id: 'p1' }, { id: 'p2' }] }, t = await telefono();
    await t.rt.importa(await pacco(db, db.pazienti[0]));
    const pid = t.rt.scambio.stato().studio.pid;
    const altro = await pacco(db, db.pazienti[1], [doc(5, 'Suo')]);
    assert.equal((await t.rt.importa(altro)).cambio.tipo, 'persona');
    await t.rt.importa(altro, { destinatario: 'lascia' });
    assert.equal(t.rt.scambio.stato().studio.pid, pid);
});

test('un piano importato mentre si prepara il recupero non si perde', async () => {
    const db = studioDb(), t = await telefono();
    const chiave = t.rt.scambio.impostaRipristino(PASS);
    await t.rt.importa(await pacco(db, db.pazienti[0]));
    await chiave;
    assert.ok(t.rt.scambio.stato().studio);
});

test('consenso vecchio: si chiede di riaccettarlo, poi resta', async () => {
    const kv = memoryKv(), v = await createPatientVault(kv, consenso);
    const rt = await startPatient({ master: v.master, kv, consent: { ...v.consent, version: '2026-12-v2' } });
    assert.ok(rt.consensoDaRinnovare());
    await rt.rinnovaConsenso();
    await rt.stop();
    assert.equal((await startPatient({ master: await apriTelefono(kv), kv })).consensoDaRinnovare(), false);
});

test('pasto recuperato: macro, aggiunte e voci del piano restano com’erano', async () => {
    const { raccogli, applica } = await import('../diario.js');
    const vuoto = () => ({ sessions: {}, meals: {}, extras: {}, weights: [], hist: {}, last: {}, tools: {} });
    const log = vuoto();
    log.meals['d|0|0|2026-12-20'] = { items: [80, 30], kcal: 200, list: [{ n: 'Riso', g: 90, b: 80, kcal: 100, p: 80, mm: { p: 7, c: 80, f: 1 }, piano: true }, { n: 'Noci', g: 30, b: 30, kcal: 90, p: null, mm: { p: 15, c: 7, f: 65 } }] };
    log.extras['2026-12-20'] = [{ n: 'Gelato', g: 100, kcal: 200, when: 'sera', at: 5, mm: { p: 4, c: 25, f: 10 } }];
    const d = pulisci(raccogli({ log, documento: () => null, cosa: { pasti: true } }));
    const nuovo = vuoto();
    applica(nuovo, d);
    assert.deepEqual(nuovo.meals['d|0|0|2026-12-20'].list, log.meals['d|0|0|2026-12-20'].list);
    assert.deepEqual(nuovo.extras['2026-12-20'][0].mm, { p: 4, c: 25, f: 10 });
});

test('promemoria: solo quando è ora e c’è qualcosa di nuovo', async () => {
    const db = studioDb(), t = await telefono();
    await t.rt.importa(await pacco(db, db.pazienti[0]));
    const tra = (g) => Date.now() + g * 86400000;
    assert.equal(t.rt.scambio.daAggiornare(tra(8)), null);
    await t.rt.log.update((l) => { l.weights.push({ date: new Date().toISOString().slice(0, 10), kg: 70, at: Date.now() }); });
    assert.equal(t.rt.scambio.daAggiornare(), null);
    assert.equal(t.rt.scambio.daAggiornare(tra(8)).nome, 'Studio Rossi');
});

test('voci non ammesse o rotte ⇒ piano rifiutato per intero', async () => {
    await assert.rejects(apri(await impacchetta([{ v: 1, t: 'doc.withdraw', ref: 'r'.repeat(22), docId: 'c1.' + 'd'.repeat(22), rev: 1 }])));
    await assert.rejects(apri(await impacchetta([doc(1, 'x'), { t: 'studio', v: 1, pk: 'corta' }])));
    await assert.rejects(apri(await impacchetta([{ t: 'ripristino', v: 1, box: '<script>' }])));
});

test('superserie: si alterna una serie a testa e si riposa solo a fine giro; drop set letti dalla scheda', async () => {
    const { avanti, frontiera, parseDrop, parseSets, testoDrop } = await import('../ui/logic.js');
    const list = [{ n: 3, ss: 'A' }, { n: 2, ss: 'A' }, { n: 2, ss: '' }], fatte = [0, 0, 0], giro = [];
    let p = frontiera(list, (j) => fatte[j]);
    while (p) {
        fatte[p.ex]++;
        const poi = avanti(list, (j) => fatte[j], p.ex, p.set);
        giro.push(`${p.ex}.${p.set}${poi && poi.riposo ? '+' : ''}`);
        p = poi;
    }
    assert.deepEqual(giro, ['0.0', '1.0+', '0.1', '1.1+', '0.2+', '2.0+', '2.1']);
    assert.deepEqual(parseSets('3 × 12 + 2 drop'), { n: 3, reps: '12' });
    const d = parseDrop('2|10|8;2|10|6');
    assert.deepEqual(d, [{ dopo: 2, reps: '10', carico: '8' }, { dopo: 2, reps: '10', carico: '6' }]);
    assert.equal(testoDrop(d, 3), 'Drop set dopo la 3ª serie: 8 kg × 10, poi 6 kg × 10');
    assert.deepEqual(parseDrop(undefined), []);
});

test('tempo di esecuzione: uno per serie se diversi, intero se scritto con le barre', async () => {
    const { tempoOfSet } = await import('../ui/logic.js');
    assert.equal(tempoOfSet('3-1-1-0 / 2-0-1-0', 1), '2-0-1-0');
    assert.equal(tempoOfSet('– / 3-1-1-0', 0), '');
    assert.equal(tempoOfSet('3/1/1/0', 1), '3/1/1/0');
    assert.equal(tempoOfSet('3 / 1 / 1 / 0', 2), '3 / 1 / 1 / 0');
    assert.equal(tempoOfSet(undefined, 0), '');
});


const scheda = (rev, nomi) => ({ v: 1, t: 'doc.put', ref: 'r'.repeat(22), docId: 'c1.' + 's'.repeat(22), kind: 'training', rev, parentRev: null, title: 'Forza', at: rev,
    body: { settimane: [{ giorni: [{ titolo: 'Giorno A', esercizi: nomi.map((nome) => ({ nome, serie: '3' })) }] }] } });

test('scheda cambiata: il diario già fatto tiene i nomi di allora', async () => {
    const { rt } = await telefono(), db = studioDb(), id = 'c1.' + 's'.repeat(22), oggi = `${id}|0|0|2026-12-20`;
    await rt.importa(await pacco(db, db.pazienti[0], [scheda(1, ['Squat', 'Panca'])]));
    await rt.log.update((l) => { l.sessions[oggi] = { sets: { 0: [{ kg: 100 }], 1: [{ kg: 60 }] } }; });
    await rt.importa(await pacco(db, db.pazienti[0], [scheda(2, ['Panca', 'Squat'])]));
    const [bytes] = trovaRapporti((await rt.scambio.rapporto({ now: Date.parse('2026-12-21') })).testo);
    const { dati } = await apriRapporto(db, bytes);
    assert.deepEqual(dati.allenamenti[0].esercizi.map((e) => [e.n, e.serie[0].kg]), [['Squat', 100], ['Panca', 60]]);
});

test('chiusura con un salvataggio in coda: il diario resta leggibile', async () => {
    const { rt, apriApp } = await telefono();
    const scritto = rt.log.update((l) => { l.tools.notes.push({ t: 'ultima', at: 1 }); });
    await Promise.all([scritto, rt.stop()]);
    await rt.log.update((l) => { l.tools.notes.push({ t: 'dopo la chiusura', at: 2 }); });
    const di = await apriApp();
    assert.deepEqual(di.log.get().tools.notes.map((n) => n.t), ['ultima']);
});

test('l’accesso esistente non si sovrascrive', async () => {
    const { kv } = await telefono();
    await assert.rejects(createPatientVault(kv, consenso), /GIA_PRESENTE/);
});

test('nuovo professionista: le note di prima non gli arrivano', async () => {
    const { rt } = await telefono(), prima = studioDb(), dopo = studioDb();
    await rt.importa(await pacco(prima, prima.pazienti[0]));
    await rt.log.update((l) => { l.tools.notes.push({ t: 'solo per il primo', at: 1000 }); });
    await rt.importa(await pacco(dopo, dopo.pazienti[0], [doc(2, 'Dieta nuova')]), { destinatario: 'nuovo' });
    await rt.log.update((l) => { l.tools.notes.push({ t: 'per il nuovo', at: Date.now() }); });
    const [bytes] = trovaRapporti((await rt.scambio.rapporto()).testo);
    assert.deepEqual((await apriRapporto(dopo, bytes)).dati.note.map((n) => n.testo), ['per il nuovo']);
});

test('resti di un accesso cancellato non bloccano quello nuovo', async () => {
    const { kv, rt } = await telefono();
    await rt.stop();
    await kv.delete('vault');
    const v = await createPatientVault(kv, consenso);
    assert.equal((await startPatient({ master: v.master, kv, consent: v.consent, iterazioni: 1000 })).persistStatus, 'empty');
});

test('memoria piena: si riprova, poi lo si dice; niente si perde e al primo salvataggio riuscito la riga si spegne', async () => {
    const { kv, rt, apriApp } = await telefono();
    const put = kv.put;
    let guasti = 0;
    kv.put = async (...a) => { if (guasti) { guasti -= 1; throw new Error('QuotaExceededError'); } return put(...a); };
    const pesa = (date) => rt.log.update((l) => { l.weights.push({ date, kg: 70 }); });
    guasti = 1; await pesa('2026-12-01');
    assert.equal(rt.status().nonSalvato, false);   // al secondo tentativo è passato
    guasti = Infinity; await pesa('2026-12-02');
    assert.equal(rt.status().nonSalvato, true);
    assert.equal(rt.log.get().weights.length, 2);
    assert.equal((await apriApp()).status().nonSalvato, true);   // a memoria piena si entra lo stesso
    guasti = 0; await rt.log.update(() => {});   // «Riprova»
    assert.equal(rt.status().nonSalvato, false);
    assert.equal((await apriApp()).log.get().weights.length, 2);
});

test('elimina tutto: via ogni voce in chiaro dell’app, e solo quelle', () => {
    const m = new Map(['urbios_pt_nome', 'urbios_pt_installa', 'urbios_pt_aperture', 'pt-sex', 'del_professionista'].map((k) => [k, '1']));
    scordaTelefono({ removeItem: (k) => m.delete(k) });
    assert.deepEqual([...m.keys()], ['del_professionista']);
});

test('elimina tutto non riuscito: l’errore esce e l’app torna a salvare', async () => {
    const { kv, rt, apriApp } = await telefono();
    const via = kv.delete;
    kv.delete = async () => { throw new Error('bloccato'); };
    await assert.rejects(rt.forgetAll(), /bloccato/);
    kv.delete = via;
    await rt.log.update((l) => { l.weights.push({ date: '2026-12-01', kg: 70 }); });
    assert.equal((await apriApp()).log.get().weights.length, 1);
});
