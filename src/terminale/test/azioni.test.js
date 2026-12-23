// I comandi che fanno qualcosa: sono almeno 200, l'esempio di ciascuno arriva proprio a lui, le domande non
// scrivono e ciò che toglie chiede conferma. Si lancia come domande.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import demo from '../../../archivio_demo/URBIOS_demo.json';
import { esegui } from '../comandi';
import { TUTTI_I_COMANDI } from '../azioni';

const base = structuredClone(demo.data);
const giulia = base.pazienti.find((p) => p.nome === 'Giulia');
const pino = base.pazienti.find((p) => p.nome === 'Pino');
const domani = (n, ora) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.toLocaleDateString('en-CA')}T${ora}`; };
// un archivio con tutto ciò che i comandi toccano
giulia.allenamento = structuredClone(pino.allenamento);
giulia.allenamento.schede[0].weeks[0].days[0].exercises.push({ id: 'sq', name: 'Squat', sets: [{ reps: '8', load: '60', rec: "90''" }] });
giulia.allenamento.massimali = structuredClone(pino.allenamento.massimali);
base.agenda = [...(base.agenda || []), { id: 'a1', pid: giulia.id, start: domani(1, '10:00'), dur: 30, tipo: 'controllo', stato: 'programmato' }];
// una visita senza piano in coda, poi ciò che serve ai comandi che tolgono, scritto coi comandi stessi
giulia.visite.push({ id: 'vx', data: new Date().toISOString(), peso: 52, dettagli: {} });
const conTutto = ['fattura prima visita 80', 'aggiungi giorno Riposo', 'indicazione: bere durante il giorno', 'integratore vitamina D 2000 UI', 'nota porta il diario', 'pausa dal 1/8 al 20/8 ferie', 'sostituto latte: latte di capra'].reduce((q, t) => {
    const o = esegui(t, { db: { ...base, pazienti: base.pazienti.map((x) => (x.id === q.id ? q : x)) }, p: q, scelte: [] });
    assert.ok(o.scrivi, `${t}: ${o.righe.map((r) => r.t).join(' ')}`);
    return o.scrivi.dopo;
}, giulia);
const db = { ...base, pazienti: base.pazienti.map((p) => (p.id === giulia.id ? conTutto : p)), terminale: { alias: { g: 'apri Giulia' }, preferiti: [giulia.id] } };
const p = db.pazienti.find((x) => x.id === giulia.id);
// pasti salvati e libri, scritti coi comandi che li salvano
['salva colazione in libreria come Colazione veloce', 'salva dieta nel libro come Base 2000', 'salva scheda nel libro come Full body'].forEach((t) => {
    const o = esegui(t, { db, p, scelte: [] });
    assert.ok(o.scrivi, `${t}: ${o.righe.map((r) => r.t).join(' ')}`);
    db[o.scrivi.lista] = [o.scrivi.dopo, ...(db[o.scrivi.lista] || [])];
});

let chi = null;
TUTTI_I_COMANDI.forEach((a) => { const fai = a.fai; a.fai = (...x) => { const o = fai(...x); if (o) chi = a; return o; }; });
const fai = (t, paziente = p) => { chi = null; return esegui(t, { db, p: paziente, scelte: [], recenti: [giulia.id, pino.id] }); };
const testo = (o) => (o.righe || []).map((r) => r.t || (r.celle || r.prova || []).join(' | ')).join('\n');

test('sono almeno 200, ognuno con un esempio diverso', () => {
    const usi = TUTTI_I_COMANDI.map((a) => a.uso);
    assert.ok(usi.length >= 200, `sono ${usi.length}`);
    assert.deepEqual(usi.filter((u, i) => !u || usi.indexOf(u) !== i), []);
});

test('l’esempio di ogni comando arriva proprio a quel comando e risponde', () => {
    const storti = TUTTI_I_COMANDI.map((a) => {
        let o;
        try { o = fai(a.uso); } catch (e) { return `${a.uso} → errore: ${e.message}`; }
        if (chi !== a) return `${a.uso} → ${chi ? `preso da «${chi.uso}»` : 'non riconosciuto'}: ${testo(o).split('\n')[0]}`;
        if (!o.righe?.length && !o.azione && !o.riscrivi) return `${a.uso} → non dice niente`;
        return o.righe?.some((r) => r.tono === 'bad') ? `${a.uso} → ${testo(o).split('\n')[0]}` : null;
    }).filter(Boolean);
    assert.deepEqual(storti, []);
});

test('senza paziente aperto nessun esempio va in errore', () => {
    TUTTI_I_COMANDI.forEach((a) => assert.doesNotThrow(() => fai(a.uso, null), a.uso));
});

test('leggere non scrive, e le domande non fanno partire niente', () => {
    TUTTI_I_COMANDI.filter((a) => a.leggi).forEach((a) => assert.equal(fai(a.uso).scrivi, undefined, a.uso));
    TUTTI_I_COMANDI.filter((a) => !a.leggi).forEach((a) => {
        const o = fai(`puoi ${a.uso}?`);
        assert.ok(!o.scrivi, `puoi ${a.uso}?`);
    });
});

test('ciò che toglie chiede conferma', () => {
    ['elimina paziente', 'elimina ultima visita', 'elimina dieta', 'elimina scheda', 'elimina fattura 1', 'annulla fattura 1', 'elimina appuntamento', 'elimina seduta B'].forEach((t) => assert.ok(fai(t).conferma, `${t}: ${testo(fai(t))}`));
});

test('le modifiche scrivono il dato giusto', () => {
    const dopo = (t) => [].concat(fai(t).scrivi || [])[0]?.dopo;
    assert.equal(dopo('cellulare 333 1234567').cellulare, '333 1234567');
    assert.equal(fai('cellulare di Pino 333 0000000').scrivi.id, pino.id);
    assert.match(dopo('aggiungi allergia lattosio').allergie, /lattosio/);
    assert.equal(dopo('kcal 1900').visite.filter((v) => v.dettagli?.diet_plan_data).slice(-1)[0].dettagli.diet_calc_data !== undefined, true);
    const conLatte = dopo('aggiungi latte 200 a colazione');
    if (conLatte) assert.match(JSON.stringify(conLatte), /"weight":200/);
    assert.match(JSON.stringify(dopo('carico squat 90').allenamento), /"load":"90"/);
    assert.equal(dopo('fattura 1 pagata').fatture[0].stato, 'pagata');
    assert.equal(dopo('conferma appuntamento') !== undefined, true);
    assert.equal(fai('g').apri, giulia.id);
});

test('dall’elenco, ciò che scrive non parte da solo', () => {
    const righe = fai('comandi allenamento').righe;
    assert.ok(righe.some((r) => r.metti === 'carico squat 90'));
    assert.ok(!righe.some((r) => r.cmd === 'carico squat 90'));
});

test('le frasi di prima restano quelle di prima', () => {
    ['apri Giulia', 'peso', 'agenda', 'visite', 'fattura', 'aiuto', 'nota Giulia vuole cambiare orario', 'esci da Giulia e vai da Pino'].forEach((t) => { fai(t); assert.equal(chi, null, t); });
});
