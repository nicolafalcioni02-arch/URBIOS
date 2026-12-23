// Hacker mode, domande sullo studio — come è fatta una risposta: si fa qui, si fa là (con il tasto per andarci),
// oppure URBIOS non ce l'ha. Puro.
import { elenco, giornoBreve, it, nomePaziente, ok, r, sotto, tabella, ultimaVisita } from '../domande/comune';
import { startOf } from '../../components/agenda/agendaLogic';
import { allInvoices, computeTotals, euro, label } from '../../invoices/invoiceLogic';
import { DOCS, docOf, fmtDate } from '../../components/patient/info/documentsLogic';

export { elenco, giornoBreve, it, nomePaziente, ok, r, sotto, tabella, ultimaVisita, startOf, allInvoices, computeTotals, euro, label, DOCS, docOf, fmtDate };

// risposta: la frase, poi le righe in piccolo, poi i tasti (comandi che si eseguono toccandoli)
export const di = (frase, note = [], vai = []) => ({ righe: [r(frase), ...note.map(sotto), ...(vai.length ? [{ t: '', tono: 'muted', prova: vai }] : [])] });
export const con = (righe, note = [], vai = []) => ({ righe: [...righe, ...note.map(sotto), ...(vai.length ? [{ t: '', tono: 'muted', prova: vai }] : [])] });
export const non = (cosa, note = [], vai = []) => di(`URBIOS non ${cosa}.`, note, vai);
// ciò che si fa dalla cartella del paziente, in un altro aspetto
export const cartella = (cosa, note = [], vai = []) => di(`${cosa}: dalla cartella del paziente, negli altri aspetti.`, note, [...vai, 'impostazioni aspetto']);

export const pazienti = (c) => c.db.pazienti || [];
export const agenda = (c) => c.db.agenda || [];
export const persona = (c) => c.chi[0] || c.p || null;
export const nomeDi = (c, id) => { const p = pazienti(c).find((x) => x.id === id); return p ? nomePaziente(p) : ''; };
export const diChi = (frase, comando) => di(`${frase}: di chi?`, [`Apri prima un paziente, oppure scrivi ${comando} <nome>`], ['pazienti']);

// un elenco di pazienti con il suo titolo, o la frase che dice che non ce ne sono
export const chi = (lista, titolo, nessuno, colonna, valore) => (lista.length ? elenco(lista, `${titolo}: ${lista.length}`, colonna, valore) : di(nessuno));

export const appuntamenti = (c, filtro = () => true) => agenda(c).filter(filtro).sort((a, b) => startOf(a) - startOf(b));
export const quando = (a) => `${giornoBreve(a.start)} ${a.start.slice(11, 16)}`;
export const chiDi = (c, a) => nomeDi(c, a.pid) || a.titolo || '—';

export const fatture = (c) => allInvoices(c.db).filter((x) => x.inv.stato !== 'annullata');
export const tabellaFatture = (l) => tabella([['numero', 'data', 'paziente', 'totale', 'stato'], ...l.map((x) => [label(x.inv), giornoBreve(x.inv.data), nomePaziente(x.patient), euro(computeTotals(x.inv).totale), x.inv.stato === 'pagata' ? 'pagata' : 'da incassare'])]);

export const statoDoc = (p, d) => {
    const s = docOf(p, d.id);
    return s.stato === 'firmato' ? `firmato${s.dataFirma ? ` il ${fmtDate(s.dataFirma)}` : ''}` : s.stato === 'consegnato' ? `consegnato${s.dataConsegna ? ` il ${fmtDate(s.dataConsegna)}` : ''}, da firmare` : 'da consegnare';
};
export const daFirmare = (c, quali = DOCS) => pazienti(c).filter((p) => quali.some((d) => docOf(p, d.id).stato !== 'firmato'));
