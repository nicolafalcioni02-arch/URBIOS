// URBIOS da sola e tranquilla, per le schermate di accesso: si gonfia dal nulla dov'è (niente sciame, che lì in alto uscirebbe
// dallo schermo) e il lime sale mentre si scrive o si accetta (`liquido.livello`). L'ingresso vero resta alla Home.
import { pelle, liquido, LIME, CHIARO } from '../forme.js';
import { fib, dolce, molla, sorte } from './base.js';

export const lei = {
    chiave: 'figura:lei', etichetta: 'URBIOS', vortice: 0,
    crea: (n) => {
        const v = Array.from({ length: n }, (_, i) => { const [x, y, z] = fib(i, n); return { x, y, z, s: .9 + .3 * sorte(i * 4.4), h: sorte(i * 7.31) }; }), c = [0, 0, 0];
        const forma = {
            punti: v, margine: 1.2, incl: 0, fermo: true, sciame: true, figura: true, dondolo: .38, liscio: .6,
            battito: (t, dt) => { pelle.passo(t); liquido.ora += (liquido.livello - liquido.ora) * Math.min(1, .03 * dt); },
            guida: (t, i, p, q, o, vista) => {
                const e = forma.eta, k = pelle.respiro(t, q.x, q.y, q.z); let r = k; o.s = q.s;
                if (e !== undefined && e < 2) {
                    if (forma.prima) { const w = dolce((e - q.h * .25) / .7); r = k * (.15 + .85 * w) * (1 + .12 * molla(e - .7, 3.5, 11)); o.s *= w; }
                }
                o.x = q.x * r; o.y = q.y * r; o.z = q.z * r;
                if (e !== undefined && e < .9 && !forma.prima) { const w = dolce((e - q.h * .3) / .6); o.x = p.da[0] + (o.x - p.da[0]) * w; o.y = p.da[1] + (o.y - p.da[1]) * w; o.z = p.da[2] + (o.z - p.da[2]) * w; }
                pelle.colore(t, Math.max(-.95, Math.min(.95, q.x * vista.ca + q.z * vista.sa)), Math.max(-.95, Math.min(.95, q.y)), c);
                const d = liquido.ora * 2 - 1 + .09 * Math.sin(q.x * 3.4 + t * 2.4) + .06 * Math.sin(q.z * 5 - t * 3.1) - q.y;
                if (d > -.025) { const L = d > .025 ? LIME : CHIARO; for (let j = 0; j < 3; j++) c[j] = L[j]; }
                o.c = c;
            },
        };
        return forma;
    },
};
