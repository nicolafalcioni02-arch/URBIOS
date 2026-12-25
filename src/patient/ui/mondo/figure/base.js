// La base delle figure animate di URBIOS: ogni figura è un file, dice solo dove sta ogni sferetta istante per istante.
// Qui c'è il resto: il passaggio dalla forma di prima, i colori della sua pelle, le ombre, il giro che ricomincia.
import { pelle, liquido, ordinate, giaArrivata, daUnaFigura, vortice as ingresso, INK, LIME, LIMA2, LILLA, CHIARO } from '../forme.js';

export const GIRO = Math.PI * 2, oro = Math.PI * (3 - Math.sqrt(5));
export const sorte = (x) => { const v = Math.sin(x) * 43758.5453; return v - Math.floor(v); };   // a caso, ma sempre uguale
export const lim = (v) => Math.min(1, Math.max(0, v));
export const dolce = (u) => { const v = lim(u); return v * v * (3 - 2 * v); };
export const tra = (e, a, b) => lim((e - a) / (b - a));   // a che punto è `e` tra a e b
export const da = (a, b, u) => a + (b - a) * u;
export const colpo = (x) => Math.exp(-x * x);
export const molla = (k, forza = 4, passo = 13) => (k <= 0 ? 0 : Math.exp(-forza * k) * Math.sin(k * passo));   // la gelatina dopo un urto
export const fib = (i, n) => { const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), a = i * oro; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
export const curva = (a, b, c, d, u) => { const v = 1 - u; return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d; };

// i colori: PELLE è la sua (scorre da sola, con il lime sotto il `pelo`), gli altri sono tinte che respirano
export const PELLE = 0, VERDE = 1, ONDA = 2, LATTE = 3, GLICINE = 4, INCHIOSTRO = 5;   // l'inchiostro è solo del logo: si accende con `o.acceso` 0..1
const AZZURRO = [.36, .63, .97], VIOLA = [.65, .47, .97], FONDO = [.36, .34, .74];
const c3 = [0, 0, 0], ARRIVA = 2;   // secondi del vortice, quando la figura è la prima cosa in scena
const mescola = (c, d, k) => { for (let j = 0; j < 3; j++) c[j] += (d[j] - c[j]) * k; return c; };

