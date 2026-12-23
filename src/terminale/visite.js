// Hacker mode — le visite: l'elenco ricco (`visite`), una visita per intero («apri visita del 1 ottobre») e la sua
// stampa. Solo lettura: i valori come sono scritti, e le differenze come sottrazioni, senza commenti.
import { corpi } from '../rotta/logic/visita';
import { giornoBreve, it, num, segno } from '../rotta/logic/base';
import { filtraPazienti, nomePaziente } from '../rotta/logic/comando';
import { nomePiano, pianiDieta } from '../rotta/logic/dieta';
import { haEsami, tabelleEsami, tabelleMisure, testiVisita } from './domande/cartella';
import { pulisci, MESI } from './domande/capire';
import { att, no, ok, r, sotto, tabella } from './testo';

const IN_ELENCO = 12;
const troncato = (t, n) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
const numero = (v) => (v ? it(v, 1) : '—');
const data = (t) => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`; };
const pliche = (x) => Object.entries(x.v.dettagli || {}).filter(([k]) => /^pl_/.test(k)).reduce((s, [, v]) => s + (num(v) || 0), 0);
const magra = (x) => (x.peso && x.mg ? x.peso * (1 - x.mg.fm / 100) : 0);

// [titolo, valore]: una colonna compare solo se almeno una visita ha il dato
const COLONNE = [
    ['peso', (x) => numero(x.peso)],
    ['Δ peso', (x, prima) => (x.peso && prima?.peso ? segno(x.peso - prima.peso) : '—')],
    ['bmi', (x) => numero(x.peso && x.statura ? x.peso / (x.statura / 100) ** 2 : 0)],
    ['grasso', (x) => (x.mg ? `${it(x.mg.fm, 1)}%` : '—')],
    ['magra', (x) => numero(magra(x))],
    ['vita', (x) => numero(x.sue.cm_vita_min)],
    ['fianchi', (x) => numero(x.sue.cm_fianchi_max)],
    ['torace', (x) => numero(x.sue.cm_torace)],
    ['braccio', (x) => numero(x.sue.circ_braccio)],
    ['coscia', (x) => numero(x.sue.circ_coscia)],
    ['pliche', (x) => numero(pliche(x))],
    ['pressione', (x) => (x.v.dettagli?.pa_max ? `${x.v.dettagli.pa_max}/${x.v.dettagli.pa_min || '—'}` : '—')],
    ['esami', (x) => (haEsami(x) ? `${haEsami(x)} valori` : '—')],
    ['note', (x) => troncato(String(x.v.note || x.v.dettagli?.valutazione_report || '').trim(), 40) || '—'],
];

// le visite dalla più recente; ogni riga si apre toccandola
export const elencoVisite = (p, quali) => {
    const tutte = corpi(p), l = (quali || tutte.slice(-IN_ELENCO)).slice().reverse();
    if (!l.length) return [sotto(`${nomePaziente(p)} non ha visite. Scrivi: misura peso 80`)];
    const celle = l.map((x) => COLONNE.map(([, val]) => val(x, tutte[tutte.indexOf(x) - 1])));
    const piene = COLONNE.map((_, i) => celle.some((c) => c[i] !== '—'));
    const testa = ['data', ...COLONNE.filter((_, i) => piene[i]).map(([n]) => n)];
    const largo = testa.indexOf('note');
    const righe = tabella([testa, ...l.map((x, n) => [giornoBreve(x.t), ...celle[n].filter((_, i) => piene[i])])])
        .map((riga, n) => ({ ...riga, fitta: true, largo: largo < 0 ? undefined : largo, ...(n ? { cmd: `visita di ${nomePaziente(p)} del ${data(l[n - 1].t)}`, voluto: `${p.id}|${l[n - 1].v.id}` } : {}) }));
    const metodi = [...new Set(l.map((x) => x.mg?.nome).filter(Boolean))];
    return [
        ok(`${nomePaziente(p)} · ${quali ? `${l.length} visite` : tutte.length > l.length ? `ultime ${l.length} visite di ${tutte.length}` : `${tutte.length} ${tutte.length === 1 ? 'visita' : 'visite'}`}`),
        ...righe,
        sotto(['Δ peso = peso − peso della visita prima', piene[2] && 'bmi = peso ÷ altezza²', metodi.length && `grasso secondo ${metodi.join(', ')}`, piene[4] && 'magra = peso − massa grassa', piene[10] && 'pliche = somma di quelle scritte, in mm'].filter(Boolean).join(' · ')),
        sotto('Tocca una riga (o ↑ ↓ e Invio) per aprire la visita · oppure scrivi: visita del 1 ottobre'),
    ];
};

export const unaVisita = (p, x, db, conNome) => {
    const tutte = corpi(p), i = tutte.indexOf(x), prima = tutte[i - 1], dopo = tutte[i + 1];
    const l = [x, prima].filter(Boolean), di = conNome ? ` di ${nomePaziente(p)}` : '';
    const esami = haEsami(x) ? tabelleEsami(l, db, true) : [];
    const testi = testiVisita(x);
    const piano = pianiDieta(p).find((y) => y.id === x.v.id);
    return [
        ok(`${nomePaziente(p)} · visita del ${giornoBreve(x.t)}`),
        sotto(`${i + 1}ª di ${tutte.length}${prima ? ` · accanto, la visita prima (${giornoBreve(prima.t)}) · differenza = questa − quella` : ' · è la prima registrata'}`),
        ...tabelleMisure(l, db, true),
        ...(esami.length ? [r('ESAMI DEL SANGUE', 'acc'), ...esami] : []),
        ...(testi.length ? [r('NOTE', 'acc'), ...testi] : []),
        ...(piano ? [r('PIANO ALIMENTARE', 'acc'), r(`${nomePiano(piano)}${piano.kcal ? ` · ${it(piano.kcal)} kcal` : ''}${piano.bozza ? ' · bozza' : ''}`)] : []),
        { t: '', tono: 'muted', prova: [prima && `visita del ${data(prima.t)}${di}`, dopo && `visita del ${data(dopo.t)}${di}`, `visite${di}`, `stampa la visita del ${data(x.t)}${di}`].filter(Boolean) },
    ];
};

// ---- capire quale visita ----
const BREVI = MESI.map((m) => m.slice(0, 3));
const VERBO = /^(?:(?:puoi|potresti|mi) )?(apri\w*|apre|mostra\w*|vedi|vedere|vediamo|fammi vedere|guarda\w*|leggi|leggere|dettagli\w*|cosa c e|cosa ho scritto|stamp\w*) /;
const PRIMA = /^(?:(?:tutte le|tutta la|tutti i dati|i dati|il report|il|la|l|le|della|nella|in|di) )*(?:(ultima|prima|penultima|scorsa|precedente) )?visit([ae])\b/;

// → null se la frase non chiede di vedere visite
export const chiedeVisita = (testo) => {
    let t = pulisci(testo);
    const verbo = t.match(VERBO)?.[1] || '';
    t = t.slice(verbo ? t.match(VERBO)[0].length : 0);
    const m = t.match(PRIMA);
    // senza un verbo deve cominciare da «visita»: «ultima visita di Pino» resta una domanda (quando è stata)
    if (!m || (!verbo && !t.startsWith('visit'))) return null;
    let resto = t.slice(m[0].length).replace(/\bprimo\b/g, '1').trim();
    const q = { quale: m[1] || (m[2] === 'e' ? '' : 'una'), giorno: null, mese: null, anno: null, stampa: /^stamp/.test(verbo), apre: /^apri|^apre/.test(verbo) };
    const togli = (re, fai) => { const x = resto.match(re); if (x) { fai(x); resto = resto.replace(x[0], ' ').trim(); } return !!x; };
    togli(/\b(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}|\d{2}))?\b/, (x) => { q.giorno = +x[1]; q.mese = +x[2] - 1; q.anno = x[3] ? +x[3] + (x[3].length === 2 ? 2000 : 0) : null; })
        || togli(new RegExp(`\\b(?:(\\d{1,2}) )?(${MESI.join('|')}|${BREVI.join('|')})\\b(?: (\\d{4}))?`), (x) => { q.giorno = x[1] ? +x[1] : null; q.mese = BREVI.indexOf(x[2].slice(0, 3)); q.anno = x[3] ? +x[3] : null; });
    togli(/\b(oggi|ieri)\b/, (x) => { const d = new Date(Date.now() - (x[1] === 'ieri' ? 86400000 : 0)); q.giorno = d.getDate(); q.mese = d.getMonth(); q.anno = d.getFullYear(); });
    togli(/\b(ultima|penultima|precedente|scorsa)\b/, (x) => { q.quale = x[1]; });
    q.nome = resto.replace(/\b(del|dell|della|di|d|il|la|l|in|data|giorno|nel|per|fatta|fatte|tutte|tutti|e)\b/g, ' ').replace(/\s+/g, ' ').trim();
    return q;
};

const delGiorno = (q) => (x) => { const d = new Date(x.t); return d.getMonth() === q.mese && (q.giorno === null || d.getDate() === q.giorno) && (q.anno === null || d.getFullYear() === q.anno); };

// → il risultato di un comando, oppure null se ciò che resta della frase non è un paziente (è un'altra domanda)
export const rispondiVisita = (q, { db, p, voluto }) => {
    const tutti = db.pazienti || [];
    const [pid, vid] = String(voluto || '').split('|');
    const trovati = q.nome ? filtraPazienti(q.nome, tutti) : [];
    if (q.nome && !trovati.length) return null;
    const omonimi = trovati.filter((x) => nomePaziente(x) === nomePaziente(trovati[0]));
    const chi = tutti.find((x) => vid && String(x.id) === pid) || (q.nome ? omonimi.find((x) => x.id === p?.id) || (omonimi.length === 1 ? omonimi[0] : null) : p);
    if (q.nome && !chi) return { righe: [att('Più di uno con questo nome: apri quello giusto e richiedi la visita'), ...omonimi.map((x) => r(`${nomePaziente(x)} · ${x.cf || x.dataNascita || x.cellulare || ''}`))] };
    if (!chi) return { righe: [no('Di chi? Apri prima un paziente: apri <nome>')] };
    const visite = corpi(chi), altro = chi.id !== p?.id;
    const entra = q.apre && altro ? { apri: chi.id } : {};
    const conNome = altro && !entra.apri;
    let l = vid ? visite.filter((x) => String(x.v.id) === vid) : null;
    if (!l) {
        if (q.mese !== null) l = visite.filter(delGiorno(q));
        else if (q.quale === 'prima') l = visite.slice(0, 1);
        else if (/penultima|precedente|scorsa/.test(q.quale)) l = visite.slice(-2, -1);
        else if (q.quale) l = visite.slice(-1);
        else return { righe: elencoVisite(chi), pid: chi.id, dice: `mostra le visite di ${nomePaziente(chi)}`, ...entra };
    }
    if (!l.length) return { righe: [no(visite.length ? `${nomePaziente(chi)}: nessuna visita in quella data` : `${nomePaziente(chi)} non ha visite`), ...(visite.length ? elencoVisite(chi) : [])], pid: chi.id };
    if (l.length > 1) return { righe: elencoVisite(chi, l), pid: chi.id, dice: `${l.length} visite in quel periodo`, ...entra };
    const [x] = l;
    if (q.stampa) return { righe: [ok(`Apro la stampa: report della visita del ${giornoBreve(x.t)} di ${nomePaziente(chi)}`)], azione: 'stampa', stampa: { pid: chi.id, items: [{ type: 'visita', visitId: x.v.id }] }, dice: `apre la stampa della visita del ${giornoBreve(x.t)}`, pid: chi.id };
    return { righe: unaVisita(chi, x, db, conNome), pid: chi.id, dice: `apre la visita del ${giornoBreve(x.t)}`, ...entra };
};

// per il completamento con Tab: le date delle visite del paziente aperto
export const proposteVisite = (p) => corpi(p).slice(-6).reverse().map((x) => ({ riga: `apri visita del ${data(x.t)}`, nome: giornoBreve(x.t), spiega: 'visita' }));
