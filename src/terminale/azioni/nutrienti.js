// Hacker mode, azioni — i nutrienti: di un pasto, di un giorno, della settimana, dei sostituti, di un alimento.
// Solo quantità, mai confronti con riferimenti. Nel database alimenti gli aminoacidi sono per 100 g di proteine
// e gli acidi grassi in percentuale dei grassi: qui diventano grammi.
import { buildFoodMap, normName } from '../../components/patient/diet/analysis/drvEngine';
import { archivioAlimenti } from '../../rotta/logic/dieta';
import { buildIndex, searchFoods } from '../../ai/foodMatcher';
import { dire, errore, it, leggo, nomePaziente, normalize, num, r, sotto, tabella, trovaPaziente } from './comune';
import { dove, ultimo, vociDi } from './piano';

const grezzo = (k) => (f) => num(f[k]) || 0;
const daProteine = (k) => (f) => ((num(f[k]) || 0) * (num(f.proteins) || 0)) / 100;
const daGrassi = (...k) => (f) => (k.reduce((s, x) => s + (num(f[x]) || 0), 0) * (num(f.lipids) || 0)) / 100;
// chiave: il campo del database, solo per i valori scritti così come sono (si possono correggere)
const N = (nome, unita, come, valore, voce, chiave) => ({ nome, unita, come, valore, voce, chiave });
const sp = (parole, nome, unita, chiave) => N(nome, unita, parole, grezzo(chiave), undefined, chiave);
const vit = (lettera, nome, unita, chiave, altri = '') => sp(`vitamina ${lettera}|vit ${lettera}${altri}`, nome, unita, chiave);
const aa = (parole, nome, chiave) => N(nome, 'g', parole, daProteine(chiave));

