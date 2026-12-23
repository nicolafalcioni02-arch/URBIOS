// Hacker mode, azioni — il piano più recente e «dove»: la frase che dice quale parte della dieta
// (dieta, settimana, giorno 2, lunedì, giorni 1-3, pranzo, pranzo del giorno 2).
import { aggiornaDettagli, dayTotals, nomePiano, pianiDieta } from '../../rotta/logic/dieta';
import { azP, errore, nomePaziente, normalize, scriviP } from './comune';

export const ultimo = (p) => pianiDieta(p).slice(-1)[0] || null;
// comando che lavora sul piano; senza piano lo dice
export const suPiano = (re, uso, fa, fai, altro) => azP(re, uso, fa, (m, c) => {
    const x = ultimo(c.p);
    // i comandi dalle parole generiche (vago) senza piano tacciono: la riga può riguardare la scheda
    return x ? fai(m, c, x, x.visita.dettagli) : altro?.vago ? null : errore(`${nomePaziente(c.p)}: nessun piano alimentare`, 'nuova dieta  per cominciarne uno');
}, altro);
export const scriviPiano = (c, x, patch, testo, frase, note) => scriviP(c.p, aggiornaDettagli(c.p, x.id, patch), testo, `${nomePiano(x)} · ${frase}`, note);
export const conGiorni = (c, x, giorni, testo, frase, note) => scriviPiano(c, x, { diet_plan_data: giorni }, testo, frase, note);
export const totale = (items) => Math.round(dayTotals({ meals: [{ items }] }).kcal);

const SETTIMANA = ['lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato', 'domenica'];
const sinonimo = (s) => normalize(s).replace(/\bcolazioni\b/g, 'colazione').replace(/\bpranzi\b/g, 'pranzo').replace(/\bcene\b/g, 'cena').replace(/\bspuntini\b/g, 'spuntino').replace(/\bmerende\b/g, 'merenda').replace(/\bmerenda\b/, 'spuntino pomeriggio').replace('mattutino', 'mattina').replace('pomeridiano', 'pomeriggio').replace('serale', 'sera');
export const stessoPasto = (titolo, voluto) => sinonimo(titolo) === sinonimo(voluto);

// «2», «giorno 2», «lunedì», «riposo» → indice del giorno, o -1
export const indiceGiorno = (x, testo) => {
    const t = normalize(testo).replace(/^(il |del |nel )?giorno /, '').trim();
    if (!t) return -1;
    if (/^\d{1,2}$/.test(t)) return x.giorni[+t - 1] ? +t - 1 : -1;
    const esatto = x.giorni.findIndex((g) => normalize(g.title) === t || normalize(g.title) === `giorno ${t}`);
    if (esatto >= 0) return esatto;
    const i = x.giorni.findIndex((g) => normalize(g.title).startsWith(t));
    if (i >= 0) return i;
    const s = SETTIMANA.indexOf(t);
    return s >= 0 && x.giorni[s] ? s : -1;
};

// i nomi dei pasti del piano, i più lunghi prima; «spuntino» da solo vale per tutti gli spuntini
const nomiPasti = (x) => {
    const tutti = [...new Set(x.giorni.flatMap((g) => g.meals.map((m) => sinonimo(m.title))))];
    return [...tutti, 'spuntino'].sort((a, b) => b.length - a.length);
};
const RIEMPITIVI = /\b(nel|nella|nello|nei|negli|nelle|in|del|dell|della|dello|dei|delle|di|da|a|al|all|allo|alla|il|lo|la|i|gli|le|l|per|su|quel|quello|quella|questo|questa|ce|c|ci|sono|ho|ha|abbiamo|assumo|assume|prendo|prende|quanto|quanti|quanta|quante|tutto|tutta|intero|intera|e|è)\b/g;

