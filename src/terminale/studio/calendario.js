// Hacker mode — agenda e appuntamenti, oltre a ciò che rispondono già le domande sull'agenda.
import { endOf, tipoOf } from '../../components/agenda/agendaLogic';
import { di, non, con, appuntamenti, chiDi, quando, pazienti, startOf, tabella, r, sotto, it, giornoBreve } from './comune';

const NELLAGENDA = ['vai agenda'];
const domani = () => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toDateString(); };

// quanti si sono presentati e quanti no, fra gli appuntamenti già passati del periodo
const noShow = (c) => {
    const l = appuntamenti(c, (a) => a.stato !== 'annullato' && startOf(a) < new Date() && (!c.per || (startOf(a) >= c.per.da && startOf(a) < c.per.a)));
    const assenti = l.filter((a) => a.stato === 'assente').length;
    const periodo = c.per ? c.per.detto : 'in tutto l’archivio';
    return l.length ? di(`Non presentati ${periodo}: ${assenti} su ${l.length} (${it((assenti / l.length) * 100, 1)}%).`, ['non presentati ÷ appuntamenti passati non annullati × 100'], NELLAGENDA) : di(`Nessun appuntamento passato ${periodo}.`);
};
const sovrapposti = (c) => {
    const l = appuntamenti(c, (a) => a.stato !== 'annullato' && endOf(a) > new Date());
    const coppie = l.flatMap((a, i) => l.slice(i + 1).filter((b) => startOf(b) < endOf(a)).map((b) => [quando(a), chiDi(c, a), quando(b), chiDi(c, b)]));
    return coppie.length ? con([r(`Appuntamenti che si sovrappongono: ${coppie.length}`), ...tabella([['primo', 'chi', 'secondo', 'chi'], ...coppie.slice(0, 15)])], [], NELLAGENDA) : di('Da adesso in avanti non ci sono appuntamenti sovrapposti.');
};
const raggruppati = (c, titolo, chiave) => {
    const l = appuntamenti(c, (a) => a.stato !== 'annullato' && startOf(a) > new Date());
    if (!l.length) return di('Nessun appuntamento in programma.', [], NELLAGENDA);
    const ordinati = [...l].sort((a, b) => chiave(a).localeCompare(chiave(b), 'it') || startOf(a) - startOf(b));
    return con([r(`In programma, per ${titolo}`), ...tabella([[titolo, 'quando', 'chi'], ...ordinati.slice(0, 30).map((a) => [chiave(a), quando(a), chiDi(c, a)])])], [], NELLAGENDA);
};
const daAvvisare = (c) => {
    const l = appuntamenti(c, (a) => a.stato !== 'annullato' && startOf(a).toDateString() === domani() && a.pid);
    const contatti = l.map((a) => { const p = pazienti(c).find((x) => x.id === a.pid) || {}; return [a.start.slice(11, 16), chiDi(c, a), p.cellulare || '—', p.email || '—']; });
    return con([r('URBIOS non invia promemoria, né email né SMS.'), ...(l.length ? [sotto('Gli appuntamenti di domani, con i contatti:'), ...tabella([['ora', 'paziente', 'telefono', 'email'], ...contatti])] : [sotto('Domani non ci sono appuntamenti.')])]);
};