const VITAMINE = [
    vit('a', 'Vitamina A', 'µg', 'vitamin_a_retinol_equivalent'), vit('b1', 'Tiamina (B1)', 'mg', 'thiamine', '|tiamina'), vit('b2', 'Riboflavina (B2)', 'mg', 'riboflavin', '|riboflavina'),
    vit('b3', 'Niacina (B3)', 'mg', 'niacin', '|niacina'), vit('b5', 'Acido pantotenico (B5)', 'mg', 'pantothenic_acid', '|acido pantotenico'), vit('b6', 'Vitamina B6', 'mg', 'vitamin_b6'),
    vit('b7', 'Biotina (B7)', 'µg', 'biotin', '|biotina'), vit('b9', 'Folati (B9)', 'µg', 'folate', '|folati|acido folico'), vit('b12', 'Vitamina B12', 'µg', 'vitamin_b12', '|b12|cobalamina'),
    vit('c', 'Vitamina C', 'mg', 'vitamin_c'), vit('d', 'Vitamina D', 'µg', 'vitamin_d'), vit('e', 'Vitamina E', 'mg', 'vitamin_e'), vit('k', 'Vitamina K', 'µg', 'vitamin_k'),
];
const MINERALI = [
    ['calcio', 'Calcio', 'mg', 'calcium'], ['fosforo', 'Fosforo', 'mg', 'phosphorus'], ['magnesio', 'Magnesio', 'mg', 'magnesium'], ['potassio', 'Potassio', 'mg', 'potassium'], ['sodio', 'Sodio', 'mg', 'sodium'],
    ['ferro', 'Ferro', 'mg', 'iron'], ['zinco', 'Zinco', 'mg', 'zinc'], ['rame', 'Rame', 'mg', 'copper'], ['manganese', 'Manganese', 'mg', 'manganese'], ['selenio', 'Selenio', 'µg', 'selenium'], ['iodio', 'Iodio', 'µg', 'iodine'],
    ['cloro', 'Cloro', 'mg', 'chlorine'], ['fluoro', 'Fluoro', 'µg', 'fluorine'], ['cromo', 'Cromo', 'µg', 'chromium'], ['nichel', 'Nichel', 'µg', 'nickel'],
].map(([p, n, u, k]) => sp(p, n, u, k));
const GRASSI = [
    N('Saturi', 'g', 'grassi saturi|saturi', daGrassi('C4:0_butyric_acid', 'C6:0_capronic_acid', 'C8:0_caprylic_acid', 'C10:0_caprinic_acid', 'C12:0_lauric_acid', 'C14:0_myristic_acid', 'C15:0_pentadecanoic_acid', 'C16:0_palmitic_acid', 'C17:0_heptadecanoic_acid', 'C18:0_stearic_acid', 'C20:0_arachidic_acid', 'C22:0_behenic_acid', 'C24:0_lignoceric_acid')),
    N('Monoinsaturi', 'g', 'grassi monoinsaturi|monoinsaturi', daGrassi('monounsaturated_fatty_acids')), N('Polinsaturi', 'g', 'grassi polinsaturi|polinsaturi', daGrassi('polyunsaturated_fatty_acids')),
    N('Omega 3', 'g', 'omega 3|omega3', daGrassi('C18:3_linolenic_acid', 'C20:5_eicosapentaenoic_acid_EPA', 'C22:6_docosahexaenoic_acid_DHA')),
    N('Omega 6', 'g', 'omega 6|omega6', daGrassi('C18:2_linoleic_acid', 'C20:4_arachidonic_acid')),
    N('EPA', 'g', 'epa', daGrassi('C20:5_eicosapentaenoic_acid_EPA')), N('DHA', 'g', 'dha', daGrassi('C22:6_docosahexaenoic_acid_DHA')),
    N('Acido linoleico', 'g', 'acido linoleico', daGrassi('C18:2_linoleic_acid')), N('Acido α-linolenico', 'g', 'acido linolenico|alfa linolenico', daGrassi('C18:3_linolenic_acid')),
    N('Acido oleico', 'g', 'acido oleico|oleico', daGrassi('C18:1_oleic_acid')), N('Acido palmitico', 'g', 'acido palmitico|palmitico', daGrassi('C16:0_palmitic_acid')), N('Acido stearico', 'g', 'acido stearico|stearico', daGrassi('C18:0_stearic_acid')),
    sp('colesterolo', 'Colesterolo', 'mg', 'cholesterol'),
];
const ZUCCHERI = [['zuccheri semplici|zuccheri', 'Zuccheri', 'soluble_sugars'], ['amido', 'Amido', 'starch'], ['saccarosio', 'Saccarosio', 'sucrose'], ['glucosio', 'Glucosio', 'glucose'], ['fruttosio', 'Fruttosio', 'fructose'], ['lattosio', 'Lattosio', 'lactose'], ['galattosio', 'Galattosio', 'galactose'], ['maltosio', 'Maltosio', 'maltose']].map(([p, n, k]) => sp(p, n, 'g', k));
const AMINO = [['leucina', 'leucine'], ['isoleucina', 'isoleucine'], ['valina', 'valine'], ['lisina', 'lysine'], ['metionina', 'methionine'], ['fenilalanina', 'phenylalanine'], ['treonina', 'threonine'], ['triptofano', 'tryptophan'], ['istidina', 'histidine'], ['arginina', 'arginine'], ['cisteina|cistina', 'cystine'], ['tirosina', 'tyrosine'], ['alanina', 'alanine'], ['glicina', 'glycine'], ['prolina', 'proline'], ['serina', 'serine'], ['acido aspartico', 'aspartic_acid'], ['acido glutammico', 'glutamic_acid']]
    .map(([p, k]) => aa(p, p.split('|')[0][0].toUpperCase() + p.split('|')[0].slice(1), k));
const ALTRI = [
    sp('fibre solubili|fibra solubile', 'Fibre solubili', 'g', 'soluble_fiber'), sp('fibre insolubili|fibra insolubile', 'Fibre insolubili', 'g', 'insoluble_fiber'), sp('fibre|fibra', 'Fibre', 'g', 'total_fiber'),
    sp('acqua', 'Acqua', 'g', 'water'), sp('alcol|alcool', 'Alcol', 'g', 'alcohol'), sp('kj|chilojoule', 'Energia', 'kJ', 'energy_kj'),
    sp('licopene', 'Licopene', 'µg', 'lycopene'), sp('luteina', 'Luteina', 'µg', 'lutein'), sp('betacarotene|beta carotene', 'Betacarotene', 'µg', 'beta_carotene'), sp('retinolo', 'Retinolo', 'µg', 'retinol'),
    sp('carotenoidi', 'Carotenoidi', 'µg', 'total_carotenoids'), sp('polifenoli', 'Polifenoli', 'mg', 'polyphenols'), sp('fitosteroli', 'Fitosteroli', 'mg', 'phytosterols'),
];
const macro = (parole, nome, unita, chiave, voce) => N(nome, unita, parole, grezzo(chiave), voce, chiave);
const MACRO = [macro('kcal|calorie', 'Energia', 'kcal', 'energy_kcal', 'kcal'), macro('proteine', 'Proteine', 'g', 'proteins', 'p'), macro('carboidrati', 'Carboidrati', 'g', 'available_carbohydrates', 'c'), macro('grassi|lipidi', 'Grassi', 'g', 'lipids', 'f')];

