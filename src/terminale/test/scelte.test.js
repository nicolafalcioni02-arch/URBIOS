// Hacker mode — muoversi fra le scelte con le frecce.
import test from 'node:test';
import assert from 'node:assert';
import { prossima } from '../scelte';

// due righe di domande (tre sopra, due sotto)
const q = [[0, 0], [0, 100], [0, 200], [20, 0], [20, 150]].map(([top, left]) => ({ top, left }));
test('destra e sinistra in fila, su e giù alla riga vicina, in fondo si torna al prompt', () => {
    assert.equal(prossima(q, 0, 'ArrowRight'), 1);
    assert.equal(prossima(q, 0, 'ArrowLeft'), 0);
    assert.equal(prossima(q, 2, 'ArrowDown'), 4);
    assert.equal(prossima(q, 3, 'ArrowUp'), 0);
    assert.equal(prossima(q, 1, 'ArrowUp'), 1);
    assert.equal(prossima(q, 4, 'ArrowDown'), -1);
});
