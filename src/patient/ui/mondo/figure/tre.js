// Si divide in tre: le tre sfere si intrecciano a otto, passandosi davanti e dietro, poi si scontrano al centro.
import { figura, fib, luce, dolce, tra, da, colpo, GIRO } from './base.js';

const FINE = 3;
export const tre = figura({
    nome: 'tre', etichetta: 'Tre sfere che si rincorrono', dura: 3.35, ciclo: [0, 3.9], posa: 1, entra: .5, liscio: .5,
    punti: (n) => Array.from({ length: n }, (_, j) => { const [x, y, z] = fib(Math.floor(j / 3), Math.ceil(n / 3)); return { g: j % 3, x, y, z, s: 1.05 }; }),
    prima: (S, c) => {
        S.dove = (g, e) => { const w = dolce(tra(e, .1, .8)) * (1 - tra(e, FINE - .45, FINE) ** 2), a = g * GIRO / 3 + e * 3.1 + 1.6 * tra(e, 1.9, FINE) ** 2; return [Math.cos(a) * 1.12 * w, Math.sin(2 * a) * .72 * w, Math.sin(a) * 1.15 * w, w]; };
        S.ombre = [0, 1, 2].map((g) => { const [x, y, , w] = S.dove(g, c); return { x, y: -1.4, r: .5 + .3 * (1 - w), a: .24 / (1 + Math.max(0, y + .7)) }; });
        S.botto = colpo((c - FINE) / .09);
    },
    muovi: (o, q, S, c) => {
        const e = c - q.h * q.h * .1, [x, y, z, w] = S.dove(q.g, e), r = da(.84, .46, w) * (1 + .22 * S.botto), g = e * 5 + q.g, a = q.x * Math.cos(g) + q.z * Math.sin(g), b = q.z * Math.cos(g) - q.x * Math.sin(g);
        o.x = x + a * r; o.y = y + q.y * r * (1 - .1 * S.botto); o.z = z + b * r; o.lx = da(a, a * .7 + (q.g - 1) * .45, w); o.ly = q.y; o.lu = luce(a, q.y, b) + .12;
        if (q.y < -.38 + .07 * Math.sin(a * 3.4 + c * 5)) o.k = 1;
    },
});
