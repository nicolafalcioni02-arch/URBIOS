// Hacker mode — misure, progressi e check-in.
import { num } from '../../rotta/logic/base';
import { corpi } from '../../rotta/logic/visita';
import { measureLabel } from '../../components/patient/measureLabels';
import { di, non, con, cartella, persona, diChi, giornoBreve, nomePaziente, tabella, r, it } from './comune';

const inVisite = (c, cosa) => { const p = persona(c); return p ? { p, v: corpi(p) } : { manca: diChi(cosa, 'misure') }; };
const BASE = ['peso', 'altezza', 'vita', 'fianchi'];

// le ultime due visite, voce per voce: solo i numeri e la differenza
const confronto = (c) => {
    const { p, v, manca } = inVisite(c, 'Il confronto');
    if (manca) return manca;
    if (v.length < 2) return di(`${nomePaziente(p)}: serve una seconda visita per confrontare.`);
    const [a, b] = v.slice(-2);
    const chiavi = [...new Set([...Object.keys(a.v?.dettagli || {}), ...Object.keys(b.v?.dettagli || {}), 'peso'])];
    const val = (x, k) => num(x.v?.dettagli?.[k] ?? x.v?.[k] ?? x[k]);
    const righe = chiavi.map((k) => [k, val(a, k), val(b, k)]).filter(([, x, y]) => x !== null && y !== null);
    if (!righe.length) return di(`${nomePaziente(p)}: le due ultime visite non hanno misure in comune.`);
    return con([r(`${nomePaziente(p)} · ultime due visite`), ...tabella([['misura', giornoBreve(a.t), giornoBreve(b.t), 'differenza'], ...righe.slice(0, 30).map(([k, x, y]) => [measureLabel(k), it(x, 1), it(y, 1), `${y > x ? '+' : ''}${it(y - x, 1)}`])])], ['Per altre date: misure elenca tutte le visite']);
};
const mancanti = (c) => {
    const { p, v, manca } = inVisite(c, 'Le misure mancanti');
    if (manca) return manca;
    const u = v.slice(-1)[0];
    const no = BASE.filter((k) => num(u?.v?.dettagli?.[k] ?? u?.[k]) === null);
    return di(!u ? `${nomePaziente(p)}: nessuna visita.` : no.length ? `${nomePaziente(p)}, ultima visita: non scritti ${no.join(', ')}.` : `${nomePaziente(p)}, ultima visita: peso, altezza, vita e fianchi ci sono.`, [], p ? [`misure ${nomePaziente(p)}`] : []);
};
const senzaNote = (c) => {
    const { p, manca } = inVisite(c, 'Le visite senza note');
    if (manca) return manca;
    const l = (p.visite || []).filter((x) => !String(x.note || '').trim());
    return l.length ? con([r(`${nomePaziente(p)} · visite senza note: ${l.length} su ${p.visite.length}`), ...tabella([['data'], ...l.slice(-20).map((x) => [giornoBreve(x.data)])])]) : di(`${nomePaziente(p)}: ogni visita ha una nota.`);
};
const libbre = (c) => {
    const kg = num(c.testo.match(/(\d+([.,]\d+)?)\s*(kg|chili)/i)?.[1]);
    return di(kg !== null ? `${it(kg, 1)} kg = ${it(kg * 2.20462, 1)} lb` : '1 kg = 2,20462 lb. Scrivi per esempio: 80 kg in libbre', ['libbre = kg × 2,20462']);
};
const grafici = (c) => { const p = persona(c); return di('I grafici delle misure si salvano dalla stampa; a schermo stanno nell’analisi di una visita, nello Storico.', p ? [] : ['stampa i grafici di <nome>'], p ? [`stampa i grafici di ${nomePaziente(p)}`] : []); };
const senzaCheckin = () => non('ha un modulo di check-in', ['C’è il diario alimentare (stampato o importato) e lo storico delle visite']);

export const MISURAZIONI = [
    [/\binserisco le misure\b/, () => di('Si scrivono da qui: apri <nome>, poi peso 81,2 vita 88 plica addome 18.', ['oppure misura, e le chiedo una alla volta'], ['misura'])],
    [/\bmisure mancanti\b/, mancanti],
    [/\bfiltra\w*\b.*\bmisure\b.*\bdata\b/, (c) => di('misure mostra le visite una per colonna, con le date.', ['Per una data: quanto pesava <nome> a marzo?'], persona(c) ? [`misure ${nomePaziente(persona(c))}`] : [])],
    [/\b(confrontare due misurazioni|differenza tra due date|confrontare due check ?in)\b/, confronto],
    [/\besporta\w*\b.*\bmisure\b/, () => di('Da qui: esporta visite (tutte le misure, in CSV).', [], ['comandi schermo'])],
    [/\bmisurazioni senza note\b|\bmisure senza note\b|\bvisite senza note\b/, senzaNote],
    [/\bfoto\b.*\b(progresso|per data|affiancat\w*)\b|\bfoto progresso\b|\bfoto affiancate\b/, () => non('raccoglie foto di progresso', ['Le foto si mettono solo agli esercizi'])],
    [/\bregistrare un check ?in\b|\bcheck ?in\b.*\b(scadenza|compilati|allegati|pdf)\b|\bfiltra\w* i check ?in\b|\bfiltra\w*\b.*\bcheck ?in\b|\btemplate di check ?in\b|\bcampo numerico\b|\btemplate sono in uso\b|\bdomande di un template\b/, senzaCheckin],
    [/\bstorico dei check ?in\b/, (c) => { const p = persona(c); return con([r('URBIOS non ha check-in: lo storico è quello delle visite.')], [], p ? [`visite ${nomePaziente(p)}`, `misure ${nomePaziente(p)}`] : []); }],
    [/\ballegati\b/, () => non('raccoglie allegati dei pazienti', ['I dati di un paziente si esportano da Importa ed esporta'], ['impostazioni dati'])],
    [/\bregistrare una misurazione in (kg|cm)\b/, () => di('Si scrive da qui: peso 81,2 oppure vita 88, con il paziente aperto.', ['Il peso è in kg, le circonferenze in cm, le pliche in mm'], ['misura'])],
    [/\bunita di misura\b/, () => cartella('Peso in kg, lunghezze in cm, pliche in mm, pressione in mmHg. Le misure si leggono')],
    [/\blibbre\b/, libbre],
    [/\bgrafico in png\b|\besporta\w* il grafico\b/, () => non('esporta i grafici in PNG', ['Si salvano in PDF dalla stampa dei grafici'])],
    [/\bgrafico delle misure\b|\bgenera\w* un grafico\b/, grafici],
];
