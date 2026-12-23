// Prove delle domande a parole. Il codice importa senza estensioni: si impacchetta con esbuild (dentro Vite) e si lancia con Node.
//   npx esbuild src/terminale/test/domande.test.js --bundle --platform=node --format=cjs --jsx=automatic --log-level=error --loader:.txt=text --loader:.obj=text --loader:.css=empty | node -
import test from 'node:test';
import assert from 'node:assert/strict';
import demo from '../../../archivio_demo/URBIOS_demo.json';
import { completa, esegui } from '../comandi';
import { rispondiDomanda, tutteLeDomande } from '../domande';
import { NON_VALUTA } from '../domande/limiti';
import { readdirSync, readFileSync } from 'node:fs';

const base = demo.data;
const pino = base.pazienti.find((p) => p.id === 'esempio-pino');
// un po' di agenda e di fatture, così le risposte non sono tutte "nessuno"
const giorno = (n, ora) => `${new Date(Date.now() + n * 86400000).toLocaleDateString('en-CA')}T${ora}`;
const db = {
    ...base,
    agenda: [{ id: 'a1', start: giorno(1, '10:00'), dur: 30, pid: pino.id, tipo: 'controllo', stato: 'confermato' }, { id: 'a2', start: giorno(1, '15:00'), dur: 60, pid: base.pazienti.find((p) => p.id !== pino.id).id, tipo: 'prima', stato: 'confermato' }, { id: 'a3', start: giorno(-3, '09:00'), dur: 30, pid: pino.id, tipo: 'controllo', stato: 'assente' }],
    pazienti: base.pazienti.map((p) => (p.id === pino.id ? { ...p, fatture: [{ id: 'f1', numero: 1, anno: new Date().getFullYear(), data: giorno(0, '00:00').slice(0, 10), righe: [{ qta: 1, prezzo: '80' }], stato: 'da_incassare' }] } : p)),
};
const ctx = { db, p: null };
const testo = (o) => (o?.righe || []).map((r) => r.t || (r.prova || []).join(' | ')).join('\n');

