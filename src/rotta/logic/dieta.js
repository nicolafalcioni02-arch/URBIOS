// Rotta — piani alimentari. Legge e scrive gli stessi campi della Dieta (visita.dettagli.diet_*): archivio, centro stampa e app paziente non cambiano.
import { DEFAULT_DISTRIBUTION, dietContext } from '../../ai/dietSection';
import { foodValues } from '../../ai/foodMatcher';
import { computeRmr, dayTotals, isIndependent, makeIndependentVisit, planDateInfo, planName, scaleDayTo, withGrams } from '../../components/patient/diet/guided/guidedLogic';
import { genId, STATUSES } from '../../components/patient/shared/planCommon';
import { defaultFoodDB } from '../../components/patient/diet/data/defaultFoodDB';
import { defaultDrv } from '../../components/patient/diet/data/defaultDrv';
import { ms, num, oggiIso } from './base';

export { dayTotals, genId, STATUSES };
export const archivioAlimenti = (db) => (db?.diet_food_db?.length ? db.diet_food_db : defaultFoodDB);
export const archivioDrv = (db) => (db?.diet_drv_db?.length ? db.diet_drv_db : defaultDrv);

// 'todo' senza contenuto non è un piano; 'draft' non è ancora in uso
const eBozza = (v) => v.dietStatus === 'draft' || v.dietStatus === 'todo';
export const pianiDieta = (p) =>
    (p?.visite || [])
        .filter((v) => (v.dettagli?.diet_plan_data || []).length || num(v.dettagli?.diet_targets?.kcal) > 0)
        .map((v) => {
            const d = v.dettagli, g = d.diet_targets || {}, iso = planDateInfo(v).iso || v.data;
            return {
                id: v.id, visita: v, iso, t: ms(iso), nome: planName(v), stato: v.dietStatus === 'created' ? 'active' : v.dietStatus || 'active', bozza: eBozza(v),
                kcal: num(g.kcal) > 0 ? Math.round(num(g.kcal)) : null, macro: num(g.kcal) > 0 ? { c: num(g.c) ?? 0, p: num(g.p) ?? 0, f: num(g.f) ?? 0 } : null,
                giorni: d.diet_plan_data || [], calc: d.diet_calc_data || null, integratori: d.diet_supplements || [], indicazioni: d.diet_notes || [], indipendente: isIndependent(v),
            };
        })
        .filter((x) => x.t)
        .sort((a, b) => a.t - b.t || String(a.id).localeCompare(String(b.id), 'it', { numeric: true }));

export const inVigore = (lista, t) => [...lista].reverse().find((x) => !x.bozza && x.t <= t && (!x.fine || t <= x.fine)) || null;
export const nomePiano = (x) => x.nome || (x.kcal ? `Piano da ${x.kcal.toLocaleString('it-IT', { useGrouping: 'always' })} kcal` : 'Piano senza nome');

const KCAL = { c: 4, p: 4, f: 9 };
export const grammiDi = (kcal, macro) => Object.fromEntries(['c', 'p', 'f'].map((k) => [k, (kcal * (num(macro?.[k]) || 0)) / 100 / KCAL[k]]));
// da grammi a percentuali intere che sommano 100 (è il formato del piano)
export const percentualiDa = (g) => {
    const e = { c: g.c * 4, p: g.p * 4, f: g.f * 9 }, tot = e.c + e.p + e.f;
    if (!(tot > 0)) return { kcal: 0, macro: { c: 0, p: 0, f: 0 } };
    const x = ['c', 'p', 'f'].map((k) => ({ k, v: (e[k] / tot) * 100 }));
    const base = x.map((y) => ({ ...y, i: Math.floor(y.v) }));
    let resto = 100 - base.reduce((a, y) => a + y.i, 0);
    [...base].sort((a, b) => b.v - b.i - (a.v - a.i)).forEach((y) => { if (resto > 0) { y.i += 1; resto -= 1; } });
    return { kcal: Math.round(tot), macro: Object.fromEntries(base.map((y) => [y.k, y.i])) };
};

// dati di calcolo del paziente: visita in sospeso, poi ultima visita (funzione dell'app)
export const datiCalcolo = (p) => dietContext(p, p?.bozza).calc;

const calcVuoto = (p) => ({ ...datiCalcolo(p), laf: 1.4, kcalAdjustPct: 0, macroTargets: { c: 50, p: 20, f: 30 }, distribution: DEFAULT_DISTRIBUTION.map((d, i) => ({ id: i + 1, ...d })), matrixMode: 'global', activeMatrixDayId: null, dailyConfigs: {} });
// kcal scritte a mano: la variazione percentuale si ricava, così metabolismo × LAF × variazione torna alle stesse kcal negli altri moduli
export const allinea = (calc, kcal) => {
    const base = computeRmr(calc) * (Number(calc.laf) || 1.2);
    return base > 0 && kcal > 0 ? { ...calc, kcalAdjustPct: Math.round((kcal / base - 1) * 10000) / 100 } : { ...calc };
};
const copia = (x) => JSON.parse(JSON.stringify(x));
export const giornoVuoto = (calc, titolo) => ({ id: genId(), title: titolo, meals: (calc.distribution || DEFAULT_DISTRIBUTION).map((m) => ({ id: genId(), title: m.name, items: [] })) });

