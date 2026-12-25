import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vortice } from '../ui/mondo/forme.js';

test('il vortice parte tutto fuori schermo e finisce esatto al suo posto', () => {
    globalThis.window ||= {}; window.innerHeight = 852;
    const vista = { destra: 196 / 150, cx: 196, cy: 380, R: 150 };
    for (let i = 0; i < 3000; i++) {
        const [x, y] = vortice(i, 0, .5, -.4, .3, vista), [a, b, c] = vortice(i, 1, .5, -.4, .3, vista);
        assert.ok(Math.abs(x) > vista.destra || y > vista.cy / vista.R || -y > (852 - vista.cy) / vista.R, `${i} si vede già`);
        assert.ok(Math.hypot(a - .5, b + .4, c - .3) < 1e-9);
    }
});