const GRUPPI = {
    'micronutrienti|micro nutrienti|micro': [...VITAMINE, ...MINERALI], vitamine: VITAMINE, 'minerali|sali minerali': MINERALI, 'acidi grassi|profilo lipidico': GRASSI,
    zuccheri: ZUCCHERI, 'aminoacidi|amminoacidi': AMINO, 'macronutrienti|macro nutrienti': [...MACRO, ALTRI[2]], 'nutrienti|tutti i nutrienti|tutto il profilo': [...MACRO, ...ALTRI, ...ZUCCHERI, ...GRASSI, ...MINERALI, ...VITAMINE, ...AMINO],
};
const SINGOLI = [...VITAMINE, ...MINERALI, ...GRASSI, ...ZUCCHERI.slice(1), ...AMINO, ...ALTRI, ...MACRO];
export const NOMI_NUTRIENTI = SINGOLI.map((x) => x.come.split('|')[0]);

const alternative = (l) => l.flatMap((x) => x.split('|')).sort((a, b) => b.length - a.length).join('|');
const UNO = alternative(SINGOLI.map((x) => x.come));
const GRUPPO = alternative(Object.keys(GRUPPI));
export const trovaNutriente = (t) => SINGOLI.find((x) => x.come.split('|').includes(normalize(t)));
const trovaGruppo = (t) => Object.entries(GRUPPI).find(([k]) => k.split('|').includes(normalize(t)))?.[1];

// ---- quanto c'è in un elenco di voci del piano: le ricette si aprono negli ingredienti ----
const mappe = new WeakMap();
export const mappaDi = (db) => { const l = archivioAlimenti(db); if (!mappe.has(l)) mappe.set(l, buildFoodMap(l)); return mappe.get(l); };
const parti = (v, mappa) => {
    const g = num(v.weight) || 0;
    if (v.recipeParts?.length && num(v.recipeBase) > 0) return v.recipeParts.map((p) => ({ voce: v, nome: p.name, food: mappa.get(normName(p.name)), grammi: (num(p.grams) * g) / num(v.recipeBase) }));
    return [{ voce: v, nome: v.name, food: mappa.get(normName(v.name)), grammi: g }];
};
// → { tot, con, su, mancanti }: «con» = quanti alimenti riportano un valore
export const somma = (voci, n, mappa) => {
    if (n.voce) return { tot: voci.reduce((s, v) => s + ((num(v[n.voce]) || 0) * (num(v.weight) || 0)) / 100, 0), con: voci.length, su: voci.length, mancanti: [] };
    const l = voci.flatMap((v) => parti(v, mappa)).filter((x) => x.grammi > 0);
    return l.reduce((o, x) => {
        const val = x.food ? n.valore(x.food) : 0;
        return { tot: o.tot + (val * x.grammi) / 100, con: o.con + (val > 0 ? 1 : 0), su: o.su + 1, mancanti: x.food ? o.mancanti : [...o.mancanti, x.nome] };
    }, { tot: 0, con: 0, su: 0, mancanti: [] });
};
const cifre = (x) => (x >= 100 ? 0 : x >= 10 ? 1 : 2);
export const scrivi = (x, n) => `${it(x, cifre(x))} ${n.unita}`;
const cella = (s, n) => (!s.su ? '—' : !s.con ? 'n.d.' : `${it(s.tot, cifre(s.tot))}${s.con < s.su ? ' *' : ''}`);
const NOTA = '* solo una parte degli alimenti riporta il dato: il valore vero può essere più alto · n.d. nessun alimento lo riporta';
const fuori = (voci, mappa) => { const l = [...new Set(voci.flatMap((v) => parti(v, mappa)).filter((x) => !x.food).map((x) => x.nome))]; return l.length ? sotto(`Non in archivio alimenti (non contati nei micro): ${l.join(', ')}`) : null; };

