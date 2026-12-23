// Hacker mode — chi è chi: l'elenco dei pazienti con i dati scritti in cartella, così due omonimi si distinguono.
// Puro. Una colonna compare solo se almeno un paziente ha quel dato.
import { startOf } from '../components/agenda/agendaLogic';
import { etaAl, giornoBreve, it } from '../rotta/logic/base';
import { nomePaziente } from '../rotta/logic/comando';
import { corpi } from '../rotta/logic/visita';
import { tabella } from './testo';

// più dati nella stessa cella, uno sotto l'altro
const pila = (...v) => v.filter(Boolean).map((x) => String(x).trim()).filter(Boolean).join('\n');

const prossimo = (p, db) => {
    const a = (db.agenda || []).filter((x) => x.pid === p.id && x.stato !== 'annullato' && startOf(x) > new Date()).sort((x, y) => startOf(x) - startOf(y))[0];
    return a ? pila(giornoBreve(a.start), a.start.slice(11, 16)) : '';
};

const COLONNE = [
    ['nato', (p) => pila(p.dataNascita && giornoBreve(p.dataNascita), p.luogoNascita && `${p.luogoNascita}${p.provinciaNascita ? ` (${p.provinciaNascita})` : ''}`)],
    ['età', (p) => { const e = etaAl(p); return pila(e !== null && it(e), p.sesso); }],
    ['codice fiscale', (p) => String(p.cf || '').toUpperCase()],
    ['contatti', (p) => pila(p.cellulare, p.email)],
    ['residenza', (p) => pila(p.indirizzo, [p.cap, p.citta].filter(Boolean).join(' '))],
    ['lavoro', (p) => pila(p.professione, p.statoCivile)],
    ['ultima visita', (p) => { const u = corpi(p).slice(-1)[0]; return u ? pila(giornoBreve(u.t), u.peso && `${it(u.peso, 1)} kg`) : '—'; }],
    ['visite', (p) => String((p.visite || []).length)],
    ['prossimo', prossimo],
];

// righe numerate di una tabella: si apre toccando la riga, con le frecce o scrivendo il numero
export const elencoPazienti = (lista, db) => {
    const valori = lista.map((p) => COLONNE.map(([, f]) => f(p, db)));
    const piene = COLONNE.map((_, i) => valori.some((v) => v[i]));
    const testa = ['n', 'paziente', ...COLONNE.filter((_, i) => piene[i]).map(([n]) => n)];
    const corpo = lista.map((p, n) => [String(n + 1), pila(nomePaziente(p), p.status !== 'Attivo' && p.status), ...valori[n].filter((_, i) => piene[i]).map((v) => v || '—')]);
    return tabella([testa, ...corpo]).map((x, i) => ({
        ...x,
        t: x.celle.join(' · ').replace(/\n/g, ' · '),
        anagrafe: true,
        largo: testa.indexOf('lavoro'), // l’unica colonna che può andare a capo
        ...(i ? { pid: lista[i - 1].id, nome: nomePaziente(lista[i - 1]) } : {}),
    }));
};
