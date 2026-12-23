// Hacker mode — domande sull'agenda: chi viene, quando sono libero, orari.
import { addDays, agendaSettings, dateKey, fmtTime, fromKey, minutesOf, patientName, tipoOf } from '../../components/agenda/agendaLogic';
import { attivi, no, ok, quandoApp, quanti, r, sotto, startOf, tabella } from './comune';

const oggi = () => fromKey(dateKey(new Date()));
const predefinito = () => ({ da: oggi(), a: addDays(oggi(), 7), detto: 'nei prossimi 7 giorni', fascia: null, ora: null });
const giornoCorto = (d) => d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
const chiE = (db, a) => patientName(db, a.pid) || a.titolo || '—';
const tab = (db, l) => tabella([['giorno', 'ora', 'chi', 'tipo'], ...l.slice(0, 40).map((a) => [giornoCorto(startOf(a)), a.start.slice(11, 16), chiE(db, a), tipoOf(a.tipo).label])]);
const nelPeriodo = (l, per) => l.filter((a) => startOf(a) >= per.da && startOf(a) < per.a && (!per.fascia || (minutesOf(a) >= per.fascia[0] && minutesOf(a) < per.fascia[1])));
const detto = (per) => `${per.detto}${per.fascia ? `, ${per.fascia[2]}` : ''}`;

// intervalli liberi di un giorno secondo gli orari di studio
const liberiDi = (db, d, fascia) => {
    const orari = agendaSettings(db.utente).hours[d.getDay()] || [];
    const occupati = attivi(db).filter((a) => dateKey(startOf(a)) === dateKey(d)).map((a) => [minutesOf(a), minutesOf(a) + (a.dur || 30)]);
    return orari.flatMap(([da, a]) => {
        let inizio = da;
        const out = [];
        occupati.forEach(([x, y]) => { if (y > inizio && x < a) { if (x > inizio) out.push([inizio, x]); inizio = y; } });
        if (inizio < a) out.push([inizio, a]);
        return out;
    }).map(([x, y]) => (fascia ? [Math.max(x, fascia[0]), Math.min(y, fascia[1])] : [x, y])).filter(([x, y]) => y > x);
};
const fasce = (l) => l.map(([a, b]) => `${fmtTime(a)}–${fmtTime(b)}`).join('  ');

const orari = {
    id: 'orari',
    se: (c) => /\b(orari|orario|a che ora (apro|chiudo|inizio|finisco di lavorare)|quando (apro|chiudo)|giorni (lavoro|apro)|quanto (dura|durano)|durata)\b/.test(c.t) && !c.chi.length && !/\b(appuntamenti|scheda)\b/.test(c.t),
    fai: (c) => {
        const s = agendaSettings(c.db.utente);
        if (/\b(dura|durano|durata)\b/.test(c.t)) return { righe: [ok(`Prima visita ${s.durFirst} minuti, controllo ${s.durCheck} minuti`), sotto('Si cambia in impostazioni → Orari e visite')] };
        const nomi = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
        return { righe: [ok(`Orari di studio${s.hoursDefault ? ' (quelli di partenza: non li hai ancora scritti)' : ''}`), ...[1, 2, 3, 4, 5, 6, 0].map((i) => r(`${nomi[i].padEnd(11)}${fasce(s.hours[i] || []) || 'chiuso'}`)), sotto('impostazioni → Orari e visite')] };
    },
};

const libero = {
    id: 'libero',
    se: (c) => /\b(libero|libera|liberi|buco|buchi|disponibil\w*|spazio|posto|ci sto|ho tempo|quando posso (mettere|fissare|vedere))\b/.test(c.t),
    fai: (c) => {
        const per = c.per || predefinito();
        if (per.ora !== null && per.a - per.da < 86400000 * 1.5) {
            const l = liberiDi(c.db, per.da);
            const si = l.some(([a, b]) => per.ora >= a && per.ora < b);
            const chi = attivi(c.db).find((a) => dateKey(startOf(a)) === dateKey(per.da) && per.ora >= minutesOf(a) && per.ora < minutesOf(a) + (a.dur || 30));
            return { righe: [si ? ok(`Sì: ${per.detto} alle ${fmtTime(per.ora)} sei libero`) : r(chi ? `No: ${per.detto} alle ${fmtTime(per.ora)} c’è ${chiE(c.db, chi)}` : `${per.detto} alle ${fmtTime(per.ora)} è fuori dagli orari di studio`, 'warn'), ...(si ? [] : [sotto(l.length ? `Libero: ${fasce(l)}` : 'Nessun buco quel giorno')])] };
        }
        const primo = /\b(primo|prima (data|disponibilita)|piu vicin\w*|appena)\b/.test(c.t);
        const righe = [];
        const da = per.da < oggi() ? oggi() : per.da, a = primo && !c.per ? addDays(da, 60) : per.a;
        for (let d = da; d < a && righe.length < (primo ? 1 : 10); d = addDays(d, 1)) {
            const l = liberiDi(c.db, d, per.fascia);
            if ((agendaSettings(c.db.utente).hours[d.getDay()] || []).length && (!primo || l.length)) righe.push(r(`${giornoCorto(d).padEnd(14)}${fasce(l) || 'pieno'}`));
        }
        return { righe: righe.length ? [ok(primo ? 'Il primo spazio libero' : `Libero ${detto(per)}, secondo gli orari di studio`), ...righe] : [sotto(`Lo studio è chiuso ${detto(per)}`)] };
    },
};

