// Hacker mode, azioni — lavorare sul piano a blocchi: copiare, spostare, scambiare giorni e pasti,
// scalare le quantità, lo stesso alimento in più giorni, lista della spesa.
import { genId, nuovaVersione, voceDa, dayTotals } from '../../rotta/logic/dieta';
import { scaleDayTo } from '../../components/patient/diet/guided/guidedLogic';
import { getSchede } from '../../components/patient/training/logic/trainingModel';
import { conferma, dire, errore, it, leggo, nomePaziente, normalize, num, r, scriviP, sotto, tabella, trovaPaziente } from './comune';
import { cercaVoci, conGiorni, conNome, copiaPasto, dove, mappaPasti, pastiDi, stessoPasto, suPiano, totale, ultimo, vociDi } from './piano';
import { quale } from './nutrienti';

const SEMPRE = { libero: true, vago: true };
const titolo = (s) => s[0].toUpperCase() + s.slice(1);
const vuoto = (g) => !g.meals.some((m) => (m.items || []).length);
const copiaGiorno = (g) => ({ ...g, id: genId(), meals: g.meals.map((m) => copiaPasto(m, genId)) });
const chiedi = (serve, esito, domanda) => (serve ? conferma(esito, domanda) : esito);

// «giorno 1 su giorno 2»: prova i punti in cui la frase si può tagliare, dai più chiari
const SEPARATORI = ['su|sui|sulla|sulle|sul', 'in', 'a|al|alla|ai', 'nel|nella|nei|nelle'];
const tagli = (testo) => SEPARATORI.flatMap((s) => [...testo.matchAll(new RegExp(` (?:${s}) `, 'gi'))].map((m) => [testo.slice(0, m.index), testo.slice(m.index + m[0].length)]));

const sostituisciPasti = (x, giorni, k, nome, voci) => {
    const g = giorni[k], c = g.meals.findIndex((m) => stessoPasto(m.title, nome));
    const items = copiaPasto({ items: voci }, genId).items;
    giorni[k] = { ...g, meals: c >= 0 ? g.meals.map((m, i) => (i === c ? { ...m, items } : m)) : [...g.meals, { id: genId(), title: titolo(nome), items }] };
};
const occupato = (g, nome) => g.meals.some((m) => stessoPasto(m.title, nome) && (m.items || []).length);

