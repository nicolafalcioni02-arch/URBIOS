// Hacker mode — "stampa la dieta di Pino": apre il Centro stampa sul documento chiesto. Non invia niente.
import { pianiDieta } from '../../rotta/logic/dieta';
import { schedeDi } from '../../rotta/logic/scheda';
import { allInvoices } from '../../invoices/invoiceLogic';
import { corpi, no, nomePaziente, ok, sotto } from './comune';
import { nomeIgnoto, nonInArchivio } from './nomi';
import { elencoPazienti } from '../anagrafica';

const visite = (p) => corpi(p).length > 0;
// [parole, documento del Centro stampa, come si chiama, c’è qualcosa da stampare?]
const DOCUMENTI = [
    [/\bdieta\b/, 'dieta', 'piano alimentare', (p) => pianiDieta(p).some((x) => !x.bozza)],
    [/\bscheda\b/, 'training', 'scheda di allenamento', (p) => schedeDi(p).some((x) => !x.bozza && !x.vuota)],
    [/\bfattura\b/, 'fattura', 'fattura', (p, db) => allInvoices(db).some((x) => x.patient.id === p.id)],
    [/\b(lettera|incarico|privacy|consenso)\b/, 'lettera', 'incarico e privacy', () => true],
    [/\bgrafic\w*/, 'grafici', 'grafici corporei', visite],
    [/\b(andamento|storico)\b/, 'andamento', 'andamento delle visite', visite],
    [/\b(visita|report|referto|misure)\b/, 'visita', 'report della visita', visite],
];

export const STAMPA = {
    id: 'stampa',
    se: (c) => /\b(stamp\w*|pdf)\b/.test(c.t) && !/^(come|in che modo|dove)\b/.test(c.t),
    fai: (c) => {
        if (/\b(agenda|appuntamenti|elenco|lista|pazienti)\b/.test(c.t)) return { righe: [sotto('Da qui si stampano i documenti di un paziente: stampa la dieta di <nome>')] };
        const ignoto = !c.chi.length && nomeIgnoto(c);
        if (ignoto) return { righe: nonInArchivio(ignoto), attesa: true };
        const aperto = c.chi.find((x) => x.id === c.p?.id);
        if (c.chi.length > 1 && !aperto) return { righe: [no('Più di uno con questo nome: apri quello giusto e richiedi la stampa'), ...elencoPazienti(c.chi.slice(0, 9), c.db)], scelte: c.chi.slice(0, 9).map((x) => x.id) };
        const p = aperto || c.chi[0] || c.p;
        if (!p) return { righe: [no('Di chi? Scrivi il nome')], attesa: true };
        const doc = DOCUMENTI.find(([re]) => re.test(c.t));
        if (doc && !doc[3](p, c.db)) return { righe: [sotto(`${nomePaziente(p)}: nessun documento «${doc[2]}» da stampare`)], pid: p.id };
        const cosa = doc ? doc[2] : 'documenti';
        return { righe: [ok(`Apro la stampa: ${cosa} di ${nomePaziente(p)}`)], azione: 'stampa', stampa: { pid: p.id, items: doc ? [doc[1]] : null }, dice: `apre la stampa: ${cosa} di ${nomePaziente(p)}`, pid: p.id };
    },
};
