// Hacker mode — due omonimi si devono poter distinguere e aprire.
import test from 'node:test';
import assert from 'node:assert';
import { esegui } from '../comandi';

const uno = { id: 'a', nome: 'Mario', cognome: 'Rossi', sesso: 'M', dataNascita: '1980-05-02', luogoNascita: 'Ancona', cellulare: '333 111', visite: [] };
const due = { id: 'b', nome: 'Mario', cognome: 'Rossi', sesso: 'M', dataNascita: '1995-11-20', citta: 'Jesi', visite: [] };
const db = { pazienti: [uno, due], agenda: [] };
const testo = (es) => es.righe.map((x) => x.t).join('\n');

test('pazienti mostra i dati che distinguono gli omonimi', () => {
    const es = esegui('pazienti', { db, scelte: [] });
    assert.match(testo(es), /2 mag 1980.*Ancona[\s\S]*333 111/);
    assert.match(testo(es), /20 nov 1995[\s\S]*Jesi/);
});

test('apri con un nome doppio fa scegliere, e la scheda toccata apre quella', () => {
    const es = esegui('apri Mario Rossi', { db, scelte: [] });
    assert.equal(es.apri, undefined);
    assert.equal(es.righe.filter((x) => x.pid).length, 2);
    assert.equal(esegui('apri Mario Rossi', { db, voluto: 'b' }).apri, 'b');
    assert.equal(esegui('2', { db, scelte: es.scelte }).apri, es.scelte[1]);
});

test('con uno degli omonimi aperto le domande valgono per quello', () => {
    const es = esegui('quanti anni ha Mario Rossi?', { db, p: due, scelte: [] });
    assert.equal(es.righe.some((x) => x.anagrafe), false);
});
