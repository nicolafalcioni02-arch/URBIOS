// Hacker mode — la cartella per intero: esami, misure, note; i refusi nel nome del comando.
import test from 'node:test';
import assert from 'node:assert';
import { esegui } from '../comandi';
import { normalizeDb } from '../../storage/schema';
import esempio from '../../storage/example/esempio.json';

const db = normalizeDb({ pazienti: [esempio.paziente] });
const p = db.pazienti[0];
const testo = (riga, aperto = p) => esegui(riga, { db, p: aperto }).righe.map((x) => x.t).join('\n');

test('esami, misure e note escono per intero, di tutte le visite', () => {
    for (const riga of ['esami', 'ematochimici', 'esami del sangue', 'quali sono gli esami del sangue?']) {
        const t = testo(riga);
        for (const atteso of ['Glicemia', 'Trigliceridi', 'Vitamina D', '6 ott 2026', '10 feb 2026']) assert.ok(t.includes(atteso), riga + ': ' + atteso);
    }
    const m = testo('misure');
    for (const atteso of ['Peso', 'Tricipite', 'Biacromiale', 'Xc, reattanza', 'Pressione massima', 'BMI: peso ÷ altezza²']) assert.ok(m.includes(atteso), atteso);
    const n = testo('note');
    for (const atteso of ['Paziente motivato', 'Controllo a 4 mesi', 'anamnesi: Aumento di peso']) assert.ok(n.includes(atteso), atteso);
    const t = testo('tutto di pino', null);
    for (const atteso of ['patologie:', 'Tricipite', 'Glicemia', 'Controllo a 4 mesi']) assert.ok(t.includes(atteso), atteso);
});

test('un refuso nel comando si legge e si dice; le frasi restano frasi', () => {
    assert.match(testo('emtaochimici'), /Ho letto «emtaochimici» come «ematochimici»[\s\S]*Glicemia/);
    assert.match(testo('misrue pino', null), /Ho letto «misrue»[\s\S]*Tricipite/);
    assert.match(testo('dammi gli emtaochimici di pino', null), /Glicemia/);
    assert.doesNotMatch(testo('tutte le misure di pino', null), /Ho letto|DATI/);
});

test('niente intervalli né commenti sui valori, e leggere non scrive', () => {
    for (const riga of ['esami', 'misure', 'note', 'tutto']) assert.ok(!esegui(riga, { db, p }).scrivi, riga);
    assert.doesNotMatch(testo('esami'), /norm|range|fuori|alto|basso|70\s*[-–]\s*100/i);
    assert.ok(esegui('misure peso 80', { db, p }).scrivi, 'con un valore dopo, scrive');
});
