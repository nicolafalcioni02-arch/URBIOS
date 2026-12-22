// Dalle righe lette agli alimenti e agli esercizi dell'app. L'abbinamento incerto si mostra e si sceglie; senza scelta la voce resta testo.
import { buildIndex, foodValues, matchFood, normalize, searchFoods } from '../../ai/foodMatcher';
import { findCatalogEntry, normName } from '../../components/patient/training/logic/exerciseMedia';
import { distanza } from '../logic/base';

const indici = new WeakMap();
export const indice = (lista) => { if (!indici.has(lista)) indici.set(lista, buildIndex(lista)); return indici.get(lista); };

// parole di tutti i giorni → voce dell'archivio alimenti di serie, provata per prima. Restano da confermare: possono voler dire altro.
const COMUNI = [
    [/^olio$|^olio (?:di oliva|e?vo)$/, 'olio di oliva extra vergine'], [/^latte$/, 'latte di vacca pastorizzato parzialmente scremato'], [/^uov[oa]$/, 'uova di gallina intero', 1], [/^pane$/, 'pane comune'],
    [/^pasta$/, 'pasta di semola cruda'], [/^riso$/, 'riso brillato crudo'], [/^avena$|fiocchi (?:di|d) avena/, 'fiocchi avena', 1], [/^ceci$/, 'ceci secchi'], [/^lenticchie$/, 'lenticchie secche'], [/^fagioli$/, 'fagioli secchi'],
    [/^vino(?: rosso)?$/, 'bevanda alcolica vino da pasto rosso'], [/^vino bianco$/, 'bevanda alcolica vino da pasto bianco'], [/^birra(?: piccola| media)?$/, 'bevanda alcolica birra chiara'],
];
// bevande che l'archivio di serie ha solo in polvere o non ha: i grammi scritti sarebbero di un'altra cosa
const TAZZE = /^(?:caffe|te|tisana|camomilla|cappuccino|orzo|ginseng)(?: (?:verde|nero|amaro|macchiato|decaffeinato|lungo|deca|zuccherato|senza zucchero))*$/;
const radice = (w) => (w.length > 3 ? w.replace(/[aeio]$/, '') : w);
const capo = (food) => radice(normalize(food.name).split(' ')[0] || '');

