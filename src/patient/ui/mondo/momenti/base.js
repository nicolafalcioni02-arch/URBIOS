// La cornice di un momento: una cosa con cui giocare. È una figura (`figure/base.js`: passaggio, pelle, ombre) che sente il dito.
// Come se ne aggiunge uno: README.md qui accanto.
import { figura, sorte, dolce, tra, da, lim, luce, LATTE, VERDE, GLICINE, ONDA } from '../figure/base.js';
import { senti } from '../../sensi.js';

// La fine di ogni momento: il gioco si ferma dov'è, esplode in uno sciame e lo sciame torna lei (`senti('fine')`, che la regia ascolta).
// La chiama il momento quando ha dato il suo finale; quando esce l'ospite ci pensa la cornice, prima che si sciolga.
const ADDIO = 1.15;
export const finisci = (S, c) => { if (!S.addio) { S.addio = c; senti('scoppio', 1); } };
const esplodi = (o, q, k) => {
    const e = 1 - Math.exp(-4.2 * k), l = (.6 + 1.3 * ((q.j * .618034) % 1)) * e, r = Math.hypot(o.x, o.y, o.z) + .3, a = q.j * 2.39996, w = .55 * k * k, cw = Math.cos(w), sw = Math.sin(w);
    o.lx ??= o.x / 1.25; o.ly ??= o.y / 1.25;
    const x = o.x + (o.x / r + Math.cos(a) * .6) * l, y = o.y + (o.y / r + Math.sin(a) * .6) * l;
    o.x = x * cw - y * sw; o.y = x * sw + y * cw; o.z += (o.z / r + (q.h - .5) * .8) * l; o.s = da(o.s, 1, lim(k * 4));
};

export const momento = (d) => ({
    nome: d.nome, gesto: d.gesto, umore: d.umore, calmo: !!d.calmo,
    figura: (g) => {
        let stato = null, calma = false;
        const f = figura({
            nome: `momento:${d.nome}`, etichetta: d.etichetta, dura: 1e9, entra: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? .01 : .55, vortice: .5, dondolo: 0, incl: d.incl || 0, liscio: d.liscio ?? .5,
            punti: (n) => d.punti(n, g),
            prima: (S, c, t, v) => {
                if (S.c === undefined || c < S.c) { S.presa = false; S.w = 0; S.gioco = 0; S.tocco = -9; S.festa = null; S.addio = 0; S.saluto = false; d.parti(S, g); S.c = c; }
                const dt = Math.min(.04, Math.max(0, c - S.c)); S.c = c; S.calmo = calma = !!v.calmo; stato = S;
                if (S.addio) {
                    const k = c - S.addio; S.ombre = S.ultime?.map((m) => ({ ...m, a: m.a * lim(1 - k * 4) }));
                    if (k > (calma ? .3 : ADDIO) && !S.saluto) { S.saluto = true; senti('fine'); }
                    return;
                }
                if (v.dito.giu || v.colpi.length) S.tocco = c;
                if (c - S.tocco < 2) S.gioco += dt;   // da quanto ci si gioca: il finale arriva comunque, anche con gesti piccoli
                d.prima(S, c, dt, v, g);
                if (S.festa && c - S.festa.da > DURA - .75) finisci(S, c);
                if (S.addio) { S.presa = false; S.ultime = S.ombre; }
            },
            muovi: (o, q, S, c, t, v) => {
                d.muovi(o, q, S, S.addio || c, t, v);
                if (S.addio) { if (calma) o.s *= lim(1 - (c - S.addio) / .3); else esplodi(o, q, c - S.addio); }
                if (o.k === 0 && o.lu > .82) o.lu = .82;   // il bianco della sua pelle non si perde nel bianco dello schermo
                if (calma && c < .5) { o.s *= dolce(c / .3); o.subito = true; }   // movimento ridotto: compare sul posto, senza volare
            },
        });
        return { ...f, chiave: g.chiave, crea: (n) => Object.assign(f.crea(n), { mani: true, presa: () => !!stato?.presa }) };
    },
});