// copia su un altro punto dello stesso piano
const copiaQui = (c, x, a, b) => {
    const giorni = [...x.giorni];
    if (!a.pasto) {
        if (a.giorni.length !== 1) return errore('Si copia un giorno alla volta: copia giorno 1 su giorno 2', 'copia settimana  per tutti i giorni');
        if (b.pasto) return errore('Un giorno intero non entra in un pasto');
        const [da] = a.giorni, verso = b.giorni.filter((i) => i !== da);
        if (!verso.length) return errore('È lo stesso giorno');
        verso.forEach((i) => { giorni[i] = { ...giorni[i], meals: x.giorni[da].meals.map((m) => copiaPasto(m, genId)) }; });
        const pieni = verso.filter((i) => !vuoto(x.giorni[i]));
        const frase = `«${x.giorni[da].title}» copiato su ${verso.map((i) => `«${x.giorni[i].title}»`).join(', ')}`;
        return chiedi(pieni.length, conGiorni(c, x, giorni, 'giorno copiato', frase), `Sovrascrivo i pasti di ${pieni.map((i) => `«${x.giorni[i].title}»`).join(', ')}?`);
    }
    const da = a.esplicito && a.giorni.length === 1 ? a.giorni[0] : a.giorni.find((i) => occupato(x.giorni[i], a.pasto)) ?? a.giorni[0];
    const voci = pastiDi(x, da, a.pasto).flatMap((m) => m.items || []);
    if (!voci.length) return errore(`${titolo(a.pasto)} di «${x.giorni[da].title}» è vuoto`);
    const nome = b.pasto || a.pasto;
    const verso = (b.esplicito ? b.giorni : b.pasto ? [da] : []).filter((i) => !(i === da && stessoPasto(nome, a.pasto)));
    if (!verso.length) return errore('Dove? copia pranzo giorno 1 su giorno 2 · copia pranzo in cena');
    const pieni = verso.filter((i) => occupato(x.giorni[i], nome));
    verso.forEach((i) => sostituisciPasti(x, giorni, i, nome, voci));
    const frase = `copiato ${a.pasto} di «${x.giorni[da].title}» in ${nome} di ${verso.map((i) => `«${x.giorni[i].title}»`).join(', ')}`;
    return chiedi(pieni.length, conGiorni(c, x, giorni, 'pasto copiato', frase, [`${it(totale(voci))} kcal`]), `Sovrascrivo ${nome} in ${pieni.length > 1 ? `${pieni.length} giorni` : `«${x.giorni[pieni[0]]?.title}»`}?`);
};
// copia sul piano di un altro paziente
const copiaA = (c, x, a, p) => {
    const y = ultimo(p);
    if (!y) return errore(`${nomePaziente(p)} non ha un piano`, `nuova dieta 1800 di ${nomePaziente(p)}`);
    const nota = ['allergie, preferenze e quantità vanno ricontrollate da te'];
    const scrivi = (giorni, testo, frase) => ({ ...conGiorni({ ...c, p }, y, giorni, testo, frase, nota), pid: c.p.id });
    if (!a.pasto) {
        const nuovi = a.giorni.map((i) => copiaGiorno(x.giorni[i]));
        return scrivi([...y.giorni, ...nuovi], 'giorno copiato', `${a.detto} aggiunto al piano di ${nomePaziente(p)}`);
    }
    const da = a.giorni.find((i) => occupato(x.giorni[i], a.pasto)), giorni = [...y.giorni];
    if (da === undefined) return errore(`${titolo(a.pasto)} è vuoto`);
    const pieno = occupato(y.giorni[0], a.pasto);
    sostituisciPasti(y, giorni, 0, a.pasto, pastiDi(x, da, a.pasto).flatMap((m) => m.items || []));
    return chiedi(pieno, scrivi(giorni, 'pasto copiato', `copiato ${a.pasto} nel primo giorno di ${nomePaziente(p)}`), `Sovrascrivo ${a.pasto} nel piano di ${nomePaziente(p)}?`);
};
const copia = suPiano(/^(?:copia|ricopia|replica|duplica) (?:(?:il|la|lo) )?(.+)$/i, 'copia giorno 1 su giorno 2', 'copiare un giorno o un pasto (anche su un altro paziente)', (m, c, x) => {
    for (const [da, verso] of tagli(m[1])) {
        const a = dove(da, x);
        if (!a) continue;
        const b = dove(verso, x);
        if (b) return copiaQui(c, x, a, b);
        const p = trovaPaziente(verso, c.db);
        if (p && p.id !== c.p.id) return copiaA(c, x, a, p);
    }
    const a = /^(giorno \S+|lunedi|lunedì|martedi|martedì|mercoledi|mercoledì|giovedi|giovedì|venerdi|venerdì|sabato|domenica)$/i.test(m[1]) && dove(m[1], x);
    return a ? conGiorni(c, x, [...x.giorni, { ...copiaGiorno(x.giorni[a.giorni[0]]), title: `${x.giorni[a.giorni[0]].title} (copia)` }], 'giorno copiato', `copiato «${x.giorni[a.giorni[0]].title}»`) : null;
}, SEMPRE);

const settimana = suPiano(/^(?:copia|duplica|ripeti)(?: la)? settimana(?: (?:a|su|per) (.+))?$/i, 'copia settimana a Pino', 'copiare tutti i giorni (o la settimana della scheda)', (m, c, x) => {
    const schede = getSchede(c.p).length, p = m[1] && trovaPaziente(m[1], c.db);
    // «duplica settimana» da solo, con una scheda, resta la settimana di allenamento
    if ((m[1] && (!p || p.id === c.p.id)) || (!m[1] && schede && /^duplica/i.test(m[0]))) return null;
    if (schede) return { righe: [r('Quale settimana?', 'warn'), { t: '', prova: p ? [`copia dieta a ${p.nome}`, `copia scheda a ${p.nome}`] : ['raddoppia i giorni', 'duplica settimana scheda'] }] };
    if (p) return scriviP(p, nuovaVersione(p, x)[0], 'piano copiato', `Tutti i giorni di «${x.visita.dettagli?.diet_meta?.name || 'piano'}» copiati su ${nomePaziente(p)}`, ['allergie, preferenze e quantità vanno ricontrollate da te']);
    return raddoppia(c, x);
}, SEMPRE);
const raddoppia = (c, x) => (x.giorni.length > 7 ? errore('Il piano ha già più di 7 giorni') : conGiorni(c, x, [...x.giorni, ...x.giorni.map((g) => ({ ...copiaGiorno(g), title: `${g.title} (2)` }))], 'giorni copiati', `i ${x.giorni.length} giorni del piano ora sono ${x.giorni.length * 2}`));

