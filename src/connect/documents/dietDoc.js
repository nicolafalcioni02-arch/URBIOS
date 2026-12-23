// Dieta di URBIOS → corpo del documento da inviare. PURO. Si invia ciò che il professionista dà al paziente anche su carta:
// alimenti, grammi, kcal, alternative, macro, indicazioni e integratori (prodotto, dose, quando).
// Mai anagrafica, misure, diagnosi o note cliniche (calcData non viene letto; il «perché» di un integratore non parte).
import { macroGrams } from '../../components/patient/diet/logic/macros.js';
import { MICRO, microTesto } from './micro.js';

const dec = (x) => parseFloat(String(x ?? '').replace(',', '.')) || 0; // «12,5» vale 12,5
const int = (x) => { const n = Math.round(dec(x)); return n >= 0 ? n : 0; };
const txt = (x, max = 120) => String(x ?? '').trim().slice(0, max);
// Proteine, carboidrati e grassi per 100 g (interi), così il telefono li ricalcola sui grammi; niente campo se mancano.
const per100 = (it) => (['p', 'c', 'f'].some((k) => dec(it[k]) > 0) ? { mm: { p: int(it.p), c: int(it.c), f: int(it.f) } } : {});
const food = (it) => ({ n: txt(it.name), g: int(it.weight), kcal: int(dec(it.kcal) * dec(it.weight) / 100), ...per100(it) });

// Nel piano i macro sono percentuali; il paziente li legge in grammi.
const goal = (t) => { const g = macroGrams(dec(t.kcal), { p: dec(t.p), c: dec(t.c), f: dec(t.f) }); return { kcal: int(t.kcal), p: int(g.p), c: int(g.c), f: int(g.f) }; };

// Le alternative stanno sul pasto (`i` = posizione della voce): annidate nella voce supererebbero la profondità ammessa.
const meal = (m) => {
    const items = (m.items || []).filter((it) => txt(it.name));
    const alternative = items.flatMap((it, i) => (it.subs || []).filter((s) => txt(s.name)).map((s) => ({ i, ...food(s) })));
    return { nome: txt(m.title), voci: items.map(food), ...(alternative.length ? { alternative } : {}) };
};

// Valori per 100 g di una voce del piano. Una ricetta è la somma pesata dei suoi ingredienti (se ne manca uno, niente).
const profilo = (it, foodOf) => {
    if (!(it.recipeParts?.length && dec(it.recipeBase) > 0)) return foodOf(it.name);
    const parti = it.recipeParts.map((r) => [foodOf(r.name), dec(r.grams) / dec(it.recipeBase)]);
    if (parti.some(([f]) => !f)) return null;
    return Object.fromEntries(MICRO.map(([k]) => [k, parti.reduce((s, [f, q]) => s + dec(f[k]) * q, 0)]));
};
// Vitamine e minerali una volta sola per alimento, a parte: ripeterli in ogni pasto sforerebbe i limiti del messaggio.
const micro = (days, foodOf) => {
    const visti = new Map();
    for (const it of (days || []).flatMap((d) => (d.meals || []).flatMap((m) => (m.items || []).flatMap((x) => [x, ...(x.subs || [])])))) {
        const n = txt(it.name);
        if (!n || visti.has(n)) continue;
        const v = microTesto(profilo(it, foodOf));
        if (v) visti.set(n, v);
    }
    return [...visti].map(([n, v]) => ({ n, v }));
};

// `foodOf(nome)` (facoltativo) dà l'alimento del database: senza, vitamine e minerali non partono.
// `targetOf(giorno)` (facoltativo) dà l'obiettivo delle giornate differenziate (`typed`): si invia sul giorno.
// `notes` e `supplements` = `diet_notes` e `diet_supplements` della visita.
export const dietToDocument = ({ days, targets, targetOf, notes, supplements, foodOf }) => {
    const giorni = (days || []).map((d, i) => ({
        ...(targetOf?.(d)?.typed ? { obiettivo: goal(targetOf(d)) } : {}),
        titolo: txt(d.title) || `Giorno ${i + 1}`,
        pasti: (d.meals || []).map(meal).filter((m) => m.voci.length),
    })).filter((d) => d.pasti.length);
    if (!giorni.length) throw new Error('La dieta è vuota: aggiungi almeno un alimento.');
    const indicazioni = (Array.isArray(notes) ? notes : String(notes || '').split('\n')).map((x) => txt(x, 2000)).filter(Boolean);
    const integratori = (supplements || []).filter((s) => s && txt(s.name)).map((s) => ({ nome: txt(s.name), dose: txt(s.dose), quando: txt(s.when) }));
    const body = { giorni };
    const valori = foodOf ? micro(days, foodOf) : [];
    if (valori.length) body.micro = valori;
    if (targets?.isConfigured) body.obiettivo = goal(targets);
    if (indicazioni.length) body.indicazioni = indicazioni;
    if (integratori.length) body.integratori = integratori;
    return { kind: 'diet', title: 'Piano alimentare', body };
};
