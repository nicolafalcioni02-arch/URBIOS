// Lettore CSV: una riga per alimento, esercizio o peso. Le colonne si riconoscono dal nome, in qualsiasi ordine.
import { parseCsv } from '../../dataExchange/csv';
import { isoDi, ms, num, oggiIso } from '../logic/base';
import { leggiData, leggiPasto, nuovaRiga, rigaAlimento } from './testo';

const COLONNE = {
    data: /^(data|giorno|date|quando)$/i, ora: /^(ora|orario|ore|time)$/i, pasto: /^(pasto|meal|momento)$/i, alimento: /^(alimento|cibo|food|cosa|descrizione)$/i,
    quantita: /^(quantit[aà].*|grammi|g|peso ?\(?g\)?|qta|amount)$/i, esercizio: /^(esercizio|exercise|movimento)$/i, serie: /^(serie|sets?)$/i, reps: /^(rip.*|reps?)$/i,
    kg: /^(kg|carico.*|load|peso ?\(?kg\)?)$/i, minuti: /^(minuti|durata.*|min)$/i, rpe: /^rpe$/i, seduta: /^(seduta|allenamento|scheda|workout)$/i, peso: /^(peso corporeo|peso|bodyweight)$/i, nota: /^(note?|commento|commenti|sensazioni)$/i,
};
const mappa = (h) => Object.fromEntries(Object.entries(COLONNE).map(([k, re]) => [k, h.find((x) => re.test(x.trim()))]).filter(([, v]) => v));

export const leggi = (testo, { oggi = oggiIso() } = {}) => {
    const { headers, rows } = parseCsv(testo), c = mappa(headers), righe = [];
    let data = null;
    rows.forEach((r, i) => {
        const v = (k) => (c[k] ? String(r[c[k]] ?? '').trim() : '');
        const d = v('data') && leggiData(v('data'), { oggi: ms(oggi), ultima: data });
        if (d?.t) data = d.t;
        const grezza = Object.values(r).filter((x) => String(x).trim()).join(' · ');
        const base = { data: data ? isoDi(data) : null, n: i + 2, ora: v('ora') };
        let presa = false;
        if (v('esercizio')) {
            presa = true;
            const n = Math.min(20, num(v('serie')) || (v('reps') || v('kg') ? 1 : 0)), reps = v('reps');
            righe.push(nuovaRiga({ ...base, tipo: 'esercizio', seduta: v('seduta') || 'Allenamento', testo: grezza, nome: v('esercizio'), serie: v('minuti') && !n ? [{ sec: num(v('minuti')) * 60 }] : Array.from({ length: n }, () => ({ reps: /^\d+$/.test(reps) ? +reps : reps || undefined, ...(num(v('kg')) > 0 ? { kg: num(v('kg')) } : {}) })), minuti: num(v('minuti')), rpe: num(v('rpe')), nota: v('nota') }));
        } else if (v('alimento')) {
            presa = true;
            const q = v('quantita'), p = leggiPasto(`${v('pasto')}:`);
            const x = rigaAlimento(`${v('alimento')}${q ? ` ${q}${/^\d+(?:[.,]\d+)?$/.test(q) ? ' g' : ''}` : ''}`, { ...base, pasto: p?.pasto || v('pasto') || 'Pasto non indicato' });
            righe.push({ ...x, nota: [x.nota, v('nota')].filter(Boolean).join('; ') });
        }
        if (num(v('peso')) > 0) { presa = true; righe.push(nuovaRiga({ ...base, tipo: 'peso', testo: grezza, kg: num(v('peso')) })); }
        if (!presa && v('nota')) { presa = true; righe.push(nuovaRiga({ ...base, tipo: 'nota', testo: v('nota'), nota: v('nota') })); }
        if (!presa && grezza) righe.push(nuovaRiga({ ...base, testo: grezza }));
    });
    return { righe, avvisi: righe.some((r) => !r.data) ? ['Alcune righe non hanno una data.'] : [] };
};
export const riconosce = (testo) => { const h = parseCsv(String(testo).split(/\r?\n/).slice(0, 2).join('\n')).headers; const c = mappa(h); return h.length > 1 && c.data && (c.alimento || c.esercizio || c.peso) ? 0.9 : 0; };
export default { id: 'csv', nome: 'Tabella CSV', estensioni: ['csv', 'tsv'], riconosce, leggi };