const annullati = {
    id: 'annullati',
    se: (c) => /\b(annullat\w*|disdett\w*|disdetto|cancellat\w*|saltat\w*|non (si (e |sono )?)?presentat\w*|assenti|buche?|no show)\b/.test(c.t),
    fai: (c) => {
        const assenti = /\b(non (si (e |sono )?)?presentat\w*|assenti|buche?|no show|saltat\w*)\b/.test(c.t);
        const l = (c.db.agenda || []).filter((a) => a.stato === (assenti ? 'assente' : 'annullato') && (!c.per || (startOf(a) >= c.per.da && startOf(a) < c.per.a))).sort((a, b) => startOf(b) - startOf(a));
        const nome = assenti ? 'non presentati' : 'annullati';
        return { righe: l.length ? [ok(`Appuntamenti ${nome}: ${l.length}`), ...tab(c.db, l)] : [sotto(`Nessun appuntamento ${assenti ? 'con paziente non presentato' : 'annullato'}`)] };
    },
};

const appuntamenti = {
    id: 'agenda',
    se: (c) => !c.chi.length && (/\b(appuntamenti|agenda|viene|vengono|in programma|calendario)\b|\b(chi|cosa|che) (ho|c e|vedo|devo vedere|abbiamo)\b|\bho (qualcuno|da fare|pazienti)\b|\bc e qualcuno\b|\bgiornata\b/.test(c.t) || (/\b(visite|controlli|controllo|prime visite)\b/.test(c.t) && !!c.per) || (!!c.per && /\b(chi|programma)\b/.test(c.t))),
    fai: (c) => {
        const tutti = attivi(c.db);
        if (/\b(prossimo|prossima)\b/.test(c.t) && !c.per) {
            const a = tutti.find((x) => startOf(x) > new Date());
            return { righe: a ? [ok(`${chiE(c.db, a)}, ${quandoApp(a)}`), r(`${tipoOf(a.tipo).label}, ${a.dur || 30} minuti`)] : [sotto('Nessun appuntamento in programma')] };
        }
        const per = c.per || predefinito();
        let l = nelPeriodo(tutti, per);
        const tipo = /\bprim[ae] visit/.test(c.t) ? 'prima' : /\bcontroll[oi]\b/.test(c.t) ? 'controllo' : null;
        if (tipo) l = l.filter((a) => a.tipo === tipo);
        const nome = tipo === 'prima' ? ['prima visita', 'prime visite'] : tipo === 'controllo' ? ['controllo', 'controlli'] : ['appuntamento', 'appuntamenti'];
        if (per.ora !== null) l = l.filter((a) => per.ora >= minutesOf(a) && per.ora < minutesOf(a) + (a.dur || 30));
        if (!l.length) return { righe: [sotto(`${tipo ? `Niente ${nome[1]}` : 'Nessun appuntamento'} ${detto(per)}${per.ora !== null ? ` alle ${fmtTime(per.ora)}` : ''}`)] };
        if (/\b(quanti|quante)\b/.test(c.t)) return { righe: [ok(`${quanti(l.length, ...nome)} ${detto(per)}`), sotto(`${it(l.reduce((s, a) => s + (a.dur || 30), 0))} minuti in tutto`)] };
        if (/\b(primo|prima (cosa|persona))\b/.test(c.t) && !tipo) return { righe: [ok(`Il primo ${detto(per)}: ${chiE(c.db, l[0])} alle ${l[0].start.slice(11, 16)}`)] };
        if (/\b(ultimo)\b/.test(c.t)) { const a = l[l.length - 1]; return { righe: [ok(`L’ultimo ${detto(per)}: ${chiE(c.db, a)} alle ${a.start.slice(11, 16)}`)] }; }
        return { righe: [ok(`${quanti(l.length, ...nome)} ${detto(per)}`), ...tab(c.db, l)] };
    },
};
const it = (n) => n.toLocaleString('it-IT');

export const AGENDA = [orari, annullati, libero, appuntamenti];
export const nessuno = no;
