// Hacker mode, azioni — l'agenda: spostare, disdire, segnare com'è andata, bloccare ore, vedere i buchi.
import { addDays, agendaSettings, conflictsWith, dateKey, defaultDur, fmtTime, fromKey, minutesOf, newApptId, outsideHours, patientName, startOf, STATI, tipoOf } from '../../components/agenda/agendaLogic';
import { az, azP, conferma, data, dire, errore, giornoEsteso, leggiOra, leggo, nomePaziente, ok, r, scriviA, sotto, tabella, trovaPaziente } from './comune';

const tutti = (c) => c.db.agenda || [];
const chi = (c, a) => patientName(c.db, a.pid) || a.titolo || tipoOf(a.tipo).label;
const quando = (a) => `${startOf(a).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })} alle ${a.start.slice(11, 16)}`;
const mio = (c, a) => !c.p || a.pid === c.p.id;

// l'appuntamento di cui si parla: di quel giorno e a quell'ora se scritti, altrimenti il prossimo (o l'ultimo, se è già passato)
const quale = (c, coda = '', passato = false) => {
    const t = coda.trim();
    const o = t.match(/(?:alle|ore) (\d{1,2}(?:[:.]\d{2})?)/i);
    const d = t.replace(/(?:alle|ore) \d{1,2}(?:[:.]\d{2})?/i, '').replace(/^(di|del|dell['’]|quello di)\s*/i, '').trim();
    const giorno = d ? data(d, { passato }) : null;
    if (d && !giorno) return { err: `Non capisco il giorno «${d}»` };
    const oggi = dateKey(new Date());
    let l = tutti(c).filter((a) => a.stato !== 'annullato' && mio(c, a) && (!giorno || a.start.startsWith(giorno)) && (!o || a.start.slice(11, 16) === leggiOra(o[1])));
    l.sort((a, b) => a.start.localeCompare(b.start));
    if (!giorno) l = passato ? l.filter((a) => a.start.slice(0, 10) <= oggi).reverse() : l.filter((a) => a.start.slice(0, 10) >= oggi);
    return l[0] ? { a: l[0] } : { err: `Nessun appuntamento${c.p ? ` di ${nomePaziente(c.p)}` : ''}${giorno ? ` il ${giornoEsteso(giorno)}` : passato ? ' fino a oggi' : ' in programma'}` };
};

const suUno = (re, uso, faCosa, coda, fai, passato = false) => az(re, uso, faCosa, (m, c) => {
    const q = quale(c, m[coda] || '', passato);
    return q.err ? errore(q.err) : fai(m, c, q.a);
});
const cambia = (a, patch, testo, frase, note) => scriviA(a, { ...a, ...patch }, testo, frase, note);
const avvisi = (c, a) => [...conflictsWith(tutti(c), a, a.id).map((x) => `Si sovrappone a ${chi(c, x)} delle ${x.start.slice(11, 16)}`), ...(outsideHours(agendaSettings(c.db.utente), a) ? ['È fuori dagli orari di studio'] : [])];
const CODA = "((?: (?:di |del |dell['’])?(?!a )[\\w/ìè]+(?: \\w+)?)?(?: alle \\d{1,2}(?:[:.]\\d{2})?)?)";

const stato = (parole, id, uso, passato) => suUno(new RegExp(`^(?:${parole})${CODA}$`, 'i'), uso, `segnare l’appuntamento: ${STATI.find((s) => s.id === id).label.toLowerCase()}`, 1,
    (m, c, a) => cambia(a, { stato: id }, `stato dell’appuntamento di ${chi(c, a)}`, `${chi(c, a)}, ${quando(a)}: ${STATI.find((s) => s.id === id).label.toLowerCase()}`), passato);

// un impegno senza paziente
const impegno = (c, giorno, da, dur, titolo) => ({ id: newApptId(), start: `${giorno}T${da}`, dur, pid: '', titolo, tipo: 'altro', luogo: '', note: '', stato: 'confermato' });
const aggiungiImpegni = (c, l, frase) => ({
    righe: [ok(frase), ...l.flatMap((a) => conflictsWith(tutti(c), a).map((x) => r(`Si sovrappone a ${chi(c, x)} (${quando(x)})`, 'warn'))).slice(0, 5), sotto('annulla  per toglierlo')],
    dice: frase, scrivi: l.map((a) => ({ lista: 'agenda', id: a.id, prima: undefined, dopo: a, testo: 'impegno in agenda' })),
});

const tabellaApp = (c, l, titolo, vuoto) => (l.length
    ? { righe: [r(`${titolo}: ${l.length}`, 'acc'), ...tabella([['giorno', 'ora', 'chi', 'tipo', 'stato'], ...l.slice(0, 40).map((a) => [startOf(a).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: '2-digit' }), a.start.slice(11, 16), chi(c, a), tipoOf(a.tipo).label, (STATI.find((s) => s.id === a.stato) || STATI[0]).label])])] }
    : dire(sotto(vuoto)));

// ore libere di un giorno: l'orario di studio meno ciò che è già in agenda
const liberi = (c, giorno) => {
    const imp = agendaSettings(c.db.utente);
    const fasce = imp.hours[fromKey(giorno).getDay()] || [];
    const presi = tutti(c).filter((a) => a.stato !== 'annullato' && a.start.startsWith(giorno)).map((a) => [minutesOf(a), minutesOf(a) + (a.dur || 30)]).sort((a, b) => a[0] - b[0]);
    return fasce.flatMap(([da, a]) => {
        const buchi = [];
        let t = da;
        presi.filter(([x, y]) => y > da && x < a).forEach(([x, y]) => { if (x > t) buchi.push([t, x]); t = Math.max(t, y); });
        if (t < a) buchi.push([t, a]);
        return buchi;
    });
};

export const AGENDA_AZIONI = [
    suUno(new RegExp(`^(?:disdici|annulla)(?: (?:l['’] ?|il )?)(?:appuntamento|controllo|la visita prenotata)${CODA}$`, 'i'), 'disdici appuntamento', 'disdire un appuntamento', 1,
        (m, c, a) => cambia(a, { stato: 'annullato' }, `disdetta di ${chi(c, a)}`, `Disdetto: ${chi(c, a)}, ${quando(a)}`)),
    suUno(/^sposta(?: (?:l['’] ?|il )?)(?:appuntamento|controllo)( (?:di|del) [\w/ ]+?)?(?: (?:a|al) (?!\d{1,2}(?:[:.]\d{2})?$)([\w/ì]+(?: [a-z]{3,})?))?(?: (?:alle|ore) (\d{1,2}(?:[:.]\d{2})?))?$/i, 'sposta appuntamento a venerdì alle 10', 'spostare un appuntamento', 1, (m, c, a) => {
        const g = m[2] ? data(m[2]) : a.start.slice(0, 10), o = m[3] ? leggiOra(m[3]) : a.start.slice(11, 16);
        if (!g || !o || (!m[2] && !m[3])) return errore('Scrivi: sposta appuntamento a venerdì alle 10');
        const n = { ...a, start: `${g}T${o}` };
        return scriviA(a, n, `spostamento di ${chi(c, a)}`, `${chi(c, a)}: da ${quando(a)} a ${quando(n)}`, avvisi(c, n));
    }),
    suUno(/^durata(?: dell['’])?(?: appuntamento| controllo)? (\d{2,3})(?: minuti| min)?$/i, 'durata appuntamento 45', 'cambiare la durata', 2,
        (m, c, a) => cambia(a, { dur: +m[1] }, 'durata dell’appuntamento', `${chi(c, a)}, ${quando(a)}: ${m[1]} minuti`, avvisi(c, { ...a, dur: +m[1] }))),
    stato('segna presente|è venut[oa]|è arrivat[oa]|presente|segna (?:come )?completato', 'completato', 'segna presente', true),
    stato('segna assente|non si è presentat[oa]|assente|no show', 'assente', 'segna assente', true),
    stato('conferma(?: l[’\'])?(?: appuntamento)', 'confermato', 'conferma appuntamento'),
    suUno(/^tipo(?: di)? appuntamento (prima|prima visita|controllo|altro)$/i, 'tipo appuntamento prima visita', 'cambiare il tipo', 2,
        (m, c, a) => { const t = m[1].split(' ')[0].toLowerCase(); return cambia(a, { tipo: t }, 'tipo di appuntamento', `${chi(c, a)}, ${quando(a)}: ${tipoOf(t).label}`); }),
    suUno(/^luogo(?: dell['’])?(?: appuntamento)? (.+)$/i, 'luogo appuntamento online', 'scrivere il luogo', 2,
        (m, c, a) => cambia(a, { luogo: m[1] }, 'luogo dell’appuntamento', `${chi(c, a)}, ${quando(a)}: ${m[1]}`)),
    suUno(/^nota (?:dell['’])?appuntamento ?: ?(.+)$/i, 'nota appuntamento: porta gli esami', 'annotare un appuntamento', 2,
        (m, c, a) => cambia(a, { note: m[1] }, 'nota dell’appuntamento', `${chi(c, a)}, ${quando(a)}: «${m[1]}»`)),
    suUno(new RegExp(`^(?:elimina|cancella)(?: (?:l['’] ?|il )?)appuntamento${CODA}$`, 'i'), 'elimina appuntamento', 'togliere del tutto un appuntamento (chiede conferma)', 1,
        (m, c, a) => conferma(scriviA(a, undefined, 'appuntamento eliminato', `Eliminato: ${chi(c, a)}, ${quando(a)}`), `Elimino l’appuntamento di ${chi(c, a)}, ${quando(a)}?`, 'Per tenerne traccia c’è «disdici appuntamento».')),
    az(/^(?:blocca|occupa|impegno)(?: il)? (\S+(?: (?:gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic)\w*)?)(?: (\d{1,2}(?:[:.]\d{2})?)(?: ?- ?| alle )(\d{1,2}(?:[:.]\d{2})?)| (\d{1,2}(?:[:.]\d{2})?))?(?: (.+))?$/i, 'blocca domani 13-14 pausa pranzo', 'tenere occupate delle ore', (m, c) => {
        const g = data(m[1]);
        if (!g) return null;
        const da = leggiOra(m[2] || m[4] || '9'), a = m[3] ? leggiOra(m[3]) : null;
        const dur = a ? minutesOf({ start: `${g}T${a}` }) - minutesOf({ start: `${g}T${da}` }) : m[4] ? 60 : 540;
        if (dur <= 0) return errore('L’ora di fine viene prima dell’inizio');
        const n = impegno(c, g, da, dur, m[5] || 'Impegno');
        return aggiungiImpegni(c, [n], `Segnato «${n.titolo}»: ${quando(n)}, ${dur} minuti`);
    }, { libero: true }),
    az(/^(ferie|chiusura|chiuso) dal (.+?) al (\S+(?: \S+)?)$/i, 'ferie dal 1/8 al 15/8', 'segnare ferie o chiusura', (m, c) => {
        const da = data(m[2]), a = da && data(m[3], { oggi: fromKey(da) });
        if (!da || !a || a < da) return errore('Scrivi: ferie dal 1/8 al 15/8');
        const l = [];
        for (let d = fromKey(da); dateKey(d) <= a && l.length < 62; d = addDays(d, 1)) l.push(impegno(c, dateKey(d), '09:00', 540, m[1].toLowerCase() === 'ferie' ? 'Ferie' : 'Studio chiuso'));
        return aggiungiImpegni(c, l, `${l[0].titolo}: ${l.length} ${l.length === 1 ? 'giorno segnato' : 'giorni segnati'} in agenda`);
    }),
    az(/^(?:prenota |fissa )?(?:prossimo )?(controllo|visita|prima) (?:tra|fra) (\d{1,2}) (giorni|giorno|settimane|settimana|mesi|mese)(?: alle (\d{1,2}(?:[:.]\d{2})?))?$/i, 'controllo tra 4 settimane alle 10', 'fissare contando da oggi', (m) => {
        const n = +m[2], oggi = new Date();
        const d = /^mes/i.test(m[3]) ? new Date(oggi.getFullYear(), oggi.getMonth() + n, oggi.getDate()) : addDays(oggi, /^sett/i.test(m[3]) ? n * 7 : n);
        const tipo = /prima/i.test(m[1]) ? 'prima' : 'controllo';
        return { riscrivi: `prenota ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} ${m[4] || '9:00'} ${tipo}` };
    }),
    azP(/^(?:richiama|ricontatta|promemoria) (?:tra|fra) (\d{1,2}) (giorni|giorno|settimane|settimana|mesi|mese)$/i, 'richiama tra 2 settimane', 'mettere in agenda un richiamo', (m, c) => {
        const n = +m[1], oggi = new Date();
        const d = /^mes/i.test(m[2]) ? new Date(oggi.getFullYear(), oggi.getMonth() + n, oggi.getDate()) : addDays(oggi, /^sett/i.test(m[2]) ? n * 7 : n);
        const a = { ...impegno(c, dateKey(d), '09:00', defaultDur('altro', agendaSettings(c.db.utente)), `Richiamare ${nomePaziente(c.p)}`), pid: c.p.id };
        return aggiungiImpegni(c, [a], `Richiamo di ${nomePaziente(c.p)}: ${quando(a)}`);
    }),
    leggo(/^(?:ore |orari |buchi )liber[ie](?: (?:di |il |per )?(.+))?$/i, 'orari liberi domani', 'vedere le ore libere di un giorno', (m, c) => {
        const g = m[1] ? data(m[1]) : dateKey(new Date());
        if (!g) return null;
        const l = liberi(c, g);
        return dire(r(`Libero ${giornoEsteso(g)}`, 'acc'), ...(l.length ? l.map(([a, b]) => `${fmtTime(a)} – ${fmtTime(b)}`) : [sotto('Nessuna ora libera nell’orario di studio')]));
    }),
    leggo(/^(?:primo (?:buco|posto) libero|prima ora libera)$/i, 'primo posto libero', 'trovare il primo posto libero', (m, c) => {
        const dur = agendaSettings(c.db.utente).durCheck, adesso = new Date();
        for (let i = 0; i < 60; i += 1) {
            const g = dateKey(addDays(adesso, i));
            const x = liberi(c, g).map(([a, b]) => [i ? a : Math.max(a, Math.ceil((adesso.getHours() * 60 + adesso.getMinutes()) / 15) * 15), b]).find(([a, b]) => b - a >= dur);
            if (x) return dire(`Primo posto da ${dur} minuti: ${giornoEsteso(g)} alle ${fmtTime(x[0])}`);
        }
        return dire(sotto('Nessun posto nei prossimi 60 giorni'));
    }),
    leggo(/^storico appuntamenti(?: di (.+))?$/i, 'storico appuntamenti', 'tutti gli appuntamenti, anche passati', (m, c) => {
        const p = m[1] ? trovaPaziente(m[1], c.db) : c.p;
        return tabellaApp(c, tutti(c).filter((a) => !p || a.pid === p.id).sort((a, b) => b.start.localeCompare(a.start)), p ? `Appuntamenti di ${nomePaziente(p)}` : 'Appuntamenti', 'Nessun appuntamento');
    }),
    leggo(/^(?:elenco )?(assenze|disdette)$/i, 'assenze', 'vedere assenze e disdette', (m, c) => {
        const s = /assenze/i.test(m[1]) ? 'assente' : 'annullato';
        return tabellaApp(c, tutti(c).filter((a) => a.stato === s && mio(c, a)).sort((a, b) => b.start.localeCompare(a.start)), s === 'assente' ? 'Assenze' : 'Disdette', s === 'assente' ? 'Nessuna assenza segnata' : 'Nessuna disdetta');
    }),
];
