// Uno sticker si aggancia alla finestra/riquadro su cui lo lasci, o a quello più vicino se lo lasci sullo sfondo,
// e li segue (scorrimento, riordino, zoom). L'aggancio si salva in db.retro insieme allo sticker.
const CARDS = [
    '.patient-row', '.m-row', '.home-head', '.m-home-head', '.home-bar', '.m-group', // non il banner delle novità: sparisce, e lo sticker con lui
    '.hs-main', '.hs-tile', '.hs-tile-date', '.hs-card', '.an-id', '.st-path', '.st-plan', '.vd-tile',
    '.dg-card', '.panel', '.ag-card', '.ag-main', '.ch-card', '.dk-win', '.wd-card', '.st-shell',
    '.ph-head', '.m-nav', '.m-tabbar', '.visit-bar',
];
// barre che stanno ferme sopra il contenuto: uno sticker che ci passa sotto si nasconde
const BARS = 'header, nav, .ph-head, .m-tabbar, .visit-bar';

// elementi che possono sparire da un elenco (o barre fisse): ci si aggancia solo standoci proprio sopra
const NOT_NEAR = '.patient-row, .m-row, .hs-card, .ag-card, .m-nav, .m-tabbar, .visit-bar';

const under = (x, y) => document.elementsFromPoint(x, y).find((el) => !el.closest('.rd-root, .rd-spark'));
const labelOf = (el) => (el.querySelector('h1, h2, h3, h4') || el).textContent.trim().slice(0, 32);
const tabNow = () => document.querySelector('[data-vista]')?.dataset.vista || '';

// la pagina che scorre: il riquadro scorrevole più grande
export const mainScroller = () => {
    let best = null;
    for (const el of document.querySelectorAll('#root *')) {
        if (el.clientHeight < window.innerHeight / 2 || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
        if (!best || el.clientHeight * el.clientWidth > best.clientHeight * best.clientWidth) best = el;
    }
    return best;
};

// Le posizioni sono in pixel dal lato più vicino (o dal centro), non in percentuale: testo e pulsanti stanno lì,
// e con lo zoom i riquadri cambiano proporzioni ma quelle distanze no.
const edge = (p, start, size) => {
    const f = (p - start) / size;
    const side = f < 0.34 ? 0 : f > 0.66 ? 1 : 0.5;
    return [side, Math.round(p - start - side * size)];
};
const onCard = (card, x, y) => {
    const sel = CARDS.find((c) => card.matches(c));
    const r = card.getBoundingClientRect();
    const [sx, dx] = edge(x, r.left, r.width);
    const [sy, dy] = edge(y, r.top, r.height);
    return { sel, t: labelOf(card), i: [...document.querySelectorAll(sel)].indexOf(card), sx, dx, sy, dy };
};
const gap = (el, x, y) => {
    const r = el.getBoundingClientRect();
    return r.width ? Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)) : Infinity;
};

export const anchorAt = (x, y) => {
    const hit = under(x, y);
    const card = hit?.closest(CARDS.join(','));
    if (card) return onCard(card, x, y);
    // sullo sfondo: il contenuto è una colonna al centro, quindi conta il riquadro stabile più vicino, non lo schermo
    const near = [...document.querySelectorAll(CARDS.join(','))]
        .filter((el) => !el.matches(NOT_NEAR))
        .map((el) => [gap(el, x, y), el])
        .filter(([d]) => d < 220)
        .sort((a, b) => a[0] - b[0])[0];
    if (near) return { ...onCard(near[1], x, y), fuori: true, v: tabNow() };
    // nessun riquadro vicino: distanza dal centro della pagina
    const scroller = mainScroller();
    const page = scroller?.contains(hit) ? scroller : document.getElementById('root');
    const r = page.getBoundingClientRect();
    return { v: tabNow(), root: page !== scroller, sx: 0.5, dx: Math.round(x - r.left - r.width / 2), sy: 0, dy: Math.round(y - r.top + page.scrollTop) };
};

// ritrova l'elemento: per nome (così segue la riga di quel paziente anche se l'elenco si riordina)
export const findAnchor = (a) => {
    if ((a.fuori || !a.sel) && a.v !== tabNow()) return null; // quelli sullo sfondo restano nella loro scheda
    if (!a.sel) return (!a.root && mainScroller()) || document.getElementById('root');
    const all = [...document.querySelectorAll(a.sel)];
    let same = all.filter((el) => labelOf(el) === a.t);
    if (!same.length) same = all.filter((el) => labelOf(el).slice(0, 12) === a.t.slice(0, 12)); // è cambiata solo la coda (data, numero)
    return same.includes(all[a.i]) ? all[a.i] : same[0] || null;
};

export const pointOn = (el, a) => {
    const r = el.getBoundingClientRect();
    const x = r.left + a.sx * r.width + a.dx;
    const y = r.top + a.sy * r.height + a.dy - (a.sel ? 0 : el.scrollTop);
    // con molto zoom i margini non ci stanno più: resta comunque dentro lo schermo
    return { x: Math.min(Math.max(x, 24), window.innerWidth - 24), y };
};

export const coveredAt = (el, x, y) => {
    // uscito dal riquadro che scorre (es. la riga di una visita scorsa via): via anche lui
    for (let p = el; p && p !== document.body; p = p.parentElement) {
        if (!/auto|scroll/.test(getComputedStyle(p).overflowY)) continue;
        const r = p.getBoundingClientRect();
        if (x < r.left - 30 || x > r.right + 30 || y < r.top - 12 || y > r.bottom + 12) return true;
    }
    const hit = under(x, y);
    if (!hit) return true; // fuori dallo schermo
    const bar = hit.closest(BARS);
    return !!bar && !bar.contains(el) && !el.contains(bar);
};
