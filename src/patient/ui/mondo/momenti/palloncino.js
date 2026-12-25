// Il palloncino: tenendo premuto si gonfia, e il lime dentro sale; lasciandolo scappa per lo schermo sgonfiandosi. Troppo pieno, scoppia.
// Vesti: tondo, lungo, a cuore. Rara: sono due, e uno rincorre l'altro.
import { fib, luce, sorte, dolce, tra, da, tornio, molla, GIRO, VERDE, ONDA, LATTE, GLICINE } from '../figure/base.js';
import { momento, soglia, insegui, ospite, accoppia, arriva, inScena, vesti, senti } from './base.js';

const TERRA = -1.3, NODO = .17, VUOTO = .33, ANCORA = 1.25;
const cuore = (x, y, z) => { let a = 0, b = 1.6; for (let k = 0; k < 16; k++) { const r = (a + b) / 2, X = x * r, Y = y * r, Z = z * r; if ((X * X + 2.25 * Z * Z + Y * Y - 1) ** 3 - X * X * Y ** 3 - .1125 * Z * Z * Y ** 3 < 0) a = r; else b = r; } return a; };
// il corpo a misura 1, con le normali: [x, y, z, nx, ny, nz]. Il nodo sta sotto, a y = -GIU
const corpo = (m, tipo) => {
    if (tipo === 2) return Array.from({ length: m }, (_, i) => { const [x, y, z] = fib(i, m), r = cuore(x, y, z), X = x * r, Y = y * r, Z = z * r, l = Math.hypot(X, Y * .9, Z * 2) || 1; return [X * 1.02, Y * 1.05 - .05, Z * 1.25, X / l, Y * .9 / l, Z * 2 / l]; });
    const [w, h] = tipo === 1 ? [.64, 1.22] : [1, 1.02];
    return tornio(m, (u) => Math.sin(Math.PI * u) * w * (1 - .2 * u ** 3), (u) => Math.cos(Math.PI * u) * h * (u > .5 ? 1 + .2 * (2 * u - 1) : 1));
};
const FORME = [{ giu: 1.22, k: 1.06 }, { giu: 1.46, k: 1.02 }, { giu: 1.08, k: 1.14 }];

