// Ricerca di un prodotto per codice a barre su Open Food Facts (catalogo pubblico, https). Esce SOLO il codice a barre del prodotto:
// niente cookie, niente referrer, nessun dato dell'utente. Senza rete o prodotto sconosciuto ritorna null (si compila a mano).
import { validEan } from './barcode.js';

// I 14 allergeni di legge (Reg. UE 1169/2011, allegato II) con i nomi del catalogo
const ALLERGENI = {
    gluten: 'glutine', crustaceans: 'crostacei', eggs: 'uova', fish: 'pesce', peanuts: 'arachidi', soybeans: 'soia', milk: 'latte', nuts: 'frutta a guscio',
    celery: 'sedano', mustard: 'senape', 'sesame-seeds': 'sesamo', 'sulphur-dioxide-and-sulphites': 'solfiti', lupin: 'lupini', molluscs: 'molluschi',
};
const pulito = (v, m) => String(v || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, m);
// → { noti: in italiano, altri: come li scrive il catalogo }. Quelli che non conosciamo si mostrano così: mai nasconderli
export const allergeni = (tags) => {
    const noti = new Set(), altri = new Set();
    (Array.isArray(tags) ? tags : []).forEach((t) => {
        const id = String(t).toLowerCase().replace(/^[a-z]{2}:/, ''), nome = ALLERGENI[id];
        if (nome) noti.add(nome);
        else if (id && id !== 'none') { const x = pulito(id.replace(/-/g, ' '), 60); if (x) altri.add(x); }
    });
    return { noti: [...noti], altri: [...altri] };
};

// I punteggi del catalogo → { nutri: 'A'..'E'|null, nova: 1..4|null, eco: 'A+'|'A'..'F'|null, additivi: ['E322'] }.
// Quello che manca o non si riconosce resta null: mai un punteggio inventato. I livelli «alto/basso» dei nutrienti non si prendono apposta: pesano a chi ha un disturbo alimentare
export const punteggi = (p) => {
    const voto = (v, ok) => { const x = String(v || '').toLowerCase(); return ok.test(x) ? x.replace('-plus', '+').toUpperCase() : null; }, nova = Number(p.nova_group);
    return {
        nutri: voto(p.nutriscore_grade, /^[a-e]$/), nova: [1, 2, 3, 4].includes(nova) ? nova : null, eco: voto(p.ecoscore_grade, /^(a-plus|[a-f])$/),
        additivi: [...new Set((Array.isArray(p.additives_tags) ? p.additives_tags : []).map((t) => /^[a-z]{2}:(e\d{3,4}[a-z]?)/.exec(String(t).toLowerCase())).filter(Boolean).map((m) => m[1].replace(/^e/, 'E')))],
    };
};

export const lookupEan = async (ean) => {
    if (!validEan(ean)) return null;
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 8000);
    try {
        const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=product_name_it,product_name,brands,product_quantity,nutriments,lang,ingredients_text_it,ingredients_text,allergens_tags,traces_tags,nutriscore_grade,nova_group,ecoscore_grade,additives_tags`, { signal: ac.signal, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { Accept: 'application/json' } });
        if (!r.ok) return null;
        const j = await r.json(), p = j && j.status === 1 && j.product;
        if (!p) return null;
        const g = parseFloat(p.product_quantity), kcal = p.nutriments && parseFloat(p.nutriments['energy-kcal_100g']);
        const name = String(p.product_name_it || p.product_name || '').trim().slice(0, 80);
        if (!name) return null;
        const n = p.nutriments || {}, num = (k) => { const v = parseFloat(n[k]); return Number.isFinite(v) ? Math.round(v * 10) / 10 : null; };
        const info = {
            fat: num('fat_100g'), sat: num('saturated-fat_100g'), carb: num('carbohydrates_100g'), sug: num('sugars_100g'), fib: num('fiber_100g'), pro: num('proteins_100g'), salt: num('salt_100g'),
            ing: pulito(String(p.ingredients_text_it || (p.lang === 'it' && p.ingredients_text) || '').replace(/_/g, ''), 1200),   // solo in italiano: un elenco che non si legge non serve
            all: allergeni(p.allergens_tags), tracce: allergeni(p.traces_tags), voti: punteggi(p),
        };
        return { ean, name, info, brand: String(p.brands || '').split(',')[0].trim().slice(0, 40), g: Number.isFinite(g) && g > 0 ? Math.round(g) : 0, kcal: Number.isFinite(kcal) ? Math.round(kcal) : null };
    } catch (e) { return null; } finally { clearTimeout(t); }
};