// «mandorle» → prima le mandorle, poi la pasta di mandorle: davanti chi comincia con la parola scritta, e la voce di tutti i giorni se c'è
export const cerca = (q, lista, n = 8) => {
    const s = normalize(q), prima = radice(s.split(' ')[0] || ''), c = COMUNI.find(([re]) => re.test(s)), solito = c && matchFood(c[1], indice(lista)).best;
    const voto = (x) => (solito && x.name === solito.name ? 0 : !capo(x).startsWith(prima) ? 3 : /^[^ ,]+(?:,|$)/.test(x.name) ? 1 : 2);
    return [...new Map([...(solito ? [solito] : []), ...searchFoods(q, indice(lista), n * 4)].map((x) => [x.name, x])).values()].map((x, i) => [x, voto(x), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).slice(0, n).map(([x]) => x);
};

// una lettera sbagliata: «zuchine» → «zucchine», solo verso parole che l'archivio conosce
const vocabolari = new WeakMap();
const correggi = (nome, lista) => {
    if (!vocabolari.has(lista)) vocabolari.set(lista, new Set(lista.flatMap((x) => normalize(x.name).split(' ')).filter((w) => w.length > 4)));
    const v = vocabolari.get(lista);
    return normalize(nome).split(' ').map((w) => { if (w.length < 5 || v.has(w) || [...v].some((x) => radice(x) === radice(w))) return w; return [...v].find((x) => distanza(x, w, 1) <= 1) || w; }).join(' ');
};

export const abbinaAlimento = (nome, foodDB, delPiano = []) => {
    const scritto = normalize(nome), n = correggi(nome, foodDB), corretto = n !== scritto;
    const parole = n.split(' ').map(radice);
    // «ok» solo se tutte le parole scritte ci sono e l'alimento principale è proprio quello: «ceci» non è «pasta ai ceci»
    const netto = (m) => m.status === 'ok' && m.coverage >= 0.99 && parole.includes(capo(m.best)) && !corretto;
    // prima gli alimenti già nel piano: chi scrive il diario parla di quelli
    if (delPiano.length) {
        const m = matchFood(n, indice(delPiano));
        if (m.best && m.coverage >= 0.99 && m.score >= 0.5 && parole.includes(capo(m.best))) return { stato: netto(m) ? 'ok' : 'scegli', scelta: m.best, alternative: m.alternatives, delPiano: true };
    }
    if (TAZZE.test(n) || TAZZE.test(scritto)) return { stato: 'no', scelta: null, alternative: [] };
    const c = COMUNI.find(([re]) => re.test(n));
    const m = matchFood(c ? c[1] : n, indice(foodDB));
    if (!m.best) return { stato: 'no', scelta: null, alternative: m.alternatives.slice(0, 4) };
    if ((!c && netto(m)) || (c?.[2] && !corretto)) return { stato: 'ok', scelta: m.best, alternative: m.alternatives };
    // l'alternativa che comincia con ciò che è scritto viene prima; se nessuna lo fa, si sceglie dall'elenco
    const giusta = c ? m.best : m.alternatives.find((x) => parole.includes(capo(x)));
    return giusta && m.coverage >= 0.5 ? { stato: 'scegli', scelta: giusta, alternative: m.alternatives } : { stato: 'no', scelta: null, alternative: m.alternatives };
};
export const abbinaEsercizio = (nome, exDB, dellaScheda = []) => {
    const k = normName(nome), voce = (x) => ({ name: x.name, group: x.group || '' });
    const uguale = dellaScheda.find((e) => normName(e.name) === k);
    if (uguale) return { stato: 'ok', scelta: voce(uguale), alternative: [] };
    const cat = findCatalogEntry(nome);
    if (cat) return { stato: 'ok', scelta: voce(cat), alternative: [] };
    if (dellaScheda.length) { const m = matchFood(nome, indice(dellaScheda)); if (m.best && m.coverage >= 0.5) return { stato: m.status === 'ok' ? 'ok' : 'scegli', scelta: voce(m.best), alternative: m.alternatives.map(voce) }; }
    const storpio = [...dellaScheda, ...exDB].find((x) => normName(x.name).length > 6 && distanza(normName(x.name), k, 2) <= 2);
    if (storpio) return { stato: 'scegli', scelta: voce(storpio), alternative: [voce(storpio)] };
    const m = matchFood(nome, indice(exDB));
    return m.best ? { stato: m.status === 'ok' ? 'ok' : 'scegli', scelta: voce(m.best), alternative: m.alternatives.map(voce) } : { stato: 'no', scelta: null, alternative: m.alternatives.map(voce) };
};

// contesto: { foodDB, exDB, piano(data) → alimenti, scheda(data) → esercizi }
export const abbina = (righe, ctx) =>
    righe.map((r) => {
        if (r.tipo === 'alimento') return { ...r, match: abbinaAlimento(r.nome, ctx.foodDB, ctx.piano?.(r.data) || []) };
        if (r.tipo === 'esercizio') return { ...r, match: abbinaEsercizio(r.nome, ctx.exDB, ctx.scheda?.(r.data) || []) };
        return r;
    });

// Riga confermata → voce del diario. `per100` c'è solo se l'abbinamento è certo o scelto E i grammi si sanno: altrimenti «non calcolata».
export const voceDaRiga = (r) => {
    const base = { data: r.data, tipo: r.tipo, ...(r.pasto ? { pasto: r.pasto } : {}), ...(r.ora ? { ora: r.ora } : {}), ...(r.seduta ? { seduta: r.seduta } : {}), nota_testo: r.testo, ...(r.nota && r.nota !== r.testo ? { nota: r.nota } : {}) };
    if (r.tipo === 'alimento') {
        const ok = r.match?.stato === 'ok' && r.match.scelta;
        return { ...base, nome: ok ? r.match.scelta.name : r.nome, grammi: r.grammi ?? null, riconosciuto: !!ok, ...(r.occhio ? { occhio: true } : {}), per100: ok && r.grammi > 0 ? foodValues(r.match.scelta) : null };
    }
    if (r.tipo === 'esercizio') { const ok = r.match?.stato === 'ok' && r.match.scelta; return { ...base, nome: ok ? r.match.scelta.name : r.nome, riconosciuto: !!ok, serie: r.serie || [], ...(r.minuti ? { minuti: r.minuti } : {}), ...(r.km ? { km: r.km } : {}), ...(r.rpe ? { rpe: r.rpe } : {}) }; }
    if (r.tipo === 'peso') return { ...base, kg: r.kg };
    if (r.tipo === 'seduta') return { ...base, ...(r.minuti ? { minuti: r.minuti } : {}), ...(r.rpe ? { rpe: r.rpe } : {}) };
    return base;
};