// tabella di più nutrienti: una colonna per giorno quando i giorni sono più d'uno
const tabellaGruppo = (c, x, d, lista, titolo) => {
    const mappa = mappaDi(c.db);
    const perGiorno = d.giorni.map((i) => vociDi(x, { ...d, giorni: [i] }).map((y) => y.v));
    const tutte = perGiorno.flat();
    if (!tutte.length) return errore(`${d.detto}: nessun alimento`);
    const piu = d.giorni.length > 1, mostrati = d.giorni.slice(0, 7);
    const conDato = lista.filter((n) => somma(tutte, n, mappa).con), senza = lista.filter((n) => !conDato.includes(n));
    const righe = conDato.map((n) => {
        const s = somma(tutte, n, mappa);
        return piu
            ? [n.nome, n.unita, cella({ ...s, tot: s.tot / d.giorni.length }, n), cella(s, n), ...mostrati.map((_, k) => cella(somma(perGiorno[k], n, mappa), n))]
            : [n.nome, cella(s, n), n.unita, `${s.con}/${s.su}`];
    });
    // media e totale prima dei giorni: si leggono senza scorrere
    const corto = (t) => (/^(luned|marted|mercoled|gioved|venerd)ì$|^(sabato|domenica)$/i.test(t) && mostrati.length > 4 ? t.slice(0, 3) : t.slice(0, 14));
    const testa = piu ? ['nutriente', 'unità', 'media al giorno', 'totale', ...mostrati.map((i) => corto(x.giorni[i].title))] : ['nutriente', 'quantità', 'unità', 'alimenti col dato'];
    return { righe: [r(`${titolo} · ${d.detto}`, 'acc'), ...tabella([testa, ...righe]), sotto(NOTA), senza.length ? sotto(`nessun alimento riporta: ${senza.map((n) => n.nome).join(', ')}`) : null, fuori(tutte, mappa), lista.some((n) => AMINO.includes(n) || GRASSI.includes(n)) ? sotto('aminoacidi e acidi grassi: calcolati su proteine e grassi di ogni alimento') : null].filter(Boolean) };
};
// un nutriente solo: quanto, dove, e da quali alimenti viene
const unNutriente = (c, x, d, n) => {
    const mappa = mappaDi(c.db), voci = vociDi(x, d);
    const tutte = voci.map((y) => y.v);
    if (!tutte.length) return errore(`${d.detto}: nessun alimento`);
    const s = somma(tutte, n, mappa);
    const perAlimento = new Map();
    tutte.forEach((v) => { const q = somma([v], n, mappa).tot; const k = v.name; const o = perAlimento.get(k) || { g: 0, q: 0 }; perAlimento.set(k, { g: o.g + num(v.weight), q: o.q + q }); });
    const fonti = [...perAlimento].filter(([, o]) => o.q > 0).sort((a, b) => b[1].q - a[1].q).slice(0, 12);
    const gruppi = d.giorni.length > 1 ? d.giorni.map((i) => [x.giorni[i].title, voci.filter((y) => y.giorno === i)]) : [...new Set(voci.map((y) => y.pasto.title))].map((t) => [t, voci.filter((y) => y.pasto.title === t)]);
    return { righe: [
        r(`${n.nome} · ${d.detto}: ${s.con ? scrivi(s.tot, n) : 'dato non disponibile'}${d.giorni.length > 1 && s.con ? ` · media ${scrivi(s.tot / d.giorni.length, n)} al giorno` : ''}`, 'ok'),
        ...(gruppi.length > 1 ? tabella([[d.giorni.length > 1 ? 'giorno' : 'pasto', n.unita], ...gruppi.map(([t, l]) => [t, cella(somma(l.map((y) => y.v), n, mappa), n)])]) : []),
        ...(fonti.length ? tabella([['da dove viene', 'grammi', n.unita, '%'], ...fonti.map(([nome, o]) => [nome, it(o.g, 0), it(o.q, cifre(o.q)), `${it((o.q / s.tot) * 100, 0)}%`])]) : []),
        ...(s.con < s.su ? [sotto(`dato presente in ${s.con} alimenti su ${s.su}: il valore vero può essere più alto`)] : []), fuori(tutte, mappa),
    ].filter(Boolean) };
};

