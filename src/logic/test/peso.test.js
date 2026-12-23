// node --test src/logic/test/peso.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { versoPeso, tonoPeso } from '../peso.js';

const visita = (data, peso, dettagli = {}) => ({ data, peso, dettagli });

test('sottopeso: il calo è rosso anche se l’obiettivo scritto dice di dimagrire', () => {
    const p = { obiettivo: 'Voglio dimagrire', visite: [visita('2026-10-01', 51.5, { altezza: 167 })] };
    assert.equal(versoPeso(p), 1);
    assert.equal(tonoPeso(-1.3, 1), 'var(--bad)');
});

test('la dieta impostata conta più del testo', () => {
    const p = { obiettivo: 'Aumentare la massa', visite: [visita('2026-01-01', 90, { altezza: 180, diet_calc_data: { kcalAdjustPct: -15 } })] };
    assert.equal(versoPeso(p), -1);
});

test('dall’obiettivo scritto', () => {
    const v = (obiettivo) => versoPeso({ obiettivo, visite: [visita('2026-01-01', 70, { altezza: 175 })] });
    assert.equal(v('Perdere 10 kg e ridurre la circonferenza vita'), -1);
    assert.equal(v('Mettere massa'), 1);
    assert.equal(v('Recuperare peso dopo la malattia'), 1);
    assert.equal(v('Ridurre la massa grassa e aumentare la massa magra'), 0);
    assert.equal(v('Recuperare energia senza perdere massa'), 0);
});

test('senza indicazioni nessun colore', () => {
    assert.equal(versoPeso({ visite: [visita('2026-01-01', 70)] }), 0);
    assert.equal(tonoPeso(-2, 0), undefined);
    assert.equal(tonoPeso(0, -1), undefined);
});
