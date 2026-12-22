// Legge una voce alimentare scritta a mano: «riso 80», «2 uova», «un cucchiaio d'olio», «petto di pollo alla griglia 150 gr».
// Le quantità a occhio diventano grammi solo se la misura è nella tabella, e restano segnate come tali (occhio: true).
import { num } from '../logic/base';

const NUMERI = { un: 1, uno: 1, una: 1, "un'": 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, dieci: 10, mezzo: 0.5, mezza: 0.5, 'mezz\'': 0.5, 'paio': 2 };
const N = String.raw`(?:\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?|½|un[oa]?|un'|mezz[oa]|mezz'|due|tre|quattro|cinque|sei|sette|otto|dieci|(?:un )?paio(?: di)?)`;
const quantiDi = (s) => {
    const t = String(s || '').trim().toLowerCase();
    if (t === '½') return 0.5;
    const f = t.match(/^(\d+)\s*\/\s*(\d+)$/);
    if (f) return +f[1] / +f[2];
    if (/paio/.test(t)) return 2;
    return NUMERI[t] ?? num(t);
};
const PESO = { kg: 1000, chilo: 1000, chili: 1000, hg: 100, etto: 100, etti: 100, g: 1, gr: 1, grammi: 1, grammo: 1, ml: 1, cl: 10, dl: 100, l: 1000, lt: 1000, litro: 1000, litri: 1000 };

// misure casalinghe → grammi (o ml). Prima regola che combacia con «misura + alimento».
// Porzioni e misure d'uso comune (Standard quantitativi delle porzioni, LARN/SINU): approssimazioni, sempre modificabili.
const CASA = [
    [/cucchiai(?:o|)\b(?!n)/, [[/olio|burro/, 10], [/zucchero|miele|marmellata|cacao|parmigiano|grana|semi/, 10], [/riso|pasta|farro|legumi|ceci|fagioli|lenticchie/, 25], [/avena|cereali|muesli|fiocchi/, 10], [/./, 10]]],
    [/cucchiain[oi]/, [[/./, 5]]],
    [/tazzin[ae]/, [[/./, 30]]],
    [/tazz[ae]/, [[/latte|bevanda|t[eèé]|tisana|brodo/, 250]]],
    [/bicchier[ei]/, [[/vino/, 125], [/./, 200]]],
    [/latti?n[ae]/, [[/tonno/, 80], [/./, 330]]],
    [/scatolett[ae]/, [[/tonno/, 80]]],
    [/vasett[oi]/, [[/yogurt|skyr/, 125]]],
    [/fett[ae] biscottat[ae]/, [[/./, 9]]],
    [/fett[ae]/, [[/pane/, 50], [/biscottat/, 9], [/prosciutto|bresaola|tacchino|salame|speck/, 15]]],
    [/quadratin[oi]|quadrett[oi]/, [[/cioccolat/, 5]]],
    [/manciat[ae]|pugn[oi]/, [[/noci|mandorle|nocciole|anacardi|frutta secca|arachidi/, 30]]],
];
// alimenti che si contano
const PEZZI = [[/\buov[oa]\b/, 50], [/\bbanan[ae]\b/, 120], [/\bmel[ae]\b|\bper[ae]\b|\baranc[ei]a?\b|\bpesc(?:a|he)\b/, 150], [/\bkiwi\b|\bmandarin[oi]\b|\balbicocc/, 70], [/\bgallett[ae]\b/, 9], [/\bbiscott[oi]\b/, 8], [/\bfett[ae] biscottat/, 9], [/\bnoc[ei]\b/, 5], [/\bmandorl[ae]\b/, 1.2], [/\bcaff[eèé]/, 30], [/\bcappuccin[oi]\b/, 150], [/\bcornett[oi]\b|\bbrioche\b/, 50], [/\bmozzarell[ae]\b/, 125]];

