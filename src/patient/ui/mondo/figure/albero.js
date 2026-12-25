// L'albero delle feste: i rami cadono uno sull'altro, il lime sale come linfa, spuntano le palline e in cima si accende la stella. Nevica.
import { figura, tornio, palla, luce, sorte, dolce, tra, lim, molla, ombra, TERRA, GIRO, VERDE, ONDA, GLICINE, LATTE } from './base.js';

const RAMI = [[-.94, 1.06, .84], [-.46, .9, .82], [.06, .68, .74], [.54, .46, .7]];   // [altezza del bordo, raggio, quanto è alto]
const PALLINE = RAMI.flatMap(([y, r], p) => Array.from({ length: 6 - p }, (_, k) => { const a = (k + p * .5) / (6 - p) * GIRO; return [Math.cos(a) * r * .97, y - .03, Math.sin(a) * r * .97, .125 - p * .012, (k + p) % 2 ? ONDA : GLICINE, p]; }));
const DONI = [[-.78, .2, .62, .19, ONDA], [.74, .5, .66, .23, GLICINE]];   // [x, giro, z, mezzo lato, colore]
const CIMA = 1.5, PASSO = .9;
export const albero = figura({
    nome: 'albero', etichetta: 'Un albero con le luci e la stella', dura: 5.4, ciclo: [3.7, 3.7 + GIRO / PASSO], posa: 4, incl: .14, liscio: .42, dondolo: .06,
    punti: (n) => {
        const v = [];
        RAMI.forEach(([y0, r, h], p) => tornio(Math.round(n * [.3, .165, .1, .06][p]), (u) => r * (u < .86 ? (u / .86) ** .85 : 1 - (u - .86) / .14 * .5), (u) => y0 + h * (u < .86 ? 1 - u / .86 : (u - .86) * .5)).forEach(([x, y, z, nx, ny, nz, u]) => {
            const orlo = u ** 5, smerlo = Math.cos(Math.atan2(z, x) * (10 - p)); v.push({ p, x: x * (1 + .05 * smerlo * orlo), y: y - .05 * smerlo * orlo, z: z * (1 + .05 * smerlo * orlo), nx, ny, nz, s: p ? 1.15 : 1.28 });
        }));
        tornio(Math.round(n * .025), () => .17, (u) => -.98 + u * (TERRA + .98)).forEach(([x, y, z, nx, ny, nz]) => v.push({ p: -1, x, y, z, nx, ny, nz, k: GLICINE }));
        PALLINE.forEach(([x, y, z, r, k], b) => palla(Math.round(n * .0085)).forEach(([a, c, d]) => v.push({ b, x, y, z, r, nx: a, ny: c, nz: d, k, s: 1.05 })));
        const luci = Math.round(n * .025); for (let i = 0; i < luci; i++) { const f = (i + .5) / luci, p = Math.min(3, Math.floor(f * 4)), u = f * 4 - p, a = f * GIRO * 6, r = RAMI[p][1] * (.93 - .5 * u), y = RAMI[p][0] + RAMI[p][2] * (1 - (r / RAMI[p][1]) ** 1.18); v.push({ luce: f, x: Math.cos(a) * (r + .035), y: y + .03, z: Math.sin(a) * (r + .035), k: LATTE, s: 1.5 }); }
        const stella = Math.round(n * .05); for (let i = 0; i < stella; i++) { const a = sorte(i * 3.1) * GIRO, giro = Math.abs(((a / GIRO * 5) % 1) - .5) * 2, massimo = .42 + .58 * giro ** 1.5, d = Math.sqrt(sorte(i * 8.7)) * massimo; v.push({ stella: 1, x: Math.sin(a) * d * .34, y: -Math.cos(a) * d * .34, z: (i % 2 ? 1 : -1) * .09 * (1 - d / massimo), k: VERDE, s: 1.05 }); }
        DONI.forEach(([dx, giro, dz, l, k]) => { const m = Math.round(n * .035), lato = Math.ceil(Math.sqrt(m / 5)); for (let i = 0; i < m; i++) {   // un cubo col nastro: quattro lati e il coperchio
            const f = i % 5, w = Math.floor(i / 5), a = ((w % lato) + .5) / lato * 2 - 1, b = (Math.floor(w / lato) + .5) / lato * 2 - 1, [x, y, z] = f === 4 ? [a, 1, b] : f === 0 ? [a, b, 1] : f === 1 ? [a, b, -1] : f === 2 ? [1, b, a] : [-1, b, a];
            const cg = Math.cos(giro), sg = Math.sin(giro), g = (p, q) => [p * cg + q * sg, q * cg - p * sg], [X, Z] = g(x, z), nastro = Math.abs(a) < .24 || (f === 4 && Math.abs(b) < .24), [nx, nz] = g(f === 2 ? 1 : f === 3 ? -1 : 0, f === 0 ? 1 : f === 1 ? -1 : 0);
            v.push({ dono: 1, x: dx + X * l, y: TERRA + l + y * l, z: dz + Z * l, nx, ny: f === 4 ? 1 : 0, nz, k: nastro ? VERDE : k, s: 1.05 }); } });
        while (v.length < n) { const i = v.length; v.push({ neve: sorte(i * 1.9), x: (sorte(i * 6.1) * 2 - 1) * 1.5, y: 0, z: (sorte(i * 4.7) * 2 - 1) * .9, k: i % 3 ? LATTE : ONDA, s: .8 + .6 * sorte(i * 2.2) }); }
        return v;
    },
    prima: (S, c, t) => {
        const a = c * PASSO - 4 * (1 - dolce(c / 1.7)); S.ca = Math.cos(a); S.sa = Math.sin(a);
        S.rami = RAMI.map((_, p) => { const via = .25 + p * .28, w = dolce(tra(c, via, via + .55)), g = molla(c - via - .5, 5, 14); return [(1 - w) ** 1.5 * .5, .75 + .25 * w + .09 * g, 1 - .1 * g]; });   // [quanto è ancora in alto, largo, alto]
        S.linfa = -1.5 + 3.2 * dolce(tra(c, .9, 2.5));
        S.palline = PALLINE.map(([, , , , , p], b) => { const e = c - 1.5 - p * .22 - sorte(b * 3.3) * .15; return dolce(e / .3) + .3 * molla(e - .2, 6, 14); });
        const e = c - 2.45, g = c * PASSO * 2 + 7 * (1 - dolce(e / 1.2)); S.stella = dolce(e / .4) * (1 + .06 * Math.sin(t * 3)) + .35 * molla(e - .25, 5, 13); S.cs = Math.cos(g); S.ss = Math.sin(g);
        S.ombre = [ombra(0, 0, 1.3, .32)];
    },
    muovi: (o, q, S, c, t) => {
        if (q.neve !== undefined) { const u = (q.neve + t * (.1 + .05 * q.h)) % 1; o.x = q.x + .09 * Math.sin(t * 1.3 + q.j); o.y = 1.8 - 3.1 * u; o.s = q.s * dolce(tra(c, .6, 1.4)) * lim(u * 12) * lim((1 - u) * 12); o.subito = c > 1.5; return; }
        if (q.stella) { o.x = (q.x * S.cs + q.z * S.ss) * S.stella; o.y = CIMA + q.y * S.stella; o.z = (q.z * S.cs - q.x * S.ss) * S.stella; o.s = q.s * lim(S.stella * 2); return; }
        if (q.dono) { const w = dolce(tra(c, 1.2, 1.7)); o.y = q.y + (1 - w) * .5 - .05 * molla(c - 1.65, 6, 14) * (q.y - TERRA); o.lu = luce(q.nx, q.ny, q.nz) + .12; o.s = q.s * w; return; }
        let { x, y, z } = q, nx = q.nx, nz = q.nz;
        if (q.b !== undefined) { const r = q.r * S.palline[q.b]; x += nx * r; y += q.ny * r - q.r * .5; z += nz * r; o.s = q.s * lim(S.palline[q.b] * 2); }
        else if (q.p >= 0) { const [su, l, h] = S.rami[q.p], y0 = RAMI[q.p][0]; x *= l; z *= l; y = y0 + (y - y0) * h + su; }
        o.x = x * S.ca + z * S.sa; o.z = z * S.ca - x * S.sa; o.y = y;
        if (q.luce !== undefined) { o.s = q.s * dolce(tra(c, 1.9 + q.luce * .6, 2.2 + q.luce * .6)) * (.75 + .45 * Math.sin(t * 4 + q.j * 2.1)); return; }
        o.lu = luce(nx * S.ca + nz * S.sa, q.ny, nz * S.ca - nx * S.sa) + (q.b === undefined ? 0 : .12);
        if (q.p >= 0) { o.lx = x / 1.2; o.ly = y / 1.4; if (y < S.linfa + .07 * Math.sin(o.x * 4 + t * 3)) o.k = VERDE; }
    },
});
