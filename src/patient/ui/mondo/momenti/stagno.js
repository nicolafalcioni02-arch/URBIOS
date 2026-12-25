// Lo stagno, visto di tre quarti: ogni tocco fa dei cerchi veri (l'equazione dell'onda), che rimbalzano sulla riva e fanno dondolare
// le ninfee; il dito che passa lascia la scia. Quando tre cerchi si incontrano salta fuori un pesce lime.
// Vesti: ninfea e canne, tante ninfee, canne e barchetta di carta. Rara: saltano in tre.
import { fib, luce, dolce, tra, da, lim, sorte, oro, GIRO, VERDE, ONDA, LATTE, GLICINE } from '../figure/base.js';
import { momento, finisci, soglia, senti } from './base.js';

// il piano dell'acqua: u di lato, d in profondità (positivo = lontano). La prospettiva la mette il motore, da z
const LARGO = 1.38, FONDALE = 1.5, SCHIACCIA = .5, ALZA = -.45, VIA = .7;
const sx = (u) => u, sy = (d, h = 0) => ALZA + d * SCHIACCIA + h, sz = (d) => -d * VIA;
const GOCCE = 200, PESCE = 720, SASSI = 31, G = 5.5, VOLO = 1.5, SALTO = 1.4, LUNGO = 1.7;
// l'acqua: una griglia di altezze, un passo ogni sessantesimo. Fuori dalla riva non c'è niente: l'onda torna indietro
const CELLA = .04, NX = 76, NY = 84, PASSO = 1 / 60, VELOCE = 1.05, SPINTA = (VELOCE * PASSO / CELLA) ** 2, FRENO = .991;
const DENTRO = [], VICINE = [];
{
    const c = (i, j) => Math.hypot((i - NX / 2) * CELLA / LARGO, (j - NY / 2) * CELLA / FONDALE) < 1.04;
    for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) if (c(i, j)) { const k = j * NX + i; DENTRO.push(k); VICINE.push(c(i - 1, j) ? k - 1 : k, c(i + 1, j) ? k + 1 : k, c(i, j - 1) ? k - NX : k, c(i, j + 1) ? k + NX : k); }
}
// l'azzurro di URBIOS senza lo scorrere dei colori: 0 azzurro, 1 viola
const tinta = (o, u, t) => { o.k = ONDA; o.lx = ((u - .5) * Math.PI + t * 1.3) / 2.2; o.ly = 0; };
const SCENE = [
    { foglie: [[-.6, -.42, .4, 2.2, 1], [.76, .72, .3, 4.4, 0], [.52, -.86, .24, .6, 0]], canne: [[-.98, 1.02], [-.78, 1.2], [-1.16, .8], [-.58, 1.32]], barca: null },
    { foglie: [[-.76, -.36, .35, 1.2, 1], [.7, -.45, .38, 3.3, 1], [.12, .92, .27, 5.2, 0], [-.22, -1, .26, .2, 0], [.84, .78, .22, 2.4, 0]], canne: [], barca: null },
    { foglie: [[.68, -.66, .32, 3.6, 1]], canne: [[-.96, 1.04], [-.76, 1.22], [.9, 1.08], [1.08, .88]], barca: [-.42, -.5] },
];
const FIORE = 0, SASSO = 1, FOGLIA = 2, CANNA = 3, BARCA = 4, PESCI = 5, GOCCIA = 6, ACQUA = 7, ERBA = 8;

