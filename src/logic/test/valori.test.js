// node --test src/logic/test/valori.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { valoreDubbio, valoriDubbi } from '../limiti.js';
import { computeSomatotype, somatotipoCompleto } from '../../views/analisi/logic/somatotype.js';

const visita = { peso: '84.6', altezza: 180, dm_omero: 7, dm_femore: 9.4, circ_braccio: 33.5, circ_polpaccio: 38, pl_tricipite: 11, pl_sottoscap: 14, pl_sovrailiaca: 15, pl_polpaccio: 9 };

test('somatotipo: cm e vecchi mm danno lo stesso risultato', () => {
    const cm = computeSomatotype(visita);
    assert.ok(somatotipoCompleto(cm));
    assert.ok(cm.meso > 2 && cm.meso < 8, String(cm.meso));
    assert.equal(computeSomatotype({ ...visita, dm_omero: 70, dm_femore: 94 }).meso, cm.meso);
});

test('somatotipo: un dato mancante non diventa zero', () => {
    const s = computeSomatotype({ ...visita, dm_omero: '' });
    assert.equal(s.meso, null);
    assert.deepEqual(s.mancano.meso, ['diametro omero']);
    assert.ok(s.endo && s.ecto);
    assert.equal(somatotipoCompleto(s), false);
    assert.equal(computeSomatotype({ ...visita, pl_sottoscap: '' }).endo, null);
});

test('valori fuori limite e salto di peso', () => {
    assert.equal(valoreDubbio('peso', '51,5'), '');
    assert.equal(valoreDubbio('note', 'testo'), '');
    assert.match(valoreDubbio('peso', '519'), /tra 2 e 300 kg/);
    assert.match(valoreDubbio('altezza', '1,75'), /insolito/);
    assert.equal(valoriDubbi({ peso: '519' }, '51.5').length, 1);
    assert.match(valoriDubbi({ peso: '151,5' }, '51.5')[0], /molto diverso/);
    assert.deepEqual(valoriDubbi(visita, 86), []);
});
