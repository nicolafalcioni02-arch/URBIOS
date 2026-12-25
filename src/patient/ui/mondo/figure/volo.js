// L'ingresso di URBIOS, con calma: il logo si accende e va in pezzi, i pezzi girano attorno a «Ti presentiamo» e se ne vanno
// dai lati. Poi lo sciame entra, gira, si raccoglie e forma lei, che scrive da sola il suo nome. Solo dopo comincia a giocare:
// scappa, fa il giro della morte, si schianta sul vetro e ricade rimbalzando.
import { figura, fib, luce, riempi, sorte, dolce, tra, lim, da, molla, colpo, curva, GIRO, VERDE, ONDA, INCHIOSTRO } from './base.js';

const LOGO = 'M945.28,614.13 A317.54,317.54 0 1,0 940.29,670.16 A92.62,92.62 0 1,0 757.31,641.74 A211.69,211.69 0 0,1 378.07,741.14 A145.54,145.54 0 0,1 403.97,539.87 L534.29,436.27 A277.85,277.85 0 0,1 783.13,386.57 A105.85,105.85 0 0,1 859.53,478.14 A52.92,52.92 0 0,0 887.94,520.05 A105.85,105.85 0 0,1 945.28,614.13 Z';
// dov'è il logo vero sullo schermo {x, y, w} in pixel: le sferette partono esattamente da lì (senza, partono dal centro)
export const partenza = { logo: null };
// i tempi del titolo stanno in app.css (`.pr-scena.sale`): appare con la galassia e sale quando arriva lo sciame
const ROMPE = .9, VIA = 4.4, ENTRA = 6.6, LUNGO = 2.7, FERMA = 11.1, NOME = 11.5, SCRIVE = 1.5, RIENTRA = 15.7, SCAPPA = 16.9, LANCIA = SCAPPA + 3.65, VETRO = LANCIA + .95, STACCA = VETRO + .85;
export const DURA_VOLO = STACCA + 2.3;
const R = .82, via = { x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1, giro: 0 };
const percorso = (e, D) => {
    const W = D + 1.5; via.x = via.y = via.z = via.giro = 0; via.sx = via.sy = via.sz = 1;
    if (e < SCAPPA) {   // sta in alto, sopra al suo nome, poi se lo riprende e torna in mezzo
        const su = 1 - dolce(tra(e, RIENTRA + .2, SCAPPA - .25)), w = molla(e - FERMA, 2.6, 9) + .7 * molla(e - RIENTRA - .75, 4, 12); via.y = .42 * su; via.sx = 1 - .13 * su + .13 * w; via.sy = 1 - .13 * su - .13 * w; via.sz = via.sx;
    }
    else if (e < LANCIA) {
        const k = e - SCAPPA + 2.7;
        if (k < 3.05) { const u = dolce(tra(k, 2.7, 3.05)); via.x = -.5 * u; via.sx = 1 - .24 * u; via.sy = 1 + .16 * u; }   // la rincorsa
        else if (k < 3.7) { const u = tra(k, 3.05, 3.6) ** 2.2, a = lim(u * 3); via.x = -.5 + (W + .5) * u; via.y = .3 * u; via.sx = .76 + .8 * a; via.sy = 1.16 - .42 * a; via.giro = u * GIRO; }
        else if (k < 4.6) { const u = dolce(tra(k, 3.7, 4.6)); via.x = -W * (1 - u); via.y = -.2 - .7 * u; via.sx = 1 + .35 * (1 - u); via.sy = 1 - .18 * (1 - u); via.giro = u * GIRO; }
        else if (k < 5.85) { const u = dolce(tra(k, 4.6, 5.85)), a = -Math.PI / 2 + u * GIRO; via.x = Math.cos(a) * 1.1; via.y = Math.sin(a) * .9; via.z = .5 * Math.sin(Math.PI * u) * Math.cos(a); via.giro = u * GIRO; }   // il giro della morte, in profondità
        else { const u = dolce(tra(k, 5.85, 6.3)); via.y = -.9 * (1 - u); via.sx = 1 + .1 * molla(k - 6.2, 5, 14); via.sy = 2 - via.sx; }
    } else if (e < VETRO) {   // si allontana, prende la mira e arriva addosso
        const u = dolce(tra(e, LANCIA, LANCIA + .55)), v = tra(e, LANCIA + .6, VETRO) ** 2.4; via.z = -3 * u * (1 - v) + 1.2 * v; via.y = .4 * u * (1 - v); via.x = .5 * Math.sin(u * Math.PI); via.sx = 1 - .1 * v; via.sy = via.sx; via.sz = 1 + .3 * v; via.giro = (u + v) * GIRO;
    } else if (e < STACCA) {   // spiaccicata sul vetro: trema e comincia a colare
        const k = e - VETRO, w = molla(k, 5, 22), u = dolce(tra(e, VETRO + .3, STACCA)), a = dolce(k / .1); via.z = 1.2; via.sx = da(.9, 1.28, a) + .26 * w - .06 * u; via.sy = da(.9, 1.15, a) - .2 * w; via.sz = da(1.3, .16, a); via.y = -.12 * u;
    } else {   // si stacca con uno schiocco e ricade rimbalzando
        const k = e - STACCA - .24, terra = colpo((k - .68) / .07) + .55 * colpo((k - 1.2) / .07) + .25 * colpo((k - 1.55) / .06);
        if (k < .38) { const u = dolce((k + .24) / .62); via.z = 1.2 * (1 - u); via.sx = 1.22 - .34 * u; via.sy = 1.15 + .05 * u; via.sz = .16 + .72 * u; via.y = -.12 + .82 * u; }
        else if (k < .68) via.y = .7 - 1.3 * tra(k, .38, .68) ** 2;
        else if (k < 1.2) { const p = tra(k, .68, 1.2); via.y = -.6 + 3.6 * p * (1 - p); via.giro = dolce(p) * GIRO; }
        else if (k < 1.55) { const p = tra(k, 1.2, 1.55); via.y = -.6 + 1.3 * p * (1 - p); }
        else via.y = -.6 * (1 - dolce((k - 1.55) / .35));
        if (k >= .38) { const m = 1 - tra(k, .38, .55); via.sx = 1 - .12 * m + .46 * terra; via.sy = 1 + .2 * m - .38 * terra; via.sz = 1 - .12 * m; via.y -= .28 * terra; }
    }
    return via;
};
// lo sciame che la forma, e il nome che esce da lei. `a`, `b` = dove sta sulla pelle, `g` = dov'è lei. `o.fuori` = non è ancora (o non è più) pelle
const nascita = (o, q, S, c, t, a, b, g) => {
    o.fuori = false;
    const arriva = tra(c - q.ro ** 1.4 * (FERMA - ENTRA - LUNGO), ENTRA, ENTRA + LUNGO), D = S.D;
    if (arriva < 1) {
        // la rotta di tutti: entra da sinistra in alto, attraversa, gira in fondo a destra, passa sotto e le si avvolge attorno
        const s = 1 - (1 - arriva) ** 1.5, ang = da(2.7, -GIRO * 1.12 + 1.2, s) + q.h2 * .3 * (1 - s), manca = 1 - s;
        const rx = .5 + (D * .82 + .1) * Math.sin(Math.PI * Math.min(1, s * 1.05)) ** .8 * (1 - .35 * s) + manca ** 3 * (D + 1.3), ry = .5 + .72 * Math.sin(Math.PI * s) + manca ** 3 * .5;
        const onda = Math.sin(s * 11 - t * 2.4), largo = Math.sin(Math.PI * Math.min(1, .2 + s * .8)) ** .7 * (.62 + .38 * Math.sin(s * 7 + t * 1.3)), giro = s * 8 - t * 1.6 + q.h2;
        const fuori = 1 + q.h1 * largo * .85 * Math.cos(giro) + onda * .05 * largo;   // il nastro si allarga, si torce e si stringe come uno stormo
        const x = Math.cos(ang) * rx * fuori, bassa = Math.sin(ang) > 0 ? .2 + .8 * tra(s, .3, .6) : 1,   // entra sotto al titolo
            y = g.y + Math.sin(ang) * ry * (bassa + (fuori - 1) * 1) + q.h2 * largo * da(.75, .42, tra(s, .2, .6)) + Math.sin(x * 2.6 - t * 2.2) * .1 * manca, z = Math.sin(ang * 1.5) * .3 * largo + q.h1 * largo * .9 * Math.sin(giro);
        const w = dolce(tra(s, .66, 1)), k = S.cresce;
        o.x = da(x, g.x + (o.x - g.x) * k, w); o.y = da(y, g.y + (o.y - g.y) * k, w); o.z = da(z, o.z * k, w);
        o.s = arriva <= 0 ? 0 : q.s * da(.62 + .5 * (q.h2 + .5), 1.05, w) * lim(arriva * 14);
        o.lx = da(Math.cos(ang) * .8, a, w); o.ly = da(Math.sin(ang) * .8, b, w); o.lu = da(.85, Math.min(1, .3 + .74 * luce(a, b, q.z)), w);
        if (w < .6 ? q.j % 8 === 0 : b < -.36) o.k = VERDE;
        o.fuori = true; return;
    }
    if (c < FERMA + .1) { const k = S.cresce; o.x = g.x + (o.x - g.x) * k; o.y = g.y + (o.y - g.y) * k; o.z *= k; }
    if (!q.voce) {   // la goccia che scrive
        const sotto = Math.max(0, -b) ** 5, w = tra(c, NOME - .3, NOME) * (1 - tra(c, NOME + SCRIVE, NOME + SCRIVE + .5)) + .8 * tra(c, RIENTRA, RIENTRA + .3) * (1 - tra(c, RIENTRA + .6, RIENTRA + 1)), p = tra(c, NOME, NOME + SCRIVE) * 2 - 1;
        o.y -= sotto * w * .16; o.x += sotto * w * p * .16; return;
    }
    const ordine = q.nx / 2.42 + .5, u = (c - NOME - ordine * SCRIVE - q.h * .2) / .95, v = tra(c - (1 - ordine) * .3 - q.h * .25, RIENTRA, RIENTRA + .75);
    if (u <= -.35 || v >= 1) return;
    const bx = q.nx * .2 + q.h1 * .13, by = g.y - R * g.sy * 1.06, k = c - NOME - ordine * SCRIVE - q.h * .2 - .95;
    if (u <= 0) { const w = dolce(1 + u / .35); o.x = da(o.x, bx, w ** 2); o.y = da(o.y, by, w); o.z = da(o.z, .1 + .3 * (1 - w), w); return; }
    const s = u >= 1 ? 1 : u * u * (2.2 - 1.2 * u), filo = Math.sin(Math.PI * lim(u)), onda = filo * (Math.sin(u * 7 - t * 4 + ordine * 8) * .06 + q.h1 * .2), urto = k > 0 ? Math.exp(-k * 6) * Math.sin(k * 16) : 0;
    let x = curva(bx, bx + q.h1 * .1, q.nx - .16, q.nx, s) + onda, y = curva(by, by - .2, q.ny + .26, q.ny, s) + onda * .3 - urto * .05 + (u >= 1 ? .014 * Math.sin(t * 2.2 + q.nx * 2.6) : 0), z = .1 * (1 - s) + filo * q.h2 * .4;
    if (v > 0) { const w = dolce(v), f = Math.sin(Math.PI * w); x = curva(q.nx, q.nx * .8, bx, o.x, w) + f * q.h1 * .2; y = curva(q.ny, q.ny + .1, by, o.y, w); z = da(z, o.z, w) + f * q.h2 * .3; }
    o.x = x; o.y = y; o.z = z; o.lx = q.nx / 1.4; o.ly = .2; o.fuori = v < .7;
    const lettera = lim(s * 1.2) * (1 - v); o.s = da(q.s * 1.1, S.grana, lettera); if (u > 0) { o.k = ONDA; o.lime = Math.max(1 - dolce(tra(u, .2, 1)), dolce(tra(v, .1, .6))); }   // esce lime, com'è lei lì sotto, e scendendo si fa azzurra e viola; al ritorno il contrario
};
export const volo = figura({
    nome: 'volo', etichetta: 'URBIOS arriva volando', dura: DURA_VOLO, posa: SCAPPA - .1, entra: 0, liscio: .5, dondolo: .05, tonda: true,
    punti: (n) => {
        const segno = riempi(320, 320, n * 1.06, (g) => { const k = 320 / 660; g.setTransform(k, 0, 0, k, -297.7 * k, -284.1 * k); g.fill(new Path2D(LOGO)); }, 660 / 647.1 / 160);
        // le lettere del nome, una accanto all'altra: [x, y] larghe quanto lo schermo permette
        const nome = riempi(640, 170, n * .26, (g) => { g.font = '800 150px -apple-system, "SF Pro Display", "Helvetica Neue", Arial'; g.textBaseline = 'middle'; const l = [...'URBIOS'], w = l.map((x) => g.measureText(x).width), tot = w.reduce((a, x) => a + x, 0) + 5 * 13; let x = 320 - tot / 2 * Math.min(1, 630 / tot); g.setTransform(Math.min(1, 630 / tot), 0, 0, 1, 0, 0); x /= Math.min(1, 630 / tot); l.forEach((y, i) => { g.fillText(y, x, 90); x += w[i] + 13; }); }, 2.42 / 640, true);
        const m = nome.length;   // due pelli intere: quella che resta e quella che scrive, così non mancano file
        return Array.from({ length: n }, (_, j) => {
            const voce = j < m, [x, y, z] = voce ? fib(j, m) : fib(j - m, n - m), [gx, gy] = segno[Math.floor(j * 7919) % segno.length];
            return { x, y, z, gx, gy, voce, nx: voce ? nome[j][0] : 0, ny: voce ? nome[j][1] - .98 : 0, ro: sorte(j * 1.71) ** .62, br: j % 3, s: .85 + .3 * sorte(j * 4.4), lontano: Math.hypot(gx + .75, gy - .7), polvere: !voce && sorte(j * 6.13) < .1, h1: sorte(j * 12.9898) - .5, h2: sorte(j * 39.425) - .5 };
        });
    },
    prima: (S, c, t, vista) => {
        const l = partenza.logo; S.lx = l ? (l.x - vista.cx) / vista.R : 0; S.ly = l ? (vista.cy - l.y) / vista.R : 0; S.lk = l ? l.w / 2 / vista.R : .92;
        const g = S.p = percorso(c, vista.destra); S.D = vista.destra;
        const alto = g.y + .9, a = c > FERMA - 1 && c < LANCIA ? .24 * (c < SCAPPA ? tra(c, RIENTRA + .4, SCAPPA) : 1) : c > STACCA + .2 ? .36 : 0; S.ombre = a ? [{ x: g.x, y: -1.5, r: .95 * g.sx, a: a / (1 + Math.max(0, alto) * 1.2) }] : null;
        S.giri = c < VIA ? 0 : 1;
        S.cresce = .5 + .5 * dolce(tra(c, ENTRA + LUNGO * .7, FERMA));   // nasce piccola e cresce con chi arriva
        S.x = g.x; S.y = g.y; S.grana = .62;
    },
    muovi: (o, q, S, c, t) => {
        if (c < ENTRA) {
            const acceso = lim((c - .22 - q.lontano * .16) / .14), batte = 1 + .05 * Math.sin(Math.PI * tra(c, .1, .4)) - .1 * dolce(tra(c, .42, ROMPE));   // la luce attraversa il segno, che si stringe prima di scoppiare
            const lx = S.lx + q.gx * S.lk * batte, ly = S.ly + q.gy * S.lk * batte;
            const k = c - ROMPE - q.h * .12, u = 1 - (1 - lim(k / 1.1)) ** 2.6;
            // la galassia: tre bracci che girano attorno al titolo e gli lasciano libero il mezzo
            const ang = q.br * GIRO / 3 + q.ro * 1.9 + (q.h1 + q.h2) * 1.35 + Math.max(0, c - ROMPE) * (1.15 - q.ro * .4) + 1.5 * Math.max(0, c - VIA) ** 2, co = Math.cos(ang), se = Math.sin(ang), largo = (sorte(q.j * 2.3) - .5) * .16;
            const gx = co * (1.42 + q.ro * .85 + largo), gy = se * (.92 + q.ro * .62 + largo) + co * .16;
            let x = da(lx, gx, u), y = da(ly, gy, u), z = (.12 - se * .95 + largo * 2.2 * co) * u;   // inclinata: davanti passa in basso, grande; dietro torna in alto, piccola
            if (k > 0) { const b = Math.sin(Math.PI * lim(k / .8)) * .7 * q.h; x += q.gx * b * 1.4; y += q.gy * b * .5; z += b * (q.h - .3); }   // lo scoppio
            if (S.giri) {   // se ne va srotolandosi: arrivata in basso ognuna tira dritto e passa il bordo destro, senza più risalire
                const a0 = ang - 1.5 * (c - VIA) ** 2 - (c - VIA) * (1.15 - q.ro * .4), d = ang - (Math.ceil((a0 + (q.h - .7) * .9) / GIRO) * GIRO - GIRO / 4);
                if (d > 0) { const w = dolce((c - VIA) / .55), rx = 1.42 + q.ro * .85 + largo, ry = .92 + q.ro * .62 + largo; x = da(x, d * rx * (1 + .45 * d), w); y = da(y, -ry + .16 * d + .32 * d * d, w); z = da(z, 1.07 + .25 * d, w); }
            }
            o.x = x; o.y = y; o.z = z; o.s = q.s * da(.62, .8 + .5 * (1 - q.ro), Math.max(u, acceso * .25));
            o.lx = da(q.gx, co * .8, u); o.ly = da(q.gy, se * .8, u); o.lu = da(1, .82 - .3 * se, u);
            if (acceso < 1 && u <= 0) { o.k = INCHIOSTRO; o.acceso = acceso; }
            else if (u > .1 && q.j % 6 === 0) o.k = VERDE;
            return;
        }
        const e = c < SCAPPA ? c : Math.max(SCAPPA, c - q.h * q.h * .2 * (1 - tra(c, LANCIA, LANCIA + .5) + .4 * tra(c, STACCA + .62, STACCA + 1))), g = percorso(e, S.D), co = Math.cos(g.giro), se = Math.sin(g.giro), f = 1 + .06 * Math.sin(q.x * 3 + t * 2.2) * Math.sin(q.y * 2.6 - t);
        const a = (q.x * co - q.y * se) * f, b = (q.x * se + q.y * co) * f; let sx = g.sx, sy = g.sy;
        const molle = 1 - dolce(tra(e, STACCA, STACCA + .5));   // le punte e le gocce dello schizzo rientrano mentre si stacca
        if (e > VETRO && molle > 0) { const an = Math.atan2(b, a), k = e - VETRO, lobi = 1 + (.06 * Math.sin(an * 3 + 1.3) + .055 * Math.sin(an * 7 + .4) + .035 * Math.sin(an * 11)) * Math.min(1, k * 9) * molle * Math.hypot(a, b); sx *= lobi; sy *= lobi; if (b < 0) sy *= 1 + (.22 + .2 * Math.sin(a * 7)) * dolce(tra(e, VETRO + .3, STACCA)) * molle; }
        o.x = g.x + a * R * sx; o.y = g.y + b * R * sy; o.z = g.z + q.z * R * g.sz * f; o.s = q.s * 1.12 * Math.sqrt(Math.max(1, sx * sy)); o.lx = a; o.ly = b;
        if (c < SCAPPA) { nascita(o, q, S, c, t, a, b, g); if (o.fuori) return; }
        const n = c - FERMA;   // l'onda d'urto di quando si ferma, e la polvere dei rimbalzi
        if (q.polvere && n > 0 && n < .8) { const w = dolce(n / .22), r = .5 + 2.8 * (1 - (1 - n / .8) ** 2), an = Math.atan2(b, a) + q.h1 * .3; o.x = da(o.x, g.x + Math.cos(an) * r, w); o.y = da(o.y, g.y + Math.sin(an) * r * .42 + Math.cos(an) * r * .2, w); o.z = da(o.z, .2 - .5 * Math.sin(an), w); o.s = q.s * da(1.12, 1.7, w) * (1 - n / .8); if (w > .4) o.k = q.j % 2 ? ONDA : VERDE; return; }
        if (q.polvere && n > 0) o.s *= dolce(tra(n, .8, 1.2));
        const p = c - STACCA - .92; if (q.polvere && p >= .6) o.s *= dolce(tra(p, .6, .9));
        if (q.polvere && p > 0 && p < .6) { const r1 = sorte(q.j * 8.8), k = p / .6, w = dolce(k / .3), x0 = o.x, y0 = o.y, z0 = o.z,   // si stacca da lei quando tocca terra
             an = .12 + 1.1 * r1 * r1, v = .5 + 1.5 * q.h; o.x = (q.j % 2 ? 1 : -1) * (.6 + .55 * (q.h1 + q.h2) + Math.cos(an) * v * (1 - (1 - k) ** 2) * .8); o.y = -1.52 + .14 * (sorte(q.j * 3.7) + sorte(q.j * 9.3) - 1) + Math.sin(an) * v * 1.5 * k * (1.25 - k); o.x = da(x0, o.x, w); o.y = da(y0, o.y, w); o.z = da(z0, .3, w); o.s = q.s * da(1, .7 + 1.2 * r1, w) * (1 - k); if (w > .4) o.k = q.j % 3 ? ONDA : VERDE; return; }
        { const zz = q.z * f; o.lu = Math.min(1, .3 + .74 * luce(a, b, zz)); }   // la luce sulla palla: di lato e sotto scende l'ombra
        if (b < -.34 + .09 * Math.sin(a * 3.4 + t * 2.4) + .05 * Math.sin(a * 6 - t * 3.1)) o.k = VERDE;
    },
});