// un punto del pesce, lungo circa 1,1: [x in avanti, y in su, z, colore, luce, grandezza]
const pesce = (i, m) => {
    const u = i / m, a = i * oro, p = sorte(i * 3.17), w = sorte(i * 7.71) * 2 - 1;
    if (u < .62) {   // il corpo: testa tonda, coda sottile
        const v = Math.min(1, (i + .5) / (m * .62)), r = Math.pow(Math.sin(Math.PI * Math.pow(.05 + .94 * v, 1.35)), .7) * .85 + .15 * (1 - v), Y = Math.cos(a) * r, Z = Math.sin(a) * r, x = -.36 + .84 * v;
        const branchia = Math.abs(x - .2 + Y * Y * .1) < .016, squama = v < .68 && v > .1 && Math.abs((v * 10 + Math.abs(Y) * 1.6) % 1 - .5) < .13;
        return [x, Y * .215, Z * .13, VERDE, branchia ? .3 : luce((v - .5) * .5, Y, Z) - (squama ? .22 : 0), 1.25];
    }
    if (u < .82) { const lungo = .13 + .2 * Math.abs(w), q = Math.sqrt(p); return [-.33 - q * lungo, w * (.035 + q * .27), 0, q > .82 ? GLICINE : VERDE, q > .82 ? .75 : .62 + .3 * Math.abs(Math.cos(w * 9)), 1.1]; }   // la coda a due punte
    if (u < .91) { const b = Math.sqrt(sorte(i * 5.9)); return [.17 - p * .36 - b * .07, .15 + b * .17 * (1 - p * .75), 0, b > .8 ? GLICINE : VERDE, b > .8 ? .75 : .55, 1.05]; }   // la pinna sul dorso
    if (u < .95) { const b = Math.sqrt(sorte(i * 5.9)); return [.1 - b * .17, -.05 - b * .07 + w * .05 * b, .135, VERDE, .5, 1]; }   // quella sul fianco
    const r = Math.sqrt(Math.max(0, i - m * .95) / (m * .05)) * .058; return [.335 + Math.cos(a) * r, .05 + Math.sin(a) * r, r < .034 ? .15 : .14, r < .034 ? GLICINE : LATTE, r < .034 ? -.4 : 1, .85];   // l'occhio
};

