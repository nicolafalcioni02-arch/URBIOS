// Dieta di URBIOS → corpo del documento da inviare. PURO. Si invia ciò che il professionista dà al paziente anche su carta:
// alimenti, grammi, kcal, alternative, macro, indicazioni e integratori (prodotto, dose, quando).
// Mai anagrafica, misure, diagnosi o note cliniche (calcData non viene letto; il «perché» di un integratore non parte).
import { macroGrams } from '../../components/patient/diet/logic/macros.js';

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

// `targetOf(giorno)` (facoltativo) dà l'obiettivo delle giornate differenziate (`typed`): si invia sul giorno.
// `notes` e `supplements` = `diet_notes` e `diet_supplements` della visita.
export const dietToDocument = ({ days, targets, targetOf, notes, supplements }) => {
    const giorni = (days || []).map((d, i) => ({
        ...(targetOf?.(d)?.typed ? { obiettivo: goal(targetOf(d)) } : {}),
        titolo: txt(d.title) || `Giorno ${i + 1}`,
        pasti: (d.meals || []).map(meal).filter((m) => m.voci.length),
    })).filter((d) => d.pasti.length);
    if (!giorni.length) throw new Error('La dieta è vuota: aggiungi almeno un alimento.');
    const indicazioni = (Array.isArray(notes) ? notes : String(notes || '').split('\n')).map((x) => txt(x, 2000)).filter(Boolean);
    const integratori = (supplements || []).filter((s) => s && txt(s.name)).map((s) => ({ nome: txt(s.name), dose: txt(s.dose), quando: txt(s.when) }));
    const body = { giorni };
    if (targets?.isConfigured) body.obiettivo = goal(targets);
    if (indicazioni.length) body.indicazioni = indicazioni;
    if (integratori.length) body.integratori = integratori;
    return { kind: 'diet', title: 'Piano alimentare', body };
};
