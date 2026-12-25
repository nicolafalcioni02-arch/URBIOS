// Il backup: diario e piani in un file che il paziente tiene dove vuole (D-27). Funzioni senza UI, provate in `test/backup.test.js`.
// Il file NON è cifrato e NON porta le chiavi per scrivere al professionista: su un telefono nuovo arrivano di nuovo col piano.
// Ogni backup ha un numero che cresce sempre: l'elenco { n, at } sta nel diario, `tools.backup`, e viaggia nel file.
import { testo, numero, dataOk } from '../connect/scambio/validare.js';
import { controlla } from '../connect/offline/formato.js';
import { arr, setsDone, ymd } from './ui/logic.js';

const TIPO = 'urbios-backup', VERSIONE = 1, GIORNO = 86400000, OGNI = 14;
export const MAX_BACKUP = 40 * 1024 * 1024;
const VIETATI = new Set(['__proto__', 'constructor', 'prototype']);
const oggetto = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

export const nomeFile = (n, nome, at) => [`${n})URBIOS`, String(nome || '').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, ''), 'backup', ymd(at).split('-').reverse().join('-')].filter(Boolean).join('_') + '.json';

/* ---- lettura: il file arriva da fuori, si tiene solo ciò che ha la forma giusta (una voce storta bloccherebbe le schermate) ---- */
const pulito = (v, giu = 0) => {
    if (typeof v === 'string') return testo(v, 10000);
    if (!v || typeof v !== 'object') return v;
    if (giu > 10) return null;
    if (Array.isArray(v)) return v.map((x) => pulito(x, giu + 1));
    return Object.fromEntries(Object.entries(v).filter(([k]) => !VIETATI.has(k)).map(([k, x]) => [k, pulito(x, giu + 1)]));
};
const tieni = (o, ok) => Object.fromEntries(Object.entries(oggetto(o) ? o : {}).filter(([k, v]) => ok(v, k)));
const oggetti = (l) => Array.isArray(l) && l.every(oggetto);
const seCe = (x, ok) => x === undefined || ok(x);
const piatto = (o, tranne) => Object.entries(o).every(([k, v]) => v === null || typeof v !== 'object' || k === tranne);
const serie = (l) => oggetti(l) && l.every((s) => piatto(s, 'drop') && seCe(s.drop, (d) => oggetti(d) && d.every((x) => piatto(x))));
const delGiorno = (k) => dataOk(k.split('|').pop());
const scritte = (o) => oggetto(o) && Object.values(o).every((v) => typeof v === 'string');
const voci = (l) => oggetti(l) && l.every((v) => piatto(v, 'mm') && seCe(v.mm, (m) => m === null || oggetto(m)));
const STRUMENTI = { notes: (l) => oggetti(l) && l.every((x) => piatto(x)), notePiano: (l) => oggetti(l) && l.every((x) => piatto(x)), buys: oggetti, stores: Array.isArray, shop: oggetto, cfg: oggetto, prods: oggetto, links: oggetto, info: oggetto, bozze: oggetto,
    urbios: (u) => oggetto(u) && oggetto(u.giorni) && Object.values(u.giorni).every(oggetto), visit: (v) => v === null || dataOk(v), backup: (l) => oggetti(l) && l.every((x) => Number.isInteger(x.n) && x.n > 0 && Number.isFinite(x.at)) };