const GIORNI_SETTIMANA = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
const blocchi = [
    suPiano(/^raddoppia(?: i)? giorni$/i, 'raddoppia i giorni', 'aggiungere una copia di tutti i giorni', (m, c, x) => raddoppia(c, x)),
    suPiano(/^(?:crea|componi|fai|riempi)(?: la)? settimana$/i, 'crea settimana', 'sette giorni, da lunedì a domenica, partendo da quelli che ci sono', (m, c, x) => {
        if (x.giorni.length >= 7) return errore(`Il piano ha già ${x.giorni.length} giorni`);
        const nuovi = GIORNI_SETTIMANA.map((g, i) => ({ ...(i < x.giorni.length ? x.giorni[i] : copiaGiorno(x.giorni[i % x.giorni.length])), title: g }));
        return conGiorni(c, x, nuovi, 'settimana composta', `7 giorni, da lunedì a domenica`, ['i giorni aggiunti ripetono quelli che c’erano: cambiali come vuoi']);
    }),
    suPiano(/^scambia (.+?) (?:e|con) (.+)$/i, 'scambia pranzo e cena', 'scambiare due giorni o due pasti', (m, c, x) => {
        const a = dove(m[1], x), b = dove(m[2], x);
        if (!a || !b) return null;
        const giorni = [...x.giorni];
        if (!a.pasto && !b.pasto) {
            if (a.giorni.length !== 1 || b.giorni.length !== 1) return errore('Scrivi: scambia giorno 1 e giorno 2');
            const [i] = a.giorni, [j] = b.giorni;
            giorni[i] = { ...x.giorni[i], meals: x.giorni[j].meals }; giorni[j] = { ...x.giorni[j], meals: x.giorni[i].meals };
            return conGiorni(c, x, giorni, 'giorni scambiati', `scambiati i pasti di «${x.giorni[i].title}» e «${x.giorni[j].title}»`);
        }
        if (!a.pasto || !b.pasto) return errore('Scambia due giorni o due pasti, non uno e uno');
        const quali = a.esplicito ? a.giorni : b.esplicito ? b.giorni : x.giorni.map((_, i) => i);
        quali.forEach((i) => {
            const da = pastiDi(x, i, a.pasto)[0], verso = pastiDi(x, i, b.pasto)[0];
            if (da && verso) giorni[i] = { ...x.giorni[i], meals: x.giorni[i].meals.map((y) => (y === da ? { ...y, items: verso.items } : y === verso ? { ...y, items: da.items } : y)) };
        });
        return conGiorni(c, x, giorni, 'pasti scambiati', `scambiati ${a.pasto} e ${b.pasto} · ${quali.length > 1 ? `${quali.length} giorni` : x.giorni[quali[0]].title}`);
    }, SEMPRE),
    suPiano(/^sposta(?: il)? giorno (\d) (?:in posizione|al posto|al numero) (\d)$/i, 'sposta giorno 2 in posizione 1', 'cambiare l’ordine dei giorni', (m, c, x) => {
        const g = x.giorni[+m[1] - 1], k = Math.min(+m[2], x.giorni.length) - 1;
        if (!g || k < 0) return errore(`Il giorno ${m[1]} non c’è`);
        const resto = x.giorni.filter((y) => y !== g);
        return conGiorni(c, x, [...resto.slice(0, k), g, ...resto.slice(k)], 'ordine dei giorni', `«${g.title}» ora è il giorno ${k + 1}`);
    }),
    suPiano(/^sposta(?: il)?(?: pasto)? (.+?) (su|gi[uù]|in su|in gi[uù])$/i, 'sposta pasto cena su', 'cambiare l’ordine dei pasti', (m, c, x) => {
        const d = dove(m[1], x);
        if (!d?.pasto) return null;
        const passo = /su/i.test(m[2]) ? -1 : 1;
        const giorni = x.giorni.map((g, i) => {
            const da = d.giorni.includes(i) ? g.meals.indexOf(pastiDi(x, i, d.pasto)[0]) : -1, a = da + passo;
            if (da < 0 || a < 0 || a >= g.meals.length) return g;
            const meals = [...g.meals];
            [meals[da], meals[a]] = [meals[a], meals[da]];
            return { ...g, meals };
        });
        return conGiorni(c, x, giorni, 'ordine dei pasti', `${d.pasto} spostato ${passo < 0 ? 'su' : 'giù'}`);
    }, { vago: true }),
    suPiano(/^(?:aggiungi|nuovo|crea)(?: il| un)? pasto (.+?)(?: (?:al|nel) giorno (\d))?$/i, 'aggiungi pasto Spuntino sera', 'un pasto in più (in tutti i giorni, o in uno)', (m, c, x) => {
        const giorni = x.giorni.map((g, i) => ((m[2] && i !== +m[2] - 1) || g.meals.some((y) => normalize(y.title) === normalize(m[1])) ? g : { ...g, meals: [...g.meals, { id: genId(), title: titolo(m[1]), items: [] }] }));
        return conGiorni(c, x, giorni, 'pasto nuovo', `pasto «${titolo(m[1])}»${m[2] ? ` nel giorno ${m[2]}` : ' in tutti i giorni'}`);
    }, { libero: true }),
    suPiano(/^rinomina(?: il)? pasto (?!salvato )(.+?) (?:in|come) (.+)$/i, 'rinomina pasto Cena in Cena leggera', 'cambiare nome a un pasto', (m, c, x) => {
        const d = dove(m[1], x);
        return d?.pasto ? conGiorni(c, x, mappaPasti(x, d, (y) => ({ ...y, title: titolo(m[2]) })), 'nome del pasto', `${d.pasto} ora è «${titolo(m[2])}»`) : errore(`Nel piano non c’è il pasto «${m[1]}»`);
    }, { libero: true }),
    suPiano(/^(?:elimina|cancella|togli)(?: il)? pasto (?!salvato )(.+)$/i, 'elimina pasto cena', 'togliere un pasto (chiede conferma)', (m, c, x) => {
        const d = dove(m[1], x);
        if (!d?.pasto) return errore(`Nel piano non c’è il pasto «${m[1]}»`);
        const giorni = x.giorni.map((g, i) => (d.giorni.includes(i) ? { ...g, meals: g.meals.filter((y) => !pastiDi(x, i, d.pasto).includes(y)) } : g));
        return conferma(conGiorni(c, x, giorni, 'pasto eliminato', `eliminato ${d.detto}`), `Elimino ${d.detto} dal piano?`);
    }, { libero: true }),
];

