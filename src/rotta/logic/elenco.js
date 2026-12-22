// Rotta — l'insieme dei pazienti: ordine e filtri con soli criteri oggettivi scelti da chi guarda. Nessuna graduatoria, nessun giudizio.
import { endOf, isActive, startOf } from '../../components/agenda/agendaLogic';
import { mancanti } from './fatti';
import { visiteMisurate } from './quadro';
import { livelli } from './livelli';
import { nomePiano, pianiDieta } from './dieta';
import { nomeScheda, schedeDi } from './scheda';
import { memoria } from './memoria';
import { filtraPazienti, nomePaziente } from './comando';
import { GIORNO, ms, SETTIMANA } from './base';

const memo = new WeakMap(); // finché la cartella non cambia, il riassunto resta quello
export const riassunto = (p) => {
    if (memo.has(p)) return memo.get(p);
    const vis = visiteMisurate(p), piani = pianiDieta(p), dieta = [...piani].reverse().find((x) => !x.bozza), schede = schedeDi(p), m = memoria(p), uso = [...schede].reverse().find((s) => !s.bozza && !s.vuota);
    const fini = [uso && uso.t + uso.weeks.length * SETTIMANA, ...m.esterni.filter((e) => e.a).map((e) => ms(e.a)), ...m.obiettivi.map((o) => ms(o.entro))].filter(Boolean);
    const r = { piano: dieta ? { nome: nomePiano(dieta), kcal: dieta.kcal, t: dieta.t } : null, scheda: uso ? { nome: nomeScheda(uso), fine: uso.t + uso.weeks.length * SETTIMANA } : null, ultima: vis[vis.length - 1]?.t || null, fini, bozze: piani.filter((x) => x.bozza).length + schede.filter((x) => x.bozza && !x.vuota).length, mancano: [...(vis.length ? [] : ['nessuna visita']), ...mancanti(p).map((x) => x.cosa)] };
    memo.set(p, r);
    return r;
};
// pid → prossimo appuntamento non annullato, compreso quello in corso
export const appuntamenti = (agenda, adesso) => {
    const out = new Map();
    (agenda || []).forEach((a) => { if (!a.pid || !isActive(a) || endOf(a).getTime() < adesso) return; const t = startOf(a).getTime(); if (!out.has(a.pid) || t < out.get(a.pid)) out.set(a.pid, t); });
    return out;
};

export const ORDINI = [['appuntamento', 'Appuntamento'], ['visita', 'Ultima visita, recenti prima'], ['lontana', 'Ultima visita, lontane prima'], ['fine', 'Data di fine, prossime prima'], ['nome', 'Nome']];
export const CRITERI = {
    app: { nome: (n) => `Appuntamento entro ${n} giorni`, giorni: 7, ok: (x, n, oggi) => x.app && x.app <= oggi + n * GIORNO },
    nonVisto: { nome: (n) => `Non visti da ${n} giorni`, giorni: 60, ok: (x, n, oggi) => x.r.ultima && x.r.ultima < oggi - n * GIORNO },
    fine: { nome: (n) => `Finisce entro ${n} giorni`, sotto: 'scheda, dato esterno o obiettivo', giorni: 21, ok: (x, n, oggi) => x.r.fini.some((t) => t >= oggi - GIORNO && t <= oggi + n * GIORNO) },
    mancano: { nome: () => 'Dati mancanti', sotto: 'nascita, altezza, massa grassa, nessuna visita', ok: (x) => x.r.mancano.length > 0 },
    bozza: { nome: () => 'Bozze aperte', sotto: 'piani o schede non ancora in uso', ok: (x) => x.r.bozze > 0 },
};
export const GIORNI = [7, 14, 21, 30, 60, 90, 180];
export const VISTE = [{ id: 'tutti', nome: 'Tutti', filtri: {} }, { id: 'app', nome: 'Appuntamenti', filtri: { app: 7 } }, { id: 'nonVisto', nome: 'Non visti da 60 giorni', filtri: { nonVisto: 60 }, ordine: 'lontana' }, { id: 'fine', nome: 'In scadenza', filtri: { fine: 21 }, ordine: 'fine' }, { id: 'mancano', nome: 'Dati mancanti', filtri: { mancano: 1 } }];
// Il nome di una vista salvata si ricava dai criteri: nessun testo libero finisce tra le preferenze.
export const nomeVista = ({ filtri = {}, ordine }) => { const f = Object.entries(filtri).filter(([k]) => CRITERI[k]).map(([k, n]) => CRITERI[k].nome(n)), o = ORDINI.find(([k]) => k === ordine)?.[1]; return [...f.map((x, i) => (i ? x.toLowerCase() : x)), ordine !== 'appuntamento' && o && (f.length ? `per ${o.toLowerCase()}` : `Per ${o.toLowerCase()}`)].filter(Boolean).join(', ') || 'Tutti'; };
export const uguali = (a, b) => JSON.stringify([Object.entries(a.filtri || {}).sort(), a.ordine || 'appuntamento']) === JSON.stringify([Object.entries(b.filtri || {}).sort(), b.ordine || 'appuntamento']);

export const seleziona = (pazienti, app, { testo = '', filtri = {}, ordine = 'appuntamento' }, oggi) => {
    const attivi = Object.entries(filtri).filter(([k]) => CRITERI[k]), cerca = testo.trim(), base = cerca ? filtraPazienti(cerca, pazienti) : pazienti;
    const l = base.map((p) => ({ p, app: app.get(p.id) || null, r: riassunto(p) })).filter((x) => attivi.every(([k, n]) => CRITERI[k].ok(x, n, oggi)));
    if (cerca) return l; // cercando, l'ordine è la somiglianza con ciò che è scritto
    const nome = (a, b) => nomePaziente(a.p).localeCompare(nomePaziente(b.p), 'it'), fine = (x) => Math.min(...x.r.fini.filter((t) => t >= oggi - GIORNO), Infinity), diff = (a, b) => (a === b ? 0 : a - b);
    const su = { appuntamento: (a, b) => diff(a.app || Infinity, b.app || Infinity) || diff(b.r.ultima || 0, a.r.ultima || 0), visita: (a, b) => diff(b.r.ultima || 0, a.r.ultima || 0), lontana: (a, b) => diff(a.r.ultima || Infinity, b.r.ultima || Infinity), fine: (a, b) => diff(fine(a), fine(b)), nome: () => 0 }[ordine];
    return l.sort((a, b) => su(a, b) || nome(a, b));
};
// la linea di ogni riga: l'indicatore scelto, o il primo che la persona ha
export const LINEE = [['peso', 'Peso'], ['vita', 'Vita'], ['fm', 'Massa grassa'], ['ffm', 'Massa magra'], ['kcal', 'Energia del piano'], ['volume', 'Volume']];
export const lineaDi = (p, quale, oggi) => { const l = livelli(p, oggi); return l.find((x) => x.id === quale) || l.find((x) => x.id === 'peso') || l.find((x) => x.carico) || l[0] || null; };
