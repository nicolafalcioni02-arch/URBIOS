// I fuochi d'artificio: un razzo sale, scoppia, e le sue scintille scoppiano ancora, una dopo l'altra.
import { figura, fib, sorte, dolce, tra, lim, GIRO, VERDE, ONDA, GLICINE } from './base.js';

const SCOPPIA = 1.05, ALTO = .3, FIGLI = 6;
export const fuochi = figura({
    nome: 'fuochi', etichetta: 'Fuochi d’artificio', dura: 2.75, ciclo: [0, 3.8], posa: 1.5, entra: .6, liscio: .3, dondolo: .2,
    punti: (n) => Array.from({ length: n }, (_, j) => { const f = j % 9 < 4 ? j % FIGLI : -1, [x, y, z] = fib(j, n); return { f, x, y, z, u: sorte(j * 1.71), v: sorte(j * 4.13), k: f < 0 ? 0 : [VERDE, ONDA, GLICINE][f % 3], s: .85 + .6 * sorte(j * 9.7) }; }),
    prima: (S) => { S.figli = Array.from({ length: FIGLI }, (_, f) => { const a = f / FIGLI * GIRO + .5; return [Math.cos(a) * 1.3, Math.sin(a) * .85, Math.sin(a * 2) * .35, 1.5 + ((f * 2) % FIGLI) * .13]; }); S.ombre = null; },
    muovi: (o, q, S, c) => {
        o.lx = q.x; o.ly = q.y * .8 + .15;
        if (c < SCOPPIA) {   // il razzo: testa piena e coda che resta indietro
            const e = c - q.u * q.u * .3, u = tra(e, .45, SCOPPIA), y = -1.55 + (ALTO + 1.55) * (1 - (1 - u) ** 1.8), r = .34 * (1 - .75 * tra(c, .7, SCOPPIA)) * (.35 + .65 * (1 - q.u));
            o.x = q.x * r + .1 * Math.sin(e * 16) * (1 - u); o.y = y + q.y * r * 1.4; o.z = q.z * r; if (q.u > .55) o.k = VERDE; return;
        }
        const k = c - SCOPPIA;
        if (q.f < 0) {   // la corona grande, con le scie: chi è più indietro sullo stesso raggio la disegna
            const raggi = 150, i = Math.floor(q.v * raggi), [x, y, z] = fib(i, raggi), d = (1.95 - .1 * (i % 3)) * (1 - Math.exp(-2.6 * Math.max(0, k - q.u * .34)));
            o.x = x * d * 1.3 + q.x * .02; o.y = ALTO + y * d * .78 - .3 * k * k + q.y * .02; o.z = z * d * .5; o.lx = x; o.ly = y; o.s = q.s * (1.6 - 1.2 * q.u) * (1 - tra(k, 1.2, 2)); if (i % 4 === 0) o.k = VERDE; return;
        }
        const [fx, fy, fz, quando] = S.figli[q.f], h = c - quando, g = 1 - Math.exp(-3.4 * Math.min(k, quando - SCOPPIA + .3)); let x = fx * g, y = ALTO + fy * g, z = fz * g;
        if (h < 0) { const l = q.u * .16; o.x = x - fx * l + q.x * .07; o.y = y - fy * l + q.y * .07; o.z = z; return; }
        const raggi = 34, i = Math.floor(q.v * raggi), [a, b, d] = fib(i, raggi), r = .85 * (1 - Math.exp(-4 * Math.max(0, h - q.u * .14)));
        x += a * r; y += b * r * .85 - .35 * h * h; z += d * r;
        o.x = x; o.y = y; o.z = z; o.s = q.s * (1.6 - 1.1 * q.u) * (1 - lim((h - .7) / .8));
    },
});
