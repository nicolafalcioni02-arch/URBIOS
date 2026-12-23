// Hacker mode, azioni — i sostituti di un alimento del piano: metterli, toglierli, usarli, leggerli.
import { genId, voceDa } from '../../rotta/logic/dieta';
import { SUB_MODES, subWeight, suggestSubs, swapSub } from '../../components/patient/diet/guided/guidedLogic';
import { foodValues } from '../../ai/foodMatcher';
import { archivioAlimenti } from '../../rotta/logic/dieta';
import { errore, it, normalize, num, r, sotto, tabella } from './comune';
import { cercaVoci, conGiorni, dove, haNome, suPiano, vociDi } from './piano';
import { quale } from './nutrienti';

const MODI = { kcal: 'kcal', calorie: 'kcal', proteine: 'p', carboidrati: 'c', grassi: 'f' };
const nomeModo = (v) => (SUB_MODES.find((m) => m.val === v)?.label || 'Stesse kcal').toLowerCase();
const PARITA = '(?: a parit[aà] di (kcal|calorie|proteine|carboidrati|grassi))?';
const scritto = (nome) => errore(`Nel piano non c’è «${nome}»`, 'mostra dieta  per giorni e pasti');

// riscrive le voci trovate: fn(voce) → voce
const suVoci = (x, trovate, fn) => {
    const chi = new Set(trovate.map((y) => y.v));
    return x.giorni.map((g) => ({ ...g, meals: g.meals.map((m) => ({ ...m, items: (m.items || []).map((v) => (chi.has(v) ? fn(v) : v)) })) }));
};
const metti = (c, x, doveTesto, nuovo, modo, riga) => {
    const { nome, trovate } = cercaVoci(x, doveTesto);
    if (!trovate.length) return scritto(nome);
    const { uno, esito } = quale(c.db, nuovo, riga);
    if (!uno) return esito;
    const val = MODI[modo?.toLowerCase()] || 'kcal', v100 = foodValues(uno);
    const grammi = subWeight(trovate[0].v, v100, val);
    if (!grammi) return errore(`${uno.name} non ha ${nomeModo(val).replace(/^stess\w /, '')}: non si può calcolare la quantità`);
    const giorni = suVoci(x, trovate, (v) => ({ ...v, subs: [...(v.subs || []).filter((s) => s.name !== uno.name), { id: genId(), name: uno.name, weight: subWeight(v, v100, val), ...v100, mode: val }] }));
    return conGiorni(c, x, giorni, 'sostituto nel piano', `al posto di ${trovate[0].v.name} ${it(num(trovate[0].v.weight))} g: ${uno.name} ${it(grammi)} g`, [`${nomeModo(val)}${trovate.length > 1 ? ` · messo in ${trovate.length} punti del piano` : ''}`]);
};

