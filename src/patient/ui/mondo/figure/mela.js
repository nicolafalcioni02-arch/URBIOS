// La mela dello spuntino: arriva rimbalzando, gira, e qualcuno le dà due morsi. Il liquido scende a ogni morso.
import { figura, palla, luce, sorte, dolce, tra, da, molla, colpo, ombra, GIRO, VERDE, LATTE, TERRA } from './base.js';

const MORSI = [[2.05, 1.1, .4, .12, .5], [2.75, 1.12, -.2, .12, .5]];   // [quando, x, y, z, raggio]
const FINE = 5;
// il profilo: la conca in alto col picciolo, i fianchi pieni, il fondo più stretto con la sua fossetta
const forma = (x, y, z) => { const a = Math.acos(y), r = .98 * (1 - .4 * Math.exp(-((a / .5) ** 2)) - .22 * Math.exp(-(((Math.PI - a) / .42) ** 2))) * (1 + .04 * Math.cos(5 * Math.atan2(z, x)) * dolce((a - 1.7) / 1.2)), k = 1 + .1 * y; return [x * r * k, y * r * 1.13, z * r * k]; };
export const mela = figura({
    nome: 'mela', etichetta: 'Una mela morsicata', dura: 3.9, ciclo: [1.96, FINE + .96], posa: 3.4, incl: .2, liscio: .4,
    punti: (n) => {
        const v = [], buccia = Math.round(n * .9);
        palla(buccia).forEach(([x, y, z], i) => {
            const [px, py, pz] = forma(x, y, z), q = { x: px, y: py, z: pz, nx: x, ny: y, nz: z, s: 1.12 };
            MORSI.forEach(([, cx, cy, cz, r], m) => {   // chi sta nel morso scende nell'incavo (la polpa), o vola via in briciole
                if (q.morso !== undefined || Math.hypot(px - cx, py - cy, pz - cz) > r) return;
                const l = Math.hypot(cx, cy, cz), ax = -cx / l, ay = -cy / l, az = -cz / l, vx = px - cx, vy = py - cy, vz = pz - cz, b = vx * ax + vy * ay + vz * az, k = -b + Math.sqrt(Math.max(0, b * b - (vx * vx + vy * vy + vz * vz - r * r)));
                Object.assign(q, { morso: m, bx: px + ax * k, by: py + ay * k, bz: pz + az * k, briciola: sorte(i * 2.9) < .16, bordo: Math.hypot(vx, vy, vz) > r * .9 });
            });
            v.push(q);
        });
        const gambo = Math.round(n * .035); for (let i = 0; i < gambo; i++) { const h = (i + .5) / gambo, b = i * 2.39996, r = .035 + .02 * h; v.push({ x: .2 * h * h + Math.cos(b) * r, y: .5 + .62 * h, z: Math.sin(b) * r, nx: Math.cos(b), ny: .3, nz: Math.sin(b), k: 2, s: 1, gambo: 1 }); }
        while (v.length < n) { const i = v.length, h = sorte(i * 1.3), w = (sorte(i * 7.7) * 2 - 1) * .18 * Math.sin(Math.PI * h ** .8); v.push({ foglia: 1, h, w, k: VERDE, s: 1.15 }); }
        return v;
    },
    prima: (S, c, t) => {
        // cade, rimbalza due volte girando su se stessa
        const alto = c < .75 ? 1.1 * dolce(c / .7) : c < 1.05 ? 1.1 * (1 - tra(c, .75, 1.05) ** 2) : c < 1.5 ? 2.6 * tra(c, 1.05, 1.5) * (1 - tra(c, 1.05, 1.5)) : c < 1.8 ? .9 * tra(c, 1.5, 1.8) * (1 - tra(c, 1.5, 1.8)) : 0;
        const g = colpo((c - 1.05) / .08) + .55 * colpo((c - 1.5) / .07) + .25 * colpo((c - 1.8) / .06);
        let sx = 1 + .22 * g, sy = 1 - .24 * g; S.m = [];
        let spinta = 0;
        MORSI.forEach(([via]) => { const k = c - via, w = molla(k, 6, 16); sx += .07 * w; sy -= .05 * w; spinta -= .22 * Math.exp(-5 * Math.max(0, k)) * tra(k, 0, .05); });
        S.sx = sx; S.sy = sy; S.y = alto; S.dx = spinta; S.piega = spinta * .8 + .1 * Math.sin(t * 1.7) * dolce(tra(c, 1.6, 1.9));
        const spin = -GIRO * 1.25 * (1 - dolce(tra(c, 0, 1.7))) + .12 * Math.sin(c * 1.6) - .8 + GIRO * dolce(tra(c, 3.6, 4.6)) + GIRO * dolce(tra(c, FINE, FINE + .75)); S.ca = Math.cos(spin); S.sa = Math.sin(spin); S.cp = Math.cos(S.piega); S.sp = Math.sin(S.piega);
        S.ricresce = dolce(tra(c, FINE + .1, FINE + .7));
        S.pelo = da(.12 - .3 * dolce(tra(c, 2.05, 2.3)) - .3 * dolce(tra(c, 2.75, 3)), .12, S.ricresce);
        S.ombre = [ombra(S.dx, alto, 1.05, .36)];
    },
    muovi: (o, q, S, c, t) => {
        let x = q.x, y = q.y, z = q.z, nx = q.nx, ny = q.ny, nz = q.nz;
        if (q.foglia) { const b = .25 * Math.sin(t * 5 + q.h * 3) * q.h; x = .16 + q.h * .62; y = 1 + q.h * .3 - .32 * q.h * q.h + b * .6 + q.w * .8; z = q.w * .6 + .1 * q.h; o.lu = 1 - Math.abs(q.w) * .6 - (Math.abs(q.w) < .014 ? .35 : 0); o.lx = .3; }
        else {
            if (q.morso !== undefined) {
                const k = c - MORSI[q.morso][0];
                if (k > 0) {
                    const torna = S.ricresce, w = dolce(k / .1) * (1 - torna);
                    if (q.briciola && k < .9) { const a = q.h * GIRO, f = 1.2 + sorte(q.j * 5.5) * 1.6; o.x = x + S.dx + (.9 + Math.cos(a) * .7) * f * k; o.y = Math.max(TERRA + .03, y + (1.1 * f + .4) * k - 3.6 * k * k) - .22; o.z = z + (.5 + Math.sin(a) * .6) * f * k; o.s = q.s * tra(k, 0, .08) * (1 - tra(k, .55, .9)); o.subito = true; o.k = LATTE; o.lu = .95; return; }
                    x = da(x, q.bx, w); y = da(y, q.by, w); z = da(z, q.bz, w); if (w > .5) { o.k = LATTE; o.s = 1.5; o.lu = q.bordo ? 1 : .68 + .3 * (q.by - .05); }
                }
            }
            if (o.k !== LATTE) o.lu = luce(nx * S.ca + nz * S.sa, ny, nz * S.ca - nx * S.sa) - (q.y > .5 && Math.hypot(q.x, q.z) < .3 && !q.gambo ? .25 : 0);
            else if (q.morso !== undefined) o.lu = Math.min(1, o.lu);
            o.ly = y / 1.05;
        }
        const x1 = x * S.ca + z * S.sa, z1 = z * S.ca - x * S.sa, y1 = y + .9; if (!q.foglia) o.lx = x1 / 1.1;
        o.x = (x1 * S.cp - y1 * S.sp) * S.sx + S.dx; o.y = (x1 * S.sp + y1 * S.cp) * S.sy - 1.24 + S.y; o.z = z1 * S.sx;
    },
});
