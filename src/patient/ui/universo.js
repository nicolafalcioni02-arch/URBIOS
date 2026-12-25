// I conti di «Universo», la panoramica di tutte le isole della scheda: come sta ogni allenamento, le parole sullo schermo e
// dove si mette ogni isola. Solo funzioni pure: la scena è in `mondo/universo3d.js`, la schermata in `Universo.jsx`.
// `tappe` = elenco di Palestra [{ w, d, day, st }]; `qui` = indice di oggi, `tappe.length` se è tutto fatto, -1 in una scheda vecchia.
import { daySets, fmtDay, ymd } from './logic.js';

// 'fatto' | 'oggi' | 'meta' | 'saltato' | 'dafare'. Oggi vince sempre, anche se è rimasto indietro;
// saltato = non fatto, con almeno un allenamento dopo già fatto o iniziato
export const conti = (tappe, qui) => {
    let ultimo = -1; tappe.forEach((t, i) => { if (t.st.state === 'done' || t.st.state === 'part') ultimo = i; });
    const stati = tappe.map((t, i) => (t.st.state === 'done' ? 'fatto' : i === qui ? 'oggi' : t.st.state === 'part' ? 'meta' : i < ultimo ? 'saltato' : 'dafare'));
    const quanti = (s) => stati.filter((x) => x === s).length, tot = tappe.length, fatti = quanti('fatto'), saltati = quanti('saltato');
    return { stati, fatti, saltati, daFare: tot - fatti - saltati, tot };   // oggi e a metà stanno in «da fare»
};

const gli = (n) => (n === 8 || n === 11 || (n >= 80 && n < 90) ? 'gli' : 'i');   // tutti gli 8, tutti i 40
// la riga in alto, che fa anche da legenda: le voci a zero non ci sono, le altre sommano al totale
export const riepilogo = ({ fatti, saltati, daFare, tot }) => {
    if (!tot) return [];
    if (fatti === tot) return [{ segno: 'fatto', testo: tot === 1 ? 'Fatto' : `Tutti ${gli(tot)} ${tot} fatti` }];
    return [['fatto', fatti, fatti === 1 ? 'fatto' : 'fatti'], ['saltato', saltati, saltati === 1 ? 'saltato' : 'saltati'], ['dafare', daFare, 'da fare']].filter(([, n]) => n).map(([segno, n, s]) => ({ segno, testo: `${n} ${s}` }));
};

// nome, riga sotto e tasto per l'isola scelta; `i` oltre l'ultima = traguardo
export const parole = (tappe, i, c) => {
    const t = tappe[i];
    if (!t) {
        const n = c.tot - c.fatti;
        return { nome: 'Traguardo', sotto: !n ? 'Tutta la scheda è completata' : n === 1 ? 'Manca 1 allenamento' : `Mancano ${n} allenamenti`, azione: 'Vai al traguardo' };
    }
    const s = `settimana ${t.w + 1}`, serie = `${t.st.done} di ${daySets(t.day)} serie fatte`, stato = c.stati[i];
    const sotto = stato === 'oggi' ? `Sei qui, ${t.st.state === 'part' ? serie : s}`
        : `${stato === 'fatto' ? (t.st.date === ymd() ? 'Fatto oggi' : t.st.date ? 'Fatto il ' + fmtDay(t.st.date) : 'Fatto') : stato === 'meta' ? serie : stato === 'saltato' ? 'Saltato' : 'Da fare'}, ${s}`;
    return { nome: (t.day && t.day.titolo) || `Allenamento ${t.d + 1}`, sotto, azione: stato === 'oggi' ? 'Vai a oggi' : `Vai alla ${s}` };
};

// toccando il nome di una settimana si sceglie oggi, se è lì, poi la prima non fatta, poi la prima (-1 = settimana vuota)
export const diSettimana = (tappe, w, qui) => {
    const sue = tappe.map((t, i) => i).filter((i) => tappe[i].w === w);
    return sue.includes(qui) ? qui : sue.find((i) => tappe[i].st.state !== 'done') ?? sue[0] ?? -1;
};

