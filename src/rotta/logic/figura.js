// Rotta — la figura: una persona disegnata con le sue misure. Un tratto orizzontale per ogni circonferenza, alla sua altezza e in scala.
// Le linee sottili raccordano un tratto all'altro: dove una misura manca seguono una sagoma neutra uguale per tutti.
// Unità: frazioni della statura (0 = sommità del capo, 1 = suolo), x = 0 sull'asse.
const curva = (punti) => (y) => {
    if (y <= punti[0][0]) return punti[0][1];
    for (let i = 1; i < punti.length; i++) if (y <= punti[i][0]) {
        const [a, va] = punti[i - 1], [b, vb] = punti[i], k = (y - a) / (b - a);
        return va + (vb - va) * (k * k * (3 - 2 * k));
    }
    return punti[punti.length - 1][1];
};
const BUSTO = {
    M: curva([[0.125, 0.032], [0.15, 0.033], [0.172, 0.052], [0.186, 0.09], [0.205, 0.1], [0.265, 0.096], [0.385, 0.08], [0.43, 0.084], [0.485, 0.094], [0.53, 0.092]]),
    F: curva([[0.125, 0.027], [0.15, 0.028], [0.172, 0.044], [0.186, 0.08], [0.205, 0.09], [0.265, 0.088], [0.385, 0.07], [0.43, 0.084], [0.485, 0.102], [0.53, 0.098]]),
};
const BRACCIO = curva([[0.18, 0.02], [0.2, 0.027], [0.265, 0.027], [0.335, 0.021], [0.37, 0.022], [0.44, 0.013], [0.465, 0.017], [0.49, 0.015], [0.505, 0.008]]);
const BRACCIO_X = curva([[0.18, 0.108], [0.2, 0.117], [0.265, 0.133], [0.335, 0.147], [0.44, 0.163], [0.5, 0.168]]);
const GAMBA = curva([[0.49, 0.046], [0.53, 0.05], [0.58, 0.047], [0.705, 0.031], [0.765, 0.034], [0.92, 0.017], [0.95, 0.02], [0.985, 0.027]]);
const GAMBA_X = curva([[0.49, 0.05], [0.58, 0.052], [0.705, 0.052], [0.92, 0.05], [0.985, 0.056]]);
const CAPO = (y) => { const k = (y - 0.062) / 0.062; return Math.abs(k) >= 1 ? 0 : 0.043 * Math.sqrt(1 - k * k) * (k > 0 ? 1 - 0.16 * k : 1); };

// dove si prende ogni misura; `largo` porta dalla circonferenza alla larghezza vista di fronte
export const SITI = {
    cm_collo: { y: 0.146, parte: 'busto', largo: 1 },
    cm_torace: { y: 0.265, parte: 'busto', largo: 1.1 },
    circ_braccio: { y: 0.29, parte: 'braccio', largo: 1 },
    cm_vita_min: { y: 0.385, parte: 'busto', largo: 1.1 },
    circ_avambr: { y: 0.37, parte: 'braccio', largo: 1 },
    cm_fianchi_max: { y: 0.485, parte: 'busto', largo: 1.08 },
    circ_coscia: { y: 0.58, parte: 'gamba', largo: 1 },
    circ_polpaccio: { y: 0.765, parte: 'gamba', largo: 1 },
};
const base = (parte, sesso) => (parte === 'busto' ? BUSTO[sesso] : parte === 'braccio' ? BRACCIO : GAMBA);
export const CHIAVI = Object.keys(SITI);

// misure in cm → per ogni sito il rapporto con la sagoma neutra (null se manca)
export const rapporti = (misure, statura, sesso) => CHIAVI.map((k) => {
    const s = SITI[k], c = misure[k];
    return c > 0 && statura > 0 ? Math.min(2.6, Math.max(0.4, (c * s.largo) / (2 * Math.PI * statura) / base(s.parte, sesso)(s.y))) : null;
});
// chi manca prende il valore di chi c'è vicino, attenuato: la sagoma resta continua senza inventare una misura
export const riempi = (r) => {
    const noti = r.filter((x) => x !== null), m = noti.length ? noti.reduce((a, b) => a + b, 0) / noti.length : 1;
    return r.map((x) => x ?? 1 + (m - 1) * 0.7);
};

const largo = (parte, sesso, r) => {
    const l = CHIAVI.map((k, i) => ({ ...SITI[k], r: r[i] })).filter((s) => s.parte === parte), f = base(parte, sesso), g = curva(l.map((s) => [s.y, s.r]));
    return (y) => f(y) * g(y);
};
// → { fili: [[y, x0, x1]…], tratto(k) → [[y, x0, x1]…] }
export const disegna = (r, sesso = 'M', passo = 0.0108) => {
    const busto = largo('busto', sesso, r), braccio = largo('braccio', sesso, r), gamba = largo('gamba', sesso, r);
    const asseB = (y) => Math.max(BRACCIO_X(y), busto(y) + braccio(y) + 0.008), asseG = (y) => Math.max(GAMBA_X(y), gamba(y) + 0.004);
    const fili = [];
    for (let y = passo * 0.4; y < 0.985; y += passo) {
        if (y < 0.124) { const c = CAPO(y); if (c > 0.004) fili.push([y, -c, c]); continue; }
        if (y < 0.215) { const k = Math.max(0, (y - 0.152) / 0.063), spalla = asseB(0.215) + braccio(0.215), b = y < 0.152 ? busto(y) : busto(0.152) + (spalla - busto(0.152)) * Math.sqrt(1 - (1 - k) ** 2.4); fili.push([y, -b, b]); continue; }
        if (y < 0.506) { const b = braccio(y), x = asseB(y); fili.push([y, -x - b, -x + b], [y, x - b, x + b]); }
        if (y < 0.515) { const b = busto(y); fili.push([y, -b, b]); } else { const g = gamba(y), x = asseG(y); fili.push([y, -x - g, -x + g], [y, x - g, x + g]); }
    }
    const tratto = (k) => {
        const s = SITI[k], y = s.y;
        if (s.parte === 'busto') { const b = busto(y); return [[y, -b, b]]; }
        const w = (s.parte === 'braccio' ? braccio : gamba)(y), x = (s.parte === 'braccio' ? asseB : asseG)(y);
        return [[y, -x - w, -x + w], [y, x - w, x + w]];
    };
    return { fili, tratto };
};
export const percorso = (fili, h) => fili.map(([y, a, b]) => `M${(a * h).toFixed(1)} ${(y * h).toFixed(1)}H${(b * h).toFixed(1)}`).join('');