export const stagno = momento({
    nome: 'stagno', etichetta: 'Uno stagno da sfiorare', gesto: 'sfiora', umore: 'calmo', calmo: true, liscio: .55,
    punti: (n, g) => {
        const S = SCENE[g.variante], v = [];
        for (let k = 0; k < SASSI; k++) {   // la riva di sassi, più grossi davanti
            const a = (k + sorte(k * 3.7) * .35) / SASSI * GIRO, r = .115 + .05 * sorte(k * 9.3) - .015 * Math.sin(a), U = Math.cos(a) * LARGO * 1.05, D = Math.sin(a) * FONDALE * 1.04, M = Math.round(2500 * r * r) + 14, tono = sorte(k * 5.1);
            for (let i = 0; i < M; i++) { const [x, y, z] = fib(i, M), Y = y * .72; v.push({ t: SASSO, x: U + x * r * 1.2, y: sy(D, .02) + Y * r, z: sz(D) + z * r, tono: .72 + .28 * tono, l: luce(x, y, z) - .2 * tono, s: 1.6 }); }
        }
        for (let k = 0; k < 9; k++) {   // i ciuffi d'erba tra i sassi
            const a = [.12, .42, .95, 1.32, 1.72, 2.75, 3.1, 3.75, 5.6][k] + g.variante * .1, U = Math.cos(a) * LARGO * 1.1, D = Math.sin(a) * FONDALE * 1.08;
            for (let f = 0; f < 5; f++) { const h = .2 + .15 * sorte(k * 5 + f * 2.3), piega = (f - 2) * .055; for (let i = 0; i < 9; i++) { const q = i / 8; v.push({ t: ERBA, k, q, x: U + (f - 2) * .028 + piega * q * q * 1.6, y: sy(D, .02) + h * q, z: sz(D) + .06, l: .5 + .45 * q, s: 1.15 * (1 - q * .5) }); } }
        }
        S.foglie.forEach(([U, D, r, taglio, fiore], f) => {
            const M = Math.round(2300 * r * r) + 40;
            for (let i = 0; i < M; i++) {
                const a = i * oro, q = Math.sqrt((i + .5) / M), b = ((a - taglio) % GIRO + GIRO) % GIRO; if (b < .62 * q || b > GIRO - .05) continue;
                const vena = Math.abs((b * 1.45) % 1 - .5) < .09 && q > .15;
                v.push({ t: FOGLIA, f, u: U + Math.cos(a) * r * q, d: D + Math.sin(a) * r * q * 1.08, alto: .035 + .05 * q ** 6, c: VERDE, l: vena ? .72 : q > .9 ? .55 : .98, s: 1.2 });
            }
            if (fiore) for (let p = 0; p < 15; p++) {   // la ninfea: due giri di petali e il cuore lime
                const fuori = p < 9, a = p / (fuori ? 9 : 6) * GIRO + (fuori ? 0 : .3), lungo = fuori ? r * .86 : r * .58;
                for (let i = 0; i < 16; i++) {
                    const w = (i % 4 - 1.5) / 1.5, q = Math.floor(i / 4) / 3, largo = Math.sin(Math.PI * (.12 + .8 * q)) * r * .14, rag = lungo * (.15 + .85 * q), alto = (fuori ? .2 : .36) * r * 3 * q * (fuori ? q : 1);
                    v.push({ t: FIORE, f, u: U + Math.cos(a) * rag - Math.sin(a) * largo * w, d: D + Math.sin(a) * rag + Math.cos(a) * largo * w, alto: .07 + alto * .62, c: q > .8 ? LATTE : GLICINE, l: q > .8 ? 1 : .8 + .3 * q, s: 1.7 });
                }
            }
            if (fiore) for (let i = 0; i < 24; i++) { const [x, y, z] = fib(i, 24); v.push({ t: FIORE, f, u: U + x * .06, d: D + z * .06, alto: .2 + Math.max(0, y) * .08, c: VERDE, l: .95, s: 1.2 }); }
        });
        S.canne.forEach(([U, D], k) => {
            const h = .7 + .28 * sorte(k * 4.9), X = sx(U), Y = sy(D), Z = sz(D);
            for (let i = 0; i < 46; i++) { const q = i / 45; v.push({ t: CANNA, x: X, y: Y + h * q, z: Z, q, k, c: VERDE, l: .55, s: 1.05 }); }
            for (let i = 0; i < 60; i++) { const [x, y, z] = fib(i, 60); v.push({ t: CANNA, x: X + x * .048, y: Y + h * .86 + y * .13, z: Z + z * .048, q: .86, k, c: GLICINE, l: -.15 + .3 * luce(x, y, z), s: 1.15 }); }
            for (let i = 0; i < 40; i++) { const q = i / 39, verso = k % 2 ? 1 : -1; v.push({ t: CANNA, x: X + verso * (.05 + .34 * q * q), y: Y + h * .72 * q * (1.5 - .62 * q), z: Z + .02, q: q * .7, k, c: VERDE, l: .78, s: 1.25 * (1 - q * .55) }); }
        });
        if (S.barca) {
            const [U, D] = S.barca, punto = (x, y, c, l) => v.push({ t: BARCA, x: x, y: y, z: 0, U, D, c, l, s: 1.1 });
            for (let r = 0; r < 9; r++) { const q = r / 8, mezzo = .2 + .14 * q; for (let i = 0; i < 26; i++) punto((i / 25 * 2 - 1) * mezzo, .02 + q * .13, r === 8 || r === 0 ? GLICINE : LATTE, i < 13 ? 1 : .84); }   // lo scafo
            for (let r = 0; r < 15; r++) { const q = r / 14, mezzo = .17 * (1 - q) + .008, m = Math.max(2, Math.round(mezzo * 90)); for (let i = 0; i < m; i++) { const x = (i / (m - 1) * 2 - 1) * mezzo; punto(x, .17 + q * .33, x < 0 ? LATTE : GLICINE, x < 0 ? .9 : 1); } }   // la vela
        }
        for (let p = 0; p < PESCE; p++) { const tre = g.rara ? p % 3 : 0, [x, y, z, c, l, s] = pesce(g.rara ? Math.floor(p / 3) : p, g.rara ? Math.ceil(PESCE / 3) : PESCE); v.push({ t: PESCI, p: tre, x, y, z, c, l, s }); }
        for (let i = 0; i < GOCCE; i++) v.push({ t: GOCCIA, i, x: 0, y: -.4, z: 0, s: 1 + .9 * sorte(i * 1.7) });
        const M = n - v.length;   // l'acqua, con tutto quello che resta
        for (let i = 0; i < M; i++) { const a = i * oro, q = Math.sqrt((i + .5) / M), u = Math.cos(a) * q * LARGO, d = Math.sin(a) * q * FONDALE; const I = u / CELLA + NX / 2, J = d / CELLA + NY / 2, i0 = Math.floor(I), j0 = Math.floor(J); v.push({ t: ACQUA, u, d, q, a: j0 * NX + i0, fu: I - i0, fd: J - j0, x: sx(u), y: sy(d), z: sz(d), s: 1.45 }); }
        return v;
    },
    parti: (S, g) => {
        S.scena = SCENE[g.variante]; S.A = new Float32Array(NX * NY); S.V = new Float32Array(NX * NY); S.resto = 0;
        S.goccia = new Float32Array(GOCCE * 7).fill(-99); S.g = 0; S.ultimi = []; S.conta = 0; S.serve = Math.max(3, Math.round(soglia(g, 3.3))); S.salto = null; S.quando = 0; S.pu = S.pd = 0; S.scia = 0; S.strada = 0; S.pioggia = 1.1; S.seme = 0;
        const posa = ([u, d]) => ({ u, d, h: 0, pu: 0, pd: 0 }); S.hf = S.scena.foglie.map(posa); S.barca = S.scena.barca && posa(S.scena.barca); S.hb = S.rollio = 0; S.tre = g.rara ? 3 : 1; S.pesci = Array.from({ length: S.tre }, () => ({ su: false }));
    },
    prima: (S, c, dt, v) => {
        const m = v.dito;
        // dal dito (nelle misure della figura, già in prospettiva) al punto dell'acqua che c'è sotto
        const acqua = (x, y) => {
            let d = 4 * (y - ALZA) / (4 * SCHIACCIA - VIA * y), u = x * (4 + VIA * d) / 4;
            const r = Math.hypot(u / LARGO, d / FONDALE); if (r > .93) { u *= .93 / r; d *= .93 / r; }
            return [u, d];
        };
        // un tocco: un incavo col suo anello già alto, che parte subito verso fuori
        const cerchio = (u, d, forza, s = .075) => {
            const I = u / CELLA + NX / 2, J = d / CELLA + NY / 2, R = Math.ceil(s * 4 / CELLA), K = forza * .36;
            for (let j = Math.max(1, Math.round(J) - R); j <= Math.min(NY - 2, Math.round(J) + R); j++) for (let i = Math.max(1, Math.round(I) - R); i <= Math.min(NX - 2, Math.round(I) + R); i++) {
                const x = Math.hypot(i - I, j - J) * CELLA / s, e = Math.exp(-x * x / 2) * K, k = j * NX + i;
                S.A[k] += (x * x - 1) * e; S.V[k] -= (3 * x - x * x * x) * e / s * VELOCE * PASSO;
            }
        };
        const schizza = (u, d, quante, forza, t = c) => {
            for (let k = 0; k < quante; k++) {
                const i = S.g * 7, a = k * oro, r = (.25 + .55 * sorte(S.seme * 1.3)) * forza; S.g = (S.g + 1) % GOCCE; S.seme++;
                S.goccia.set([sx(u) + Math.cos(a) * .06, sy(d), sz(d), Math.cos(a) * r * .75, (.9 + 1.1 * sorte(S.seme * 2.7)) * forza, Math.sin(a) * r * .3, t], i);
            }
        };
        const conta = (u, d) => { S.ultimi.push([u, d]); if (S.ultimi.length > 3) S.ultimi.shift(); S.conta++; };
        for (const [x, y] of v.colpi) { const [u, d] = acqua(x, y); cerchio(u, d, 1); if (!v.calmo) schizza(u, d, 9, .85); conta(u, d); senti('goccia', .5); }
        if (m.giu) {   // la scia: un cerchietto ogni poco
            const [u, d] = acqua(m.x, m.y);
            if (!m.inizio) { const passo = Math.hypot(u - S.pu, d - S.pd); S.scia += passo; S.strada += passo; }
            if (S.scia > .2) { S.scia = 0; cerchio(u, d, .5); if (!v.calmo) schizza(u, d, 2, .45); senti('tratto', .3); }
            if (S.strada > 1.3) { S.strada = 0; conta(u, d); }
            S.pu = u; S.pd = d;
        }
        S.presa = m.giu && m.tiene > .35;
        // piove da sé, ogni tanto
        if (!v.calmo && c > S.pioggia) { const a = sorte(c * 7.7) * GIRO, q = .2 + .6 * sorte(c * 3.1), u = Math.cos(a) * q * LARGO, d = Math.sin(a) * q * FONDALE; S.pioggia = c + 1.6 + 1.6 * sorte(c * 5); cerchio(u, d, .5); schizza(u, d, 3, .5); }
        if (!S.salto && !S.quando && S.ultimi.length && (S.conta >= S.serve || S.gioco > 9)) S.quando = c + (S.conta >= S.serve ? .6 : 0);
        if (S.quando && c >= S.quando) {   // il pesce salta dove i cerchi si incontrano
            let u = 0, d = 0; S.ultimi.forEach((p) => { u += p[0] / S.ultimi.length; d += p[1] / S.ultimi.length; });
            u = Math.max(-.25, Math.min(.25, u)); d = Math.max(.1, Math.min(.25, d));   // al largo, lontano dalle ninfee
            S.salto = { da: c, u, d, verso: u > 0 ? -1 : 1 }; S.quando = 0; S.conta = 0; S.gioco = 0; S.strada = 0; S.ultimi = [];
            for (const p of S.pesci) p.su = p.giu = false;
            senti('vita', .8);
        }
        // dove sta ogni pesce, adesso
        const J = S.salto;
        for (let n = 0; n < S.tre; n++) {
            const p = S.pesci[n]; p.on = false; if (!J) continue;
            const k = (c - J.da - n * .3) / VOLO; if (k < 0 || k > 1.16) continue;
            const d = J.d + (n ? (n === 1 ? -.35 : .45) : 0), x0 = J.u - J.verso * (LUNGO / 2 + (n ? (n === 1 ? -.12 : .1) : 0)), x1 = x0 + J.verso * LUNGO, base = sy(d), alto = SALTO - n * .25;
            const q = v.calmo ? .5 : k;
            p.on = true; p.x = da(x0, x1, q); p.y = base + 4 * alto * q * (1 - q); p.z = sz(d); p.base = v.calmo ? -9 : base; p.verso = J.verso; p.grande = S.tre > 1 ? .8 : 1.15;
            const vy = 4 * alto * (1 - 2 * q), a = Math.atan2(vy, x1 - x0); p.co = Math.cos(a); p.se = Math.sin(a); p.arco = Math.min(1.5, 8 * alto * LUNGO / Math.hypot(vy, LUNGO) ** 3);   // si piega lungo il salto
            p.coda = v.calmo ? 0 : Math.sin(c * 17 + n) * .09; p.vede = v.calmo ? dolce(k * 4) * (1 - dolce((k - .75) * 4)) : tra(k, 0, .14) * (1 - tra(k, 1, 1.14));
            if (!p.su) { p.su = true; cerchio(x0, d, 1.3, .1); if (!v.calmo) schizza(x0, d, 46, 1.2); }
            if (k > .96 && !p.giu) { p.giu = true; cerchio(x1, d, 1.6, .11); if (!v.calmo) schizza(x1, d, 70, 1.4); senti('goccia', 1); }
        }
        if (J && c - J.da > VOLO * 1.16 + S.tre * .3) finisci(S, c);
        const { A, V } = S;
        for (S.resto += dt; S.resto >= PASSO; S.resto -= PASSO) {
            for (let n = 0, j = 0; n < DENTRO.length; n++, j += 4) { const k = DENTRO[n]; V[k] = (V[k] + SPINTA * (A[VICINE[j]] + A[VICINE[j + 1]] + A[VICINE[j + 2]] + A[VICINE[j + 3]] - 4 * A[k])) * FRENO; }
            for (const k of DENTRO) A[k] = A[k] * .997 + V[k];
        }
        // chi galleggia sale e si inclina con l'acqua che ha sotto
        const alt = (u, d) => A[Math.round(d / CELLA + NY / 2) * NX + Math.round(u / CELLA + NX / 2)], fermo = v.calmo ? 0 : 1, k = 1 - Math.exp(-14 * dt);
        const piega = (x) => Math.tanh(x) * .28, galla = (f, r, i) => {
            const e = alt(f.u + r, f.d), w = alt(f.u - r, f.d), n = alt(f.u, f.d + r), s = alt(f.u, f.d - r);
            f.h += ((e + w + n + s) * .2 + Math.sin(c * 1.5 + i * 2) * .014 * fermo - f.h) * k;
            f.pu += (piega((e - w) / r) + Math.sin(c * 1.1 + i) * .04 * fermo - f.pu) * k; f.pd += (piega((n - s) / r) - f.pd) * k;
        };
        S.hf.forEach((f, i) => galla(f, .16, i));
        if (S.barca) { galla(S.barca, .2, 5); S.hb = S.barca.h; S.rollio = S.barca.pu; }
        S.t = c * fermo;
    },
    muovi: (o, q, S, c, t) => {
        if (q.t === ACQUA) {
            const A = S.A, k = q.a, a = A[k], b = A[k + 1], e = A[k + NX], f = A[k + NX + 1], h = da(da(a, b, q.fu), da(e, f, q.fu), q.fd);
            const gu = da(b - a, f - e, q.fd) / CELLA, gd = da(e - a, f - b, q.fu) / CELLA, T = S.t;
            const p = q.u * 2.6 + q.d * 1.9 - T * 1.3, r = q.d * 5.2 - q.u * 1.7 - T * 1.7 + Math.sin(p) * .9, w = Math.sin(p) * .5 + Math.sin(r) * .5;   // il respiro dell'acqua, e la luce che ci corre sopra
            const l = (gu * .4 - gd * .5) * .4 + h * 1.6, H = h / (1 + Math.abs(h) * 1.2);
            o.x = q.x; o.z = q.z; o.y = q.y + H * .8 + w * .016;
            if (l > .115 || (w > .8 && q.h < .22 && l > -.05)) { o.k = LATTE; o.lu = 1; o.s = q.s * 1.08; return; }
            tinta(o, .1 + .3 * tra(q.q, .55, 1) - w * .14 - l * .9, t);
            o.lu = Math.max(.3, Math.min(1, .9 + w * .1 + l * 1.1 - tra(q.q, .84, 1) * .3));
            return;
        }
        if (q.t === FOGLIA || q.t === FIORE) { const f = S.hf[q.f], x = q.u - f.u, z = q.d - f.d; o.x = q.u - q.alto * f.pu; o.y = sy(q.d, q.alto + f.h * .8 + x * f.pu + z * f.pd); o.z = sz(q.d) + q.alto * .5; o.k = q.c; o.lu = q.l; return; }
        if (q.t === SASSO) { tinta(o, q.tono, t); o.lu = q.l; return; }
        if (q.t === ERBA) { o.x += Math.sin(S.t * 1.5 + q.k * 1.9) * .035 * q.q * q.q; o.k = VERDE; o.lu = q.l; return; }
        if (q.t === CANNA) { o.x += Math.sin(S.t * 1.3 + q.k * 1.7) * .05 * q.q * q.q; o.k = q.c; o.lu = q.l; return; }
        if (q.t === BARCA) { const r = S.rollio; o.x = q.U + q.x - q.y * r; o.y = sy(q.D, q.y + q.x * r + S.hb); o.z = sz(q.D) + .08; o.k = q.c; o.lu = q.l; return; }
        if (q.t === PESCI) {
            const p = S.pesci[q.p];
            if (!p.on) { o.x = S.salto ? sx(S.salto.u) : 0; o.y = sy(S.salto ? S.salto.d : -.3, -.05); o.z = (S.salto ? sz(S.salto.d) : .13) - .1; o.s = 0; o.k = ONDA; return; }
            const coda = lim((-.2 - q.x) * 2.5), X = q.x * p.grande, Y = (q.y - q.x * q.x * p.arco * .5 * p.grande) * p.verso * p.grande;
            o.x = p.x + X * p.co - Y * p.se; o.y = p.y + X * p.se + Y * p.co; o.z = p.z + (q.z + p.coda * coda) * p.grande + .1; o.k = q.c; o.lu = q.l; o.subito = true;
            o.s = o.y < p.base - .03 ? 0 : q.s * p.vede;
            return;
        }
        const i = q.i * 7, G_ = S.goccia, a = c - G_[i + 6];
        if (a >= 0 && a < 1) {
            const y = G_[i + 1] + G_[i + 4] * a - G / 2 * a * a;
            if (y > G_[i + 1] - .02) { o.x = G_[i] + G_[i + 3] * a; o.y = y; o.z = G_[i + 2] + G_[i + 5] * a + .05; tinta(o, q.i % 3 * .25, t); o.lu = 1; o.s = q.s * (1 - tra(a, .5, 1)); o.subito = true; return; }
        }
        o.x = 0; o.y = sy(-.3, -.05); o.z = .03; o.s = 0; o.k = ONDA;
    },
});