// → { giorni: [indici], pasto: nome|null, detto } · null se la frase non dice una parte del piano
export const dove = (testo, x) => {
    let t = sinonimo(String(testo || '').replace(/(\d)\s*[-–]\s*(\d)/g, '$1 fino $2').replace(/[?’']/g, ' ')).replace(RIEMPITIVI, ' ').replace(/\s+/g, ' ').trim();
    const tutti = x.giorni.map((_, i) => i);
    let pasto = null;
    for (const nome of nomiPasti(x)) {
        const re = new RegExp(`(^| )${nome}( |$)`);
        if (re.test(t)) { pasto = nome; t = t.replace(re, ' ').trim(); break; }
    }
    t = t.replace(/^(pasto )/, '');
    let giorni = null, m;
    const esplicito = !!t;
    if (t === 'oggi') { const i = indiceGiorno(x, SETTIMANA[(new Date().getDay() + 6) % 7]); giorni = i >= 0 ? [i] : tutti; }
    else if (!t || /^(dieta|piano|settimana|totale|media|giorno|giorni|giornata|tutti giorni|tutti|tutte|ogni giorno|dieta settimana|settimana dieta|totale dieta|media dieta|totale settimana|media settimana|giornalier\w*)$/.test(t)) giorni = tutti;
    else if ((m = t.match(/^giorni (\d) fino (\d)$/))) giorni = tutti.filter((i) => i >= +m[1] - 1 && i <= +m[2] - 1);
    else if ((m = t.match(/^giorni ((?:\d ?)+)$/))) giorni = m[1].trim().split(' ').map((n) => +n - 1).filter((i) => x.giorni[i]);
    else { const i = indiceGiorno(x, t); if (i >= 0) giorni = [i]; }
    if (!giorni?.length) return null;
    const parte = giorni.length === x.giorni.length ? (x.giorni.length === 1 ? x.giorni[0].title : `tutta la dieta (${x.giorni.length} giorni)`) : giorni.map((i) => x.giorni[i].title).join(', ');
    return { giorni, pasto, esplicito, detto: pasto ? `${pasto} · ${parte}` : parte };
};
export const pastiDi = (x, i, pasto) => x.giorni[i].meals.filter((m) => !pasto || stessoPasto(m.title, pasto) || (pasto === 'spuntino' && sinonimo(m.title).startsWith('spuntino')));
export const vociDi = (x, d) => d.giorni.flatMap((i) => pastiDi(x, i, d.pasto).flatMap((m) => (m.items || []).map((v) => ({ v, pasto: m, giorno: i }))));

export const copiaPasto = (m, nuovoId) => ({ ...m, id: nuovoId(), items: (m.items || []).map((v) => ({ ...JSON.parse(JSON.stringify(v)), id: nuovoId() })) });
// riscrive i pasti scelti da «dove»: fn(pasto, giorno) → pasto
export const mappaPasti = (x, d, fn) => x.giorni.map((g, i) => {
    if (!d.giorni.includes(i)) return g;
    const scelti = pastiDi(x, i, d.pasto);
    return { ...g, meals: g.meals.map((m) => (scelti.includes(m) ? fn(m, i) : m)) };
});
export const haNome = (v, nome) => normalize(v.name).includes(normalize(nome));
// «latte»: i nomi che cominciano così; solo se non ce ne sono, quelli che lo contengono («yogurt da latte» no)
export const conNome = (voci, nome) => {
    const inizio = voci.filter((y) => normalize(y.v.name).startsWith(normalize(nome)));
    return inizio.length ? inizio : voci.filter((y) => haNome(y.v, nome));
};
// «pane», «pane a pranzo», «pane giorno 2» → le voci del piano con quel nome, in quel posto
export const cercaVoci = (x, testo) => {
    const parole = String(testo || '').trim().replace(/^(il|lo|la|i|gli|le) /i, '').split(/\s+/);
    for (let i = 1; i < parole.length; i++) {
        const luogo = dove(parole.slice(i).join(' '), x);
        const nome = parole.slice(0, i).join(' ').replace(/ (a|al|alla|in|nel|nella|da|dal|dalla|di|del|della)$/i, '');
        const trovate = luogo ? conNome(vociDi(x, luogo), nome) : [];
        if (trovate.length) return { nome, luogo, trovate };
    }
    const nome = parole.join(' '), luogo = dove('', x);
    return { nome, luogo, trovate: nome ? conNome(vociDi(x, luogo), nome) : [] };
};
