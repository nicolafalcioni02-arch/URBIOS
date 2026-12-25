// I pesci: un branco visto dall'alto che si avvicina al dito fermo e scappa dai colpetti. Uno è lime e fa di testa sua: chi lo prende
// vede il lime passare di pesce in pesce, e tutti insieme diventano un pesce solo.
// Vesti: pesci, rondini, meduse. Rara: passa una balena, fatta di tutti.
import { fib, luce, sorte, dolce, tra, da, lim, GIRO, VERDE, ONDA, GLICINE, LATTE } from '../figure/base.js';
import { momento, insegui, senti } from './base.js';

const B = 18, INTERO = 4.4;
const VESTI = [{ vmin: .45, vmax: 1.5, gira: 7, coda: 11, grande: 1 }, { vmin: .8, vmax: 2.1, gira: 6, coda: 9, grande: 1.05 }, { vmin: .1, vmax: .75, gira: 3, coda: 4, grande: 1 }];
// la sagoma, col muso verso +x, lunga circa 1: [x, y, z, nx, ny, nz, colore, tipo]. tipo: 0 corpo, 1 coda, 2 pinna o ala, 3 tentacolo
const pesce = (m, grosso) => {
    const v = [], c = Math.round(m * (grosso ? .7 : .66)), q = Math.round(m * .18), p = Math.floor((m - c - q) / 2);
    for (let i = 0; i < c; i++) { const [y, x, z] = fib(i, c), s = (x + 1) / 2, w = (grosso ? .17 : .135) * Math.sin(Math.PI * Math.min(1, s ** .72)) ** .75 + .02; const l = Math.hypot(y, x * .4, z); const r = Math.hypot(y, z) || 1; v.push([x * .4 + .1, y / r * w * Math.min(1, r * 1.4), z / r * w * .85 * Math.min(1, r * 1.4), x * .4 / l, y / l, z / l, 0, 0]); }
    for (let i = 0; i < q; i++) { const [a, b, z] = fib(i, q), s = (a + 1) / 2, lato = i % 2 ? 1 : -1; v.push([-.27 - s * .26, lato * (s * .13 + .012) + b * .055 * (.5 + s), z * .03, 0, b * .5, z, ONDA, 1]); }
    for (let i = 0; i < p * 2; i++) { const [a, b, z] = fib(i >> 1, p), s = (a + 1) / 2, lato = i % 2 ? 1 : -1; v.push([.2 - s * .16 + b * .055, lato * (.12 + s * .15), -.02 + z * .028, 0, b * .5, z, ONDA, 2]); }
    while (v.length < m) v.push(v[v.length % c]);
    return v;
};
const rondine = (m) => {
    const v = [], c = Math.round(m * .34), q = Math.round(m * .14), a2 = Math.floor((m - c - q) / 2);
    for (let i = 0; i < c; i++) { const [y, x, z] = fib(i, c), s = (x + 1) / 2, w = .085 * Math.sin(Math.PI * s ** .8) ** .7 + .015, r = Math.hypot(y, z) || 1; v.push([x * .3 + .06, y / r * w * Math.min(1, r * 1.4), z / r * w * Math.min(1, r * 1.4), 0, y, z, 0, 0]); }
    for (let i = 0; i < q; i++) { const [a, b, z] = fib(i, q), s = (a + 1) / 2, lato = i % 2 ? 1 : -1; v.push([-.22 - s * .28, lato * s * .13 + b * .03, z * .028, 0, b * .5, z, ONDA, 1]); }
    for (let i = 0; i < a2 * 2; i++) { const [a, b, z] = fib(i >> 1, a2), s = (a + 1) / 2, lato = i % 2 ? 1 : -1; v.push([.16 + .1 * Math.sin(s * 2.4) - s * s * .36 + b * .085 * (1 - s * .72), lato * (.05 + s * .5), z * .04, 0, b * .5, z, s > .7 ? ONDA : 0, 2]); }
    while (v.length < m) v.push(v[v.length % c]);
    return v;
};
const medusa = (m) => {
    const v = [], c = Math.round(m * .62), T = 5, per = Math.floor((m - c) / T);
    for (let i = 0; i < c; i++) { const u = (i + .5) / c, a = i * 2.39996, r = Math.sqrt(1 - (1 - u) ** 2) * .24; v.push([.02 + (1 - u) * .24, Math.cos(a) * r, Math.sin(a) * r, 1 - u, Math.cos(a) * r * 4, Math.sin(a) * r * 4, u > .82 ? LATTE : 0, 0]); }
    for (let t = 0; t < T; t++) for (let i = 0; i < per; i++) { const s = (i + .5) / per; v.push([.02 - s * .5, (t - 2) * .085, .05 * ((t % 2) * 2 - 1), 0, 0, 1, ONDA, 3]); }
    while (v.length < m) v.push(v[v.length % c]);
    return v;
};
const balena = (m) => {
    const v = [], c = Math.round(m * .8), q = Math.round(m * .1), p = m - c - q;
    for (let i = 0; i < c; i++) { const [y, x, z] = fib(i, c), s = (x + 1) / 2, w = .2 * Math.sin(Math.PI * Math.min(1, .08 + s ** .62 * .8)) ** .8 + .015, r = Math.hypot(y, z) || 1, k = Math.min(1, r * 1.5); v.push([x * .43 + .08, y / r * w * k, z / r * w * k * .8, x * .3, y, z, Math.abs(Math.abs(y / r * w * k) - .07) < .008 && s > .62 && z > 0 ? LATTE : 0, 0]); }
    for (let i = 0; i < q; i++) { const [a, b, z] = fib(i, q), s = (a + 1) / 2, lato = i % 2 ? 1 : -1; v.push([-.36 - s * .12 + s * s * .05 + b * .045 * (1.1 - s * .7), lato * s * .2, z * .025, 0, b * .5, z, ONDA, 1]); }
    for (let i = 0; i < p; i++) { const [a, b, z] = fib(i >> 1, p >> 1), s = (a + 1) / 2, lato = i % 2 ? 1 : -1; v.push([.2 - s * .2 + b * .05 * (1 - s * .5), lato * (.15 + s * .2), -.03 + z * .025, 0, b * .5, z, ONDA, 2]); }
    return v;
};

