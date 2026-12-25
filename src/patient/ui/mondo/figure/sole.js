// Il giorno più lungo: il sole esce dal mare con uno schizzo, apre i raggi e resta su, con la sua scia sull'acqua e due gabbiani.
import { figura, tornio, palla, luce, sorte, dolce, tra, da, lim, molla, colpo, ombra, GIRO, oro, VERDE, ONDA, LATTE } from './base.js';

const MARE = -.62, LARGO = 1.42, RAGGI = 12, SOLE = .56, ESCE = 1.15, PASSO = .8;
export const sole = figura({
    nome: 'sole', etichetta: 'Il sole che sale dal mare', dura: 5.4, ciclo: [3.2, 3.2 + GIRO / PASSO], posa: 3.6, incl: .3, liscio: .4, dondolo: .08,
    punti: (n) => {
        const v = [], acqua = Math.round(n * .36);
        for (let i = 0; i < acqua; i++) { const r = Math.sqrt((i + .5) / acqua) * LARGO, a = i * oro; v.push({ acqua: 1, x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r, r, k: ONDA, s: 1.2 }); }
        tornio(Math.round(n * .2), (u) => LARGO * Math.cos(u * Math.PI / 2) ** .6, (u) => -.6 * Math.sin(u * Math.PI / 2)).forEach(([x, y, z, nx, ny, nz, u]) => v.push({ fondo: 1 - u, x, y, z, nx, ny, nz, k: ONDA, s: 1.2 }));
        palla(Math.round(n * .2)).forEach(([x, y, z]) => v.push({ sole: 1, x, y, z, k: VERDE, s: 1.15 }));
        const m = Math.round(n * .19); for (let i = 0; i < m; i++) { const u = sorte(i * 1.7), a = sorte(i * 5.3) * GIRO; v.push({ raggio: i % RAGGI, u, ca: Math.cos(a), sa: Math.sin(a), k: VERDE, s: 1.15 }); }
        [0, 1].forEach((g) => { for (let i = 0; i < 90; i++) v.push({ gabbiano: g, w: (i + .5) / 45 - 1, b: sorte(i * 3.7) - .5, k: ONDA, s: 1 }); });
        while (v.length < n) { const i = v.length, a = sorte(i * 2.3) * GIRO; v.push({ goccia: 1, a, f: .25 + .75 * sorte(i * 7.7), g: 1.3 + 1.7 * sorte(i * 5.1), k: i % 4 ? ONDA : LATTE, s: .6 + .6 * sorte(i * 3.9) }); }
        return v;
    },
    prima: (S, c, t) => {
        const w = dolce(tra(c, .7, 2)), e = c - ESCE;
        S.y = da(-.92, .6, w) + .07 * molla(c - 1.95, 3, 8) + .03 * Math.sin((c - 3.2) * PASSO * 2) * dolce(tra(c, 2.6, 3.2)); S.r = SOLE * da(.45, 1, w); S.apre = dolce(tra(c, 1.75, 2.25)) + .3 * molla(c - 2.1, 4, 12); S.gira = .3 * Math.sin(c * PASSO);
        S.scia = dolce(tra(c, 1.5, 2.4)); S.onda = (x, z, r) => { const d = r - 1.5 * e; return .045 * Math.sin(z * 8 - t * 2.2 + 1.1 * Math.sin(x * 2.3 + t * .5)) + .025 * Math.sin(x * 4.2 - t * 1.6 + z * 2) + (e > 0 ? .17 * colpo(d / .2) * Math.exp(-1.3 * e) : 0); };
        S.gab = [0, 1].map((g) => { const a = c * PASSO + g * 2.4 + 2; return [Math.cos(a) * 1.12, 1.02 + g * .2 + .12 * Math.sin(a * 2), Math.sin(a) * .85, Math.sin(c * PASSO * 8 + g * 2) * .5 + .5]; }); S.voli = dolce(tra(c, 1.9, 2.6));
        S.ombre = [ombra(0, 0, 1.35, .3)];
    },
    muovi: (o, q, S, c, t) => {
        if (q.acqua) {
            const h = S.onda(q.x, q.z, q.r), d = (S.onda(q.x + .05, q.z, q.r) - h) / .05, f = (S.onda(q.x, q.z + .05, q.r) - h) / .05; o.x = q.x; o.y = MARE + h; o.z = q.z; o.lu = .98 - .5 * d - .35 * f; o.lx = q.x * .45; o.ly = q.z * .3;
            if (h > .06) o.k = LATTE; const via = Math.abs(q.x) / (.2 + .16 * (q.z + LARGO)); o.lime = S.scia * dolce((1.1 - via) * 3) * dolce(.2 + 1.3 * Math.sin(q.z * 16 - t * 3 + Math.sin(q.x * 7 + t) * .9)); return;
        }
        if (q.fondo !== undefined) { o.x = q.x; o.z = q.z; o.y = MARE + q.y + S.onda(q.x, q.z, LARGO) * q.fondo ** 3; o.lu = luce(q.nx, q.ny, q.nz) + .16; o.lx = q.x * .45; o.ly = q.y; return; }
        if (q.sole) { const r = S.r * (1 + .015 * Math.sin(t * 2.5)); o.x = q.x * r; o.y = S.y + q.y * r; o.z = q.z * r; o.lu = luce(q.x, q.y, q.z) + .14; return; }
        if (q.raggio !== undefined) {
            const lungo = q.raggio % 2 ? .3 : .42, a = q.raggio / RAGGI * GIRO + S.gira, l = (.74 + lungo * q.u * (1 + .12 * Math.sin(t * 3 + q.raggio * 2.6))) * da(.6, 1, S.apre), g = .085 * Math.sqrt(1 - (q.u * 2 - 1) ** 4) * (1 - .45 * q.u) * S.apre, n = q.ca * g;
            o.x = Math.cos(a) * l - Math.sin(a) * n; o.y = S.y + Math.sin(a) * l + Math.cos(a) * n; o.z = q.sa * g; o.s = q.s * lim(S.apre * 1.6); o.lu = .9 + .15 * q.sa; return;
        }
        if (q.gabbiano !== undefined) { const [x, y, z, ali] = S.gab[q.gabbiano], w = Math.abs(q.w); o.x = x + q.w * .24; o.y = y + .16 * Math.sin(w * Math.PI * .8) * (.35 + ali) - .1 * w * ali + q.b * .03; o.z = z + q.b * .1 * (1 - w); o.s = q.s * S.voli * (1 - .4 * w); o.lu = .7; return; }
        const k = Math.max(0, c - ESCE - q.h * .12); o.x = Math.cos(q.a) * (.3 + q.f * k); o.z = Math.sin(q.a) * (.3 + q.f * k); o.y = MARE + q.g * k - 2.4 * k * k; o.s = q.s * lim(k * 14) * lim((o.y - MARE) * 12); o.subito = c > 1;   // lo schizzo: ricade in acqua e sparisce
    },
});