// alimento principale accanto ai suoi sostituti
const confrontoSostituti = (c, x, d, lista, cerca) => {
    const mappa = mappaDi(c.db);
    let voci = vociDi(x, d).map((y) => y.v).filter((v) => v.subs?.some((s) => s.name));
    if (cerca) voci = voci.filter((v) => normalize(v.name).includes(normalize(cerca)));
    const uniche = [...new Map(voci.map((v) => [`${v.name}|${v.weight}`, v])).values()].slice(0, 8);
    if (!uniche.length) return errore(cerca ? `«${cerca}» non ha sostituti nel piano` : 'Nel piano non ci sono sostituti', 'sostituto pane a pranzo: riso  per metterne uno');
    return { righe: [...uniche.flatMap((v) => {
        const colonne = [v, ...v.subs.filter((s) => s.name)].slice(0, 5);
        return [r(`${v.name} ${it(num(v.weight))} g e i suoi sostituti`, 'acc'), ...tabella([['nutriente', 'unità', ...colonne.map((s) => `${s.name.slice(0, 18)} ${it(num(s.weight))} g`)], ...lista.filter((n) => colonne.some((s) => somma([s], n, mappa).con)).map((n) => [n.nome, n.unita, ...colonne.map((s) => cella(somma([s], n, mappa), n))])])];
    }), sotto(NOTA)] };
};

// un alimento dell'archivio dal nome scritto: intero, poi quelli che cominciano con quella parola, poi singolari e plurali
const indici = new WeakMap();
export const alimentoCerca = (db, nome) => {
    const l = archivioAlimenti(db), q = normalize(nome);
    const esatto = l.find((f) => normalize(f.name) === q);
    if (esatto) return { uno: esatto, trovati: [esatto] };
    if (!q) return { uno: null, trovati: [] };
    const parole = q.split(' ');
    const conTutte = l.filter((f) => { const x = normalize(f.name); return parole.every((p) => x.includes(p)); }).sort((a, b) => a.name.length - b.name.length);
    let trovati = conTutte.filter((f) => new RegExp(`^${q}($| )`).test(normalize(f.name)));
    if (!trovati.length) { if (!indici.has(l)) indici.set(l, buildIndex(l)); trovati = searchFoods(nome, indici.get(l), 8); }
    if (!trovati.length) trovati = conTutte;
    return { uno: trovati.length === 1 ? trovati[0] : null, trovati: trovati.slice(0, 8) };
};
export const quale = (db, nome, riga) => {
    const { uno, trovati } = alimentoCerca(db, nome);
    if (uno) return { uno };
    return { esito: trovati.length ? { righe: [r(`Più alimenti per «${nome}». Scrivi il nome intero:`, 'warn'), { t: '', prova: trovati.map((f) => riga(f.name)) }] } : errore(`«${nome}» non è nell’archivio alimenti`, `nuovo alimento ${nome} 100 kcal 10p 10c 2g  per aggiungerlo`) };
};
const comeVoce = (f, grammi) => ({ name: f.name, weight: grammi, kcal: num(f.energy_kcal ?? f.kcal), p: num(f.proteins ?? f.p), c: num(f.available_carbohydrates ?? f.c), f: num(f.lipids ?? f.f) });
const diAlimento = (c, f, grammi, lista, titolo) => {
    const v = comeVoce(f, grammi), mappa = mappaDi(c.db);
    const righe = lista.map((n) => [n, somma([v], n, mappa)]).filter(([, s]) => s.con);
    return righe.length ? { righe: [r(`${titolo} · ${f.name} · ${it(grammi)} g`, 'acc'), ...tabella([['nutriente', 'quantità', 'unità'], ...righe.map(([n, s]) => [n.nome, it(s.tot, cifre(s.tot)), n.unita])]), ...(righe.length < lista.length ? [sotto(lista.length - righe.length > 12 ? `per ${lista.length - righe.length} nutrienti questo alimento non ha il dato` : `senza dato nel database: ${lista.filter((n) => !righe.some(([k]) => k === n)).map((n) => n.nome).join(', ')}`)] : [])] } : errore(`${f.name}: nessun dato per questo gruppo`);
};

