// Rotta — misure del corpo: campi (gli stessi delle visite), metodi per la massa grassa, indici, riferimenti come tacche con fonte.
import { estimateFromSkinfolds } from '../../views/analisi/logic/composition';
import { etaAl, num, sessoDi } from './base';

// min/max = intervallo di BATTITURA (oltre: probabile errore di tasto o di unità), non un giudizio sul valore
export const CAMPI = [
    { k: 'peso', nome: 'Peso', u: 'kg', gruppo: 'base', min: 2, max: 350 },
    { k: 'altezza', nome: 'Altezza', u: 'cm', gruppo: 'base', min: 40, max: 230 },
    { k: 'cm_vita_min', nome: 'Vita', u: 'cm', gruppo: 'circ', min: 30, max: 250 },
    { k: 'cm_fianchi_max', nome: 'Fianchi', u: 'cm', gruppo: 'circ', min: 30, max: 250 },
    { k: 'cm_collo', nome: 'Collo', u: 'cm', gruppo: 'circ', min: 15, max: 80 },
    { k: 'cm_torace', nome: 'Torace', u: 'cm', gruppo: 'circ', min: 30, max: 220 },
    { k: 'circ_braccio', nome: 'Braccio', u: 'cm', gruppo: 'circ', min: 8, max: 80, lati: true },
    { k: 'circ_avambr', nome: 'Avambraccio', u: 'cm', gruppo: 'circ', min: 8, max: 60, lati: true },
    { k: 'circ_coscia', nome: 'Coscia', u: 'cm', gruppo: 'circ', min: 15, max: 120, lati: true },
    { k: 'circ_polpaccio', nome: 'Polpaccio', u: 'cm', gruppo: 'circ', min: 10, max: 80, lati: true },
    ...[['pettorale', 'Pettorale'], ['ascellare', 'Ascellare media'], ['tricipite', 'Tricipite'], ['bicipite', 'Bicipite'], ['sottoscap', 'Sottoscapolare'], ['addome', 'Addome'], ['sovrailiaca', 'Sovrailiaca'], ['coscia', 'Coscia'], ['polpaccio', 'Polpaccio']]
        .map(([k, nome]) => ({ k: `pl_${k}`, nome, u: 'mm', gruppo: 'pliche', min: 1, max: 120 })),
];
export const campo = (k) => CAMPI.find((c) => c.k === k);

// "dx/sx" se ci sono, altrimenti il valore unico
export const misura = (d, k) => {
    const lati = [num(d?.[`${k}_sx`]), num(d?.[`${k}_dx`])].filter((x) => x > 0);
    if (lati.length) return lati.reduce((a, b) => a + b, 0) / lati.length;
    const v = num(d?.[k]);
    return v > 0 ? v : null;
};

const JP7 = ['pl_pettorale', 'pl_ascellare', 'pl_tricipite', 'pl_sottoscap', 'pl_addome', 'pl_sovrailiaca', 'pl_coscia'];
export const METODI = {
    jp7: { nome: 'Jackson–Pollock, 7 pliche', fonte: 'Jackson e Pollock 1978 (uomo); Jackson, Pollock e Ward 1980 (donna); conversione di Siri 1961', siti: () => JP7 },
    jp3: { nome: 'Jackson–Pollock, 3 pliche', fonte: 'Jackson e Pollock 1978 (uomo); Jackson, Pollock e Ward 1980 (donna); conversione di Siri 1961', siti: (s) => (s === 'F' ? ['pl_tricipite', 'pl_sovrailiaca', 'pl_coscia'] : ['pl_pettorale', 'pl_addome', 'pl_coscia']) },
    dw4: { nome: 'Durnin–Womersley, 4 pliche', fonte: 'Durnin e Womersley 1974; conversione di Siri 1961', siti: () => ['pl_bicipite', 'pl_tricipite', 'pl_sottoscap', 'pl_sovrailiaca'] },
};
// massa grassa % con UN metodo: alla funzione dell'app si passano solo i siti di quel metodo. Senza età non si calcola.
export const daPliche = (metodo, d, sesso, eta) => {
    const siti = METODI[metodo].siti(sesso);
    if (!(eta > 0) || siti.some((k) => !(num(d?.[k]) > 0))) return null;
    const r = estimateFromSkinfolds(Object.fromEntries(siti.map((k) => [k, d[k]])), sesso, eta);
    return r && r.fm > 0 && r.fm < 75 ? { fm: r.fm, densita: 495 / (r.fm + 450), metodo, nome: METODI[metodo].nome } : null;
};
export const siti = (metodo, sesso) => METODI[metodo].siti(sesso);

