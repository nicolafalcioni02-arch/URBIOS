// La ciotola del pranzo: un colpo di polso e l'insalata salta in aria, gira e ricade dentro.
import { figura, tornio, palla, luce, sorte, dolce, tra, da, molla, ombra, GIRO, VERDE, ONDA, GLICINE, LATTE } from './base.js';

// i bocconi: [x, y, z, raggio, colore, schiacciato]
const CIBO = [[-.5, .08, .3, .34, VERDE, 1], [.5, .06, .36, .3, ONDA, 1], [0, .14, .62, .27, GLICINE, 1], [-.62, .1, -.3, .31, 0, 1], [.6, .12, -.26, .33, VERDE, 1], [0, .2, -.6, .33, ONDA, 1], [.02, .3, 0, .36, 0, 1], [-.3, .36, .02, .24, LATTE, 1], [.36, .38, .1, .22, VERDE, 1],
    [-.2, .42, .4, .34, VERDE, .22], [.3, .46, -.3, .36, VERDE, .22], [-.42, .44, -.34, .32, VERDE, .22]];   // le ultime tre sono foglie
const LANCI = [[.85, 1.12], [2.75, .9]], DURA = [1.45, 1.1];
export const ciotola = figura({
    nome: 'ciotola', etichetta: 'Una ciotola di insalata che salta', dura: 3.7, ciclo: [.5, 6.4], posa: 0, incl: .42, liscio: .42,
    punti: (n) => {
        const v = [];
        tornio(Math.round(n * .36), (u) => 1.16 * Math.cos(u * Math.PI / 2) ** .72, (u) => .02 - .92 * Math.sin(u * Math.PI / 2)).forEach(([x, y, z, nx, ny, nz]) => v.push({ x, y, z, nx, ny, nz, s: 1.2, ciotola: 1 }));
        const orlo = Math.round(n * .07); for (let i = 0; i < orlo; i++) { const a = (i + .5) / orlo * GIRO, b = i * 2.39996; v.push({ x: Math.cos(a) * (1.17 + .045 * Math.cos(b)), y: .04 + .045 * Math.sin(b), z: Math.sin(a) * (1.17 + .045 * Math.cos(b)), nx: 0, ny: 1, nz: 0, k: VERDE, ciotola: 1, s: 1.1 }); }
        const tot = CIBO.reduce((a, [, , , r]) => a + r * r, 0);
        CIBO.forEach(([, , , r, k, piatto], w) => palla(Math.round(n * .57 * r * r / tot)).forEach(([x, y, z]) => v.push({ w, x: x * r, y: y * r * piatto + (piatto < 1 ? .5 * (x * x) * r : 0), z: z * r * (piatto < 1 ? .62 : 1), nx: x, ny: y, nz: z, k, s: 1.12 })));
        return v.slice(0, n);
    },
    prima: (S, c, t) => {
        S.colpo = 0; S.giu = 0;
        LANCI.forEach(([via], k) => {   // la ciotola scende, dà il colpo e riprende il cibo
            const e = c - via + .35; S.giu += -.24 * Math.sin(Math.PI * tra(e, 0, .28)) + .34 * Math.sin(Math.PI * tra(e, .26, .62)); S.colpo += (k ? -.3 : .36) * Math.sin(GIRO * tra(e, 0, .8));
            S.giu -= .16 * molla(c - via - DURA[k] + .06, 6, 13);
        });
        const g = -.35 * molla(c - LANCI[0][0] - DURA[0], 5, 13); S.sx = 1 + .08 * g; S.sy = 1 - .1 * g;
        S.cp = Math.cos(S.colpo); S.sp = Math.sin(S.colpo); const a = t * .35; S.ca = Math.cos(a); S.sa = Math.sin(a);
        S.cibo = CIBO.map(([x, y, z], w) => {
            let u = 0, su = 0, giri = 0, largo = 0;
            LANCI.forEach(([via, alto], k) => { const parte = via + sorte(w * 3.7 + k) * .16, p = tra(c, parte, parte + DURA[k] * (.8 + .2 * sorte(w * 5.1))); if (p > 0 && p < 1) { u = p; su = 4 * p * (1 - p) * alto * (.7 + .55 * sorte(w * 2.3 + k)); giri = dolce(p) * GIRO * (w % 2 ? 1 : -1); largo = Math.sin(Math.PI * p) * .55; } });
            const g1 = giri * (1 + (w > 8 ? 1 : 0)), rx = x * S.ca + z * S.sa, rz = z * S.ca - x * S.sa;
            return { x: rx * (1 + largo), y: y + su, z: rz * (1 + largo), c1: Math.cos(g1), s1: Math.sin(g1), sta: u > 0 ? 1 - dolce(tra(u, 0, .18)) + dolce(tra(u, .82, 1)) : 1 };   // quanto segue ancora la ciotola: si stacca e si riposa senza scatti
        });
        S.pelo = -.28; S.ombre = [ombra(0, .15 + S.giu, 1.25, .34)];
    },
    muovi: (o, q, S) => {
        let x, y, z, sta = 1;
        if (q.w !== undefined) {
            const b = S.cibo[q.w], y1 = q.y * b.c1 - q.x * b.s1, x1 = q.x * b.c1 + q.y * b.s1, z1 = q.z * b.c1 + y1 * b.s1 * .8, y2 = y1 * (Math.abs(b.c1) * .6 + .4) - q.z * b.s1 * .8;
            x = b.x + x1; y = b.y + y2; z = b.z + z1; o.lu = luce(q.nx * b.c1 + q.ny * b.s1, q.ny * b.c1 - q.nx * b.s1, q.nz) + .06;
            o.lx = x / 1.3; o.ly = y / 1.6; if (q.k === 0) o.ly = Math.max(o.ly, .1);   // il liquido verde è solo della ciotola
            sta = b.sta;
        } else { x = q.x * S.ca + q.z * S.sa; z = q.z * S.ca - q.x * S.sa; y = q.y; o.lu = luce(q.nx * S.ca + q.nz * S.sa, q.ny, q.nz * S.ca - q.nx * S.sa); o.lx = x / 1.25; o.ly = y / 1.05 + .3; }
        const X = x * S.sx, Y = y * S.sy;
        o.x = da(x, X * S.cp - Y * S.sp, sta); o.y = da(y, X * S.sp + Y * S.cp + S.giu, sta) - .1; o.z = da(z, z * S.sx, sta);
    },
});
