// Hacker mode, azioni — pezzi condivisi. Un'azione: { re, uso, fa, fai(m, c), p, leggi, libero }.
// p = serve un paziente; leggi = vale anche come domanda (non scrive mai); libero = testo libero, «di <nome>» in coda non si stacca.
// Tutto puro: le scritture tornano in `scrivi`, ciò che tocca il browser in `azione`, e le fa Sessione.jsx.
import { normalize } from '../../ai/foodMatcher';
import { filtraPazienti, nomePaziente, punteggio } from '../../rotta/logic/comando';
import { giornoBreve, it, num } from '../../rotta/logic/base';
import { leggiData, leggiOra, no, ok, r, sotto, tabella } from '../testo';

export { normalize, nomePaziente, giornoBreve, it, num, leggiData, leggiOra, no, ok, r, sotto, tabella };

export const az = (re, uso, fa, fai, altro = {}) => ({ re, uso, fa, fai, ...altro });
// comando con un paziente / che legge soltanto
export const azP = (re, uso, fa, fai, altro = {}) => az(re, uso, fa, fai, { p: true, ...altro });
export const leggo = (re, uso, fa, fai, altro = {}) => az(re, uso, fa, fai, { leggi: true, ...altro });

export const dire = (...righe) => ({ righe: righe.filter(Boolean).map((x) => (typeof x === 'string' ? r(x) : x)) });
export const errore = (testo, aiuto) => ({ righe: [no(testo), ...(aiuto ? [sotto(aiuto)] : [])] });

const ANNULLA = 'annulla  per tornare indietro';
// una scrittura su un paziente: frase di conferma, anteprima, e il necessario per annullare
export const scriviP = (p, dopo, testo, frase, note = []) => (JSON.stringify(p) === JSON.stringify(dopo) ? dire(sotto(`Era già così: ${frase}`)) : {
    righe: [ok(frase), ...note.map(sotto), sotto(ANNULLA)], dice: `${testo} di ${nomePaziente(p)}`,
    scrivi: { lista: 'pazienti', id: p.id, prima: p, dopo, testo: `${testo} di ${nomePaziente(p)}` },
});
export const scriviA = (prima, dopo, testo, frase, note = []) => ({
    righe: [ok(frase), ...note.map(sotto), sotto(ANNULLA)], dice: testo,
    scrivi: { lista: 'agenda', id: (prima || dopo).id, prima, dopo, testo },
});
// ciò che si toglie per davvero si chiede prima
export const conferma = (esito, domanda, nota = 'Si può annullare finché non esci.') => ({ ...esito, conferma: { domanda, nota, si: 'sì, procedi' } });
export const fa = (azione, dice, altro = {}) => ({ righe: [], azione, dice, ...altro });

export const trovaPaziente = (testo, db) => {
    const l = filtraPazienti(testo, db.pazienti || []);
    if (!l.length) return null;
    const q = normalize(testo), punti = (p) => Math.max(punteggio(q, nomePaziente(p)), punteggio(q, `${p.cognome} ${p.nome}`));
    const primi = l.filter((p) => punti(p) === punti(l[0]));
    return primi.length === 1 ? primi[0] : null;
};

// «3/9», «3 settembre», «ieri», «domani», «lunedì» → AAAA-MM-GG. passato: senza anno vale l'ultima volta che è capitato
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const data = (testo, { passato = false, oggi = new Date() } = {}) => {
    const t = normalize(testo).replace(/^(il|l |di|del|al) /, '');
    const chiave = (d) => d.toLocaleDateString('en-CA');
    if (t === 'ieri') return chiave(new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() - 1));
    const scritta = String(testo).trim().replace(/^(il|l'|di|del|al) ?/i, '');
    const parole = t.match(/^(\d{1,2}|primo) ([a-z]{3,})(?: (\d{4}))?$/);
    const mese = parole ? MESI.findIndex((m) => m.startsWith(parole[2])) : -1;
    const num3 = mese >= 0 ? `${parole[1] === 'primo' ? 1 : parole[1]}/${mese + 1}${parole[3] ? `/${parole[3]}` : ''}` : scritta;
    const d = leggiData(num3, oggi);
    if (!d || !passato || /\d{4}|[/.-]\d{2}$/.test(num3.replace(/^\d{1,2}[/.-]\d{1,2}/, '')) || d <= chiave(oggi)) return d;
    return `${+d.slice(0, 4) - 1}${d.slice(4)}`;
};
export const giornoEsteso = (iso) => new Date(`${iso}T12:00`).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
