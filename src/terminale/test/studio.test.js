// Le 340 domande di gestione (operative.txt): tutte hanno una risposta, nessuna scrive o apre qualcosa da sola,
// e nelle risposte non ci sono parole di giudizio. Si lancia come domande.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import demo from '../../../archivio_demo/URBIOS_demo.json';
import { esegui } from '../comandi';

// i testi scritti dal professionista (obiettivi, note) possono dire di tutto: qui si controlla solo ciò che scrive URBIOS
const base = JSON.parse(JSON.stringify(demo.data).replace(/dimagri|miglior|diagnos|terapi|rischi|sovrappeso/gi, 'x'));
const [uno, due] = base.pazienti;
const giorno = (n, ora) => `${new Date(Date.now() + n * 86400000).toLocaleDateString('en-CA')}T${ora}`;
// un po' di agenda e di fatture, così passano anche le tabelle e non solo i «nessuno»
const pieno = {
    ...base,
    agenda: [{ id: 'a1', start: giorno(1, '10:00'), dur: 60, pid: uno.id, tipo: 'controllo', stato: 'confermato', note: 'porta il diario', luogo: 'Studio' }, { id: 'a2', start: giorno(1, '10:30'), dur: 30, pid: due.id, tipo: 'prima', stato: 'confermato' }, { id: 'a3', start: giorno(-3, '09:00'), dur: 30, pid: uno.id, tipo: 'controllo', stato: 'assente' }, { id: 'a4', start: giorno(-2, '09:00'), dur: 30, pid: due.id, tipo: 'controllo', stato: 'completato' }],
    pazienti: base.pazienti.map((p) => (p.id === uno.id ? { ...p, fatture: [{ id: 'f1', numero: 1, anno: new Date().getFullYear(), data: giorno(0, '00:00').slice(0, 10), righe: [{ qta: 1, prezzo: '80' }], stato: 'da_incassare' }] } : p)),
};
const vuoto = { utente: {}, pazienti: [], agenda: [] };
const domande = readFileSync('src/terminale/test/operative.txt', 'utf8').split('\n').filter((x) => x && x[0] !== '#').map((x) => x.replace(/^\d+\.\s*/, ''));
const scritto = (o) => o.righe.map((r) => r.t || (r.prova || []).join(' | ')).join('\n');
const VIETATE = /consigli|sugger|propon|raccomand|dovr(esti|ebbe)|\bdeve\b|ottimal|\bideale|rischi|pericol|diagnos|terapi|\bcura\b|aderenza|dimagri|peggior|miglior|previsi|previst|stimat|\bnormale\b|nella norma|sovrappeso|\bobes|troppo (basso|alto)|\bai (<|paziente)/i;

for (const [nome, db, p] of [['archivio pieno', pieno, null], ['paziente aperto', pieno, uno], ['archivio vuoto', vuoto, null]]) {
    test(`le domande di gestione: ${nome}`, () => {
        assert.equal(domande.length, 340);
        const prima = JSON.stringify(db);
        const storte = domande.flatMap((d) => {
            const o = esegui(d, { db, p, scelte: [] });
            const t = scritto(o);
            const male = o.sconosciuto ? 'non la sa' : o.scrivi || o.guida ? 'scrive' : o.azione && o.azione !== 'stampa' ? `apre ${o.azione}` : /undefined|NaN|\[object/.test(t) ? 'valore rotto' : t.split('\n').find((r) => VIETATE.test(r) && !/nota|testo/i.test(r));
            return male ? [`${d} → ${male}`] : [];
        });
        assert.deepEqual(storte, []);
        assert.equal(JSON.stringify(db), prima);
    });
}

test('comandi per cercare e per andare', () => {
    const fai = (t) => esegui(t, { db: pieno, p: null, scelte: [] });
    assert.equal(fai('vai agenda').vista, 'agenda');
    assert.equal(fai('vai fatture').vista, 'fatture');
    assert.equal(fai('impostazioni sicurezza').sezione, 'sicurezza');
    assert.match(scritto(fai(`cerca ${uno.cf || uno.cognome}`)), new RegExp(uno.cognome));
    assert.match(scritto(fai('alimento pane')), /alimenti per «pane»/);
    assert.match(scritto(fai('esercizio panca')), /esercizi per «panca»/);
    assert.match(scritto(fai('ricette')), /ricette/i);
});
