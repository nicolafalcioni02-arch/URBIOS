// Hacker mode — cercare: pazienti per qualunque dato scritto, alimenti, esercizi, ricette. Puro, solo lettura.
import { normalize } from '../../ai/foodMatcher';
import { archivioAlimenti } from '../../rotta/logic/dieta';
import { archivioEsercizi } from '../../rotta/logic/scheda';
import { nomePaziente } from '../../rotta/logic/comando';
import { num, it } from '../../rotta/logic/base';
import { ok, r, sotto, tabella } from '../testo';

const cifre = (v) => String(v || '').replace(/\D/g, '');

export const cercaPazienti = (testo, lista) => {
    const q = normalize(testo), n = cifre(testo);
    if (!q) return [];
    return lista.filter((p) => [nomePaziente(p), `${p.cognome} ${p.nome}`, p.cf, p.email, p.citta].some((v) => v && normalize(v).includes(q))
        || (n.length >= 5 && cifre(p.cellulare).endsWith(n)));
};

const valore = (v) => { const n = num(v); return n === null ? '—' : it(n, 1); };
const contiene = (q, ...campi) => q.split(' ').every((w) => campi.some((c) => normalize(c || '').includes(w)));

export const righeAlimenti = (testo, db) => {
    const q = normalize(testo), base = archivioAlimenti(db);
    const l = base.filter((f) => contiene(q, f.name, f.category) || String(f.food_code || '') === testo.trim());
    if (!l.length) return [r(`Nessun alimento per «${testo}» nel database (${base.length} voci).`)];
    l.sort((a, b) => String(a.name).length - String(b.name).length);
    return [ok(`${l.length} alimenti per «${testo}» · valori per 100 g`),
        ...tabella([['alimento', 'kcal', 'proteine', 'carboidrati', 'grassi', 'porzione'], ...l.slice(0, 12).map((f) => [f.name, valore(f.energy_kcal ?? f.kcal), valore(f.proteins ?? f.p), valore(f.available_carbohydrates ?? f.carbohydrates ?? f.c), valore(f.total_fat ?? f.lipids ?? f.fats ?? f.f), String(f.portion || '—')])]),
        ...(l.length > 12 ? [sotto(`Primi 12: scrivi un nome più preciso`)] : [])];
};

export const righeEsercizi = (testo, db) => {
    const q = normalize(testo), base = archivioEsercizi(db);
    const gruppi = [...new Set(base.map((e) => e.group).filter(Boolean))];
    const l = q ? base.filter((e) => contiene(q, e.name, e.group, e.type)) : [];
    if (!l.length) return [r(q ? `Nessun esercizio per «${testo}».` : `${base.length} esercizi in libreria. Scrivi esercizio <nome o gruppo>.`), sotto(`Gruppi: ${gruppi.join(', ')}`)];
    return [ok(`${l.length} esercizi per «${testo}»`), ...tabella([['esercizio', 'gruppo', 'tipo'], ...l.slice(0, 20).map((e) => [e.name, e.group || '—', e.type || '—'])]), ...(l.length > 20 ? [sotto('Primi 20: scrivi un nome più preciso')] : [])];
};

export const ricette = (db) => (db.diet_meal_library || []).filter((x) => x.kind === 'ricetta');

export const righeRicette = (testo, db) => {
    const tutte = ricette(db), q = normalize(testo);
    if (!tutte.length) return [r('Non ci sono ricette in archivio.')];
    const l = q ? tutte.filter((x) => contiene(q, x.title, x.category)) : tutte;
    if (!l.length) return [r(`Nessuna ricetta per «${testo}».`)];
    if (l.length > 1) return [ok(`${l.length} ricette`), ...tabella([['ricetta', 'categoria', 'porzioni'], ...l.slice(0, 25).map((x) => [x.title, x.category || '—', String(x.servings || '—')])]), sotto('ricetta <nome>  per gli ingredienti')];
    const x = l[0], tot = x.totals || {}, parti = num(x.servings) || 1;
    return [ok(`${x.title} · ${x.servings || 1} porzioni`),
        ...tabella([['ingrediente', 'grammi', 'kcal'], ...(x.items || []).map((i) => [i.name, valore(i.weight), valore(i.kcal)])]),
        sotto(`A porzione (totale ÷ ${it(parti)}): ${valore((num(tot.kcal) || 0) / parti)} kcal, proteine ${valore((num(tot.p) || 0) / parti)} g, carboidrati ${valore((num(tot.c) || 0) / parti)} g, grassi ${valore((num(tot.f) || 0) / parti)} g`)];
};