const quantita = [
    suPiano(/^(?:porta|scala)(?: (?:il|la))? (.+?) a (\d{2,4}) ?(?:kcal|calorie)?$/i, 'porta giorno 1 a 1800 kcal', 'proporzionare i grammi a un totale di kcal', (m, c, x) => {
        const d = dove(m[1], x), meta = +m[2];
        if (!d) return null;
        const giorni = x.giorni.map((g, i) => {
            if (!d.giorni.includes(i)) return g;
            if (!d.pasto) return scaleDayTo(g, meta);
            const scelti = pastiDi(x, i, d.pasto);
            return { ...g, meals: g.meals.map((y) => (scelti.includes(y) ? scaleDayTo({ meals: [y] }, meta).meals[0] : y)) };
        });
        const prima = d.giorni.length === 1 ? Math.round(dayTotals({ meals: d.pasto ? pastiDi(x, d.giorni[0], d.pasto) : x.giorni[d.giorni[0]].meals }).kcal) : null;
        return conGiorni(c, x, giorni, 'quantità proporzionate', `${d.detto}: ${prima !== null ? `da ${it(prima)} ` : ''}a ${it(meta)} kcal`, ['grammi moltiplicati per (kcal scritte ÷ kcal di prima), arrotondati a 5 g']);
    }, { vago: true }),
    suPiano(/^(?:moltiplica|scala)(?: (?:il|la))? (.+?) (?:per|x|×) ?(\d+(?:[.,]\d+)?)$/i, 'moltiplica pranzo per 1,5', 'moltiplicare i grammi', (m, c, x) => {
        const d = dove(m[1], x), k = num(m[2]);
        if (!d || !(k > 0 && k <= 10)) return null;
        return conGiorni(c, x, mappaPasti(x, d, (y) => ({ ...y, items: (y.items || []).map((v) => ({ ...v, weight: Math.round(num(v.weight) * k) })) })), 'quantità moltiplicate', `${d.detto}: grammi × ${m[2]}`);
    }, { vago: true }),
    suPiano(/^sostituisci (.+?) con (.+?)(?: (\d{1,4}) ?(?:g|gr|grammi))?$/i, 'sostituisci latte con yogurt', 'cambiare un alimento, a parità di kcal o con i grammi scritti', (m, c, x) => {
        // il posto può stare dopo il primo o dopo il secondo nome: «… pane a pranzo con riso», «… pane con riso a pranzo»
        let [nuovo, posto] = [m[2], null];
        for (const [a, b] of tagli(m[2])) { const d = dove(b, x); if (d) { [nuovo, posto] = [a, d]; break; } }
        const primo = cercaVoci(x, m[1]);
        const trovate = posto ? primo.trovate.filter((y) => posto.giorni.includes(y.giorno) && (!posto.pasto || stessoPasto(y.pasto.title, posto.pasto) || posto.pasto === 'spuntino')) : primo.trovate;
        if (!trovate.length) return null;
        const { uno, esito } = quale(c.db, nuovo, (nome) => `sostituisci ${m[1]} con ${nome}${m[3] ? ` ${m[3]} g` : ''}`);
        if (!uno) return esito;
        const kcal100 = num(uno.energy_kcal ?? uno.kcal);
        const cambia = new Map(trovate.map(({ v }) => [v, { ...voceDa(uno, m[3] ? +m[3] : kcal100 > 0 ? Math.max(1, Math.round((num(v.kcal) * num(v.weight)) / kcal100)) : num(v.weight)), ...(v.subs && { subs: v.subs }) }]));
        const giorni = x.giorni.map((g) => ({ ...g, meals: g.meals.map((y) => ({ ...y, items: (y.items || []).map((v) => cambia.get(v) || v) })) }));
        const [v, n] = [...cambia][0];
        return conGiorni(c, x, giorni, 'alimento sostituito', `${v.name} ${it(num(v.weight))} g → ${n.name} ${it(n.weight)} g${cambia.size > 1 ? ` (${cambia.size} punti del piano)` : ''}`, m[3] ? [] : ['grammi a parità di kcal: kcal di prima ÷ kcal per 100 g del nuovo × 100']);
    }, { vago: true }),
    suPiano(/^(?:aggiungi|metti) (.+?) (\d{1,4}) ?(?:g|gr|grammi|ml)? (?:a|al|alla|ai|alle|in|nel|nella) (.+)$/i, 'aggiungi mela 150 a colazione tutti i giorni', 'lo stesso alimento in più giorni o pasti', (m, c, x) => {
        const d = dove(m[3], x);
        if (!d?.pasto) return null;
        const { uno, esito } = quale(c.db, m[1], (nome) => `aggiungi ${nome} ${m[2]} a ${m[3]}`);
        if (!uno) return esito;
        return conGiorni(c, x, mappaPasti(x, d, (y) => ({ ...y, items: [...(y.items || []), voceDa(uno, +m[2])] })), 'alimento nel piano', `${d.detto}: ${uno.name} ${m[2]} g`);
    }, { vago: true }),
    suPiano(/^(?:aggiungi|metti) (.+?) (?:a|al|alla|in|nel|nella) (colazione|spuntino.*|pranzo|merenda|cena)(.*)$/i, 'aggiungi mela a colazione', 'mettere un alimento con la porzione dell’archivio', (m, c, x) => {
        const d = dove(`${m[2]}${m[3]}`, x);
        if (!d?.pasto) return null;
        const { uno, esito } = quale(c.db, m[1], (nome) => `aggiungi ${nome} a ${m[2]}${m[3]}`);
        if (!uno) return esito;
        const g = num(uno.portion);
        if (!g) return errore(`${uno.name} non ha una porzione scritta`, `aggiungi ${uno.name} 100 a ${m[2]}`);
        return conGiorni(c, x, mappaPasti(x, d, (y) => ({ ...y, items: [...(y.items || []), voceDa(uno, g)] })), 'alimento nel piano', `${d.detto}: ${uno.name} ${it(g)} g`, ['porzione scritta nell’archivio alimenti']);
    }, { vago: true }),
    suPiano(/^(?:togli|leva|rimuovi) (.+?) (?:da|dal|dalla|dai|dalle) (.+)$/i, 'togli latte da tutti i giorni', 'togliere un alimento da più giorni', (m, c, x) => {
        const d = dove(m[2], x);
        const trovate = d ? conNome(vociDi(x, d), m[1]) : [];
        if (!trovate.length) return d?.esplicito ? errore(`In ${d.detto} non c’è «${m[1]}»`) : null;
        const via = new Set(trovate.map((y) => y.v));
        return conGiorni(c, x, mappaPasti(x, d, (y) => ({ ...y, items: (y.items || []).filter((v) => !via.has(v)) })), 'alimento tolto', `tolto ${[...new Set(trovate.map((y) => y.v.name))].join(', ')} · ${d.detto}`);
    }, { vago: true }),
    suPiano(/^(?:grammi|porta|quantit[aà]) (.+?) (?:a )?(\d{1,4}) ?(?:g|gr|grammi|ml)? (?:in|a|per) (tutt[ie] .+|ogni .+)$/i, 'grammi latte 200 in tutti i giorni', 'gli stessi grammi in più giorni', (m, c, x) => {
        const d = dove(m[3].replace(/^ogni /i, ''), x);
        const trovate = d ? conNome(vociDi(x, d), m[1]) : [];
        if (!trovate.length) return null;
        const chi = new Set(trovate.map((y) => y.v));
        return conGiorni(c, x, mappaPasti(x, d, (y) => ({ ...y, items: (y.items || []).map((v) => (chi.has(v) ? { ...v, weight: +m[2] } : v)) })), 'quantità', `${[...new Set(trovate.map((y) => y.v.name))].join(', ')}: ${m[2]} g · ${trovate.length} ${trovate.length === 1 ? 'punto' : 'punti'}`);
    }, { vago: true }),
];

