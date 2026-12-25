// Il legame con URBIOS: cosa propone e quando, il ritorno dopo un'assenza, i traguardi. PURO (nessun React, l'ora si passa).
// Tutto sta in `tools.urbios.legame`, nel diario cifrato, e non entra in diario.js `raccogli`:
//   scheda  {id, dal, chiesto?, quando?}   la scheda di adesso: da quando c'è, il giorno in cui ha chiesto «Quando ti alleni?», il momento scelto
//   detta   il giorno dell'ultima proposta · no  quanti «Non ora» di fila · zitta  il giorno in cui ha smesso di proporre
//   ritorno {data, fatto?}   l'ultimo «Si riparte da oggi!» e se il cuore ha già battuto · traguardo  l'ultimo festeggiato
import { arr, daySets, setsDone, ymd } from './logic.js';
import { fine, nodo, r, QUI } from './chiacchiera.js';

const GIORNO = 86400000, SILENZIO = 30;
// Giorni passati. Una data di poco nel futuro (fuso, orologio spostato) vale oggi; una lontana era un orologio sbagliato: non conta
const da = (giorno, oggi) => {
    const n = giorno ? Math.round((Date.parse(oggi) - Date.parse(giorno)) / GIORNO) : NaN;
    return Number.isNaN(n) || n < -1 ? Infinity : Math.max(0, n);
};

// L'unico posto che scrive: `e` dice cosa è successo. Il chiamante passa `tools` dentro log.update
export const accade = (tools, e, adesso = Date.now()) => {
    const u = tools.urbios || (tools.urbios = { giorni: {} }), l = u.legame || (u.legame = {}), oggi = ymd(adesso);
    if (e.scheda && l.scheda?.id !== e.scheda) l.scheda = { id: e.scheda, dal: oggi };
    if (e.detta) { l.detta = oggi; if (l.scheda) l.scheda.chiesto = oggi; }
    if (e.quando) { l.scheda = { ...l.scheda, quando: e.quando }; l.no = 0; }
    if (e.no) { l.no = (l.no || 0) + 1; if (l.no >= 2) { l.no = 0; l.zitta = oggi; } }
    if (e.ritorno && l.ritorno?.data !== oggi) l.ritorno = { data: oggi };
    if (e.ripartito && l.ritorno) l.ritorno.fatto = true;
    if (e.traguardo) l.traguardo = Math.max(l.traguardo || 0, e.traguardo);
};

/* ---- «Quando ti alleni?»: una volta sola per scheda ---- */
// `fino`: dopo quell'ora il momento è passato, e in Home torna il solito «Palestra?», senza commenti
const MOMENTI = {
    mattino: { t: 'Al mattino', fino: 13 }, pomeriggio: { t: 'Nel pomeriggio', fino: 19 },
    lavoro: { t: 'Dopo il lavoro', fino: 24 }, sera: { t: 'La sera', fino: 24 },
};
const scelta = (k) => r(MOMENTI[k].t, nodo([MOMENTI[k].t + '…', 'Affare fatto!!'], [], { mostra: [1, 'atleta'] }), {}, { quando: k });
export const QUANDO = nodo(['Quando ti alleni?'], [
    scelta('mattino'), r('Più tardi', nodo(['Quando?'], ['pomeriggio', 'lavoro', 'sera'].map(scelta))), r('Non ora', QUI, {}, { no: true }),
]);

// La proposta di adesso, o null. `scheda` = docId dell'allenamento da fare oggi (non iniziato); `occupato` = c'è già qualcosa in sospeso
export const proposta = (u, { scheda = null, occupato = false } = {}, adesso = Date.now()) => {
    const oggi = ymd(adesso), l = u?.legame || {}, g = u?.giorni || {}, umore = g[oggi]?.umore;
    if (occupato || !scheda || !Object.keys(g).some((d) => d < oggi)) return null;                    // mai il primo giorno
    if (da(l.detta, oggi) <= 1 || da(l.zitta, oggi) < SILENZIO || da(l.ritorno?.data, oggi) === 0) return null;   // una al giorno, mai due giorni di fila
    if (umore === 'meh' || umore === 'male') return null;
    if (l.scheda?.id !== scheda || l.scheda.chiesto || l.scheda.quando || da(l.scheda.dal, oggi) < 1) return null;   // dal secondo giorno con quella scheda
    return QUANDO;
};

// Il momento scelto per questa scheda, da dire al posto di «Palestra?»
export const momentoDi = (u, scheda, adesso = Date.now()) => {
    const s = u?.legame?.scheda, m = s && s.id === scheda && MOMENTI[s.quando];
    return m && new Date(adesso).getHours() < m.fino ? m.t + '…' : null;
};

/* ---- Il ritorno ---- */
// Il giorno del ritorno, dopo la prima cosa segnata, il cuore batte una volta. Non se la persona ha detto che non sta bene
export const ripartenza = (log, adesso = Date.now()) => {
    const u = log.tools?.urbios, t = u?.legame?.ritorno, oggi = ymd(adesso);
    if (!t || t.fatto || t.data !== oggi || u.giorni?.[oggi]?.umore !== 'bene') return null;
    const segnato = Object.keys(log.meals).some((k) => k.endsWith('|' + oggi)) || Object.keys(log.sessions).some((k) => k.endsWith('|' + oggi) && setsDone(log, k))
        || arr(log.tools.notes).some((n) => ymd(n.at) === oggi);
    return segnato ? { ...fine('E si riparte!!'), mostra: [0, 'cuore'], accade: { ripartito: true } } : null;
};

/* ---- I traguardi: totali, mai giorni di fila ---- */
// Allenamenti della scheda completati, ognuno una volta sola. Di una scheda che non c'è più vale quello che è rimasto nel diario
export const allenamentiFatti = (log, getDoc) => {
    const doc = new Map(), fatti = new Set();
    for (const k of Object.keys(log.sessions)) {
        const [id, w, d] = k.split('|'), n = setsDone(log, k);
        if (!n) continue;
        if (!doc.has(id)) doc.set(id, getDoc(id));
        const giorno = arr(arr(doc.get(id)?.body?.settimane)[w]?.giorni)[d];
        if (!giorno || n >= daySets(giorno)) fatti.add(`${id}|${w}|${d}`);
    }
    return fatti.size;
};
const eTraguardo = (n) => n === 1 || n === 5 || (n > 0 && n % 10 === 0);
// Le battute di fine allenamento; se il numero è un traguardo nuovo si apre col cuore (i fuochi ci sono già nella schermata di prima)
export const conTraguardo = (dopo, log, getDoc) => {
    const n = allenamentiFatti(log, getDoc);
    if (!eTraguardo(n) || n <= (log.tools?.urbios?.legame?.traguardo || 0)) return dopo;
    return { ...dopo, dice: [...(n === 1 ? ['La prima è fatta!!', 'E resta tua!'] : [`${n} volte palestra!!`, 'E restano tue!']), ...dopo.dice.slice(1)], mostra: [0, 'cuore'], accade: { traguardo: n } };
};