const CHIEDE = '(?:(?:mostra|vedi|dimmi|calcola|analizza|quali|quant[oiae]|totale|che) )?(?:(?:sono |i |le |gli |il |la |di |l[\'’])*)';
const spezza = (testo) => {
    const t = String(testo || '').trim().replace(/^(?:(?:nel|nella|nei|nelle|del|della|dello|dei|delle|di|in|per|ha|il|la|lo|le|i|gli) |l['’])+/i, '');
    const prima = t.match(/^(\d{1,4})\s*(?:g|gr|grammi) (?:di )?(.+)$/i), dopo = t.match(/^(.*?)\s+(\d{1,4})\s*(?:g|gr|grammi)$/i);
    return prima ? [prima[2], +prima[1]] : dopo ? [dopo[1], +dopo[2]] : [t, 100];
};
// «… di Pino», «… ha Pino»: solo se le parole sono il suo nome per intero (non «pane» per «Panetta»)
const delPaziente = (coda, db) => {
    const m = coda.match(/^(.*?)\s*(?:^|\b)(?:di|per|ha|a) ([a-zà-ù'’]+(?: [a-zà-ù'’]+)?)$/i);
    const p = m && trovaPaziente(m[2], db);
    const sue = p && normalize(nomePaziente(p)).split(' ');
    return p && normalize(m[2]).split(' ').every((w) => sue.includes(w)) ? { p, resto: m[1].trim() } : null;
};
// «… ho in quel giorno»: di chi sto parlando si decide dalla coda
const interpreta = (m, c, lista, titolo) => {
    let coda = (m[2] || '').trim();
    const suo = delPaziente(coda, c.db);
    if (suo) {
        // un nutriente e solo un nome («ferro di Pino») resta la domanda sull'esame del sangue
        if (lista.length === 1 && !suo.resto) return null;
        c = { ...c, p: suo.p }; coda = suo.resto.replace(/\s*\b(?:(?:nella|della) )?dieta$/i, ' dieta').trim();
    }
    const x = c.p && ultimo(c.p);
    const sost = coda.match(/^(?:(?:ho |ci sono |c['’]è )?(?:nei|dei|nel|del|con i|per i|fra i|tra i)?\s*)?sostitut\w+(?:\s+(?:di|del|della|dello) (.+?))?(\s+(?:a|nel|del|al) .+)?$/i);
    if (sost) {
        if (!x) return errore('Prima apri un paziente con un piano');
        const luogo = sost[1] && dove(sost[1], x);
        return confrontoSostituti(c, x, luogo || dove(sost[2] || '', x) || dove('', x), lista, luogo ? undefined : sost[1]);
    }
    const d = x && dove(coda, x);
    if (d && (coda || lista.length > 1)) return lista.length > 1 ? tabellaGruppo(c, x, d, lista, titolo) : unNutriente(c, x, d, lista[0]);
    if (!coda) return lista.length > 1 ? errore('Di che cosa? Apri un paziente, o scrivi un alimento', `${titolo.toLowerCase()} giorno 1 · ${titolo.toLowerCase()} di pane 100 g`) : null;
    // non è una parte del piano: un alimento dell'archivio?
    const [nome, grammi] = spezza(coda);
    if (!nome || /^\d+([.,]\d+)?$/.test(nome)) return null;
    // qui le parole devono esserci tutte (al singolare o al plurale): «Pino» non è «pinoli»
    const radici = normalize(nome).split(' ').map((w) => (w.length > 3 ? w.replace(/[aeio]$/, '') : w));
    const cercato = alimentoCerca(c.db, nome), trovati = cercato.trovati.filter((f) => radici.every((w) => normalize(f.name).split(' ').some((p) => p.replace(/[aeio]$/, '') === w || p === w)));
    const uno = cercato.uno && trovati.includes(cercato.uno) ? cercato.uno : trovati.length === 1 ? trovati[0] : null;
    if (uno) return diAlimento(c, uno, grammi, lista, titolo);
    if (trovati.length) return { righe: [r(`Più alimenti per «${nome}»:`, 'warn'), { t: '', prova: trovati.map((f) => `${titolo.toLowerCase()} di ${f.name}${grammi === 100 ? '' : ` ${grammi} g`}`) }] };
    return !x && c.p ? errore('Nessun piano alimentare: nuova dieta') : null;
};

const reGruppo = new RegExp(`^${CHIEDE}(${GRUPPO})(?![a-zà-ù])\\s*((?:.*\\b)?sostitut.*)$`, 'i');
const reUno = new RegExp(`^(?:da dove (?:viene|vengono|arriva|arrivano) )?${CHIEDE}(${UNO})(?![a-zà-ù])\\s*(.*)$`, 'i');
const gruppo = (uso, fa, nome) => leggo(new RegExp(`^${CHIEDE}(${alternative([nome])})(?![a-zà-ù])\\s*(.*)$`, 'i'), uso, fa, (m, c) => interpreta(m, c, trovaGruppo(m[1]), m[1][0].toUpperCase() + m[1].slice(1).toLowerCase()), { libero: true });

// un confronto fra due giorni o due alimenti
const confronta = (m, c) => {
    const x = c.p && ultimo(c.p);
    const lati = [m[1], m[2]].map((t) => {
        const d = x && dove(t, x);
        if (d) return { nome: d.detto, voci: vociDi(x, d).map((y) => y.v) };
        const [nome, g] = spezza(t), trovato = alimentoCerca(c.db, nome), f = trovato.uno || trovato.trovati[0];
        return f ? { nome: `${f.name.slice(0, 22)} ${g} g`, voci: [comeVoce(f, g)] } : null;
    });
    if (lati.every((l) => !l)) return null;
    if (lati.some((l) => !l)) return errore('Scrivi: confronta giorno 1 e giorno 2 · confronta pane e riso');
    const mappa = mappaDi(c.db), lista = [...MACRO, ALTRI[2], ...GRASSI.slice(0, 5), ...MINERALI.slice(0, 11), ...VITAMINE];
    return { righe: [r(`Confronto · ${lati[0].nome} / ${lati[1].nome}`, 'acc'), ...tabella([['nutriente', 'unità', lati[0].nome, lati[1].nome, 'differenza'], ...lista.map((n) => { const [a, b] = lati.map((l) => somma(l.voci, n, mappa)); return [n.nome, n.unita, cella(a, n), cella(b, n), a.con && b.con ? it(b.tot - a.tot, cifre(Math.abs(b.tot - a.tot))) : '—']; })]), sotto(`differenza = secondo − primo · ${NOTA}`)] };
};

export const NUTRIENTI = [
    // prima dei gruppi: «… sostituti» li confronta uno accanto all’altro
    leggo(reGruppo, 'micronutrienti sostituti', 'alimento e sostituti a confronto', (m, c) => interpreta(m, c, trovaGruppo(m[1]), m[1][0].toUpperCase() + m[1].slice(1).toLowerCase()), { libero: true }),
    gruppo('micronutrienti giorno 1', 'vitamine e minerali di un giorno', 'micronutrienti|micro nutrienti|micro'),
    gruppo('vitamine a pranzo', 'le vitamine di un pasto', 'vitamine'),
    gruppo('minerali settimana', 'i minerali giorno per giorno, totale e media', 'minerali|sali minerali'),
    gruppo('acidi grassi dieta', 'saturi, insaturi, omega, colesterolo', 'acidi grassi|profilo lipidico'),
    gruppo('zuccheri colazione', 'zuccheri e amido', 'zuccheri'),
    gruppo('aminoacidi giorno 1', 'gli aminoacidi', 'aminoacidi|amminoacidi'),
    gruppo('macronutrienti settimana', 'kcal, macro e fibre', 'macronutrienti|macro nutrienti'),
    gruppo('nutrienti di pane bianco 100 g', 'tutto il profilo di un alimento, pasto o giorno', 'nutrienti|tutti i nutrienti|tutto il profilo'),
    leggo(reUno, 'ferro settimana', 'un nutriente: quanto, dove, da quali alimenti', (m, c) => interpreta(m, c, [trovaNutriente(m[1])], trovaNutriente(m[1]).nome), { libero: true }),
    leggo(/^confronta (.+?) (?:e|con) (.+)$/i, 'confronta pane bianco e riso', 'due giorni, pasti o alimenti a confronto', confronta, { libero: true }),
    leggo(/^alimenti (?:con (?:pi[uù]|molto)|ricchi (?:di|in)) (.+?)(?: (?:in|tra|fra) (.+))?$/i, 'alimenti con più ferro', 'l’archivio ordinato per un nutriente (per 100 g)', (m, c) => {
        const n = trovaNutriente(m[1]);
        if (!n) return null;
        const l = archivioAlimenti(c.db).filter((f) => !m[2] || normalize(f.category || '').includes(normalize(m[2]))).map((f) => [f, n.valore(f)]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 20);
        return l.length ? { righe: [r(`${n.nome} per 100 g${m[2] ? ` · ${m[2]}` : ''}: i primi ${l.length}`, 'acc'), ...tabella([['alimento', n.unita, 'categoria'], ...l.map(([f, v]) => [f.name, it(v, cifre(v)), f.category || '—'])])] } : dire(sotto('Nessun alimento riporta il dato'));
    }, { libero: true }),
];