// quanti gesti ci vogliono per il finale: ogni giorno un po' di più o di meno, così non si conta
export const soglia = (g, base) => base * (.8 + .4 * sorte(g.giorno + g.giro * 7));
// una molla verso `a`: x e v in due celle di un Float32Array
export const tira = (X, V, i, a, forza, freno, dt) => { V[i] += ((a - X[i]) * forza - V[i] * freno) * dt; X[i] += V[i] * dt; };
export const insegui = (k, dt) => 1 - Math.exp(-k * dt);   // di quanto avvicinarsi in questo fotogramma

/* ---- l'ospite: la figura del giorno, che salta fuori dalla sua tana ---- */
// i colori del disegno: nero = la sua pelle, e poi verde, bianco, viola scuro (occhi, segni), azzurro
export const SCURO = 6;
const TINTE = [[0, 0, 0, 0], [0, 200, 0, VERDE], [255, 255, 255, LATTE], [200, 0, 200, SCURO], [0, 0, 255, ONDA], [200, 100, 200, GLICINE]];
// le sferette dell'ospite, le due facce comprese: [x, y, z, nx, ny, nz, colore], poggiate a terra (y ≥ -1.3).
// Come `gonfia` di figure/base.js, ma l'altezza è ammorbidita (niente spigoli in mezzo) e ogni segno tiene il suo colore
const W = 200;
export const ospite = (g, n, scala = .0135) => {
    const tela = document.createElement('canvas'); tela.width = tela.height = W;
    const c = tela.getContext('2d', { willReadFrequently: true }); c.lineCap = c.lineJoin = 'round'; g.ospite.disegna(c);
    const px = c.getImageData(0, 0, W, W).data, D = Math.SQRT2, d = new Float32Array(W * W); let pieni = 0, giu = 0;
    for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) { const k = y * W + x; if (px[k * 4 + 3] > 120) { pieni++; if (y > giu) giu = y; d[k] = Math.min(d[k - 1] + 1, d[k - W] + 1, d[k - W - 1] + D, d[k - W + 1] + D); } }
    for (let y = W - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const k = y * W + x; if (d[k]) d[k] = Math.min(d[k], d[k + 1] + 1, d[k + W] + 1, d[k + W + 1] + D, d[k + W - 1] + D); }
    let a = d.map((v) => (v ? 32 * scala * Math.sqrt(1 - (1 - Math.min(1, v / 30)) ** 2) : 0)), b = new Float32Array(W * W);
    const M = 4; for (let giro = 0; giro < 4; giro++) {   // media mobile, a righe e poi a colonne
        for (let y = 0; y < W; y++) { let s = 0; for (let x = 0; x < W; x++) { s += a[y * W + x] - (x > 2 * M ? a[y * W + x - 2 * M - 1] : 0); if (x >= M) b[(x - M) * W + y] = s / (2 * M + 1); } }
        [a, b] = [b, a];
    }
    const passo = Math.sqrt(pieni * 2 / (n * .985) * 1.155), out = [];
    for (let y = 0, r = 0; y < W; y += passo * .866, r++) for (let x = (r % 2) * passo / 2; x < W; x += passo) {
        const X = Math.floor(x), Y = Math.floor(y), k = Y * W + X; if (!d[k]) continue;
        const h = Math.min(a[k], 32 * scala * Math.sqrt(1 - (1 - Math.min(1, d[k] / 30)) ** 2) + .02), sx = (a[k - 2] - a[k + 2]) / (4 * scala), sy = (a[k + 2 * W] - a[k - 2 * W]) / (4 * scala), l = Math.hypot(sx, sy, 1);
        let meglio = 0, vicino = 9e9; for (const [R, V, B, col] of TINTE) { const e = (px[k * 4] - R) ** 2 + (px[k * 4 + 1] - V) ** 2 + (px[k * 4 + 2] - B) ** 2; if (e < vicino) { vicino = e; meglio = col; } }
        for (const f of [1, -1]) out.push([(x - W / 2) * scala, (giu - y) * scala - 1.3, h * f, sx / l, sy / l, f / l, f > 0 ? meglio : meglio === SCURO ? 0 : meglio]);
    }
    return out.sort((p, q) => p[1] - q[1]);
};
// a ogni sferetta il suo posto nell'ospite, alla stessa altezza da cui parte: `q.F`
export const accoppia = (v, F, alto = (q) => q.y) => {
    const o = v.map((_, i) => i).sort((a, b) => alto(v[a]) - alto(v[b]));
    o.forEach((i, k) => { v[i].F = F[Math.floor(k * F.length / v.length)]; });
    return v;
};
// l'ospite entra: si forma, atterra, fa due saltelli, si gira a guardare di qua e di là, poi esplode (`finisci`). Da chiamare in `prima` finché dura
export const DURA = 3.6;
export const arriva = (S, c) => { S.festa = { da: c }; S.w = 0; };
export const inScena = (S, c) => {
    const f = S.festa; if (!f) { S.w = 0; return false; }
    const k = c - f.da; if (k > DURA) { S.festa = null; S.w = 0; return false; }
    if (k > .45 && !f.detto) { f.detto = true; senti('ospite', .8); }
    S.w = Math.min(tra(k, 0, .75), 1 - tra(k, DURA - .7, DURA));
    const a = S.calmo ? 0 : .62 * Math.sin((k - .75) * 2.3) * dolce(tra(k, .6, 1)) * (1 - dolce(tra(k, DURA - 1, DURA - .6))); S.oc = Math.cos(a); S.os = Math.sin(a);
    const s = S.calmo ? -1 : (k - .8) / .42, h = s > 0 && s < 1 ? s : s > 1.15 && s < 2 ? (s - 1.15) / .85 : -1; S.oy = h < 0 ? 0 : (s < 1 ? .34 : .2) * 4 * h * (1 - h);
    S.osq = h >= 0 ? -.07 * Math.sin(Math.PI * h) : s > 0 && s < 3.4 ? .13 * Math.exp(-(s > 1.1 ? (s - 2) * 3 : (s - 1) * 6)) * Math.cos((s > 1.1 ? s - 2 : s - 1) * 9) : 0;
    S.ombre = [{ x: 0, y: -1.36, r: .85 * (1 - S.oy * .5), a: .28 * dolce(S.w) * (1 - S.oy) }];
    return true;
};
// mette la sferetta tra il posto del momento (già in `o`) e quello dell'ospite
export const vesti = (o, q, S, grande = 1, dx = 0) => {
    if (!(S.w > 0)) return;
    const F = q.F, x = (F[0] * S.oc + F[2] * S.os) * (1 + S.osq) * grande + dx, y = -1.3 + (F[1] + 1.3) * (1 - S.osq) * grande + S.oy, z = (F[2] * S.oc - F[0] * S.os) * grande;
    let w = dolce((S.w * 1.45 - q.h * .45)), s = o.s;
    if (S.calmo) { s = o.s * Math.abs(1 - 2 * S.w); w = S.w > .5 ? 1 : 0; o.subito = true; }   // movimento ridotto: una sfuma, l'altro compare
    const a = Math.sin(Math.PI * w) * (q.h - .5) * 1.3;
    o.x = da(o.x, x, w) + a * .6; o.y = da(o.y, y, w) + Math.abs(a) * .7; o.z = da(o.z, z, w) + a;
    if (w > .5) { o.k = F[6] === SCURO ? GLICINE : F[6]; o.lime = 0; o.lx = F[0] / 1.35; o.ly = F[1] / 1.35; o.lu = F[6] === SCURO ? -.1 : luce(F[3] * S.oc + F[5] * S.os, F[4], F[5] * S.oc - F[3] * S.os); }
    o.s = S.calmo ? s : da(o.s, 1.02, w);
};
export { senti, sorte, dolce, tra, da, lim, luce, VERDE, LATTE, ONDA, GLICINE };