// → [paziente, id del piano nuovo]. Nasce come bozza: diventa in uso solo quando lo decide il professionista.
export const nuovoPiano = (p, { kcal = null, macro = null, calc: extra = {}, nome = '' } = {}) => {
    let calc = { ...calcVuoto(p), ...extra };
    if (macro) calc.macroTargets = { ...macro };
    if (kcal) calc = allinea(calc, kcal);
    const targets = kcal ? { kcal: Math.round(kcal), ...calc.macroTargets, isConfigured: true } : { kcal: 0, p: 0, c: 0, f: 0, isConfigured: false };
    const v = makeIndependentVisit({ calcData: calc, targets, dietDays: [giornoVuoto(calc, 'Giorno tipo')], savedReports: [], dateIso: oggiIso() });
    if (nome) v.dettagli.diet_meta.name = nome;
    return [{ ...p, visite: [v, ...(p.visite || [])] }, v.id];
};
// kg: il peso su cui nasce la copia, quando serve diverso da quello del piano copiato
export const nuovaVersione = (p, piano, kg) => {
    const d = piano.visita.dettagli;
    const v = makeIndependentVisit({ calcData: { ...copia(d.diet_calc_data || calcVuoto(p)), ...(kg > 0 ? { weight: kg } : {}) }, targets: copia(d.diet_targets || {}), dietDays: copia(d.diet_plan_data || []), savedReports: [], dateIso: oggiIso() });
    v.dettagli.diet_meta = { ...v.dettagli.diet_meta, ...(piano.nome ? { name: piano.nome } : {}) };
    if (d.diet_supplements) v.dettagli.diet_supplements = copia(d.diet_supplements);
    if (d.diet_notes) v.dettagli.diet_notes = copia(d.diet_notes);
    return [{ ...p, visite: [v, ...(p.visite || [])] }, v.id];
};
export const aggiornaVisita = (p, id, fn) => ({ ...p, visite: (p.visite || []).map((v) => (v.id === id ? fn(v) : v)) });
export const aggiornaDettagli = (p, id, patch) => aggiornaVisita(p, id, (v) => ({ ...v, dettagli: { ...v.dettagli, ...(typeof patch === 'function' ? patch(v.dettagli || {}) : patch) } }));
// una visita con misure resta: si toglie solo il piano; un piano indipendente sparisce con il suo contenitore
export const togliPiano = (p, piano) =>
    piano.indipendente
        ? { ...p, visite: p.visite.filter((v) => v.id !== piano.id) }
        : aggiornaVisita(p, piano.id, (v) => ({ ...v, dietStatus: 'todo', dettagli: Object.fromEntries(Object.entries(v.dettagli).filter(([k]) => !k.startsWith('diet_'))) }));

// kcal e macro del piano; i giorni con un obiettivo proprio tengono le loro kcal
export const scriviObiettivi = (d, { kcal, macro, calc: patch = {} }) => {
    const g = d.diet_targets || {};
    const m = macro || (num(g.kcal) > 0 ? { c: num(g.c) ?? 0, p: num(g.p) ?? 0, f: num(g.f) ?? 0 } : d.diet_calc_data?.macroTargets || { c: 50, p: 20, f: 30 });
    const k = Math.round(kcal ?? num(g.kcal) ?? 0);
    return {
        diet_calc_data: allinea({ ...(d.diet_calc_data || {}), ...patch, macroTargets: { ...m } }, k),
        diet_targets: { kcal: k, ...m, isConfigured: k > 0 },
        diet_plan_data: (d.diet_plan_data || []).map((x) => ({ ...x, targets: { kcal: x.type && num(x.targets?.kcal) > 0 ? x.targets.kcal : k, ...m } })),
    };
};
// obiettivo proprio di un giorno (stesso formato "own" della Dieta guidata); vuoto = quello del piano
export const obiettivoGiorno = (day, kcal, d) => {
    const m = d.diet_calc_data?.macroTargets || {}, rmr = computeRmr(d.diet_calc_data || {}), adj = 1 + (Number(d.diet_calc_data?.kcalAdjustPct) || 0) / 100;
    if (!(kcal > 0)) { const { laf, type, typeLabel, lafType, ...resto } = day; return { ...resto, targets: { kcal: num(d.diet_targets?.kcal) || 0, ...m } }; }
    const laf = rmr ? Math.round((kcal / (rmr * adj)) * 1000) / 1000 : 0;
    return { ...day, type: 'own', typeLabel: `${Math.round(kcal)} kcal`, lafType: laf || undefined, laf: laf ? String(laf).replace('.', ',') : undefined, targets: { kcal: Math.round(kcal), ...m } };
};
export const kcalObiettivo = (day, d) => (day?.type && num(day.targets?.kcal) > 0 ? num(day.targets.kcal) : num(d.diet_targets?.kcal) || null);

export const voceDa = (food, grammi) => { const v = foodValues(food); return { id: genId(), name: food.name, weight: grammi, kcal: v.kcal, p: v.p, c: v.c, f: v.f }; };
export const valori = (i, grammi = i.weight) => { const w = (num(grammi) || 0) / 100; return { kcal: (num(i.kcal) || 0) * w, c: (num(i.c) || 0) * w, p: (num(i.p) || 0) * w, f: (num(i.f) || 0) * w }; };
export const scala = scaleDayTo;
export const conGrammi = withGrams;
export const mediaGiorni = (giorni) => { const k = (giorni || []).map(dayTotals).filter((x) => x.kcal > 0); return k.length ? ['kcal', 'c', 'p', 'f'].reduce((o, m) => ({ ...o, [m]: k.reduce((a, x) => a + x[m], 0) / k.length }), {}) : null; };
