// Il cuore: pieno, in tre dimensioni. Batte, e a ogni battito manda un'onda; intanto fa un giro su se stesso.
import { figura, palla, luce, sorte, dolce, tra, GIRO, VERDE, ONDA } from './base.js';

const BATTE = .92;
// quanto è lontana dal centro la superficie nella direzione (x,y,z): (x²+9/4z²+y²−1)³ = x²y³ + 9/80 z²y³
const raggio = (x, y, z) => { let a = 0, b = 1.6; for (let k = 0; k < 22; k++) { const r = (a + b) / 2, X = x * r, Y = y * r, Z = z * r, f = (X * X + 2.25 * Z * Z + Y * Y - 1) ** 3 - X * X * Y ** 3 - .1125 * Z * Z * Y ** 3; if (f < 0) a = r; else b = r; } return a; };
export const cuore = figura({
    nome: 'cuore', etichetta: 'Un cuore che batte', dura: 3, ciclo: [BATTE, BATTE * 5], posa: 0, liscio: .42, entra: .8,
    punti: (n) => {
        const m = Math.round(n * .84), v = palla(m).map(([x, y, z]) => { const r = raggio(x, y, z), X = x * r, Y = y * r, Z = z * r; const n1 = Math.hypot(X, Y * .9, Z * 2.2) || 1; return { x: X * 1.02, y: Y * 1.02 - .1, z: Z * 1.15, nx: X / n1, ny: Y * .9 / n1, nz: Z * 2.2 / n1, s: 1.14 }; });
        while (v.length < n) { const i = v.length, a = sorte(i * 5.3) * GIRO; v.push({ onda: sorte(i * 2.1) * .09, x: 16 * Math.sin(a) ** 3 / 14.5, y: (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2.2) / 14.5, k: i % 3 ? ONDA : VERDE, s: 1.3 + .9 * sorte(i * 9.9) }); }
        return v;
    },
    prima: (S, c) => {
        const b = c % BATTE / BATTE, tum = Math.exp(-(((b - .1) / .07) ** 2)) + .55 * Math.exp(-(((b - .34) / .08) ** 2)); S.k = 1 + .2 * tum;
        S.u = tra(b, .1, 1); const a = GIRO * dolce(tra(c, .95, 2.4)) + .22 * Math.sin(c * GIRO / BATTE / 2); S.ca = Math.cos(a); S.sa = Math.sin(a); S.pelo = -.3 + .1 * tum;
        S.ombre = [{ x: 0, y: -1.45, r: .8 * S.k, a: .26 }];
    },
    muovi: (o, q, S, c) => {
        if (q.onda !== undefined) { const r = 1.05 + (S.u - q.onda) * 1, vede = Math.sin(Math.PI * S.u) ** .6 * (1 - S.u * .5); o.x = q.x * r; o.y = q.y * r - .05; o.z = -.3; o.s = q.s * vede * dolce(c / .5); o.subito = c > .8; return; }
        const x = q.x * S.k, z = q.z * S.k; o.x = x * S.ca + z * S.sa; o.z = z * S.ca - x * S.sa; o.y = q.y * S.k + .04; o.lx = o.x / 1.2; o.ly = q.y / 1.1; o.lu = luce(q.nx * S.ca + q.nz * S.sa, q.ny, q.nz * S.ca - q.nx * S.sa);
    },
});
