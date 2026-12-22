// Rotta — due versioni una accanto all'altra. Differenze, non giudizi.
import { mediaGiorni } from './dieta';
import { analisi, isWorkSet, normName, summarizeSets } from './scheda';
import { num } from './base';

const GRAMMI = { c: 4, p: 4, f: 9 };
export const confrontaDiete = (a, b) => {
    const v = (x) => { const m = mediaGiorni(x.giorni); return { kcal: x.kcal, ...Object.fromEntries(['p', 'c', 'f'].map((k) => [k, x.macro && x.kcal ? (x.kcal * x.macro[k]) / 100 / GRAMMI[k] : null])), scritte: m?.kcal ?? null, giorni: x.giorni.length }; };
    const va = v(a), vb = v(b);
    const righe = [['kcal', 'Energia del piano', 'kcal', 0], ['p', 'Proteine', 'g', 0], ['c', 'Carboidrati', 'g', 0], ['f', 'Grassi', 'g', 0], ['scritte', 'Media dei menù scritti', 'kcal', 0], ['giorni', 'Giornate', '', 0]]
        .map(([k, nome, u, dec]) => ({ k, nome, u, dec, a: va[k], b: vb[k] })).filter((r) => r.a !== null || r.b !== null);
    // alimenti per pasto: grammi medi al giorno in cui compaiono
    const mappa = (x) => { const o = new Map(); x.giorni.forEach((d) => d.meals.forEach((m) => m.items.forEach((i) => { const k = `${m.title}|${i.name}`; const y = o.get(k) || { pasto: m.title, nome: i.name, g: [] }; y.g.push(num(i.weight) || 0); o.set(k, y); }))); return o; };
    const ma = mappa(a), mb = mappa(b), media = (y) => (y ? y.g.reduce((s, x) => s + x, 0) / y.g.length : null);
    const cibi = [...new Set([...ma.keys(), ...mb.keys()])].map((k) => { const x = ma.get(k), y = mb.get(k); return { pasto: (x || y).pasto, nome: (x || y).nome, a: media(x), b: media(y) }; });
    return { righe, cibi: cibi.filter((c) => c.a === null || c.b === null || Math.abs(c.a - c.b) >= 1), uguali: cibi.filter((c) => c.a !== null && c.b !== null && Math.abs(c.a - c.b) < 1).length };
};

export const carico = (e) => { const k = e.sets.filter(isWorkSet).map((s) => num(s.load)).filter((x) => x > 0); return k.length ? Math.max(...k) : null; };
// di una scheda si confronta una settimana: per la vecchia l'ultima, per la nuova la prima (si può cambiare)
export const confrontaSchede = (p, a, b, ia = a.weeks.length - 1, ib = 0) => {
    const wa = a.weeks[ia], wb = b.weeks[ib], na = analisi(p, a).weeks[ia], nb = analisi(p, b).weeks[ib];
    const righe = [['trainingDays', 'Sedute', '', 0], ['workSets', 'Serie di lavoro', '', 0], ['volumeLoad', 'Volume', 'kg', 0], ['minutes', 'Durata stimata', 'min', 0]].map(([k, nome, u, dec]) => ({ k, nome, u, dec, a: na?.[k] || null, b: nb?.[k] || null })).filter((r) => r.a !== null || r.b !== null);
    const mappa = (w) => new Map(w.days.flatMap((d) => d.exercises.filter((e) => e.name).map((e) => [normName(e.name), { nome: e.name, seduta: d.title, testo: summarizeSets(e.sets), kg: carico(e), serie: e.sets.filter(isWorkSet).length }])));
    const ma = mappa(wa), mb = mappa(wb);
    return { righe, esercizi: [...new Set([...ma.keys(), ...mb.keys()])].map((k) => ({ nome: (mb.get(k) || ma.get(k)).nome, a: ma.get(k) || null, b: mb.get(k) || null })) };
};