// --- dove stanno le isole: ogni settimana è un arcipelago, con lo stesso sentiero a curva della Palestra. Gli arcipelaghi
// salgono a serpentina, la prima settimana in basso a sinistra e il traguardo in cima; sotto a ognuno c'è posto per il nome.
// Si lavora sullo schermo, in unità (isola di raggio 1, `u` px), poi si passa allo spazio.
export const PENDE = 26 * Math.PI / 180, RAGGIO_META = 1.25;   // quanto si guarda dall'alto; quanto è grande l'isola del traguardo
const NOME = 20, ARIA = 7, LATO = 8, cs = Math.cos(PENDE), sn = Math.sin(PENDE), stringi = (v, a, b) => Math.max(a, Math.min(b, v));
// [di lato, quanto indietro] delle isole di una settimana, come in `mondo/strada3d.js`
const FORME = {
    1: [[0, 0]], 2: [[-.56, 0], [.56, .5]], 3: [[-1, .1], [.02, 0], [1.02, .4]], 4: [[-.98, .1], [.08, 0], [1, .4], [-.4, 1.45]],
    5: [[-1, .1], [.02, 0], [1.02, .4], [.5, 1.5], [-.6, 1.45]], 6: [[-1, .1], [.02, 0], [1.02, .3], [1, 1.5], [0, 1.4], [-1, 1.6]], 7: [[-1, .1], [.02, 0], [1.02, .3], [.6, 1.4], [-.5, 1.3], [-.85, 2.45], [.3, 2.65]],
};
// lo stesso sentiero, ma stretto e alto: si usa solo se le isole crescono davvero
const STRETTE = {
    3: [[-.5, 0], [.5, .2], [0, 1.4]], 4: [[0, 0], [-.5, 1.2], [.5, 1.4], [0, 2.6]], 5: [[-.5, 0], [.5, .2], [0, 1.4], [.5, 2.6], [-.5, 2.8]],
    6: [[-.5, 0], [.5, .2], [0, 1.4], [.5, 2.6], [-.5, 2.8], [0, 4]], 7: [[-.5, 0], [.5, .2], [1, 1.4], [0, 1.5], [-1, 1.6], [-.5, 2.8], [.5, 2.9]],
};
const formaDi = (m, stretta) => (stretta && STRETTE[m]) || FORME[m] || Array.from({ length: m }, (_, k) => { const riga = Math.floor(k / 3), c = k % 3 - 1; return [riga % 2 ? -c : c, riga * 1.4]; });
// sagoma di un'isola: a ogni altezza quanto sporge dalla parte libera e da quella degli alberi. La punta di roccia più bassa
// può finire dietro agli alberi di chi sta davanti; prato, piazza e resto della roccia no
const SAGOMA = [[-.85, .3, .45], [-.6, .65, .75], [-.4, .95, 1], [-.2, 1.08, 1.08], [0, 1.12, 1.12], [.2, 1.05, 1.05], [.4, .7, .95], [.6, .6, 1.12], [.8, .6, 1.12], [1, .35, .85]];
const sporge = (h, roccia) => {
    if (h < -.3) h = -.3 + (h + .3) * .7 / roccia; if (h < -.8501 || h > 1.0001) return null;
    const i = Math.max(1, SAGOMA.findIndex((r) => r[0] >= h - 1e-9)), a = SAGOMA[i - 1], b = SAGOMA[i], k = (h - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
export const siCoprono = (p, q, roccia, aria = 0) => {
    const [a, b] = p.x <= q.x ? [p, q] : [q, p];
    // le sagome sono spezzate: basta guardare alle altezze dove cambiano
    for (const o of [p, q]) for (const [h] of SAGOMA) { const t = o.y + (h < -.3 ? -.3 + (h + .3) * roccia / .7 : h), i = sporge(t - a.y, roccia), j = sporge(t - b.y, roccia); if (i && j && b.x - a.x < i[a.lato > 0 ? 1 : 0] + j[b.lato < 0 ? 1 : 0] + aria) return true; }
    return false;
};
const fatte = new Map();
const arcipelago = (m, passo, roccia, stretta) => {   // le isole di una settimana, strette quanto si può senza coprirsi
    const chiave = [m, passo, roccia, stretta].join(); if (fatte.has(chiave)) return fatte.get(chiave);
    const forma = formaDi(m, stretta), isole = Array(m), ordine = forma.map((_, i) => i).sort((a, b) => forma[a][1] - forma[b][1]), messe = [];
    for (const i of ordine) {
        const [a, q] = forma[i]; let meglio = null;
        for (const dx of q < 1 ? [0] : [0, .1, -.1, .2, -.2, .3, -.3, .4, -.4]) {
            const p = { x: a * passo + dx, y: q < 1 ? q * .45 : .8, lato: a < 0 ? -1 : 1 }; while (messe.some((o) => siCoprono(o, p, roccia, .04))) p.y += .05;
            const costo = p.y + Math.abs(dx) * .3; if (!meglio || costo < meglio.costo) meglio = { p, costo };
        }
        messe.push(isole[i] = meglio.p);
    }
    const x0 = Math.min(...isole.map((o) => o.x)) - 1.15, x1 = Math.max(...isole.map((o) => o.x)) + 1.15, c = (x0 + x1) / 2; isole.forEach((o) => { o.x -= c; });
    const r = { isole, largo: x1 - x0, giu: Math.min(...isole.map((o) => o.y)) - .3 - .85 * roccia / .7, su: Math.max(...isole.map((o) => o.y)) + 1.15 };
    fatte.set(chiave, r); return r;
};

// `perSettimana` = quanti allenamenti ha ogni settimana; le vuote (0) si saltano, e `nomi[].w` resta il numero vero.
// `W`, `H` = fascia libera in px. `posti` segue l'ordine di `tappe`; `scie` = palline tra un arcipelago e il prossimo.
export const disposizione = (perSettimana, W, H) => {
    const piene = perSettimana.map((m, w) => ({ m, w })).filter((x) => x.m > 0), quante = piene.length + 1; W = Math.max(60, W); H = Math.max(60, H);
    const prova = (colonne, passo, roccia, stretta) => {
        const cose = piene.map(({ m, w }) => ({ w, ...arcipelago(m, passo, roccia, stretta) })); cose.push({ w: -1, isole: [], largo: 3.3, giu: -.35 - 1.1 * roccia, su: 2.15 });
        const righe = []; for (let i = 0; i < quante; i += colonne) { const r = cose.slice(i, i + colonne); righe.push({ l: righe.length % 2 ? r.reverse() : r, giu: Math.min(...r.map((o) => o.giu)), su: Math.max(...r.map((o) => o.su)), nome: r.some((o) => o.w >= 0) ? NOME : 0 }); }
        const fisso = righe.reduce((t, r) => t + r.nome + ARIA, 0), alte = righe.reduce((t, r) => t + r.su - r.giu, 0);
        return { colonne, passo, roccia, stretta, righe, fisso, alte, u: Math.max(2, Math.min(56, (H - fisso) / alte, ...righe.map((r) => (W - LATO * (r.l.length + 1)) / r.l.reduce((t, o) => t + o.largo, 0)))) };
    };
    let s = null;
    for (const stretta of [false, true]) for (const roccia of [.7, .85, 1]) for (let c = 1; c <= Math.min(4, quante); c++) for (const passo of [2.25, 2.5, 2.8]) { const p = prova(c, passo, roccia, stretta); p.voto = p.u / (stretta ? 1.1 : 1) * (1 + (roccia - .7) * .15) / (1 + (c - 1) * .03) * (1 + (passo - 2.25) * .04); if (!s || p.voto > s.voto) s = p; }
    const { u, righe, roccia } = s, libero = Math.max(0, H - s.fisso - s.alte * u), aria = Math.min(libero / righe.length, u * 1.2);
    // dallo schermo allo spazio: le settimane salgono e arretrano poco, le isole di una settimana arretrano di più
    const spazio = (x, base, dentro = 0) => { const z = -(.5 * base + 1.3 * dentro); return { x, y: (base + dentro + z * sn) / cs, z }; };
    const settimane = [], posti = [], nomi = [], scie = []; let quota = 0;
    righe.forEach((r, k) => {
        const m = r.l.length, usato = r.l.reduce((t, o) => t + o.largo, 0), resto = W / u - usato, solo = m === 1 && r.l[0].w >= 0 ? (k % 2 ? 1 : -1) * Math.min(resto * .3, 1.4) * (quante > 2 ? 1 : 0) : 0; let x = -W / u / 2;
        quota += r.nome / u - r.giu;
        r.l.forEach((o, j) => { x += resto / (m + 1); o.x = x + o.largo / 2 + solo; x += o.largo; o.y = quota + (o.w < 0 ? r.su - o.su + (m > 1 ? aria / u * .7 : 0) : m > 1 && (j + k) % 2 ? aria / u * .7 : 0); o.riga = k; o.aria = resto / (m + 1); });
        quota += r.su + (ARIA + aria) / u; (k % 2 ? [...r.l].reverse() : r.l).forEach((o) => { const prima = settimane[settimane.length - 1]; if (o.w < 0 && m === 1 && prima) o.x = prima.x * .5; settimane.push(o); });   // da solo in cima, il traguardo sta un poco verso l'ultima settimana
    });
    settimane.forEach((o, i) => {
        o.isole.forEach((p) => posti.push({ ...spazio(o.x + p.x, o.y, p.y), lato: p.lato, w: o.w })); if (o.w >= 0) nomi.push({ w: o.w, ...spazio(o.x, o.y + o.giu), largo: o.largo + o.aria, riga: o.riga });
        const v = settimane[i + 1]; if (!v) return;
        // la scia: di fianco se il prossimo è accanto, dal lato di fuori se è sopra
        const via = v.x > o.x ? 1 : -1, fuori = o.x > .3 ? 1 : o.x < -.3 ? -1 : o.riga % 2 ? -1 : 1, accanto = v.riga === o.riga, a = accanto ? [o.x + via * (o.largo / 2 - .1), o.y + .15] : [o.x + fuori * (o.largo / 2 - .75), o.y + o.su - (o.isole.length > 3 ? 1.1 : .1)], b = accanto ? [v.x - via * (v.largo / 2 - .1), v.y + .15] : [v.w < 0 ? v.x + fuori * 1.35 : v.x + fuori * (v.largo / 2 - .75), v.y + (v.w < 0 ? -.25 : -.75)];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), g = accanto ? [0, l * .12] : [fuori * Math.min(.5, l * .2), 0], q = Math.max(2, Math.round(l / .36)); scie.push(Array.from({ length: q }, (_, j) => { const t = (j + .5) / q, c = Math.sin(Math.PI * t); return spazio(a[0] + (b[0] - a[0]) * t + g[0] * c, a[1] + (b[1] - a[1]) * t + g[1] * c); }));
    });
    const m = settimane[settimane.length - 1];
    return { u, colonne: s.colonne, righe: righe.length, passo: s.passo, stretta: s.stretta, roccia, posti, traguardo: spazio(m.x, m.y), nomi, scie };
};