export const CALENDARIO = [
    [/\bappuntament\w*\b.*\bsede\b/, (c) => raggruppati(c, 'sede', (a) => a.luogo || 'senza sede')],
    [/\b(filtra\w*)\b.*\bprofessionista\b/, () => non('ha più professionisti in agenda', ['È l’agenda di una persona sola'], ['agenda'])],
    [/\bfiltra\w*\b.*\btipo di appuntamento\b|\bper tipo di appuntamento\b/, (c) => raggruppati(c, 'tipo', (a) => tipoOf(a.tipo).label)],
    [/\bappuntament\w*\b.*\bricorrente\b|\boccorrenza\b/, () => non('ha appuntamenti ricorrenti', ['Si fissano uno alla volta: prenota martedì 15:30'], ['prenota'])],
    [/\b(cre[ao]\w*|fiss\w*)\b.*\bappuntamento\b/, () => di('Un appuntamento si fissa da qui: apri <nome>, poi prenota domani 15:30 controllo.', ['Anche dall’agenda'], ['prenota', 'vai agenda'])],
    [/\bspost\w*\b.*\bappuntament/, () => di('Si sposta da qui: apri <nome>, poi sposta appuntamento a venerdì alle 10.', ['Appena spostato: annulla'], ['comandi agenda', 'vai agenda'])],
    [/\bmotivo\b.*\bannull/, () => di('Il motivo si scrive nelle note dell’appuntamento, in agenda.', ['Lì si mette anche lo stato «Annullato»'], NELLAGENDA)],
    [/\bannulla\w*\b.*\b(un )?appuntamento\b$/, () => di('Si disdice da qui: apri <nome>, poi disdici appuntamento.', ['Resta in agenda come «Annullato»'], ['comandi agenda', 'vai agenda'])],
    [/\bpromemoria\b.*\bnon inviat/, () => non('invia promemoria, quindi non ce ne sono in sospeso')],
    [/\bpromemoria\b/, daAvvisare],
    [/\blista d attesa\b/, () => non('ha una lista d’attesa', ['Si può scrivere come nota sul paziente, o vedere gli spazi liberi'], ['slot liberi domani'])],
    [/\b(conflitti|doppi appuntamenti|sovrappost\w*|doppioni)\b/, sovrapposti],
    [/\b(blocc\w*)\b.*\b(fascia|orario|oraria)\b/, () => di('Una fascia si occupa da qui: blocca domani 13-14 pausa.', [], ['comandi agenda'])],
    [/\bferie\b.*\bteam\b|\bteam\b.*\bferie\b/, () => non('ha un team', ['Le tue ferie si segnano in agenda come appuntamenti senza paziente'], NELLAGENDA)],
    [/\bferie\b/, () => di('Le ferie si segnano da qui: ferie dal 1/8 al 15/8.', [], ['comandi agenda'])],
    [/\bappuntament\w*\b.*\bcon note\b/, (c) => { const l = appuntamenti(c, (a) => a.note); return l.length ? con([r(`Appuntamenti con note: ${l.length}`), ...tabella([['quando', 'chi', 'nota'], ...l.slice(-20).map((a) => [quando(a), chiDi(c, a), a.note])])]) : di('Nessun appuntamento ha una nota.'); }],
    [/\bnota\b.*\bappuntamento\b/, () => di('La nota si scrive da qui: nota appuntamento: porta gli esami.', [], ['comandi agenda'])],
    [/\balleg\w*\b.*\bappuntamento\b/, () => non('allega documenti agli appuntamenti', ['Sull’appuntamento c’è il campo note'], NELLAGENDA)],
    [/\btasso\b.*\bno show\b|\bno show\b.*\b(periodo|tasso|percentuale)\b|\breport no show\b/, noShow],
    [/\b(segn\w*|registr\w*)\b.*\b(seduta|appuntamento)\b.*\b(completat\w*|annullat\w*|no show)\b|\bsegn\w*\b.*\bno show\b/, () => di('Da qui: apri <nome>, poi segna presente, segna assente o disdici appuntamento.', [], ['comandi agenda'])],
    [/\bical\b|\bics\b|\besporta\w*\b.*\bagenda\b/, () => di('Da qui: esporta agenda (un file .ics).', ['Si importa in Apple Calendar, Google Calendar, Outlook'], ['comandi schermo'])],
    [/\b(google calendar|sincronizz\w* l agenda)\b/, () => non('si sincronizza con Google Calendar', ['Si esporta un file .ics dall’agenda e si importa lì'], NELLAGENDA)],
    [/\breport\b.*\bappuntamenti\b.*\bprofessionista\b/, (c) => {
        const l = appuntamenti(c, (a) => !c.per || (startOf(a) >= c.per.da && startOf(a) < c.per.a));
        const stati = [['confermato', 'confermati'], ['completato', 'completati'], ['annullato', 'annullati'], ['assente', 'non presentati']];
        return l.length ? con([r(`Appuntamenti ${c.per?.detto || 'in archivio'}: ${l.length}`), ...tabella([['stato', 'quanti'], ...stati.map(([id, n]) => [n, String(l.filter((a) => a.stato === id).length)])])], ['C’è un professionista solo']) : di('Nessun appuntamento da contare.');
    }],
    [/\bpresenze\b.*\b(settimana|mensil\w*|mese)\b|\breport presenze\b/, (c) => {
        const l = appuntamenti(c, (a) => a.stato === 'completato' && a.pid);
        const per = c.per ? l.filter((a) => startOf(a) >= c.per.da && startOf(a) < c.per.a) : l;
        return per.length ? con([r(`Appuntamenti completati ${c.per?.detto || 'in archivio'}: ${per.length}`), ...tabella([['quando', 'paziente'], ...per.slice(-30).map((a) => [quando(a), chiDi(c, a)])])]) : di(`Nessun appuntamento segnato completato ${c.per?.detto || ''}`.trim() + '.', ['Le presenze si segnano dall’agenda, stato «Completato»'], NELLAGENDA);
    }],
    [/\bassent\w* da \d+ giorni\b|\bnon (si vedono|vengono) da\b/, (c) => {
        const giorni = +(c.body.match(/\d+/)?.[0] || 30), limite = Date.now() - giorni * 86400000;
        const ultimo = (p) => Math.max(0, ...(c.db.agenda || []).filter((a) => a.pid === p.id && a.stato === 'completato').map((a) => +startOf(a)), ...(p.visite || []).map((v) => +new Date(v.data) || 0));
        const l = pazienti(c).filter((p) => ultimo(p) && ultimo(p) < limite);
        return l.length ? con([r(`Senza visite né presenze da più di ${giorni} giorni: ${l.length}`), ...tabella([['n', 'paziente', 'ultima volta'], ...l.slice(0, 30).map((p, i) => [String(i + 1), `${p.nome} ${p.cognome}`, giornoBreve(ultimo(p))])])]) : di(`Tutti quelli già venuti hanno una visita o una presenza negli ultimi ${giorni} giorni.`);
    }],
];
