// Il germoglio: ogni giorno è un po' più grande, il lunedì è un seme e la domenica sboccia. Lo si bagna: le gocce cadono da dove sta il dito.
// Una specie a settimana; dietro, piccoli, i fiori delle ultime tre. Le misure dei giorni stanno in ETA, i fiori in SPECIE.
import { fib, luce, sorte, dolce, tra, da, lim, molla, GIRO, VERDE, ONDA, LATTE, GLICINE } from '../figure/base.js';
import { momento, finisci, soglia, insegui, senti } from './base.js';

const SUOLO = -1.3, LARGO = 1.12, ALTO = .3, GOCCE = 44, PARTI = 4, G = 9, G2R = Math.PI / 180;
// h = quanto è alto, f = quanto sono grandi le foglie, t = quanto è grande il boccio, v = fin dove il boccio è ancora verde
const ETA = [{ h: 0, f: 0, t: 1, v: 0 }, { h: .4, f: .34, t: .26, v: 2 }, { h: .62, f: .95, t: .2, v: 2 }, { h: 1.2, f: 1.2, t: .28, v: 2 }, { h: 1.5, f: 1.3, t: .74, v: .78 }, { h: 1.62, f: 1.35, t: 1.12, v: .42 }, { h: 1.7, f: 1.4, t: 1.32, v: .34 }];
// file di petali: quanti, lunghi, larghi, spessi, angolo da aperti, pancia (si gonfiano a coppa), colore; poi il centro: raggio, altezza, colore, luce; `verso` = dove guarda da aperto
const SPECIE = [
    { nome: 'girasole', verso: [0, .22, .97], file: [[13, .5, .115, .045, 84, .1, VERDE], [13, .42, .1, .045, 68, .1, VERDE]], cuore: [.27, .12, GLICINE, .35], r0: .2 },
    { nome: 'tulipano', verso: [.05, .97, .22], file: [[3, .8, .27, .07, 24, .24, GLICINE], [3, .74, .25, .07, 14, .22, ONDA]], cuore: [.08, .2, VERDE, 1], r0: .06 },
    { nome: 'papavero', verso: [0, .46, .89], file: [[5, .56, .33, .06, 70, .16, ONDA], [4, .44, .28, .06, 50, .18, GLICINE]], cuore: [.13, .15, VERDE, .9], r0: .06 },
    { nome: 'narciso', verso: [.1, .2, .97], file: [[6, .56, .19, .055, 82, .08, ONDA], [8, .34, .1, .05, 20, .1, VERDE]], cuore: [.1, .06, VERDE, .6], r0: .1 },
    { nome: 'margherita', verso: [0, .26, .96], file: [[14, .52, .085, .045, 86, .06, LATTE], [9, .44, .085, .045, 74, .06, LATTE]], cuore: [.2, .13, VERDE, 1], r0: .15 },
    { nome: 'ninfea', verso: [0, .62, .78], file: [[9, .66, .15, .06, 80, .16, GLICINE], [8, .54, .14, .06, 56, .16, 0], [6, .4, .12, .055, 32, .14, LATTE]], cuore: [.12, .16, VERDE, 1], r0: .07 },
];
const norma = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
// le sferette di un fiore: petali come cuscini allungati, e il centro
const fiore = (m, sp) => {
    const v = [], area = sp.file.map((f) => f[0] * f[1] * f[2]), centro = Math.round(m * (.06 + sp.cuore[0] * .5)), tot = area.reduce((a, b) => a + b, 0);
    sp.file.forEach(([n, lungo, largo, spesso, , , k], fila) => {
        const per = Math.max(8, Math.floor((m - centro) * area[fila] / tot / n));
        for (let p = 0; p < n; p++) { const a = (p + (fila % 2) * .5) / n * GIRO + .3; for (let i = 0; i < per; i++) { const [u, b, w] = fib(i, per), s = (b + 1) / 2, l = Math.hypot(u, b * .5, w * 1.3); v.push({ petalo: 1, fila, s: 1.36, l: s, u: u * largo * (.8 + .4 * s), w: w * spesso, lungo, pancia: Math.sin(Math.PI * s ** .8), ca: Math.cos(a), sa: Math.sin(a), nu: u / l, nw: w * 1.3 / l, k, p: p * .7 + fila }); } }
    });
    const [r, h, k, lu] = sp.cuore; while (v.length < m) { const i = v.length, [x, z, y] = fib(i % centro, centro), q = Math.abs(z); v.push({ centro: 1, x: x * r, y: y * r, z: q * h + .02, nx: x, ny: y, nz: q, k, lu: lu * (.82 + .3 * (i % 2)), s: 1.25 }); }
    return v;
};
// dove sta una sferetta del fiore, nel riquadro del fiore: scrive in `e` posizione e normale. A = seno, coseno e pancia di ogni fila
const posa = (q, A, r0, e) => {
    if (q.centro) { e[0] = q.x; e[1] = q.y; e[2] = q.z; e[3] = q.nx; e[4] = q.ny; e[5] = q.nz; return; }
    const j = q.fila * 3, st = A[j], ct = A[j + 1], gonfio = q.pancia * A[j + 2], rad = r0 + q.lungo * (q.l * st + gonfio * ct) - q.w * ct, asse = q.lungo * (q.l * ct - gonfio * st * .35) + q.w * st, nr = -q.nw * ct;
    e[0] = rad * q.ca - q.u * q.sa; e[1] = rad * q.sa + q.u * q.ca; e[2] = asse; e[3] = nr * q.ca - q.nu * q.sa; e[4] = nr * q.sa + q.nu * q.ca; e[5] = q.nw * st;
};
// f = 0 chiuso a boccio (le punte si toccano), 1 aperto
const apertura = (sp, f, A) => sp.file.forEach((r, i) => { const chiuso = -Math.asin(Math.min(.95, sp.r0 * .9 / r[1])), a = da(chiuso, r[4] * G2R, f); A[i * 3] = Math.sin(a); A[i * 3 + 1] = Math.cos(a); A[i * 3 + 2] = da(.36, r[5], lim(f)); });
const riquadro = (a) => { const d = norma(...a), x = norma(1 - d[0] * d[0], -d[0] * d[1], -d[0] * d[2]); return [x, [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]], d]; };   // l'asse x resta sempre quello di chi guarda
const DIETRO = [[-1.1, .86, -.7, .5], [1.12, .7, -.75, .48], [.78, 1.16, -1, .42]];