export const pesci = momento({
    nome: 'pesci', etichetta: 'Un branco da inseguire', gesto: 'segui', umore: 'calmo', liscio: .35,
    punti: (n, g) => {
        const per = n / B, uno = [pesce, rondine, medusa][g.variante](per), tutti = g.rara ? balena(n) : [pesce, rondine, medusa][g.variante](n, true);
        // ogni pesce prende un pezzo del pesce grande: si riuniscono senza incrociarsi
        const T = tutti.map((_, i) => i).sort((a, b) => tutti[a][0] - tutti[b][0]), v = [];
        for (let i = 0; i < n; i++) { const b = i % B, [x, y, z, nx, ny, nz, k, tipo] = uno[Math.floor(i / B)], P = tutti[T[Math.floor(b * per) + Math.floor(i / B)]], l = Math.hypot(nx, ny, nz) || 1, L = Math.hypot(P[3], P[4], P[5]) || 1, d = .85 + .3 * sorte(b * 7.7); v.push({ b, px: x * d, py: y * d, pz: z * d, nx: nx / l, ny: ny / l, nz: nz / l, kk: k, tipo, P: [P[0], P[1], P[2], P[3] / L, P[4] / L, P[5] / L, P[6], P[7]], x: (sorte(b * 3.3) - .5) * 2.6, y: (sorte(b * 5.1) - .5) * 3, z: 0, tinta: b % 5 === 1 ? GLICINE : b % 4 === 2 && tipo === 0 && Math.sin(x * 9 + b) + Math.sin(y * 16 - b * 2) > .55 ? LATTE : 0, s: 1.02 }); }
        return v;
    },
    parti: (S, g) => {
        const f = () => new Float32Array(B); S.V = VESTI[g.variante]; S.x = f(); S.y = f(); S.z = f(); S.vx = f(); S.vy = f(); S.ca = f(); S.sa = f(); S.coda = f(); S.piega = f(); S.lime = f(); S.a = f(); S.quanto = f(); S.paura = 0; S.fughe = 0; S.preso = 0; S.vicino = 0; S.fx = S.fy = 0; S.W = 0; S.uno = 0; S.gca = 1; S.gsa = 0; S.stop = false; S.detto = 0; S.forza = 0;
        for (let b = 0; b < B; b++) { const a = sorte(b * 1.7) * .9 - .45 + (b % 2 ? 0 : .2); S.x[b] = (sorte(b * 3.3) - .5) * 2.6; S.y[b] = (sorte(b * 5.1) - .5) * 3; S.z[b] = (sorte(b * 9.1) - .5) * .7; S.vx[b] = Math.cos(a) * .8; S.vy[b] = Math.sin(a) * .8; S.a[b] = a; S.coda[b] = sorte(b * 2.9) * GIRO; }
        S.lime[0] = 1; S.gx = 0; S.gy = 0; S.ga = 0;
    },
    prima: (S, c, dt, v, g) => {
        const m = v.dito, V = S.V, W = Math.min(v.destra, 1.9), su = Math.min(2.1, v.cy / v.R - .9), giu = -1.55, X = S.x, Y = S.y, solo = S.preso > 0, k = c - S.preso;
        if (v.colpi.length && !solo) { [S.fx, S.fy] = v.colpi[0]; S.paura = c; S.forza = 17; S.fughe++; senti('fuga', .6); }
        const spavento = S.paura ? Math.exp(-(c - S.paura) * 3.2) : 0, fermo = m.giu && Math.hypot(m.vx, m.vy) < 1.6; S.presa = m.giu && m.tiene > .15;
        // il lime: scappa per primo, ma a ogni fuga si stanca un po'
        if (!solo) {
            if (!m.giu) S.stop = false; const d = m.giu && m.tiene > .12 && !S.stop ? Math.hypot(X[0] - m.x, Y[0] - m.y) : 9; S.vicino = d < .32 + Math.min(.2, S.fughe * .02 + S.gioco * .012) ? S.vicino + dt : Math.max(0, S.vicino - dt * .5);
            if (S.vicino > .22) { S.preso = c; S.vicino = 0; S.fughe = 0; S.gioco = 0; S.gx = X[0]; S.gy = Y[0]; S.ga = S.a[0]; senti('preso', 1); S.detto = 0; }
        }
        for (let b = 0; b < B; b++) {
            let ax = 0, ay = 0, n = 0, mx = 0, my = 0, px = 0, py = 0; const x = X[b], y = Y[b], io = b === 0;
            for (let j = 0; j < B; j++) {
                if (j === b) continue; const dx = X[j] - x, dy = Y[j] - y, d2 = dx * dx + dy * dy; if (d2 > 1.1) continue;
                if (d2 < .3) { const f = (.3 - d2) * 34 / (Math.sqrt(d2) + .03); ax -= dx * f; ay -= dy * f; }
                n++; mx += S.vx[j]; my += S.vy[j]; px += dx; py += dy;
            }
            if (n && !io) { ax += (mx / n - S.vx[b]) * 1.7 + px / n * 1.5; ay += (my / n - S.vy[b]) * 1.7 + py / n * 1.5; }
            ax -= x * .55; ay -= (y - .1) * .4;   // non si perdono mai
            if (io) { ax += Math.cos(c * 1.3 + Math.sin(c * .7) * 2) * 2.4; ay += Math.sin(c * 1.7) * 2; }
            if (m.giu && !solo && !S.stop) {   // curiosi del dito fermo: si avvicinano e gli girano attorno
                const dx = m.x - x, dy = m.y - y, d = Math.hypot(dx, dy) || .01;
                if (io) { const paura = Math.max(0, 1 - S.fughe * .1 - S.gioco * .07), f = d < .9 ? (.9 - d) * 14 * paura : 0; ax -= dx / d * f; ay -= dy / d * f; if (d < 1.6) { ax += dx / d * 3.2 * (1 - paura); ay += dy / d * 3.2 * (1 - paura); } }
                else if (fermo || d > .5) { const f = d > .55 ? 3.4 : -5 * (.55 - d) / .55; ax += dx / d * f - dy / d * 1.5; ay += dy / d * f + dx / d * 1.5; }
            }
            if (spavento > .02) { const dx = x - S.fx, dy = y - S.fy, d = Math.hypot(dx, dy) || .01, f = S.forza * spavento * Math.exp(-d * 1.1) * (io ? .7 : 1); ax += dx / d * f; ay += dy / d * f; }
            const bordo = 9; if (x > W - .55) ax -= (x - W + .55) * bordo; if (x < -W + .55) ax += (-W + .55 - x) * bordo; if (y > su - .35) ay -= (y - su + .35) * bordo * 1.6; if (y < giu + .35) ay += (giu + .35 - y) * bordo * 1.6;
            S.vx[b] += ax * dt; S.vy[b] += ay * dt; let l = Math.hypot(S.vx[b], S.vy[b]) || .01; const top = V.vmax * (1 + spavento * 1.4) * (io ? Math.max(.75, 1.15 - S.fughe * .05) : 1), t = l > top ? top : l < V.vmin ? V.vmin : l; const q = da(l, t, insegui(8, dt)) / l; S.vx[b] *= q; S.vy[b] *= q; l *= q;
            X[b] = x + S.vx[b] * dt; Y[b] = Math.max(giu, Math.min(su, y + S.vy[b] * dt));
            const verso = Math.atan2(S.vy[b], S.vx[b]), manca = Math.atan2(Math.sin(verso - S.a[b]), Math.cos(verso - S.a[b])), gira = manca * insegui(V.gira, dt); S.a[b] += gira; S.piega[b] += (Math.max(-.4, Math.min(.4, gira / Math.max(.004, dt) * .13)) - S.piega[b]) * insegui(9, dt);
            S.coda[b] += (V.coda * .5 + l * V.coda * .75) * dt; S.quanto[b] = .1 + .05 * Math.min(2, l); S.ca[b] = Math.cos(S.a[b]); S.sa[b] = Math.sin(S.a[b]);
            S.lime[b] += ((io || (solo && k > .1 + b * .012 && k < INTERO - .9) ? 1 : 0) - S.lime[b]) * insegui(10, dt);
        }
        // tutti insieme: un pesce solo, che fa un giro largo
        if (solo) {
            if (k > .75 && !S.detto) { S.detto = 1; senti('vita', .9); }
            S.uno = dolce(tra(k, .55, 1.15)) * (1 - dolce(tra(k, INTERO - .5, INTERO))); const r = tra(k, .5, INTERO), A = g.rara ? .5 : 1;
            const tx = g.rara ? da(-W * .55, W * 1.1, r) : Math.sin(r * 5.2 - .9) * .55, ty = g.rara ? .1 + .3 * Math.sin(r * 3) : .1 + Math.sin(r * 7.5) * .42, i2 = insegui(k < .6 ? 5 : 9, dt), ox = S.gx, oy = S.gy; S.gx += (tx - S.gx) * i2; S.gy += (ty - S.gy) * i2;
            const verso = Math.atan2(S.gy - oy, S.gx - ox), manca = Math.atan2(Math.sin(verso - S.ga), Math.cos(verso - S.ga)); if (k > .5) S.ga += manca * insegui(3.2 * A, dt); S.gca = Math.cos(S.ga); S.gsa = Math.sin(S.ga); S.onda = c * (g.rara ? 3 : 7);
            if (k > INTERO) { S.preso = 0; S.uno = 0; S.paura = c; S.forza = 7; S.fx = S.gx; S.fy = S.gy; S.stop = m.giu; }
            else if (k > INTERO - .7) for (let b = 0; b < B; b++) { const l = (b / B - .5) * 1.6; X[b] = da(X[b], S.gx + S.gca * l + S.gsa * (sorte(b * 3.1) - .5) * .8, .2); Y[b] = da(Y[b], S.gy + S.gsa * l - S.gca * (sorte(b * 3.1) - .5) * .8, .2); }
        }
        S.ombre = null;
    },
    muovi: (o, q, S, c, t, v) => {
        const b = q.b, G = .82 * S.V.grande, T = S.V === VESTI[2] ? 1 : 0; let x = q.px, y = q.py, z = q.pz; const f = S.coda[b], w = S.quanto[b];
        if (T) { const p = Math.sin(f), n = q.tipo === 3 ? 0 : p * .16; y *= 1 + n; z *= 1 + n; x *= 1 - n * .8; if (q.tipo === 3) { const s = .02 - x; y += Math.sin(f - s * 9 + q.py * 20) * .07 * s * 2; x *= 1 + p * .12; } }
        else if (S.V === VESTI[1] && q.tipo === 2) { const s = Math.abs(y), p = Math.sin(f - s * 2.4); z += p * s * .55; y *= 1 - .18 * p * p; x -= s * .12 * p; }
        else { const s = Math.max(0, .5 - x); y += Math.sin(f - s * 5) * w * (.05 + s * s * .95) + S.piega[b] * s * s * .4; }   // l'onda corre dalla testa alla coda
        const C = S.ca[b], D = S.sa[b], g = G * (b ? 1 : 1.12); o.x = S.x[b] + (x * C - y * D) * g; o.y = S.y[b] + (x * D + y * C) * g; o.z = S.z[b] * .6 + z * g + (b ? 0 : .3);
        o.k = q.kk || q.tinta; o.lx = S.x[b] / 1.5 + q.px * .5; o.ly = S.y[b] / 1.9 + q.py * .5; o.lu = luce(q.nx * C - q.ny * D, q.nx * D + q.ny * C, q.nz) + .04; const L = S.lime[b] * (q.tipo ? .8 : 1); if (L > .02) { o.lime = L; if (L > .5) { o.k = VERDE; o.lime = 0; } }
        if (S.uno > 0) {
            const P = q.P, u = dolce(S.uno * 1.5 - q.h * .5), R = 2.35; let X = P[0], Y = P[1], Z = P[2]; const s = Math.max(0, .35 - X);
            if (T && P[7] !== 3) { const n = Math.sin(S.onda * .6) * .1; Y *= 1 + n; Z *= 1 + n; } else if (S.V === VESTI[1] && P[7] === 2) { const a = Math.abs(Y), p = Math.sin(S.onda - a * 2.4); Z += p * a * .4; Y *= 1 - .14 * p * p; } else Y += Math.sin(S.onda - s * 4.5) * (.035 + .16 * s * s);
            const ax = S.gx + (X * S.gca - Y * S.gsa) * R, ay = S.gy + (X * S.gsa + Y * S.gca) * R, az = Z * R, e = Math.sin(Math.PI * u) * (q.h - .5) * .5; o.x = da(o.x, ax, u) + e; o.y = da(o.y, ay, u) - e; o.z = da(o.z, az, u); o.s = da(q.s, 1.15, u);
            if (u > .5) { const pancia = P[7] === 0 && Math.abs(P[1]) < .035 && P[0] > -.2 && P[0] < .36; o.k = P[6] || (pancia ? VERDE : 0); o.lime = 0; o.lx = P[0] * 1.6; o.ly = P[1] * 2.4; o.lu = luce(P[3] * S.gca - P[4] * S.gsa, P[3] * S.gsa + P[4] * S.gca, P[5]) + .04; }
        }
    },
});
