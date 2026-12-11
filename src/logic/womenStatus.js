// Situazione ormonale della paziente, ricavata dai campi f_ della scheda. La usano anamnesi, esami, dieta e intervista AI.
import { SCHEDE, GRADI, grado, sintomiExtra } from './womenClinical.js';

export const SITUAZIONI = [
    { id: 'ciclo', label: 'Ciclo presente' },
    { id: 'perimenopausa', label: 'Perimenopausa' },
    { id: 'menopausa', label: 'Menopausa' },
    { id: 'amenorrea', label: 'Amenorrea' },
    { id: 'gravidanza', label: 'Gravidanza' },
    { id: 'allattamento', label: 'Allattamento' },
];
export const REGOLARITA = ['Regolare', 'Irregolare', 'Oligomenorrea'];

const allatta = (p) => String(p?.f_allattamento || '').startsWith('Sì');

export const situazione = (p) => {
    if (p?.f_gravidanza_attuale === 'Sì') return 'gravidanza';
    if (allatta(p)) return 'allattamento';
    const stato = p?.f_stato_ciclo || '';
    if (stato === 'Presente' || REGOLARITA.includes(stato)) return 'ciclo';
    return { Perimenopausa: 'perimenopausa', Menopausa: 'menopausa', Amenorrea: 'amenorrea' }[stato] || '';
};

// Campi da scrivere quando si sceglie una situazione: si tocca solo ciò che la contraddice, il resto resta in scheda.
export const campiPer = (p, id) => {
    if (id === 'gravidanza') return { f_gravidanza_attuale: 'Sì' };
    const out = {};
    if (p?.f_gravidanza_attuale === 'Sì') out.f_gravidanza_attuale = '';
    if (id === 'allattamento') return allatta(p) ? out : { ...out, f_allattamento: 'Sì' };
    if (allatta(p)) out.f_allattamento = '';
    if (situazione({ f_stato_ciclo: p?.f_stato_ciclo }) !== id) out.f_stato_ciclo = { ciclo: 'Presente', perimenopausa: 'Perimenopausa', menopausa: 'Menopausa', amenorrea: 'Amenorrea' }[id];
    return out;
};

// Riferimenti nutrizionali: true/false se la scheda lo dice, undefined = si decide dall'età.
export const inMenopausa = (p) => {
    const s = situazione(p);
    if (s === 'menopausa') return true;
    return ['ciclo', 'perimenopausa', 'gravidanza', 'allattamento'].includes(s) ? false : undefined;
};

// ---- Storico: una fotografia in ogni visita (visita.dettagli.sf_*), così si vede cosa cambia e la Ricerca la legge.
// Si fotografano solo i campi della situazione attuale. Niente date esatte; i testi liberi hanno "note" nel nome
// (FREE_TEXT_KEY_RE li esclude dal dataset anonimo).
const TESTI = { f_sintomi: 'sf_note_sintomi', f_amenorrea_note: 'sf_note_amenorrea', f_note: 'sf_note_altro' };

export const labelSituazione = (id) => SITUAZIONI.find((x) => x.id === id)?.label || '';

export const fotografia = (p) => {
    const s = situazione(p);
    if (String(p?.sesso || '').toUpperCase() !== 'F' || !s) return {};
    const out = { sf_situazione: labelSituazione(s) };
    if (s === 'ciclo' && REGOLARITA.includes(p.f_stato_ciclo)) out.sf_regolarita = p.f_stato_ciclo;
    SCHEDE[s].campi.forEach(({ name, type }) => type !== 'date' && name !== 'f_gravidanza_attuale' && p[name] && (out[`s${name}`] = p[name]));
    [...new Set([...SCHEDE[s].sintomi, ...sintomiExtra(p)])].forEach((nome) => grado(p, nome) !== undefined && (out[`sf_sintomo_${nome}`] = GRADI[grado(p, nome)]));
    // dati aggiunti dal professionista: i numeri si analizzano, i testi restano esclusi dalla Ricerca
    (p.f_extra || []).forEach(({ nome, valore }) => String(valore || '').trim() && (out[`${/^-?\d+([.,]\d+)?$/.test(valore.trim()) ? 'sf_x_' : 'sf_note_x_'}${nome}`] = valore));
    Object.entries(TESTI).forEach(([k, sk]) => p[k] && (s === 'amenorrea' || k !== 'f_amenorrea_note') && (out[sk] = p[k]));
    return out;
};

// Recupero a mano di una visita passata: resta marcata come ricostruita. label vuota = si toglie il dato.
export const ricostruisci = (dettagli, label) => {
    const out = Object.fromEntries(Object.entries(dettagli || {}).filter(([k]) => !k.startsWith('sf_')));
    return label ? { ...out, sf_situazione: label, sf_ricostruito: 'Sì' } : out;
};