export const germoglio = momento({
    nome: 'germoglio', etichetta: 'Un germoglio da bagnare', gesto: 'bagna', umore: 'calmo', calmo: true, liscio: .35,
    punti: (n, g) => {
        const sp = SPECIE[g.germoglio.specie], eta = g.germoglio.eta, v = [], e = new Float32Array(6), A = new Float32Array(9);
        const stelo = (m) => { for (let i = 0; i < m; i++) { const u = (i + .5) / m, a = i * 2.39996; v.push({ tipo: 1, u, cx: Math.cos(a), cz: Math.sin(a), k: VERDE, l0: luce(Math.cos(a), 0, Math.sin(a)), s: 1.15, x: 0, y: 0, z: 0 }); } };
        const foglia = (m, lato, u0, grande, extra) => { for (let i = 0; i < m; i++) { const [a, b, c] = fib(i, m), s = (b + 1) / 2, l = Math.hypot(a, b * .4, c * 1.4); v.push({ tipo: 2, lato, u0, extra, l: s * .5 * grande, w: a * .13 * grande * (1.15 - .5 * s), t: c * .045, arco: Math.sin(Math.PI * s) * .1 * grande, nw: a / l, nt: c * 1.4 / l, vena: Math.abs(a) < .16 && c > 0, k: VERDE, s: 1.25, x: 0, y: 0, z: 0 }); } };
        fiore(2500, sp).forEach((q, i, tutte) => { const [a, b, c] = fib(i, tutte.length); v.push({ ...q, tipo: 3, sx: a, sy: b, sz: c, x: q.x ?? 0, y: q.y ?? 0, z: q.z ?? 0 }); });
        stelo(420); foglia(340, 1, .34, 1, 0); foglia(340, -1, .5, .86, 0); foglia(150, 1, .68, .62, 1); foglia(150, -1, .78, .5, 2);
        // i fiori delle settimane passate, già sbocciati: fermi, solo l'aria li muove
        DIETRO.forEach(([X, h, Z, grande], d) => {
            const s2 = SPECIE[(g.germoglio.specie + 5 - d) % 6], R = riquadro(s2.verso), F = fiore(390, s2); apertura(s2, 1, A);
            F.forEach((q) => { posa(q, A, s2.r0, e); const w = (i, j) => R[0][i] * e[j] + R[1][i] * e[j + 1] + R[2][i] * e[j + 2]; v.push({ tipo: 4, u: 1, x: X + w(0, 0) * grande, y: SUOLO + .1 + h + w(1, 0) * grande, z: Z + w(2, 0) * grande, k: q.k, lu: (q.centro ? q.lu : q.k === LATTE ? .8 : 1) * Math.min(1, .22 + luce(w(0, 3), w(1, 3), w(2, 3))), s: 1.3, d }); });
            for (let i = 0; i < 60; i++) { const u = i / 59, a = i * 2.4; v.push({ tipo: 4, u, x: X + Math.cos(a) * .022, y: SUOLO + .05 + (h + .05) * u, z: Z + Math.sin(a) * .022, k: VERDE, lu: .85, s: 1, d }); }
        });
        for (let i = 0; i < GOCCE * PARTI; i++) v.push({ tipo: 5, g: Math.floor(i / PARTI), p: i % PARTI, a: sorte(i * 3.1) * GIRO, k: VERDE, s: 0, x: 0, y: .8, z: .4 });
        for (let i = 0; i < 130; i++) v.push({ tipo: 6, a: sorte(i * 2.3) * GIRO, b: sorte(i * 5.9), k: i % 3 ? VERDE : LATTE, s: 0, x: 0, y: .6, z: 0 });
        const m = n - v.length, piatta = sp.nome === 'ninfea' ? .5 : 1;
        for (let i = 0; i < m; i++) { const u = (i + .5) / m, a = i * 2.39996, r = Math.sqrt(u) * LARGO, h = ALTO * piatta * Math.sqrt(1 - u), x = Math.cos(a) * r, z = Math.sin(a) * r * .75, gr = piatta < 1 ? 0 : .04 * sorte(i * 9.1) * (1 - u); v.push({ tipo: 0, x, y: SUOLO + h + gr, z, r, k: piatta < 1 ? ONDA : 0, l0: .1 + luce(x / LARGO * .8, .35 + h * 1.6, z * .7) + gr * 4 - .05, s: 1.4 + .35 * sorte(i * 4.7) }); }
        if (!eta) v.forEach((q) => { if (q.tipo === 1 || (q.tipo === 2 && !q.extra)) q.nascosta = true; });
        return v;
    },
    parti: (S, g) => {
        const { specie, eta } = g.germoglio; S.sp = SPECIE[specie]; S.E = ETA[eta]; S.quanti = eta; S.A = new Float32Array(9); S.e = new Float32Array(6); S.gx = new Float32Array(GOCCE); S.gy = new Float32Array(GOCCE); S.gt = new Float32Array(GOCCE).fill(-9); S.gu = new Float32Array(GOCCE).fill(-9); S.gs = new Float32Array(GOCCE);
        S.gn = 0; S.ultima = -9; S.bevute = 0; S.meta = Math.round(soglia(g, 12)); S.volte = 0; S.piu = 0; S.pende = 0; S.vp = 0; S.onda = -9; S.apri = eta === 6 ? 0 : -1; S.apre = 0; S.polline = -9; S.mostra = 0; S.f = [0, 0]; S.vf = [0, 0]; S.tr = 0; S.umido = new Float32Array(9).fill(-9); S.un = 0;
         S.B = SUOLO + (S.sp.nome === 'ninfea' ? .5 : 1) * ALTO - .02;
    },
    prima: (S, c, dt, v, g) => {
        const m = v.dito, E = S.E, vispo = S.calmo ? .35 : 1;
        const goccia = (x, y) => { const i = S.gn = (S.gn + 1) % GOCCE, X = Math.max(-1.6, Math.min(1.6, x)), t = Math.abs(X) / LARGO, su = t < 1 ? SUOLO + ALTO * Math.sqrt(1 - t * t) : SUOLO; S.gx[i] = X; S.gy[i] = Math.max(su + .35, y - .12); S.gs[i] = su; S.gt[i] = c; S.gu[i] = c + Math.sqrt(2 * (S.gy[i] - su) / G); S.ultima = c; };
        if (S.apri === 0 && (m.inizio || v.colpi.length)) { S.apri = c; senti('vita', 1); }
        v.colpi.forEach(([x, y]) => goccia(x, y)); if (m.giu && c > S.ultima + .1) goccia(m.x + (sorte(c * 91) - .5) * .28, m.y);
        S.presa = m.giu && m.tiene > .25;
        for (let i = 0; i < GOCCE; i++) if (S.gt[i] > 0 && S.gu[i] <= c && S.gu[i] > c - dt) {   // tocca terra: il germoglio beve
            S.bevute++; S.piu = Math.min(.12, S.piu + .02); S.onda = c; S.umido[S.un] = S.gx[i]; S.umido[S.un + 1] = c; S.un = (S.un + 3) % 9; S.vp += Math.max(-1, Math.min(1, -S.gx[i])) * .16 * vispo; senti('goccia', .4, S.bevute % 8);
        }
        if (S.volte < 2 && (S.bevute >= S.meta || (S.gioco > 11 && S.bevute > 4))) { S.bevute = 0; S.gioco = 0; S.volte++; S.vp += 2.6 * vispo; S.tr = c; S.onda = c; senti('vita', .8); if ((S.volte > 1 || S.quanti === 6) && c > S.polline + 3.4) S.polline = c; }
        if (S.volte > 1 && c > S.tr + 2.2) finisci(S, c);   // ha bevuto abbastanza: il polline è volato
        S.vp += (((m.giu ? Math.max(-.42, Math.min(.42, m.x * .32)) : 0) - S.pende) * 30 - S.vp * 4.2) * dt; S.pende += S.vp * dt;   // si inclina verso il dito
        S.f.forEach((x, i) => { S.vf[i] += (((S.volte > i ? 1 : 0) - x) * 90 - S.vf[i] * 8) * dt; S.f[i] += S.vf[i] * dt; });
        // il fiore: chiuso finché non è domenica; il sabato trema e lascia vedere il colore
        const k = S.apri > 0 ? c - S.apri : -1; let f = 0;
        if (S.apri > 0) { f = dolce(k / 1.8) + .1 * molla(k - 1.55, 3.2, 8); if (k > 1 && S.polline < 0) S.polline = c; f += .03 * Math.sin(c * 1.7) * lim(k - 2); }
        else if (S.quanti === 5) f = .05 + .04 * Math.sin(c * 1.6) + (c - S.tr < 1.6 && S.tr ? .2 * Math.sin(Math.PI * (c - S.tr) / 1.6) : 0);
        S.f0 = f; apertura(S.sp, f, S.A); S.verde = da(E.v, -.1, lim(f * 2.4)); S.t = E.t * (1 + .5 * Math.min(.12, S.piu)) * (S.apri >= 0 ? da(.86, 1, lim(f)) : 1);
        const h = S.h = E.h * (1 + S.piu * .7), lieve = Math.sin(c * 1.1) * .03 * vispo, p = S.p = S.pende * Math.min(1, h * .9) + lieve * h; S.amp = .045 * Math.exp(-2.4 * (c - S.onda)) * vispo * Math.min(1, h * 1.4);
        S.tx = p; S.ty = S.B + h * (1 - p * p * .3); const a = S.quanti ? Math.atan2(p * 1.7, Math.max(.3, h)) : S.pende * .5 + (S.volte ? .1 * Math.sin(c * 3) : 0), ca = S.ca = Math.cos(a), sa = S.sa = Math.sin(a);
        const freme = S.quanti === 5 && !S.calmo ? .02 * Math.sin(c * 31) * Math.max(0, Math.sin(c * 1.6)) : 0; S.tx += freme;
        const w = lim(f), V = S.sp.verso, R = riquadro([V[0] * w, da(1, V[1], w), da(.18, V[2], w)]); S.M = R.map(([x, y, z]) => [x * ca + y * sa, y * ca - x * sa, z]); S.respira = 1 + .012 * Math.sin(c * 1.5);
        S.ombre = [{ x: 0, y: SUOLO - .1, r: 1.5, a: .3 }];
    },
    muovi: (o, q, S, c) => {
        const T = q.tipo;
        if (T === 0) {   // il terriccio: dove cade una goccia resta un cerchio lime che si allarga e sfuma
            let bagna = 0, su = 0; for (let i = 0; i < 9; i += 3) { const k = c - S.umido[i + 1]; if (k < 1.6) { const d = Math.hypot(q.x - S.umido[i], (q.z - .42) * 1.2), r = .08 + .5 * k; bagna += Math.exp(-(((d - r) / .09) ** 2)) * (1 - k / 1.6); su += bagna * .03; } }
            o.y = q.y + su; o.lu = q.l0; if (bagna > .02) o.lime = lim(bagna * 1.3); o.lx = q.x / 1.2; o.ly = q.z; return;
        }
        if (T === 5) {
            const t0 = S.gt[q.g], tu = S.gu[q.g]; o.subito = true; if (t0 < 0 || c > tu + .4) { o.s = 0; o.y = SUOLO; return; }
            o.x = S.gx[q.g]; o.z = .5; if (c < tu) { const k = c - t0; o.y = S.gy[q.g] - G / 2 * k * k + q.p * (.012 + .02 * k); o.s = (3.1 - q.p * .55) * lim(k * 14 + .4); } else { const k = c - tu; o.x += Math.cos(q.a) * k * .7; o.z += Math.sin(q.a) * k * .5; o.y = S.gs[q.g] + 1.3 * k - 4 * k * k + .03; o.s = 1.5 * (1 - k / .4); } return;
        }
        if (T === 6) {   // i pollini
            const k = c - S.polline - q.b * .9; o.subito = true; if (S.calmo || k < 0 || k > 2.4 || S.polline < 0) { o.s = 0; return; }
            const r = .12 + .6 * k * (.3 + q.b); o.x = S.tx + Math.cos(q.a + k * 1.3) * r; o.y = S.ty + .22 * Math.sin(q.a * 3) + k * (.12 + .42 * q.b) + .08 * Math.sin(k * 5 + q.a); o.z = .3 + Math.sin(q.a + k * 1.3) * r * .6; o.s = 1.5 * Math.sin(Math.PI * k / 2.4) ** .7; return;
        }
        if (T === 4) { const w = q.u * q.u * .05 * Math.sin(c * 1.2 + q.d * 2); o.x = q.x + w; o.lu = q.lu; return; }
        const h = S.h, p = S.p;
        if (T === 1) { if (q.nascosta) { o.y = S.B - .1; o.s = 0; return; } const u = q.u, r = .05 - .016 * u, w = S.amp * Math.sin(u * 7 - (c - S.onda) * 15) * u; o.x = p * u * u + q.cx * r + w; o.y = S.B - .06 + (h * (1 - p * p * .3 * u) + .06) * u; o.z = q.cz * r; o.lu = q.l0; return; }
        if (T === 2) {
            const f = q.extra ? S.f[q.extra - 1] : 1, grande = q.extra ? (S.quanti ? Math.max(.35, S.E.f) : .5) * Math.max(0, f) : S.E.f; if (grande < .02 || q.nascosta) { o.y = S.B + h * q.u0 - .05; o.s = 0; return; }
            const u = S.quanti === 2 && !q.extra ? .96 : q.u0, apre = (q.extra ? 1.25 - .55 * f : .62 + .12 * Math.sin(c * 1.3 + q.lato)) + S.amp * 5 * Math.sin((c - S.onda) * 13 - u * 5), ce = Math.cos(apre), se = Math.sin(apre), l = q.l * grande, y = q.t + q.arco * grande;
            const x = l * ce - y * se, Y = l * se + y * ce; o.x = p * u * u + q.lato * (x + .035); o.y = S.B + h * u + Y + (S.quanti ? 0 : .12); o.z = q.w * grande + .02 + l * .35; const nx = -q.nt * se, ny = q.nt * ce; o.lu = .12 + luce(q.lato * nx, ny * .8, .35 + q.nw * .8) - (q.vena ? .22 : 0); return;
        }
        if (!S.quanti) {   // il seme, mezzo dentro la terra: ogni tanto freme
            const tr = S.calmo ? 0 : .02 * Math.sin(c * 34) * Math.max(0, Math.sin(c * 1.9)) ** 8 + S.amp * Math.sin((c - S.onda) * 24), x = q.sx * .24, y = q.sy * .32 * (1 + .12 * q.sx * q.sx); o.x = x * S.ca + y * S.sa + tr; o.y = S.B + .1 + (y * S.ca - x * S.sa) * S.respira; o.z = q.sz * .2 + .06; o.k = GLICINE; o.lu = luce(q.sx, q.sy, q.sz) + (Math.abs(q.sx + .12 * Math.sin(q.sy * 5)) < .13 && q.sz > 0 ? -.5 : 0); if (q.sy > .72) o.k = VERDE; o.s = 1.1; return;
        }
        const e = S.e, M = S.M, t = S.t; posa(q, S.A, S.sp.r0, e);
        const x = e[0] * t, y = e[1] * t, z = e[2] * t; o.x = S.tx + x * M[0][0] + y * M[1][0] + z * M[2][0]; o.y = S.ty + x * M[0][1] + y * M[1][1] + z * M[2][1]; o.z = x * M[0][2] + y * M[1][2] + z * M[2][2] + .02;
        const nx = e[3] * M[0][0] + e[4] * M[1][0] + e[5] * M[2][0], ny = e[3] * M[0][1] + e[4] * M[1][1] + e[5] * M[2][1], nz = e[3] * M[0][2] + e[4] * M[1][2] + e[5] * M[2][2]; o.lu = luce(nx, ny, nz) + .06;
        if (q.centro) { o.lu *= q.lu; o.s = q.s * (S.f0 < .4 ? .4 + S.f0 * 1.5 : 1); } else { if (q.k === LATTE) o.lu = Math.min(.84, o.lu); o.lu -= .16 * (1 - q.l); o.lx = q.ca * q.l; o.ly = q.sa * q.l; if (q.l < S.verde) o.k = VERDE; }
        if (t < .4) o.s = q.s * .9;
    },
});