export const SOSTITUTI = [
    suPiano(new RegExp(`^(?:aggiungi |metti )?(?:il )?sostituto(?: (?:a|al|di|per))? (.+?) ?: ?(.+?)${PARITA}$`, 'i'), 'sostituto latte: latte di capra', 'mettere un sostituto accanto a un alimento', (m, c, x) => metti(c, x, m[1], m[2], m[3], (n) => `sostituto ${m[1]}: ${n}`), { libero: true }),
    suPiano(new RegExp(`^(?:aggiungi|metti) (.+?) come sostituto (?:di|a|al|per) (.+?)${PARITA}$`, 'i'), 'aggiungi latte di pecora come sostituto di latte', 'la stessa cosa, detta al contrario', (m, c, x) => metti(c, x, m[2], m[1], m[3], (n) => `aggiungi ${n} come sostituto di ${m[2]}`), { libero: true }),
    suPiano(new RegExp('^sostituti (?:di |del |per )?(.+?) a parit[aà] di (kcal|calorie|proteine|carboidrati|grassi)$', 'i'), 'sostituti di latte a parità di proteine', 'ricalcolare i grammi dei sostituti', (m, c, x) => {
        const { nome, trovate } = cercaVoci(x, m[1]), val = MODI[m[2].toLowerCase()];
        const con = trovate.filter((y) => y.v.subs?.length);
        if (!con.length) return errore(`«${nome}» non ha sostituti nel piano`);
        const giorni = suVoci(x, con, (v) => ({ ...v, subs: v.subs.map((s) => ({ ...s, mode: val, weight: subWeight(v, s, val) })) }));
        return conGiorni(c, x, giorni, 'quantità dei sostituti', `sostituti di ${con[0].v.name}: ${nomeModo(val)}`);
    }, { libero: true }),
    suPiano(/^(?:togli|elimina|cancella|rimuovi)(?: il)? sostituto (?:(.+) (?:da|dal|dalla) |(.+?) (?:a|al|di|per) )(.+)$/i, 'togli sostituto latte di capra da latte', 'togliere un sostituto', (m, c, x) => {
        const via = m[1] || m[2], { nome, trovate } = cercaVoci(x, m[3]);
        const con = trovate.filter((y) => y.v.subs?.some((s) => haNome(s, via)));
        if (!con.length) return errore(`«${via}» non è fra i sostituti di «${nome}»`);
        return conGiorni(c, x, suVoci(x, con, (v) => ({ ...v, subs: v.subs.filter((s) => !haNome(s, via)) })), 'sostituto tolto', `tolto il sostituto ${via} da ${con[0].v.name}`);
    }, { libero: true }),
    suPiano(/^(?:togli|elimina|cancella|rimuovi)(?: tutti)?(?: i)? sostituti(?: (?:da|dal|di|del|a) (.+))?$/i, 'togli sostituti da latte', 'togliere tutti i sostituti', (m, c, x) => {
        const trovate = (m[1] ? cercaVoci(x, m[1]).trovate : vociDi(x, dove('', x))).filter((y) => y.v.subs?.length);
        if (!trovate.length) return errore('Non ci sono sostituti da togliere');
        return conGiorni(c, x, suVoci(x, trovate, ({ subs, ...v }) => v), 'sostituti tolti', `tolti i sostituti${m[1] ? ` di ${trovate[0].v.name}` : ` di ${trovate.length} alimenti`}`);
    }, { libero: true }),
    suPiano(/^(?:usa|metti) (.+?) (?:al posto|invece) (?:di |del |della )?(.+)$/i, 'usa latte di capra al posto di latte', 'far diventare principale un sostituto', (m, c, x) => {
        const { trovate } = cercaVoci(x, m[2]);
        const con = trovate.filter((y) => y.v.subs?.some((s) => haNome(s, m[1])));
        if (!con.length) return errore(`«${m[1]}» non è fra i sostituti di «${m[2]}»`, `sostituisci ${m[2]} con ${m[1]}  per cambiarlo nel piano`);
        const chi = new Set(con.map((y) => y.v));
        const giorni = x.giorni.map((g) => g.meals.reduce((gg, y) => (y.items || []).filter((v) => chi.has(v)).reduce((acc, v) => swapSub([acc], g.id, y.id, v.id, v.subs.find((s) => haNome(s, m[1])).id)[0], gg), g));
        return conGiorni(c, x, giorni, 'sostituto usato', `ora nel piano c’è ${m[1]} al posto di ${con[0].v.name}, che resta fra i sostituti`);
    }, { libero: true }),
    suPiano(/^(?:(?:mostra|leggi|vedi|quali) )?(?:(?:sono )?i )?sostituti(?: (?:ci sono )?(?:(?:di|del|della|per|a|al|nel) )?(.+))?$/i, 'sostituti', 'leggere i sostituti del piano', (m, c, x) => {
        const trovate = (m[1] ? (dove(m[1], x) ? vociDi(x, dove(m[1], x)) : cercaVoci(x, m[1]).trovate) : vociDi(x, dove('', x))).filter((y) => y.v.subs?.some((s) => s.name));
        if (!trovate.length) return errore('Qui non ci sono sostituti', 'sostituto latte: yogurt  per metterne uno');
        return { righe: [r('Sostituti del piano', 'acc'), ...tabella([['giorno', 'pasto', 'alimento', 'sostituto', 'grammi', 'criterio'], ...trovate.flatMap((y) => y.v.subs.filter((s) => s.name).map((s) => [x.giorni[y.giorno].title, y.pasto.title, `${y.v.name} ${it(num(y.v.weight))} g`, s.name, it(num(s.weight)), nomeModo(s.mode)]))]), sotto('micronutrienti sostituti  per confrontarli')] };
    }, { leggi: true, libero: true }),
    suPiano(/^alternative (?:a|al|di|per) (.+)$/i, 'alternative a latte', 'alimenti della stessa categoria, a parità di kcal', (m, c, x) => {
        const { nome, trovate } = cercaVoci(x, m[1]);
        if (!trovate.length) return scritto(nome);
        const v = trovate[0].v, l = suggestSubs(v, archivioAlimenti(c.db), 12);
        return { righe: [r(`Stessa categoria di ${v.name}, a parità di kcal con ${it(num(v.weight))} g`, 'acc'), ...tabella([['alimento', 'grammi', 'proteine', 'carboidrati', 'grassi'], ...l.map((f) => { const n = foodValues(f), g = subWeight(v, n, 'kcal'), di = (k) => `${it((n[k] * g) / 100, 1)} g`; return [f.name, it(g), di('p'), di('c'), di('f')]; })]), sotto(`per metterne uno: sostituto ${normalize(nome)}: <nome>`)] };
    }, { leggi: true, libero: true }),
];
