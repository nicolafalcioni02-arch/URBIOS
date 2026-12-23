// Piani lunghi in più messaggi. PURO. Il servizio di scambio accetta messaggi piccoli: se il piano non ci sta, si dividono
// le settimane (o i giorni della dieta) e il telefono le rimette insieme. Per il paziente resta UN piano, con lo stesso docId.
// Ogni parte è un normale doc.put; `body.parte` = { di: docId del piano, i: numero, n: quante, da: posizione della prima voce }.
// La parte 0 porta anche tutto il resto (obiettivo, indicazioni…) ed è quella che si ritira.
import { encodeMessage } from '../sync/message.js';

const CAMPO = { training: 'settimane', diet: 'giorni' };
const PARTE_MAX = 40 * 1024;   // sotto il limite di tutti i servizi proposti, così ogni parte passa anche da quello più stretto

const ID = 'c1.' + 'x'.repeat(22), REF = 'x'.repeat(22);
const ciSta = (doc, body, max) => {
    try { encodeMessage({ v: 1, t: 'doc.put', ref: REF, docId: ID, kind: doc.kind, rev: 2 ** 40, parentRev: 2 ** 40 - 1, title: doc.title.slice(0, 120), body, at: 2 ** 40 }, max); return true; }
    catch (e) { if (/troppo (grande|complesso)/.test(e.message)) return false; throw e; }
};

// → elenco dei corpi da spedire (uno solo se ci sta intero). Se non ci sta nemmeno una voce da sola, errore «troppo grande».
export const dividi = (doc, docId, maxBytes) => {
    const campo = CAMPO[doc.kind], voci = doc.body[campo];
    if (ciSta(doc, doc.body, maxBytes)) return [doc.body];
    const max = Math.min(maxBytes, PARTE_MAX), segnaposto = { di: ID, i: 999, n: 999, da: 9999 };
    const corpo = (i, l) => ({ ...(i ? {} : doc.body), [campo]: l, parte: segnaposto });
    const gruppi = [[]];
    for (const v of voci) {
        const g = gruppi[gruppi.length - 1];
        if (ciSta(doc, corpo(gruppi.length - 1, [...g, v]), max)) g.push(v);
        else if (g.length && ciSta(doc, corpo(gruppi.length, [v]), max)) gruppi.push([v]);
        else throw new Error('messaggio troppo grande');
    }
    let da = 0;
    return gruppi.map((l, i) => { const b = { ...corpo(i, l), parte: { di: docId, i, n: gruppi.length, da } }; da += l.length; return b; });
};

export const secondaria = (d) => (d?.body?.parte?.i || 0) > 0;

// Lato telefono: `capo` = documento corrente, `tutti` = i documenti correnti. Si attaccano solo parti che combaciano,
// in ordine e senza buchi (le settimane hanno il diario legato alla posizione): quelle non ancora arrivate compaiono dopo.
// Stessa revisione, sempre: durante un aggiornamento non si mescolano settimane (e carichi) della versione vecchia con la nuova.
export const unisci = (capo, tutti) => {
    const p = capo?.body?.parte, campo = CAMPO[capo?.kind];
    if (!p) return capo;
    if (p.i > 0) return null;
    let voci = capo.body[campo];
    if (!Array.isArray(voci)) return capo;
    for (let i = 1; i < p.n; i++) {
        const x = tutti.find((d) => d.rev === capo.rev && d.kind === capo.kind && Array.isArray(d.body?.[campo]) && d.body.parte?.di === capo.docId && d.body.parte.i === i && d.body.parte.da === voci.length);
        if (!x) break;
        voci = voci.concat(x.body[campo]);
    }
    const { parte, ...resto } = capo.body;
    return { ...capo, body: { ...resto, [campo]: voci } };
};