// def: {nome, etichetta, dura, ciclo: [da, a], punti(n), prima(S, c, t, vista), muovi(o, q, S, c, t, vista)}
//  punti   le sferette {k: colore, s: grandezza, …quello che serve a `muovi`}; se ne mancano, si ripetono
//  prima   una volta a fotogramma: i conti che valgono per tutte (S), S.pelo = altezza del liquido, S.ombre
//  muovi   mette in `o` x, y, z (e se serve s, k, lu = luce 0..1, lime = 0..1, lx/ly = posto sulla pelle)
//  dura    quanto resta in scena nello show; dopo, se c'è `ciclo`, ripete quel tratto senza fine
export const figura = ({ nome, etichetta, dura, ciclo, posa, entra = .9, vortice = .6, incl = 0, dondolo = .12, liscio = .5, tonda = false, punti, prima, muovi }) => ({
    chiave: 'figura:' + nome, etichetta, vortice: 0, dura,
    crea: (n) => {
        const v = punti(n), pieni = v.length, S = {};
        while (v.length < n) v.push({ ...v[v.length % pieni] });
        v.length = n;
        v.forEach((q, j) => { q.j = j; q.h = sorte(j * 7.31); q.k ??= PELLE; q.s ??= 1; if (q.x === undefined) { q.y = sorte(j * 3.77) * 2 - 1; q.x = (sorte(j * 1.93) * 2 - 1) * Math.sqrt(1 - q.y * q.y); q.z = 0; } });
        let c = 0;
        const forma = {
            punti: v, margine: 1, incl, fermo: true, sciame: true, figura: true, dondolo, liscio, ombre: null,
            misura: (t, i, q, o) => { o.x = i % 2 ? 1.45 : -1.45; o.y = i % 4 < 2 ? 1.95 : -1.95; o.z = 0; },   // tutte la stessa inquadratura
            battito: (t, dt, yaw, vista) => {
                pelle.passo(t); giaArrivata(); if (tonda) liquido.ora = .33; else daUnaFigura();   // `tonda` = finisce che è lei, una sfera: chi viene dopo la continua, col lime allo stesso livello
                const e = forma.eta;
                c = e === undefined ? (posa ?? dura / 2) : ciclo && e >= ciclo[1] ? ciclo[0] + (e - ciclo[0]) % (ciclo[1] - ciclo[0]) : e;
                S.pelo = undefined; S.ombre = null;
                prima?.(S, c, t, vista);
                forma.ombre = S.ombre;
                const arriva = forma.prima ? ARRIVA : entra; if (S.ombre && e < arriva) S.ombre.forEach((m) => { m.a *= dolce((e / arriva - .5) * 2); });
            },
            guida: (t, i, p, q, o, vista) => {
                o.s = q.s; o.k = q.k; o.lu = 1; o.lime = 0; o.subito = false; o.lx = o.ly = undefined; o.x = q.x; o.y = q.y; o.z = q.z;
                muovi(o, q, S, c, t, vista);
                const lx = o.lx ?? o.x / 1.25, ly = o.ly ?? o.y / 1.25, e = forma.eta;
                if (e !== undefined && forma.prima && e < ARRIVA) [o.x, o.y, o.z] = ingresso(i, e / ARRIVA, o.x, o.y, o.z, vista);   // è la prima cosa che si vede aprendo l'app
                else if (e !== undefined && !forma.prima && e < entra) {   // arriva da dov'era, portandosi dietro la corsa che aveva
                    const w = dolce((e - q.h * entra * .4) / (entra * .6)), g = Math.sin(Math.PI * w) * (q.h - .35) * vortice, f = (1 - Math.exp(-5 * e)) / 5;
                    const x = p.da[0] + p.sl[0] * f, y = p.da[1] + p.sl[1] * f, z = p.da[2] + p.sl[2] * f, dx = o.x - x, dy = o.y - y;
                    o.x = x + dx * w - dy * g; o.y = y + dy * w + dx * g; o.z = z + (o.z - z) * w;
                }
                let r = c3;
                if (o.k === VERDE) { r[0] = LIME[0]; r[1] = LIME[1]; r[2] = LIME[2]; if (o.lu < 1) mescola(r, LIMA2, (1 - o.lu) * 1.5); }
                else {
                    if (o.k === ONDA) { const u = .5 + .5 * Math.sin(lx * 2.2 + ly * 1.6 - t * 1.3); for (let j = 0; j < 3; j++) r[j] = da(AZZURRO[j], VIOLA[j], u); }
                    else if (o.k === LATTE) { r[0] = CHIARO[0]; r[1] = CHIARO[1]; r[2] = CHIARO[2]; }
                    else if (o.k === GLICINE) { r[0] = LILLA[0]; r[1] = LILLA[1]; r[2] = LILLA[2]; }
                    else {
                        pelle.colore(t, Math.max(-.9, Math.min(.9, lx)), Math.max(-.9, Math.min(.9, ly)), r);
                        if (S.pelo !== undefined) { const d = S.pelo + .07 * Math.sin(lx * 3.4 + t * 2.4) + .045 * Math.sin(lx * 6 - t * 3.1) - ly; if (d > .05) { r[0] = LIME[0]; r[1] = LIME[1]; r[2] = LIME[2]; } else if (d > 0) mescola(r, CHIARO, 1); }
                    }
                    if (o.lu < 1) mescola(r, FONDO, (1 - Math.max(0, o.lu)) * .8);
                }
                if (o.lime > 0) mescola(r, LIME, o.lime);   // quanto è ancora liquido chi è appena uscito da lei
                if (o.k === INCHIOSTRO) { for (let j = 0; j < 3; j++) p.c[j] = r[j] = da(INK[j], r[j], o.acceso); p.s = o.s; }   // subito, senza sfumare: dev'essere il logo
                if (o.subito) { p.s = o.s; for (let j = 0; j < 3; j++) p.c[j] = r[j]; }   // chi si spegne qui e si riaccende altrove: senza strascichi, se no si vede un lampo
                o.c = r;
            },
        };
        return forma;
    },
});