export const palloncino = momento({
    nome: 'palloncino', etichetta: 'Un palloncino da gonfiare', gesto: 'tieni', umore: 'buffo', liscio: .3,
    punti: (n, g) => {
        const D = g.rara ? 2 : 1, tipo = g.variante, aria = Math.round(n * .08), nodo = Math.round(170 / D) * D, m = Math.floor((n - aria - nodo) / D), v = [], C = corpo(m, tipo), G = FORME[tipo].giu;
        for (let d = 0; d < D; d++) {
            C.forEach(([x, y, z, nx, ny, nz], i) => { const a = Math.atan2(z, x); v.push({ d, x, y, z, nx, ny, nz, l0: luce(nx, ny, nz), piega: Math.sin(a * 5 + y * 3) * .6 + Math.sin(a * 9 - y * 7) * .4, lucido: (nx + .42) ** 2 + (ny - .55) ** 2 < .035 && nz > 0 ? 1 : 0, e: [VERDE, ONDA, 0, GLICINE][i % 4], s: 1.08 }); });
            for (let i = 0; i < nodo / D; i++) { const u = (i + .5) / (nodo / D), a = i * 2.39996, r = .035 + .1 * u * u; v.push({ d, nodo: 1, x: Math.cos(a) * r, y: -G - NODO * u, z: Math.sin(a) * r, nx: Math.cos(a), ny: 0, nz: Math.sin(a), l0: luce(Math.cos(a), -.2, Math.sin(a)), piega: 0, lucido: 0, e: VERDE, s: 1.2 }); }
        }
        while (v.length < n) { const i = v.length, q = C[(i * 7) % m]; v.push({ d: i % D, soffio: sorte(i * 3.3), a: sorte(i * 8.1) * GIRO, x: q[0], y: q[1], z: q[2], nx: q[3], ny: q[4], nz: q[5], l0: luce(q[3], q[4], q[5]), piega: 0, lucido: 0, e: VERDE, s: 1.08 }); }
        return accoppia(v, ospite(g, n), (q) => q.y);
    },
    parti: (S, g) => {
        const D = S.D = g.rara ? 2 : 1; S.F = FORME[g.variante]; S.scala = S.F.k * (D > 1 ? .7 : 1); S.meta = Math.min(1.29, soglia(g, 1.2)); S.meta = Math.max(1.12, S.meta);
        S.b = Array.from({ length: D }, (_, i) => ({ a: VUOTO, x: D > 1 ? (i ? .72 : -.72) : 0, y: 0, vy: 0, ang: 0, dir: Math.PI / 2, via: 0, terra: 1, tesa: 0, m: 0, vm: 0, trema: 0, t0: -9, hx: new Float32Array(48), hy: new Float32Array(48) }));
        S.botto = 0; S.nata = -9; S.i = 0; S.soffi = 0; S.ult = 0; S.b.forEach((b) => { b.k = misura(S, b); b.y = TERRA + NODO * b.k + S.F.giu * b.k; });
    },
    prima: (S, c, dt, v, g) => {
        const m = v.dito, tieni = m.giu && !S.botto && !S.festa, W = Math.min(v.destra, 1.8), tetto = Math.min(2.7, v.cy / v.R - .8); S.presa = tieni && m.tiene > .22;
        if (S.botto) {
            const k = c - S.botto; if (g.tana && k > .5 && !S.festa) arriva(S, c);
            const pronto = S.festa && c - S.festa.da > 1.6;   // dietro l'ospite c'è già il palloncino nuovo: è lì che lui torna
            if (pronto || (!S.festa && k > ANCORA)) { S.botto = 0; S.nata = pronto ? -9 : c; S.gioco = 0; S.b.forEach((b, i) => Object.assign(b, { a: VUOTO, x: S.D > 1 ? (i ? .72 : -.72) : 0, ang: 0, via: 0, terra: 1, vm: 0, m: 0, tesa: 0 })); }
        }
        inScena(S, c); S.i = (S.i + 1) % 48;
        S.b.forEach((b, i) => {
            if (S.botto) return;
            const fiato = tieni ? 1 + .75 * Math.sin(c * 13) : 0;
            if (tieni) { b.a += (.11 + (1.36 - b.a) * .32) * fiato * dt; b.via = 0; b.scappa = 1; if (!i && fiato > 1.7 && c > S.ult + .3 - b.a * .13) { S.ult = c; senti('soffio', b.a); b.vm += 1.1; } }
            else if (b.scappa) { b.scappa = 0; if (b.a > .42) { b.via = 1; b.terra = 0; b.dir = Math.PI / 2 + (b.x > 0 ? .5 : -.5) - b.ang * .2; b.t0 = c; senti('fuga', .6); } }
            const k = b.k = misura(S, b), giu = (S.F.giu + NODO) * k;
            if (b.via) {
                const e = c - b.t0; b.a -= (.42 * b.a + .1) * dt; const vel = 1.2 + 2.9 * b.a;
                b.dir += (3.6 * Math.sin(5 * e + i) + 2.6 * Math.sin(8.3 * e)) * dt;
                if (i) { const a = S.b[0], verso = Math.atan2(a.y - b.y, a.x - b.x); b.dir += Math.atan2(Math.sin(verso - b.dir), Math.cos(verso - b.dir)) * 3 * dt; }   // il secondo rincorre il primo
                const vx = Math.cos(b.dir) * vel, vy = Math.sin(b.dir) * vel; b.x += vx * dt; b.y += vy * dt;
                const urta = (dir) => { b.dir = dir; b.vm -= 4; senti('urto', .4); };
                if (Math.abs(b.x) > W - k * .8 && b.x * vx > 0) { b.x = Math.sign(b.x) * (W - k * .8); urta(Math.PI - b.dir); }
                if ((b.y > tetto - k && vy > 0) || (b.y < TERRA + k && vy < 0)) { b.y = Math.max(TERRA + k, Math.min(tetto - k, b.y)); urta(-b.dir); }
                b.ang += Math.atan2(Math.sin(b.dir - Math.PI / 2 - b.ang), Math.cos(b.dir - Math.PI / 2 - b.ang)) * insegui(16, dt); b.tesa += (.18 - b.tesa) * insegui(9, dt);
                if (b.a < VUOTO + .04) { b.via = 0; b.vy = Math.min(0, vy * .3); b.t0 = c; }
            } else {
                b.tesa += -b.tesa * insegui(7, dt); b.ang += Math.atan2(Math.sin(-b.ang), Math.cos(b.ang)) * insegui(tieni ? 9 : 3.5, dt);
                const casa = S.D > 1 ? (i ? .72 : -.72) : 0;
                if (!b.terra && !tieni) { b.vy += (-1.5 - b.vy) * insegui(3, dt); b.y += b.vy * dt; b.x += Math.cos((c - b.t0) * 5) * .9 * dt; b.ang += Math.sin((c - b.t0) * 5) * 1.6 * dt; if (b.y < TERRA + giu) { b.terra = 1; b.vm -= 3; } }
                if (b.terra) { b.y += (TERRA + giu - b.y) * insegui(tieni ? 30 : 12, dt); b.x += (casa - b.x) * insegui(tieni ? 3 : 1.6, dt); }
                else if (tieni) { b.y += (Math.max(TERRA + giu, Math.min(tetto - k * 1.1, b.y)) - b.y) * insegui(20, dt); b.x += (Math.max(-W + k, Math.min(W - k, b.x * .5)) - b.x) * insegui(3, dt); }
                if (!tieni) b.a += (VUOTO + .09 * (.5 - .5 * Math.cos((c - S.nata) * 2.6)) - b.a) * insegui(3, dt);   // respira: invita a soffiare
            }
            b.vm += (-b.m * 230 - b.vm * 9) * dt; b.m += b.vm * dt; b.trema = b.a > 1.02 && tieni && !S.calmo ? .016 * (b.a - 1.02) / .25 : 0;
            b.ca = Math.cos(b.ang); b.sa = Math.sin(b.ang); b.floscio = 1 - tra(b.a, .25, .8); b.hx[S.i] = b.x + b.sa * giu; b.hy[S.i] = b.y - b.ca * giu;
        });
        if (!S.botto && S.b[0].a > S.meta) { S.botto = c; S.presa = false; senti('scoppio', 1); }
        if (!S.festa) S.ombre = S.botto ? null : S.b.map((b) => ({ x: b.x, y: TERRA - .04, r: Math.max(.3, b.k * .8), a: .42 / (1 + Math.max(0, b.y - TERRA - 1.3 * b.k) * 1.4) }));
    },
    muovi: (o, q, S, c) => {
        const b = S.b[q.d], k = b.k, B = S.botto ? c - S.botto : -1;
        if (q.soffio !== undefined && b.via) {   // l'aria che esce dal nodo
            const e = (c * 1.7 + q.soffio) % 1, i = (S.i - Math.round(e * 34) + 96) % 48, l = (.05 + e * .3) * (.3 + .7 * q.h) * (1 + .3 * Math.sin(q.a * 9)); o.x = b.hx[i] + Math.cos(q.a) * l; o.y = b.hy[i] + Math.sin(q.a) * l; o.z = -.1; o.s = (1 + q.h) * (1 - e) * Math.min(1, e * 8, (c - b.t0) * 5); o.k = ONDA; o.subito = true; return;
        }
        if (q.soffio !== undefined && c - b.t0 < .4) { o.s = q.s * tra(c - b.t0, .02, .4); if (c - b.t0 < .05) o.subito = true; }
        const f = b.floscio, gonfio = 1 + b.m * .5, r = k * (1 - b.m * .35) * (1 - b.tesa * .45) * (1 - f * .1 + f * .13 * q.piega) * (1 + b.trema * Math.sin(c * 70 + q.y * 9)), h = k * gonfio * (1 + b.tesa) * (1 - f * .16);
        let x = q.x * r, y = q.y * h, z = q.z * r; const alto = q.y + 1; x += f * k * .16 * alto * alto * Math.sin(1.2 + c * .9);   // da sgonfio pende di lato
        const X = x * b.ca - y * b.sa, Y = x * b.sa + y * b.ca; o.x = b.x + X; o.y = b.y + Y; o.z = z;
        o.lx = q.x * .8; o.ly = q.y * .8; o.lu = q.l0 + f * .22 * q.piega;
        if (q.nodo) o.k = VERDE;
        else if (q.lucido && f < .8) o.k = LATTE;
        else { const pelo = -1.25 + 1.8 * tra(b.a, .36, 1.3) + .06 * Math.sin(q.x * 3.4 + c * 3) + .04 * Math.sin(q.z * 5 - c * 4); if (q.y < pelo) o.k = VERDE; }
        if (B >= 0) {   // coriandoli: schizzano, rallentano nell'aria e cadono sfarfallando
            const w = 1 - Math.exp(-(4 + 3 * q.h) * B), l = (.35 + 1.15 * q.h), cade = .85 * Math.max(0, B - .12) ** 1.6; o.x += (q.nx * b.ca - q.ny * b.sa) * l * w * 1.25 + .09 * Math.sin(c * 6 + q.h * 40) * w; o.y += (q.nx * b.sa + q.ny * b.ca) * l * w - cade; o.z += q.nz * l * w;
            o.k = q.e; o.lu = .88 + .16 * Math.sin(c * 11 + q.h * 60); o.s = q.s * (.7 + 1.2 * q.h) * (1 - tra(B, .75 + .3 * q.h, 1.3)); if (S.festa) o.s = Math.max(o.s, q.s * S.w); }
        else if (S.nata > 0) { const e = c - S.nata; if (e < .8) { o.s = q.s * dolce(e / .25); o.x = b.x + (o.x - b.x) * dolce(e / .4); o.y = TERRA + (o.y - TERRA) * (dolce(e / .4) + .25 * molla(e - .3, 5, 14)); if (e < .1) o.subito = true; } }
        vesti(o, q, S);
    },
});
const misura = (S, b) => S.scala * (Math.max(.05, b.a) / 1.28) ** .76;
