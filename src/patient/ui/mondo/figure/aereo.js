// L'aeroplanino dei messaggi: prende il vento, fa il giro della morte con la scia e vola via.
import { figura, luce, sorte, dolce, tra, da, GIRO, VERDE, ONDA, GLICINE, LATTE } from './base.js';

const GIRA = 1.05, ESCE = 2.65, FUORI = 3.55, TORNA = 4.9;
const PUNTA = [1.35, 0, 0], ALA = [-1.08, .2, 1.05], PIEGA = [-.7, 0, .2], CHIGLIA = [-.64, -.38, 0], G = .74;
const dove = (e) => {
    if (e < GIRA) return [-.45 + .45 * tra(e, .45, GIRA) ** 1.6, .06 * Math.sin(e * 3.4) * (1 - tra(e, .5, GIRA)) - .4 - .2 * dolce(tra(e, .45, GIRA)), 0];
    if (e < ESCE) { const u = tra(e, GIRA, ESCE), a = GIRO * (u * .55 + .45 * dolce(u)); return [Math.sin(a) * .74, -.6 + (1 - Math.cos(a)) * .6, .35 * Math.sin(a / 2)]; }
    if (e < FUORI) { const u = tra(e, ESCE, FUORI) * (FUORI - ESCE); return [3.1 * u + 1.6 * u * u, -.6 + 1.5 * u * u, -.8 * u * u]; }
    const u = 1 - (1 - tra(e, FUORI, TORNA)) ** 2; return [-4 * (1 - u) - .45 * u, da(-1.6, -.4, u), da(.8, 0, u)];
};
export const aereo = figura({
    nome: 'aereo', etichetta: 'Un aeroplanino di carta che vola', dura: 3.3, ciclo: [0, TORNA], posa: .5, liscio: .14, dondolo: 0,
    punti: (n) => {
        const v = [], n3 = (A, B, C) => { const u = B.map((x, k) => x - A[k]), w = C.map((x, k) => x - A[k]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...c); return c.map((x) => x / l * (c[1] < 0 ? -1 : 1)); };
        const foglio = (m, A, B, C, k, orlo) => { const N3 = n3(A, B, C); for (let i = 0; i < m; i++) { let a = (i + .5) / m, b = (i * .6180339887) % 1; const r = Math.sqrt(a); a = 1 - r; b *= r; const d = 1 - a - b, gonfio = .2 * (a * b + b * d + a * d); const p = [0, 1, 2].map((j) => A[j] * a + B[j] * b + C[j] * d); v.push({ px: p[0], py: p[1] + gonfio - (i % 2 ? .06 : 0), pz: p[2], n: N3, k: orlo && d < .035 + .01 / (r + .1) ? VERDE : k, s: 1.3 }); } };
        const lato = (p, s) => [p[0], p[1], p[2] * s];
        [1, -1].forEach((s) => { foglio(Math.round(n * .27), PUNTA, lato(ALA, s), lato(PIEGA, s), 0, true); foglio(Math.round(n * .1), PUNTA, CHIGLIA, lato(PIEGA, s), GLICINE, false); });
        while (v.length < n) { const i = v.length; v.push({ scia: sorte(i * 2.7) ** 1.2, a: sorte(i * 6.1) * GIRO, r: Math.sqrt(sorte(i * 3.3)), k: i % 4 === 0 ? VERDE : i % 4 === 1 ? LATTE : ONDA, s: .8 + .9 * sorte(i * 9.3) }); }
        return v;
    },
    prima: (S, c) => {
        const p = dove(c), a = dove(c - .03), b = dove(c + .03), quieta = 1 - dolce(tra(c, .75, GIRA + .1)) + dolce(tra(c, TORNA - .7, TORNA));
        let f = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...f) || 1; f = f.map((x) => x / l); const h = [.84, .46, -.3];
        f = f.map((x, k) => da(x, h[k], quieta)); l = Math.hypot(...f) || 1; f = f.map((x) => x / l);
        const t1 = [-f[2] * f[0], -f[2] * f[1], 1 - f[2] * f[2]], l1 = Math.hypot(...t1) || 1, verso = t1.map((x) => x / l1);   // verso chi guarda
        const su = [verso[1] * f[2] - verso[2] * f[1], verso[2] * f[0] - verso[0] * f[2], verso[0] * f[1] - verso[1] * f[0]];
        const rollio = .95 + .22 * Math.sin(c * 3.1) * quieta + GIRO * dolce(tra(c, ESCE + .05, FUORI)), cr = Math.cos(rollio), sr = Math.sin(rollio);
        S.f = f; S.u = su.map((x, k) => x * cr + verso[k] * sr); S.l = [f[1] * S.u[2] - f[2] * S.u[1], f[2] * S.u[0] - f[0] * S.u[2], f[0] * S.u[1] - f[1] * S.u[0]]; S.p = p; S.quieta = quieta;
        S.ombre = [{ x: p[0], y: -1.6, r: .8, a: .18 / (1 + Math.max(0, p[1] + .6)) }];
    },
    muovi: (o, q, S, c) => {
        if (q.scia !== undefined) {   // la scia passa dov'è passato lui; da fermo, il vento la porta indietro
            const [x, y, z] = dove(Math.max(0, c - q.scia * .85)), w = S.quieta * q.scia, r = (.02 + .13 * q.scia) * q.r;
            const g = w * 7 - c * 6; o.x = x - S.f[0] * (.75 * G + w * 1.15) + Math.cos(q.a) * r; o.y = y - S.f[1] * (.75 * G + w * 1.15) + Math.sin(q.a) * r + .09 * w * Math.sin(g); o.z = z - .12 + Math.sin(q.a) * r; o.s = q.s * (1 - q.scia) ** .8 * 1.25; return;
        }
        const a = q.px * G, b = q.py * G, d = q.pz * G; o.x = S.p[0] + S.f[0] * a + S.u[0] * b + S.l[0] * d; o.y = S.p[1] + S.f[1] * a + S.u[1] * b + S.l[1] * d; o.z = S.p[2] + S.f[2] * a + S.u[2] * b + S.l[2] * d;
        const m = q.n, nx = S.f[0] * m[0] + S.u[0] * m[1] + S.l[0] * m[2], ny = S.f[1] * m[0] + S.u[1] * m[1] + S.l[1] * m[2], nz = S.f[2] * m[0] + S.u[2] * m[1] + S.l[2] * m[2]; o.lu = luce(nx, ny, nz) + .05;
        o.lx = q.px / 1.2; o.ly = q.pz / 1.1;
    },
});
