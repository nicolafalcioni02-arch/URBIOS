// Le visite: elenco, una per data, la stampa di quella; e le frasi che non sono richieste di visite. Si lancia come domande.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import demo from '../../../archivio_demo/URBIOS_demo.json';
import { completa, esegui } from '../comandi';
import { chiedeVisita } from '../visite';

const db = demo.data;
const giulia = db.pazienti.find((p) => p.nome === 'Giulia');
const fai = (t, p = giulia) => esegui(t, { db, p, scelte: [] });
const testo = (o) => o.righe.map((r) => r.t || (r.prova || []).join(' | ')).join('\n');

test('una visita si apre per data, comunque sia scritta', () => {
    ['apri visita del 1 ottobre', 'apri la visita del 1/10', 'visita 1 ott 2026', 'apri l’ultima visita', 'mostrami la visita di ottobre', 'apri visita', 'apri visita del primo ottobre'].forEach((t) => assert.match(testo(fai(t)), /Giulia Conti · visita del 1 ott 2026\n10ª di 10/, t));
    assert.match(testo(fai('mostrami la prima visita')), /visita del 10 dic 2025/);
    assert.match(testo(fai('apri visita del 3 marzo')), /nessuna visita in quella data/);
    assert.match(testo(fai('apri visita del 1 ottobre')), /differenza[\s\S]*Peso \(kg\)\s+51,5\s+52,8\s+−1,3[\s\S]*ESAMI DEL SANGUE[\s\S]*NOTE/);
});

test('con il nome vale per quella persona, e senza nessuno aperto la apre', () => {
    assert.equal(fai('apri visita di Giulia del 1 ottobre', null).apri, giulia.id);
    assert.match(testo(fai('visite di Pino')), /Pino Citosi · 3 visite/);
    assert.match(testo(fai('apri visita del 1 ottobre', null)), /Di chi\?/);
});

test('l’elenco ha le colonne e ogni riga si apre', () => {
    const o = fai('visite');
    const righe = o.righe.filter((r) => r.celle);
    assert.deepEqual(righe[0].celle.slice(0, 6), ['data', 'peso', 'Δ peso', 'bmi', 'grasso', 'magra']);
    assert.equal(righe.length, 11);
    const toccata = esegui(righe[2].cmd, { db, p: null, scelte: [], voluto: righe[2].voluto });
    assert.match(testo(toccata), /visita del 20 ago 2026/);
});

test('stampa la visita di quel giorno', () => {
    const o = fai('stampa la visita del 20 agosto');
    assert.equal(o.azione, 'stampa');
    assert.equal(o.stampa.items[0].type, 'visita');
    assert.equal(o.stampa.items[0].visitId, giulia.visite.find((v) => v.data.startsWith('2026-08-20')).id);
});

test('le domande sulle visite restano domande, e leggere non scrive', () => {
    ['ultima visita di Pino?', 'quando è la prossima visita?', 'quante visite ha Pino?', 'prenota domani 15 prima visita', 'stampa la visita di Pino'].forEach((t) => assert.equal(chiedeVisita(t)?.giorno ?? null, null, t));
    assert.match(testo(fai('quante visite ha Pino?', null)), /Pino Citosi: 3 visite/);
    const prima = JSON.stringify(db);
    ['visite', 'apri visita del 1 ottobre', 'apri nuova visita'].forEach((t) => assert.ok(!fai(t).scrivi, t));
    assert.equal(JSON.stringify(db), prima);
    assert.ok(completa('apri visita ', { db, p: giulia })[0].riga === 'apri visita del 1/10/2026');
});

test('si cambia paziente a parole, e «esci da» non chiude l’archivio', () => {
    const pino = db.pazienti.find((p) => p.nome === 'Pino');
    ['apri Giulia', 'passa a Giulia', 'vai da Giulia', 'esci da Pino e vai da Giulia'].forEach((t) => assert.equal(fai(t, pino).apri, giulia.id, t));
    ['chiudi', 'esci da Pino', 'esci dal paziente', 'lascia Pino Citosi'].forEach((t) => assert.equal(fai(t, pino).apri, null, t));
    assert.equal(fai('esci', pino).azione, 'esci');
    assert.equal(fai('esci dal terminale', pino).azione, 'esci');
    assert.ok(!fai('esci da Mario', pino).azione);
    assert.ok(!fai('vai agenda', pino).apri);
});

test('i terminali si aprono anche a parole, senza creare pazienti', () => {
    ['terminale', 'nuovo terminale', 'apri un altro terminale'].forEach((t) => assert.deepEqual(fai(t).terminale, { nuovo: true }, t));
    assert.equal(fai('apri Pino in un altro terminale').terminale.pid, 'esempio-pino');
    assert.deepEqual(fai('terminale 2').terminale, { vai: 2 });
    assert.deepEqual(fai('chiudi terminale').terminale, { chiudi: true });
});