const letture = [
    suPiano(/^(?:dove (?:c['’]è|sta|ho messo)|quante volte (?:c['’]è|ho messo|compare))(?: (?:il|la|lo|l['’]))? ?(.+)$/i, 'dove c’è latte', 'in quali giorni e pasti sta un alimento', (m, c, x) => {
        const { trovate } = cercaVoci(x, m[1]);
        return trovate.length ? { righe: [r(`${m[1]}: ${trovate.length} ${trovate.length === 1 ? 'volta' : 'volte'} nel piano`, 'acc'), ...tabella([['giorno', 'pasto', 'alimento', 'grammi'], ...trovate.map((y) => [x.giorni[y.giorno].title, y.pasto.title, y.v.name, it(num(y.v.weight))])])] } : null;
    }, { leggi: true, libero: true, vago: true }),
    suPiano(/^(?:lista (?:della )?spesa|spesa|ingredienti (?:del piano|della dieta))(?: (.+))?$/i, 'lista della spesa', 'quanto serve di ogni alimento (giorni del piano)', (m, c, x) => {
        const d = dove(m[1] || '', x);
        if (!d) return errore('Scrivi: lista della spesa · lista della spesa giorni 1-3');
        const tot = new Map();
        vociDi(x, d).forEach(({ v }) => {
            const parti = v.recipeParts?.length && num(v.recipeBase) > 0 ? v.recipeParts.map((p) => [p.name, (num(p.grams) * num(v.weight)) / num(v.recipeBase)]) : [[v.name, num(v.weight)]];
            parti.forEach(([n, g]) => tot.set(n, (tot.get(n) || 0) + g));
        });
        const righe = [...tot].sort((a, b) => a[0].localeCompare(b[0], 'it'));
        return righe.length ? { righe: [r(`Lista della spesa · ${d.detto}`, 'acc'), ...tabella([['alimento', 'grammi'], ...righe.map(([n, g]) => [n, it(g)])]), sotto('somma dei grammi scritti nel piano (crudo o cotto come in archivio)')] } : dire(sotto('Il piano è vuoto'));
    }, { leggi: true, libero: true }),
];

export const PASTI_AZIONI = [settimana, ...blocchi, copia, ...quantita, ...letture];