const pulisci = (s) => s.replace(/(?:^|\s)(?:di|d'|da|del|della|dei|delle|al|circa|ca\.?|tipo|x)\s*$/i, '').replace(/^\s*(?:(?:di|del|della|dei|delle|degli|circa|ca\.?|con|e|poi|anche|più)\s+|d'\s*|dell'\s*)/i, '').replace(/^[\s\-–•*.:()]+|[\s\-–•*:(.]+$/g, '').replace(/\s{2,}/g, ' ').trim();

// → { nome, grammi|null, occhio, misura, nota }
export const leggiAlimento = (testo) => {
    let t = ` ${String(testo || '').replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim()} `;
    let nota = '';
    t = t.replace(/\(([^)]*)\)/g, (_, x) => { if (/^\s*(?:circa |ca\.? ?)?\d+(?:[.,]\d+)?\s*(?:g|gr|grammi|ml)\s*$/i.test(x)) return ` ${x} `; nota = [nota, x.trim()].filter(Boolean).join('; '); return ' '; });
    let m = t.match(new RegExp(String.raw`(?:^|[\s\-:])(?:circa |ca\.? ?|~ ?)?(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?|mezzo|un|due|tre)\s*(kg|chil[oi]|hg|etto|etti|grammi|grammo|gr|g|ml|cl|dl|litr[oi]|lt|l)\b\.?`, 'i'));
    if (m && !(/^(?:mezzo|un|due|tre)$/i.test(m[1]) && /^(?:g|gr|l|lt|ml)$/i.test(m[2]))) {
        const q = quantiDi(m[1]);
        const nome = pulisci(t.replace(m[0], ' '));
        // «2 yogurt da 125 g»: il numero davanti moltiplica
        const x = nome.match(/^(\d+)\s*(?:x\s*)?(.+)$/i);
        const volte = x && +x[1] <= 12 ? +x[1] : 1;
        return { nome: volte > 1 || x ? pulisci(x[2]) : nome, grammi: Math.round(q * volte * PESO[m[2].toLowerCase()] * 10) / 10, occhio: /circa|ca\.? |~/i.test(m[0]), misura: '', nota };
    }
    const basso = t.toLowerCase();
    for (const [re, regole] of CASA) {
        const c = basso.match(new RegExp(`(${N})?\\s*(${re.source})(?:\\s+(?:colm[oi]|ras[oi]|piccol[oiae]|grand[ei]))?`, 'i'));
        if (!c) continue;
        const q = c[1] ? quantiDi(c[1]) : 1, regola = regole.find(([x]) => x.test(basso));
        const resto = pulisci(basso.replace(c[0], ' '));
        const nome = /biscottat/.test(re.source) ? 'fette biscottate' : resto;
        if (!nome) break;
        if (nome !== resto && resto) nota = [nota, resto].filter(Boolean).join('; '); // «con marmellata» non si perde
        return { nome, grammi: regola ? Math.round(q * regola[1] * 10) / 10 : null, occhio: true, misura: c[0].trim(), nota };
    }
    const vaga = basso.match(/\b(?:un )?(piatto|porzione|pezzo|pezzetto|po['’]?(?=\s+di\s)|po'|poco|poca|tanto|tanta|qualche|q\.?b\.?|abbondante|ciotola)\b/);
    const conta = basso.match(new RegExp(`^\\s*(${N})\\s+(.+)$`, 'i'));
    const pezzo = PEZZI.find(([re]) => re.test(basso));
    if (conta && !vaga) {
        const q = quantiDi(conta[1]), nome = pulisci(conta[2]);
        if (pezzo && q <= 30) return { nome, grammi: Math.round(q * pezzo[1] * 10) / 10, occhio: true, misura: conta[1].trim(), nota };
        // «80 riso»: un numero grande senza unità si legge come grammi, ma resta segnato
        if (/^\d/.test(conta[1]) && q >= 15) return { nome, grammi: q, occhio: false, senzaUnita: true, misura: '', nota };
        return { nome, grammi: null, occhio: true, misura: conta[1].trim(), nota };
    }
    m = t.match(/^(.*?[a-zà-ú].*?)[\s:]+(\d+(?:[.,]\d+)?)\s*$/i);
    if (m && num(m[2]) >= 5) return { nome: pulisci(m[1]), grammi: num(m[2]), occhio: false, senzaUnita: true, misura: '', nota };
    if (m && pezzo) return { nome: pulisci(m[1]), grammi: Math.round(num(m[2]) * pezzo[1] * 10) / 10, occhio: true, misura: m[2], nota };
    const nome = pulisci(vaga ? basso.replace(vaga[0], ' ') : t);
    return { nome: nome || t.trim(), grammi: null, occhio: !!vaga, misura: vaga ? vaga[0].trim() : '', nota };
};

// Divide un elenco in voci: virgole (non decimali), punti e virgola, «+», e la «e» quando unisce due voci brevi.
export const dividiAlimenti = (testo) => {
    const tra = [];
    const protetto = String(testo || '').replace(/\([^)]*\)/g, (x) => `\u0001${tra.push(x) - 1}\u0002`);
    return protetto
        .split(/\s*(?:;|\+|\s\/\s|,(?!\d)|(?<!\d),)\s*/)
        .flatMap((x) => { const a = x.split(/\s+e\s+/i); return a.length > 1 && a.every((y) => y.trim() && y.trim().split(/\s+/).length <= 5) ? a : [x]; })
        .map((x) => x.replace(/\u0001(\d+)\u0002/g, (_, i) => tra[+i]).trim())
        .filter((x) => /[a-zà-ú0-9]/i.test(x));
};