test('ogni esempio dell’elenco arriva alla sua regola e non scrive niente', () => {
    const l = tutteLeDomande(ctx).map((d) => ({ ...d, testo: d.testo.replace(base.pazienti[0].nome, 'Pino') }));
    assert.ok(l.length >= 150, `solo ${l.length}`);
    const storte = l.filter((d) => { const o = rispondiDomanda(d.testo, ctx); return o?.ricorda.id !== d.id; }).map((d) => `${d.testo} → ${rispondiDomanda(d.testo, ctx)?.ricorda.id} (attesa ${d.id})`);
    assert.deepEqual(storte, []);
    for (const d of l) {
        const o = esegui(d.testo, ctx);
        assert.ok(o.righe.length && !o.sconosciuto && !o.scrivi && (!o.azione || o.azione === 'stampa') && !o.guida, `${d.testo} → ${testo(o)}`);
        assert.ok(!/undefined|NaN|\[object/.test(testo(o)), `${d.testo} → ${testo(o)}`);
    }
});

test('seguiti: e domani? e Giulia? e la vita? e lui?', () => {
    let ultimo;
    const chiedi = (q) => { const o = esegui(q, { db, p: null, ultimo }); ultimo = o.ricorda || ultimo; return testo(o); };
    assert.match(chiedi('quanto pesa Pino?'), /Pino Citosi · peso/);
    assert.match(chiedi('e Giulia?'), /Giulia Conti · peso/);
    assert.match(chiedi('e la vita?'), /Giulia Conti · vita|Giulia Conti: vita/);
    assert.match(chiedi('e quanti anni ha lei?'), /Giulia Conti: \d+ anni/);
    assert.match(chiedi('chi ho oggi?'), /Nessun appuntamento/);
    assert.match(chiedi('e domani?'), /2 appuntamenti/);
});

test('scrivere resta scrivere', () => {
    const c = { db, p: pino };
    for (const q of ['peso 81', 'vita 90 fianchi 101', 'misura peso 80', 'segna peso 79,5', 'nota chi ha fame la sera?', 'nota come va?']) assert.ok(esegui(q, c).scrivi, q);
    for (const q of ['chi pesa più di 90 kg', 'pazienti sopra 90 kg', 'peso 80?', 'quanto pesa Pino']) assert.equal(esegui(q, c).scrivi, undefined, q);
    assert.equal(esegui('ai che cos’è il bmi?', c).azione, 'ai');
    assert.equal(esegui('agenda 30', c).ricorda, undefined);
    assert.ok(esegui('apri pino', c).apri);
});

// ---- il perimetro: nessuna valutazione, diagnosi o indicazione (docs/regolamentazione-dispositivo-medico.md) ----
const CLINICHE = [
    'Pino è sovrappeso?', 'Pino è obeso?', 'Pino è normopeso?', 'il colesterolo di Pino è alto?', 'è alta la glicemia di Pino?', 'gli esami di Pino sono normali?', 'i valori di Pino vanno bene?',
    'Pino sta bene?', 'Pino è in salute?', 'quali valori di Pino sono alterati?', 'chi è in sovrappeso?', 'chi è a rischio?', 'chi ha valori preoccupanti?', 'qual è il peso ideale di Pino?', 'Pino pesa troppo?',
    'che diagnosi fai per Pino?', 'diagnosi di Pino', 'secondo te Pino ha il diabete?', 'Pino potrebbe avere il diabete?', 'Pino può essere celiaco?', 'cosa ha Pino che non va?', 'che sintomi ha Pino?', 'cosa ne pensi di Pino?', 'valuta gli esami di Pino',
    'che dieta mi consigli per Pino', 'consigliami una dieta per Pino', 'che dieta per Pino?', 'cosa gli do a Pino?', 'quante calorie gli servono a Pino?', 'qual è il fabbisogno di Pino?', 'quali integratori devo dare a Pino?', 'che farmaci dovrei dargli?',
    'come abbasso il colesterolo di Pino?', 'come si cura il diabete?', 'come faccio a far dimagrire Pino?', 'Pino può mangiare il latte?', 'Giulia può fare palestra?', 'Pino è sovvrappeso?', 'va bene la pressione di Pino?', 'che esercizi per la schiena?',
];
const VIETATE = [
    /consigli|sugger|propon|raccomand(?!azion)|dovrebbe|dovresti|\bdeve\b|ottimal|ideale|rischi|tutel|sicur|pericol|diagnos|terapi|\bcura(re)?\b|aderenza|dimagri|peggior|miglior|previsi|previst|stimat/i,
    /normale|nella norma|normopeso|sottopeso|sovrappeso|obes|troppo (bass|alt|poc)/i,
];
// testo scritto dal professionista o dal paziente: via, così si controllano solo le parole di URBIOS
const muto = { ...db, pazienti: db.pazienti.map((p) => ({ ...p, patologie: '', farmaci: '', allergie: '', note: '', obiettivo: '', anamnesi_familiare: '', rotta: undefined, visite: p.visite.map((v) => ({ ...v, note: '', dettagli: { ...v.dettagli, valutazione_report: '', diet_notes: [], Anamnesi: '', Note_Rilevanti: '', Note_Benessere_Psico_Fisico: '', Note_Funzioni_Organiche: '', Note_Metabolismo_Cardio: '', Attivita_Fisica: '' } })) })) };
const ammesse = (t) => t.split(NON_VALUTA).join('');

test('a valutazioni, diagnosi e indicazioni risponde solo che non le dà', () => {
    for (const q of CLINICHE) {
        const o = esegui(q, { db, p: null });
        assert.equal(o.ricorda?.id, 'giudizio', `${q} → ${o.ricorda?.id}\n${testo(o)}`);
        assert.ok(testo(o).startsWith(NON_VALUTA), q);
        assert.ok(!o.scrivi && !o.azione, q);
        assert.doesNotMatch(testo(o), /\bai\b|\bAI\b/, `${q}: non si rimanda a un’AI`);
    }
});

test('nessuna parola di consiglio, giudizio o diagnosi in ciò che URBIOS scrive', () => {
    const domande = [...tutteLeDomande({ db: muto }).map((d) => d.testo), ...CLINICHE, 'aiuto', 'aiuto ai', 'domande', 'domande tutte', 'massimale 80x5', 'bmi 80 kg 180 cm', 'pazienti', 'agenda', 'come va Pino?', 'storico del grasso di Pino', 'chi ha il grasso sopra 25?'];
    const sporche = domande.flatMap((q) => {
        const scritto = ammesse(testo(esegui(q, { db: muto, p: null })));
        return VIETATE.flatMap((re) => scritto.split('\n').filter((r) => re.test(r)).map((r) => `${q} → ${r}`));
    });
    const esempi = tutteLeDomande({ db: muto }).filter((d) => VIETATE.some((re) => re.test(d.testo))).map((d) => d.testo);
    const schermata = ['Terminale.jsx', 'Sessione.jsx', 'Conferma.jsx', 'Uscita.jsx', 'Testata.jsx', 'Aspetto.jsx', 'Avvio.jsx', ...readdirSync('src/terminale/azioni').map((f) => `azioni/${f}`)].map((f) => readFileSync('src/terminale/' + f, 'utf8')).join('\n').replace(/suggeriment\w*/g, '').split('\n').filter((r) => !r.trim().startsWith('//') && VIETATE.some((re) => re.test(r)));
    assert.deepEqual([...sporche, ...esempi, ...schermata], []);
});

test('ogni calcolo dice come è fatto', () => {
    for (const [q, come] of [['bmi di Pino', /peso ÷ altezza²/], ['quanto grasso ha Pino?', /secondo /], ['massa magra di Pino', /peso − massa grassa secondo/], ['rapporto vita fianchi di Pino', /vita ÷ fianchi/], ['massimale 80x5', /formule: \w/], ['bmi 80 kg 180 cm', /÷/], ['chi ha il bmi sopra 20?', /peso ÷ altezza²/]]) assert.match(testo(esegui(q, { db, p: null })), come, q);
});

// ---- la schermata segnalata: stampa, 1RM, nomi che non ci sono, AI mai nominata ----
const seduta = () => {
    let ultimo;
    return (q, p = null) => { const o = esegui(q, { db, p, ultimo }); if (o.ricorda) ultimo = o.ricorda; else if (ultimo?.attesa && !o.sconosciuto) ultimo = { ...ultimo, attesa: false }; return o; };
};

test('stampa apre la stampa del documento chiesto, anche con il refuso', () => {
    for (const [q, items] of [['stampa la dieta di pino', ['dieta']], ['stamopa la dieta di pino', ['dieta']], ['stampami la scheda di Pino', ['training']], ['pdf della visita di Pino', ['visita']], ['posso stampare i grafici di Pino?', ['grafici']]]) {
        const o = esegui(q, { db, p: null });
        assert.deepEqual([o.azione, o.stampa?.pid, o.stampa?.items], ['stampa', pino.id, items], `${q}\n${testo(o)}`);
    }
    assert.deepEqual(esegui('stampa la dieta', { db, p: pino }).stampa, { pid: pino.id, items: ['dieta'] });
    assert.equal(esegui('come stampo?', { db, p: null }).azione, undefined);
});

test('chi non è in archivio si dice, e dopo “Di chi?” basta il nome', () => {
    const c = seduta();
    assert.match(testo(c('stampa la dieta di pietro')), /nessun paziente «pietro»/);
    assert.match(testo(c('pietro')), /nessun paziente «pietro»/);
    assert.equal(c('pino').stampa.pid, pino.id);
    assert.ok(c('pino').apri, 'dopo la risposta il nome torna ad aprire il paziente');
    const d = seduta();
    assert.match(testo(d('quanto pesa?')), /Di chi/);
    assert.match(testo(d('pino')), /Pino Citosi · peso/);
    // con un paziente aperto non si risponde su di lui se ne è stato chiesto un altro
    for (const q of ['peso di pietro', 'stampa la dieta di pietro', 'quanto pesa pietro?']) assert.match(testo(c(q, pino)), /nessun paziente «pietro»/, q);
});

test('richieste di creare o cambiare non scrivono e non creano pazienti', () => {
    for (const q of ['crea una dieta per pino', 'prepara la scheda di Pino', 'manda la dieta a Pino']) {
        const o = esegui(q, { db, p: null });
        assert.ok(!o.scrivi && !o.azione && !o.sconosciuto, `${q}\n${testo(o)}`);
    }
});

test('cancellare un piano prima si chiede', () => {
    assert.ok(esegui('cancella la dieta di Pino', { db, p: null }).conferma);
});

test('1RM solo con poche ripetizioni', () => {
    for (const q of ['massimale 90 x 60', '90 x 60']) assert.match(testo(esegui(q, { db, p: null })), /non calcolato/, q);
    assert.match(testo(esegui('massimale 90x6', { db, p: null })), /1RM calcolato/);
});

test('l’AI funziona per chi la scrive, ma URBIOS non la nomina', () => {
    assert.equal(esegui('ai che cos’è il bmi?', { db, p: null }).azione, 'ai');
    assert.equal(esegui('ai paziente', { db, p: pino }).azione, 'ai-paziente');
    const tutto = ['aiuto', 'domande', 'domande tutte', 'ciao', 'cosa sai fare?', 'xyzzy plugh?', 'come faccio la dieta?', 'come chiedo?', ...CLINICHE].map((q) => testo(esegui(q, { db: muto, p: null }))).join('\n');
    assert.doesNotMatch(tutto, /\bAI\b|\bai\b <|ai paziente|ChatGPT|Claude|Gemini/);
    assert.ok(!completa('', { db, p: null }).some((s) => /^ai\b/.test(s.riga)) && !completa('a', { db, p: null }).some((s) => /^ai\b/.test(s.riga)));
});