/* ---- mattoni per costruire ---- */
// luce da in alto a sinistra su una superficie con normale (x,y,z): 1 in piena luce, verso .35 in ombra
export const luce = (x, y, z) => .72 + .34 * (-.42 * x + .66 * y + .62 * z);
// una superficie di rotazione, coperta in modo uniforme: raggio(u), altezza(u) con u 0..1. Dà [x, y, z, nx, ny, nz, u]
export const tornio = (m, raggio, altezza) => {
    const PASSI = 200, area = [0];
    for (let k = 1; k <= PASSI; k++) { const a = (k - 1) / PASSI, b = k / PASSI; area.push(area[k - 1] + Math.hypot(raggio(b) - raggio(a), altezza(b) - altezza(a)) * (raggio(a) + raggio(b)) / 2 + 1e-6); }
    const out = [];
    for (let i = 0, k = 1; i < m; i++) {
        const meta = (i + .5) / m * area[PASSI];
        while (k < PASSI && area[k] < meta) k++;
        const u = (k - 1 + (meta - area[k - 1]) / (area[k] - area[k - 1])) / PASSI, a = i * oro, r = raggio(u), y = altezza(u);
        const dr = raggio(Math.min(1, u + .01)) - raggio(Math.max(0, u - .01)), dy = altezza(Math.min(1, u + .01)) - altezza(Math.max(0, u - .01)), l = Math.hypot(dr, dy) || 1;
        out.push([Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a) * -dy / l, dr / l, Math.sin(a) * -dy / l, u]);
    }
    return out;
};
export const palla = (m) => Array.from({ length: m }, (_, i) => fib(i, m));
// i punti pieni di un disegno (canvas): [x, y] con y in alto, nella scala data
export const riempi = (W, H, m, disegna, scala, inFila) => {   // `inFila`: le sferette di bordo seguono il contorno (lettere)
    const tela = document.createElement('canvas'); tela.width = W; tela.height = H;
    const g = tela.getContext('2d', { willReadFrequently: true }); disegna(g);
    if (inFila) return ordinate(g, W, H, m).punti.map(([x, y]) => [(x - W / 2) * scala, (H / 2 - y) * scala]);
    const px = g.getImageData(0, 0, W, H).data; let pieni = 0;
    for (let k = 3; k < px.length; k += 4) if (px[k] > 120) pieni++;
    const passo = Math.sqrt(pieni / m * 1.155), out = [];   // a nido d'ape, tanti quanti ne servono
    for (let y = 0, r = 0; y < H; y += passo * .866, r++) for (let x = (r % 2) * passo / 2; x < W; x += passo) if (px[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 120) out.push([(x - W / 2) * scala, (H / 2 - y) * scala]);
    return out;
};
// un disegno gonfiato come un cuscino, con le due facce: [x, y, z, nx, ny, nz]. `aria` = da quanti pixel dal bordo è già pieno
export const gonfia = (W, H, m, disegna, scala, spesso, aria) => {
    const tela = document.createElement('canvas'); tela.width = W; tela.height = H;
    const g = tela.getContext('2d', { willReadFrequently: true }); disegna(g);
    const px = g.getImageData(0, 0, W, H).data, d = new Float32Array(W * H), D = Math.SQRT2; let pieni = 0;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const k = y * W + x; if (px[k * 4 + 3] > 120) { pieni++; d[k] = Math.min(d[k - 1] + 1, d[k - W] + 1, d[k - W - 1] + D, d[k - W + 1] + D); } }
    for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const k = y * W + x; if (d[k]) d[k] = Math.min(d[k], d[k + 1] + 1, d[k + W] + 1, d[k + W + 1] + D, d[k + W - 1] + D); }
    const alto = (x, y) => { const u = Math.min(1, d[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))] / aria); return spesso * Math.sqrt(1 - (1 - u) ** 2); };
    const passo = Math.sqrt(pieni * 2 / m * 1.155), out = [];
    for (let y = 0, r = 0; y < H; y += passo * .866, r++) for (let x = (r % 2) * passo / 2; x < W; x += passo) {
        const X = Math.floor(x), Y = Math.floor(y); if (!d[Y * W + X]) continue;
        const h = alto(X, Y), sx = (alto(X - 3, Y) - alto(X + 3, Y)) / (6 * scala), sy = (alto(X, Y + 3) - alto(X, Y - 3)) / (6 * scala), l = Math.hypot(sx, sy, 1);
        [1, -1].forEach((f) => out.push([(x - W / 2) * scala, (H / 2 - y) * scala, h * f, sx / l, sy / l, f / l]));
    }
    return out;
};
// quanto è alto il pavimento nelle figure che poggiano
export const TERRA = -1.32;
export const ombra = (x, alto, r = 1.1, a = .3) => ({ x, y: TERRA, r: r * (1 + alto * .25), a: a / (1 + alto * 1.6) });
