// node --test src/lab/test/*.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scaledText } from '../labLogic.js';

test('le quantità nel testo seguono il volume, con quella della ricetta accanto', () => {
    assert.equal(scaledText('Sciogliere il Tris in 700 mL di acqua.', 0.1), 'Sciogliere il Tris in 70 mL (ricetta: 700) di acqua.');
    assert.equal(scaledText('Aggiungere 10-20 g.', 2), 'Aggiungere 20-40 g (ricetta: 10-20).');
    assert.equal(scaledText('Sciogliere 5,5g in 1 L', 0.5), 'Sciogliere 2,75g (ricetta: 5,5) in 0,5 L (ricetta: 1)');
});

test('non si toccano concentrazioni, contenitori, tempi, pH, numeri ambigui e centrifuga', () => {
    for (const s of ['Stock a 10 mg/mL', 'Usare 5 g L-1', 'Versare in una beuta da 2 L', 'Preparare aliquote da 1 mL', 'Autoclave 121 °C per 20 min, pH 8, 0,5 M, 2 %', 'Pesare 1.000 mg', 'Centrifugare a 12000 g per 5 min'])
        assert.equal(scaledText(s, 0.1), s);
    assert.equal(scaledText('700 mL', 1), '700 mL');
});
