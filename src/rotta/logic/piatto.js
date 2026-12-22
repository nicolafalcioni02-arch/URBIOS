// Rotta — dal nuovo obiettivo al menù riscritto e al salvataggio come NUOVA versione del piano (quella di prima resta intatta).
import { DEFAULT_DISTRIBUTION } from '../../ai/dietSection';
import { computeRmr, dayTotals, makeIndependentVisit, todayIso } from '../../components/patient/diet/guided/guidedLogic';
import { clamp, num } from './peso';

const KCAL = { p: 4, c: 4, f: 9 };
const M = ['p', 'c', 'f'];

export const grammi = (kcal, macro) => Object.fromEntries(M.map((k) => [k, (kcal * macro[k]) / 100 / KCAL[k]]));

// Cambia un macro e fa assorbire la differenza agli altri, sempre con somma 100 (è il formato che usa il piano).
export const spostaMacro = (macro, quale, pct) => {
    const altro = quale === 'c' ? 'f' : 'c';
    const terzo = M.find((k) => k !== quale && k !== altro);
    const v = clamp(Math.round(pct), quale === 'f' ? 15 : 8, 100 - macro[terzo] - (altro === 'f' ? 15 : 5));
    return { ...macro, [quale]: v, [altro]: 100 - v - macro[terzo] };
};

// di che cosa è fatto soprattutto un alimento (per energia)
const natura = (i) => M.reduce((a, k) => ((num(i[k]) || 0) * KCAL[k] > (num(i[a]) || 0) * KCAL[a] ? k : a), 'c');
const tondo = (g, prima) => (prima <= 30 ? Math.max(1, Math.round(g)) : Math.max(5, Math.round(g / 5) * 5));

const risolvi3 = (A, b) => {
    const m = A.map((r, i) => [...r, b[i]]);
    for (let i = 0; i < 3; i++) {
        const piv = [0, 1, 2].filter((r) => r >= i).sort((x, y) => Math.abs(m[y][i]) - Math.abs(m[x][i]))[0];
        [m[i], m[piv]] = [m[piv], m[i]];
        if (Math.abs(m[i][i]) < 1e-9) return null;
        for (let r = 0; r < 3; r++) if (r !== i) { const f = m[r][i] / m[i][i]; for (let c = i; c < 4; c++) m[r][c] -= f * m[i][c]; }
    }
    return m.map((r, i) => r[3] / r[i]);
};

// Cambiano le kcal, restano i grammi di proteine: a muoversi sono carboidrati e grassi. `rif` è l'ultima ripartizione decisa a mano,
// così andare avanti e indietro con la linea non accumula arrotondamenti.
export const conKcal = (st, b, kcal) => {
    const r = b.rif || { kcal: st.base.kcal, macro: st.base.macro };
    return { kcal, macro: Math.abs(kcal - r.kcal) < 5 ? r.macro : spostaMacro(r.macro, 'p', Math.min(40, (r.macro.p * r.kcal) / kcal)) };
};
export const conMacro = (b, macro) => ({ macro, rif: { kcal: b.kcal, macro } });

// Porta un giorno a kcal e macro nuovi toccando solo i grammi: tre fattori (alimenti proteici, glucidici, grassi) trovati ai minimi
// quadrati, tenuti vicini tra loro così il piatto resta riconoscibile. Gli alimenti che cambierebbero di un nonnulla restano com'erano
// e la differenza la prendono gli altri: poche modifiche, quelle che contano.
const fattori = (mobili, fissi, kcal, macro, s0) => {
    const G = M.map((g) => dayTotals({ meals: [{ items: mobili.filter((i) => natura(i) === g) }] }));
    const F = dayTotals({ meals: [{ items: fissi }] });
    const ob = grammi(kcal, macro);
    // energia di ciascun macro, in frazione delle kcal obiettivo; ultima riga: kcal totali (conta di più)
    const righe = [...M.map((k) => ({ a: G.map((g) => (g[k] * KCAL[k]) / kcal), b: ((ob[k] - F[k]) * KCAL[k]) / kcal, w: 1 })), { a: G.map((g) => g.kcal / kcal), b: 1 - F.kcal / kcal, w: 6 }];
    const lega = 0.02;
    const A = [0, 1, 2].map((i) => [0, 1, 2].map((j) => righe.reduce((s, r) => s + r.w * r.a[i] * r.a[j], 0) + (i === j ? lega : 0)));
    const b = [0, 1, 2].map((i) => righe.reduce((s, r) => s + r.w * r.a[i] * r.b, 0) + lega * s0);
    return (risolvi3(A, b) || [s0, s0, s0]).map((x) => clamp(x, s0 * 0.55, s0 * 1.7));
};

