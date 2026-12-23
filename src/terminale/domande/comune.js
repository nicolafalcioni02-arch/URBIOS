// Hacker mode — pezzi condivisi dalle regole di risposta.
import { corpi } from '../../rotta/logic/visita';
import { nomePaziente } from '../../rotta/logic/comando';
import { giornoBreve, it } from '../../rotta/logic/base';
import { startOf } from '../../components/agenda/agendaLogic';
import { no, ok, r, sotto, tabella } from '../testo';

export { corpi, nomePaziente, giornoBreve, it, no, ok, r, sotto, tabella, startOf };

export const ultimaVisita = (p) => corpi(p).slice(-1)[0] || null;
// vuoto = non scritto, o solo una negazione ("Nessuno."); "Nessun farmaco. Integratori: …" non è vuoto
export const vuoto = (v) => !String(v || '').trim() || /^\s*(nessun[^.;:]*|no|niente|nulla|-+)[.\s]*$/i.test(String(v));
export const nel = (t, per) => t >= per.da.getTime() && t < per.a.getTime();
export const attivi = (db) => (db.agenda || []).filter((a) => a.stato !== 'annullato').sort((a, b) => startOf(a) - startOf(b));
export const quandoApp = (a) => `${startOf(a).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })} alle ${a.start.slice(11, 16)}`;
export const quanti = (n, uno, molti) => `${n} ${n === 1 ? uno : molti}`;

// elenco numerato: scrivendo il numero si apre
export const elenco = (lista, titolo, colonna = 'ultima visita', valore = (p) => { const u = ultimaVisita(p); return u ? giornoBreve(u.t) : '—'; }) => {
    const l = lista.slice(0, 30);
    // con due omonimi serve la data di nascita per distinguerli
    const omonimi = new Set(l.map(nomePaziente)).size < l.length;
    const nato = (p) => (omonimi ? [p.dataNascita ? giornoBreve(p.dataNascita) : '—'] : []);
    const righe = tabella([['n', 'paziente', ...(omonimi ? ['nato'] : []), colonna], ...l.map((p, i) => [i + 1, nomePaziente(p), ...nato(p), valore(p)])]);
    return {
        righe: [ok(titolo), ...righe.map((x, i) => (i ? { ...x, pid: l[i - 1].id } : x)), sotto(lista.length > 30 ? `Primi 30 di ${lista.length}` : 'tocca una riga, o scrivi il numero')],
        scelte: l.map((p) => p.id),
    };
};
export const lista = (l, titolo, seVuota, colonna, valore) => (l.length ? elenco(l, titolo, colonna, valore) : { righe: [sotto(seVuota)] });