// Tutte le percentuali di massa grassa disponibili per una visita, ciascuna con il suo metodo: prima quelle salvate, poi quelle calcolabili.
export const masseGrasse = (visita, p) => {
    const d = visita?.dettagli || {};
    const out = [];
    [d.risultati_metodo_A, d.risultati_metodo_B].forEach((r) => {
        const fm = num(r?.fm_percent);
        if (fm > 0 && fm < 75) out.push({ fm, nome: [r.formula_densita, r.formula_conv].filter((x) => x && x !== 'N/A').join(', ') || 'metodo non indicato', salvata: true });
    });
    if (!out.some((x) => !/BIA/i.test(x.nome)))
        ['jp7', 'jp3', 'dw4'].forEach((m) => {
            const r = daPliche(m, d, sessoDi(p), etaAl(p, visita?.data));
            if (r) out.push({ fm: r.fm, nome: r.nome });
        });
    return out;
};

export const indici = ({ peso, altezza, fm, vita, fianchi }) => {
    const h = altezza > 0 ? altezza / 100 : null;
    const fmkg = peso > 0 && fm > 0 ? (peso * fm) / 100 : null;
    const ffm = fmkg !== null ? peso - fmkg : null;
    return {
        fmkg, ffm,
        imc: peso > 0 && h ? peso / h ** 2 : null,
        ffmi: ffm && h ? ffm / h ** 2 : null,
        fmi: fmkg && h ? fmkg / h ** 2 : null,
        whr: vita > 0 && fianchi > 0 ? vita / fianchi : null,
        whtr: vita > 0 && altezza > 0 ? vita / altezza : null,
    };
};

// Riferimenti pubblicati: solo posizione e fonte. Nessuna parola su cosa vogliano dire per il paziente.
export const tacche = (id, sesso) => ({
    imc: { v: [18.5, 25, 30], fonte: 'OMS, 2000 (adulti)' },
    whtr: { v: [0.5, 0.6], fonte: 'NICE, 2022 (adulti)' },
    whr: { v: [sesso === 'F' ? 0.85 : 0.9], fonte: 'OMS, 2008 (adulti)' },
    vita: { v: sesso === 'F' ? [80, 88] : [94, 102], fonte: 'OMS, 2008 (adulti)' },
}[id] || null);

// Controlli sulla battitura. Solo fatti: fuori intervallo, oppure molto lontano dalla misura precedente.
export const controlla = (d, prima = {}) =>
    CAMPI.flatMap((c) => (c.lati ? [c.k, `${c.k}_sx`, `${c.k}_dx`] : [c.k]).map((k) => ({ ...c, chiave: k })))
        .map((c) => {
            const testo = String(d?.[c.chiave] ?? '').trim();
            if (!testo) return null;
            const v = num(testo);
            if (v === null || /[^\d.,\s]/.test(testo)) return { k: c.chiave, testo: `${c.nome}: «${testo}» non è un numero` };
            if (v < c.min || v > c.max) return { k: c.chiave, testo: `${c.nome} ${testo} ${c.u}: fuori dall’intervallo di battitura ${c.min}–${c.max}` };
            const x = num(prima?.[c.chiave]);
            if (x > 0 && Math.abs(v - x) / x > (c.gruppo === 'pliche' ? 0.8 : c.k === 'altezza' ? 0.03 : 0.25)) return { k: c.chiave, testo: `${c.nome} ${testo.replace(".", ",")} ${c.u}: la misura precedente era ${String(x).replace('.', ',')}` };
            return null;
        })
        .filter(Boolean);