export const riscriviGiorno = (day, kcal, macro) => {
    const items = (day.meals || []).flatMap((m) => m.items || []);
    const tot = dayTotals(day);
    if (!(tot.kcal > 0) || !(kcal > 0)) return day;
    const s0 = kcal / tot.kcal;
    const f = (i, s) => s[M.indexOf(natura(i))];
    let s = fattori(items, [], kcal, macro, s0);
    const fissi = new Set(items.filter((i) => Math.abs(f(i, s) - 1) < 0.07));
    if (fissi.size && fissi.size < items.length) s = fattori(items.filter((i) => !fissi.has(i)), [...fissi], kcal, macro, s0);
    return { ...day, meals: day.meals.map((m) => ({ ...m, items: (m.items || []).map((i) => (fissi.has(i) && fissi.size < items.length ? i : { ...i, weight: tondo((num(i.weight) || 0) * f(i, s), num(i.weight) || 0) })) })) };
};

// Menù intero: i giorni con un obiettivo proprio (riposo, allenamento…) mantengono la loro proporzione.
export const riscriviMenu = (giorni, vecchieKcal, bozza) =>
    (giorni || []).map((d) => {
        const suo = d.type && num(d.targets?.kcal) > 0 && vecchieKcal > 0 ? num(d.targets.kcal) / vecchieKcal : 1;
        const k = Math.round(bozza.kcal * suo);
        return { ...riscriviGiorno(d, k, bozza.macro), targets: { ...(d.targets || {}), kcal: k, ...bozza.macro } };
    });

export const kcalMenu = (giorni) => {
    const pieni = (giorni || []).map((d) => dayTotals(d).kcal).filter((k) => k > 0);
    return pieni.length ? pieni.reduce((a, b) => a + b, 0) / pieni.length : 0;
};

// calcData completo e coerente: computeTdee(calc) deve dare le stesse kcal scritte negli obiettivi
const calcPer = (st, bozza) => {
    const pasti = st.attuale?.giorni?.[0]?.meals?.map((m) => m.title);
    const calc = {
        ...st.calc,
        weight: Math.round(st.kgOggi * 10) / 10,
        fatPct: st.calc.fatPct ?? '',
        laf: bozza.laf,
        macroTargets: { ...bozza.macro },
        distribution: st.calc.distribution || (pasti?.length ? pasti.map((name, i) => ({ id: i + 1, name, value: Math.floor(100 / pasti.length) + (i < 100 % pasti.length ? 1 : 0) })) : DEFAULT_DISTRIBUTION.map((d, i) => ({ id: i + 1, ...d }))),
        matrixMode: 'global',
        activeMatrixDayId: null,
        dailyConfigs: {},
    };
    calc.kcalAdjustPct = Math.round((bozza.kcal / (computeRmr(calc) * bozza.laf) - 1) * 1000) / 10;
    return calc;
};

// Conferma: una versione nuova, con la data di oggi e la rotta promessa (così al controllo si vede previsto contro reale).
export const salvaPiano = ({ st, bozza, giorni, arrivo, onUpdateDb }) => {
    const prima = st.attuale?.visita.dettagli || {};
    const calcData = calcPer(st, bozza);
    const targets = { kcal: bozza.kcal, ...bozza.macro, isConfigured: true };
    const distr = calcData.distribution;
    const dietDays = giorni.length ? giorni : [{ id: 'id-' + Date.now().toString(36), title: 'Giorno tipo', targets: { kcal: bozza.kcal, ...bozza.macro }, meals: distr.map((d, i) => ({ id: `id-${Date.now().toString(36)}-${i}`, title: d.name, items: [] })) }];
    const v = makeIndependentVisit({ calcData, targets, dietDays: JSON.parse(JSON.stringify(dietDays)), savedReports: [], dateIso: todayIso() });
    v.dietStatus = 'pending'; // pronto da inviare: la consegna resta al professionista
    v.dettagli.diet_meta = { ...v.dettagli.diet_meta, name: `Verso ${arrivo.kg.toLocaleString('it-IT', { maximumFractionDigits: 1 })} kg`, rotta: { da: st.oggi, kg0: st.kgOggi, a: arrivo.t, kg1: arrivo.kg } };
    if (prima.diet_supplements) v.dettagli.diet_supplements = prima.diet_supplements;
    if (prima.diet_notes) v.dettagli.diet_notes = prima.diet_notes;
    // ripensarci più volte nella stessa giornata non accumula versioni: quella di oggi, non ancora consegnata, viene sostituita
    const oggi = st.attuale?.meta.rotta?.da === st.oggi && st.attuale.visita.dietStatus === 'pending' ? st.attuale.visita : null;
    const visite = (fn) => onUpdateDb((prev) => ({ ...prev, pazienti: prev.pazienti.map((p) => (p.id === st.p.id ? { ...p, visite: fn(p.visite || []) } : p)) }));
    visite((l) => [v, ...l.filter((x) => x.id !== oggi?.id)]);
    return { id: v.id, annulla: () => visite((l) => (oggi ? l.map((x) => (x.id === v.id ? oggi : x)) : l.filter((x) => x.id !== v.id))) };
};
