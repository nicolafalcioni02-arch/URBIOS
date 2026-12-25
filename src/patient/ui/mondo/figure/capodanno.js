// Capodanno: URBIOS si divide in quattro razzi, e ogni scoppio scrive una cifra dell'anno nuovo. Poi altri fuochi, sopra e sotto.
import { figura, fib, luce, sorte, dolce, tra, da, lim, ombra, VERDE, ONDA, GLICINE } from './base.js';
import { parole } from './numeri.js';

const POSTI = [-1.02, -.34, .34, 1.02], VIA = .75, SALE = .75, OGNI = 2.7;   // partenza del primo razzo, quanto sale, ogni quanto riparte
const DOPO = [[-.72, 1.08], [.35, -.96], [-.35, -1.02], [.74, 1.1]];         // dove scoppiano dalla seconda volta in poi: mai sulle cifre
const ALTO = .06, RAGGI = 70, TINTE = [VERDE, ONDA, GLICINE, VERDE], parte = (d) => VIA + d * .3;
const anno = () => { const o = new Date(); return String(o.getFullYear() + (o.getMonth() === 11 ? 1 : 0)); };   // a dicembre si festeggia il prossimo
export const capodanno = figura({
    nome: 'capodanno', etichetta: 'L’anno nuovo scritto coi fuochi', dura: 6, ciclo: [parte(3) + OGNI, parte(3) + OGNI * 2], posa: 3.2, liscio: .32, dondolo: .1,
    punti: (n) => {
        const v = parole(anno()).crea(n).punti.filter((q) => q.s).map(({ x, y, z, s }) => ({ cifra: 1, d: POSTI.reduce((m, p, i) => (Math.abs(x - p) < Math.abs(x - POSTI[m]) ? i : m), 0), x, y, z, s, k: ONDA })), cifre = v.length;
        while (v.length < n) { const i = v.length - cifre; v.push({ d: i % 4, x: 0, y: 0, z: 0, i: Math.floor(sorte(i * 4.13) * RAGGI), u: sorte(i * 1.71), s: .8 + .5 * sorte(i * 9.7) }); }
        v.forEach((q, j) => { q.f = fib(Math.floor(sorte(j * 2.9) * 900), 900); });
        return v;
    },
    prima: (S, c) => { S.ombre = POSTI.map((x, d) => ombra(x, 0, .42, .24 * (1 - dolce(tra(c, parte(d), parte(d) + .4))))); },
    muovi: (o, q, S, c, t) => {
        const [fx, fy, fz] = q.f, x0 = POSTI[q.d], e = c - parte(q.d); o.lx = fx; o.ly = fy;
        if (e < SALE) {   // prima una sferetta ferma che si carica, poi il razzo con la coda
            const coda = q.cifra ? 0 : q.u * q.u * .42, k = tra(e - coda, 0, SALE), su = 1 - (1 - k) ** 1.7, r = da(.31, .1, dolce(tra(e, 0, .3))) * (q.cifra ? da(.8, .55, dolce(tra(e, 0, .25))) : 1 - .85 * q.u * dolce(tra(e, 0, .25))), giu = .1 * dolce(tra(e, -.35, -.05)) * (1 - dolce(tra(e, 0, .12)));
            o.x = x0 + fx * r * (1 + giu) + .03 * Math.sin(e * 22) * k * (1 - k) * 4; o.y = da(-1.01, ALTO, su) + fy * r * (1 - giu * 1.6) - giu * .3; o.z = fz * r; o.lu = luce(fx, fy, fz) + .1;
            if (q.cifra) o.s = da(q.s, 1, 1 - k); o.k = (e < .05 ? fy < -.35 + .08 * Math.sin(fx * 4 + t * 4) : !q.cifra && q.u > .35) ? VERDE : 0; return;
        }
        if (q.cifra) {   // lo scoppio diventa una cifra
            const k = e - SALE, w = 1 - Math.exp(-5.5 * k), largo = Math.sin(Math.PI * Math.min(1, k / .55)) * .3;
            o.x = x0 + (q.x - x0) * w + fx * largo; o.y = ALTO + q.y * w + fy * largo + .025 * Math.sin(t * 1.8 + q.x * 2.4) * w; o.z = q.z * w + fz * largo + .25 * w;
            o.lx = q.x * .7; o.ly = q.y; o.lu = q.z > .01 ? 1 : .8; o.lime = k < .15 + .5 * q.h ? 1 : 0; if (q.y < -.3 + .06 * Math.sin(q.x * 3.2 + t * 2.2)) o.k = VERDE;
            o.s = q.s * (1 + .12 * lim(Math.sin(t * 2.2 - q.x * 2.4) * 3 - 2)); return;
        }
        // le scintille: la prima volta attorno alla cifra, poi altrove, senza fine
        const volta = Math.floor(e / OGNI), g = e - volta * OGNI, [bx, by] = volta ? DOPO[q.d] : [x0, ALTO], k = g - SALE; o.subito = true; o.k = TINTE[q.d];
        if (k < 0) { const ee = g - q.u * q.u * .22, h = tra(ee, 0, SALE), r = .07 * (1 - .6 * q.u); o.x = bx + fx * r + .03 * Math.sin(ee * 20) * (1 - h); o.y = da(-1.65, by, 1 - (1 - h) ** 1.7) + fy * r; o.z = -.5 + fz * r; o.s = q.s * lim(ee * 8) * (1 - .6 * q.u); return; }
        const [a, b, z] = fib(q.i, RAGGI), R = (volta ? .64 : .8) * (1 - Math.exp(-3.6 * Math.max(0, k - q.u * .2)));
        o.x = bx + a * R + fx * .015; o.y = by + b * R - .14 * k * k + fy * .015; o.z = -.5 + z * R * .5; o.lx = a; o.ly = b; o.s = q.s * (1.45 - 1 * q.u) * (1 - tra(k, .75, 1.55));
    },
});