const diario = (x) => {
    const l = pulito(oggetto(x) ? x : {});
    return {
        sessions: tieni(l.sessions, (s, k) => delGiorno(k) && oggetto(s) && oggetto(s.sets) && Object.values(s.sets).every(serie) && seCe(s.nomi, (n) => oggetto(n) && seCe(n.es, scritte) && piatto(n, 'es'))),
        meals: tieni(l.meals, (m, k) => delGiorno(k) && oggetto(m) && seCe(m.list, voci) && seCe(m.items, Array.isArray) && seCe(m.nomi, scritte)),
        extras: tieni(l.extras, (e, k) => dataOk(k) && voci(e)),
        weights: arr(l.weights).filter((p) => oggetto(p) && dataOk(p.date) && numero(p.kg, 1, 500) !== null),
        hist: Object.assign(Object.create(null), tieni(l.hist, (h) => oggetti(h) && h.every((g) => dataOk(g.date) && serie(g.sets)))),
        last: Object.assign(Object.create(null), tieni(l.last, Number.isFinite)),
        tools: tieni(l.tools, (v, k) => !STRUMENTI[k] || STRUMENTI[k](v)),
    };
};
// → { n, at, nome, limite, log, docs }, oppure un errore: NON_BACKUP · ROVINATO · PIU_NUOVO
export const leggiBackup = (scritto) => {
    let x;
    try { x = JSON.parse(scritto); } catch { throw new Error(String(scritto).slice(0, 60).includes(TIPO) ? 'ROVINATO' : 'NON_BACKUP'); }
    if (!oggetto(x) || x.tipo !== TIPO) throw new Error('NON_BACKUP');
    if (x.v > VERSIONE) throw new Error('PIU_NUOVO');
    if (!Number.isInteger(x.n) || x.n < 1 || x.n > 1e6 || !numero(x.at, 1, 1e14) || !oggetto(x.log) || !Array.isArray(x.docs)) throw new Error('ROVINATO');
    // un piano storto si salta: il professionista lo può rimandare, il diario no
    const docs = x.docs.slice(0, 500).flatMap((d) => { try { return [controlla({ ...d, v: 1, t: 'doc.put', ref: 'b'.repeat(22) })]; } catch { return []; } });
    return { n: x.n, at: x.at, nome: testo(x.nome, 40), limite: numero(x.limite, 0, 1e14) ?? 0, log: diario(x.log), docs };
};

const giorni = (log) => [...Object.keys(log.sessions).filter((k) => setsDone(log, k)), ...Object.keys(log.meals)].map((k) => k.split('|').pop()).concat(Object.keys(log.extras), log.weights.map((p) => p.date)).filter(dataOk).sort();

// `log()` il diario · `aggiorna(fn)` lo cambia e salva · `documenti()` i piani · `aggiungi(m)` un piano, se è più recente
// `limite()` e `riprendi(limite)`: da quando si può scrivere al professionista di adesso (vedi scambio.js)
export const creaBackup = ({ log, aggiorna, documenti, aggiungi, limite = () => 0, riprendi = () => {} }) => {
    const fatti = () => arr(log().tools?.backup), ultimo = () => fatti()[fatti().length - 1] || null;
    return {
        ultimo,
        // ogni 14 giorni, se nel frattempo si è segnato qualcosa. Chi non lo fa se lo risente un giorno su tre, non a ogni apertura
        daFare(now = Date.now()) {
            const g = giorni(log()), u = ultimo();
            if (!g.length || (u && g[g.length - 1] < ymd(u.at))) return false;
            const passati = Math.floor((now - (u ? u.at : Date.parse(g[0]))) / GIORNO);
            return passati >= OGNI && (passati - OGNI) % 3 === 0;
        },
        // Il file pronto. Il numero è preso solo con `fatto()`: chi annulla non lo consuma
        prepara(nome, at = Date.now()) {
            const n = (ultimo()?.n || 0) + 1, l = log();
            const docs = documenti().map(({ docId, kind, rev, parentRev = null, title, at: del, body }) => ({ docId, kind, rev, parentRev, title, at: del, body }));
            return { n, at, nome: nomeFile(n, nome, at), testo: JSON.stringify({ tipo: TIPO, v: VERSIONE, n, at, nome: nome || '', limite: limite(), log: { ...l, tools: { ...l.tools, backup: [...fatti(), { n, at }] } }, docs }) };
        },
        fatto: ({ n, at }) => aggiorna((l) => { l.tools.backup = [...arr(l.tools.backup).filter((x) => x.n !== n), { n, at }].slice(-60); }),
        // cosa succede a caricarlo: `vecchio` = ce n'è uno fatto dopo · `pieno` = qui c'è un diario, che verrebbe sostituito
        confronta: (b) => { const u = ultimo(); return { vecchio: !!u && (b.n < u.n || b.at < u.at), pieno: giorni(log()).length > 0, ultimo: u }; },
        // Il diario del file prende il posto di quello di qui. I piani si aggiungono soltanto, e la numerazione non torna mai indietro
        async carica(b) {
            b.docs.forEach(aggiungi);
            riprendi(b.limite);
            const elenco = new Map([...arr(b.log.tools.backup), { n: b.n, at: b.at }, ...fatti()].map((x) => [x.n, { n: x.n, at: x.at }]));
            await aggiorna((l) => Object.assign(l, b.log, { tools: { ...b.log.tools, backup: [...elenco.values()].sort((x, y) => x.n - y.n).slice(-60) } }));
        },
    };
};
