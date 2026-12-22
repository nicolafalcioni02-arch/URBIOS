// Rotta, lato NUTRIZIONE — dal paziente ai dati della linea del peso, e la simulazione del futuro.
// Funzioni pure. Metabolismo, piani e misure arrivano dalle funzioni che l'app usa già: qui c'è solo ciò che mancava,
// cioè il legame tra ciò che era prescritto e ciò che la bilancia ha detto dopo.
import { dietContext } from '../../ai/dietSection';
import { calculateRMR } from '../../components/patient/diet/logic/clinicalFormulas';
import { planDateInfo, visiteConMisure } from '../../components/patient/diet/guided/guidedLogic';
import { situazione } from '../../logic/womenStatus';

export const GIORNO = 86400000;
export const SETTIMANA = 7 * GIORNO;
export const KCAL_KG = 7700; // energia di 1 kg di peso corporeo (stima usuale)
export const LAF_BASE = 1.55; // solo se il piano non dice l'attività
export const MACRO_BASE = { c: 50, p: 20, f: 30 };

export const num = (v) => {
    const n = parseFloat(String(v ?? '').replace(',', '.'));
    return Number.isFinite(n) ? n : null;
};
const ms = (iso) => {
    const t = new Date(String(iso || '').slice(0, 10) + 'T12:00').getTime();
    return Number.isNaN(t) ? null : t;
};
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Pesate vere (visite, più la visita in sospeso), dalla più vecchia. I piani "Solo Dieta" hanno un peso di servizio: esclusi.
export const pesate = (p) => {
    const out = visiteConMisure(p?.visite || []).map((v) => ({ t: ms(v.data), kg: num(v.peso), id: v.id })).filter((x) => x.t && x.kg > 0);
    const kg = num(p?.bozza?.peso);
    if (kg > 0) {
        const t = ms(p.bozzaAt || new Date().toISOString());
        out.push({ t: Math.max(t, ...out.map((x) => x.t)), kg, bozza: true });
    }
    const perGiorno = new Map();
    out.sort((a, b) => a.t - b.t || (a.bozza ? 1 : -1)).forEach((x) => perGiorno.set(x.t, x));
    return [...perGiorno.values()];
};

// Versioni del piano, dalla più vecchia. Quelle "da finire" non sono ancora state prescritte.
export const versioni = (p) =>
    (p?.visite || [])
        .filter((v) => num(v.dettagli?.diet_targets?.kcal) > 0 && v.dietStatus !== 'todo' && v.dietStatus !== 'draft')
        .map((v) => {
            const g = v.dettagli.diet_targets;
            return { id: v.id, t: ms(planDateInfo(v).iso || v.data), kcal: Math.round(num(g.kcal)), macro: { c: num(g.c) ?? 50, p: num(g.p) ?? 20, f: num(g.f) ?? 30 }, laf: num(v.dettagli.diet_calc_data?.laf), giorni: v.dettagli.diet_plan_data || [], calc: v.dettagli.diet_calc_data || null, meta: v.dettagli.diet_meta || {}, visita: v };
        })
        .filter((v) => v.t)
        .sort((a, b) => a.t - b.t || a.id - b.id);

export const inVigore = (vs, t) => [...vs].reverse().find((v) => v.t <= t) || null;

const mantenimentoFormula = (calc, kg, laf) => calculateRMR({ ...calc, weight: kg }) * laf;

// Quanto la bilancia si scosta dalla formula: per ogni tratto tra due pesate con un piano in vigore si ricava il mantenimento
// reale (kcal prescritte meno la variazione di peso in energia). I tratti recenti e lunghi pesano di più.
// Lo scarto comprende tutto ciò che la formula non vede: attività stimata male, aderenza, acqua.
export const calibra = (calc, ps, vs) => {
    const tratti = [];
    for (let i = 1; i < ps.length; i++) {
        const [a, b] = [ps[i - 1], ps[i]];
        const giorni = (b.t - a.t) / GIORNO;
        const piano = inVigore(vs, a.t + GIORNO);
        if (giorni < 10 || giorni > 240 || !piano || inVigore(vs, b.t - GIORNO) !== piano) continue;
        const reale = piano.kcal - ((b.kg - a.kg) * KCAL_KG) / giorni;
        tratti.push({ scarto: reale - mantenimentoFormula(calc, (a.kg + b.kg) / 2, piano.laf || LAF_BASE), w: Math.min(giorni, 90) * 0.5 ** ((ps[ps.length - 1].t - b.t) / (120 * GIORNO)) });
    }
    if (!tratti.length) return { scarto: 0, sigma: 300, tratti: 0 };
    const W = tratti.reduce((s, x) => s + x.w, 0);
    const scarto = tratti.reduce((s, x) => s + x.scarto * x.w, 0) / W;
    const sd = Math.sqrt(tratti.reduce((s, x) => s + x.w * (x.scarto - scarto) ** 2, 0) / W);
    return { scarto, sigma: tratti.length > 1 ? Math.max(100, sd) : 200, tratti: tratti.length };
};

// Tutto ciò che serve alla linea del peso di un paziente.
export const statoPeso = (p, oggi = Date.now()) => {
    const ps = pesate(p);
    const vs = versioni(p);
    const attuale = inVigore(vs, oggi) || vs[vs.length - 1] || null;
    const ultima = ps[ps.length - 1] || null;
    const base = dietContext(p, p?.bozza).calc;
    const eta = num(base.age);
    const calc = { ...(attuale?.calc || {}), ...Object.fromEntries(Object.entries(base).filter(([k, v]) => v !== '' && !['formula', 'weightTarget', 'fatPct'].includes(k))) };
    calc.formula ||= 'mifflin';
    calc.weightTarget ||= 'actual';
    calc.weight = ultima?.kg ?? '';
    if (!(num(calc.fatPct) > 0) && calc.formula === 'katch') calc.formula = 'mifflin';
    const altezza = num(calc.height);
    const manca = [!ultima && 'peso', !(altezza > 0) && 'altezza', !(eta > 0) && 'eta'].filter(Boolean);
    const laf = attuale?.laf || LAF_BASE;
    const st = { p, oggi, ps, vs, attuale, ultima, calc, laf, lafDato: !!attuale?.laf, manca, eta, altezza, sesso: base.sex, situazione: situazione(p) };
    if (manca.length) return st;
    st.cal = calibra(calc, ps, vs);
    st.rmr = Math.round(calculateRMR(calc));
    // da ultima pesata a oggi: si stima con i piani in vigore giorno per giorno. Senza taratura sulla bilancia non si inventa niente:
    // vale l'ultima pesata.
    st.stima = st.cal.tratti ? finoAOggi(st) : [{ t: Math.min(ultima.t, oggi), y: ultima.kg }, { t: oggi, y: ultima.kg }];
    st.kgOggi = st.stima[st.stima.length - 1].y;
    st.stimato = oggi - ultima.t > 4 * GIORNO && !!attuale && !!st.cal.tratti;
    st.mant = mantenimento(st, st.kgOggi, laf);
    st.imc = st.kgOggi / (altezza / 100) ** 2;
    st.protetto = st.imc < 18.5 ? 'sottopeso' : ['gravidanza', 'allattamento'].includes(st.situazione) ? st.situazione : eta < 18 ? 'minorenne' : '';
    st.limiti = limiti(st);
    st.base = attuale ? { kcal: attuale.kcal, macro: attuale.macro, laf } : { kcal: Math.round(st.mant / 10) * 10, macro: MACRO_BASE, laf };
    return st;
};

// Un piano confermato oggi non riscrive le settimane già passate: ogni tratto usa la versione che valeva allora.
const finoAOggi = (st) => {
    const { oggi, ultima, vs } = st;
    const punti = [{ t: Math.min(ultima.t, oggi), y: ultima.kg }];
    const tagli = [...vs.map((v) => v.t).filter((t) => t > ultima.t && t < oggi), oggi];
    for (const a of tagli) {
        const { t: da, y } = punti[punti.length - 1];
        if (a <= da) continue;
        const v = inVigore(vs, da);
        if (v) punti.push(...simula(st, { da, kg0: y, kcal: v.kcal, laf: v.laf || LAF_BASE, giorni: (a - da) / GIORNO, passi: 12 }).punti.slice(1));
        if (punti[punti.length - 1].t < a) punti.push({ t: a, y: punti[punti.length - 1].y });
    }
    return punti;
};

export const mantenimento = (st, kg, laf) => Math.max(600, mantenimentoFormula(st.calc, kg, laf) + st.cal.scarto);

// Simulazione giorno per giorno: scendendo di peso scende anche il fabbisogno, quindi la linea si piega da sola.
export function simula(st, { da = st.oggi, kg0 = st.kgOggi, kcal, laf, giorni, passi = 0 }) {
    let kg = kg0;
    const punti = [{ t: da, y: kg0 }];
    const n = Math.max(0, Math.round(giorni));
    const ogni = passi ? n / passi : Infinity;
    let prossimo = ogni;
    for (let g = 1; g <= n; g++) {
        kg += (kcal - mantenimento(st, kg, laf)) / KCAL_KG;
        while (g >= prossimo - 1e-6 && punti.length <= passi) {
            punti.push({ t: da + g * GIORNO, y: kg });
            prossimo += ogni;
        }
    }
    return { kg, punti };
}

// Quanto si può tirare la linea: mai oltre −1% del peso a settimana né sotto le kcal minime di una dieta non supervisionata;
// chi non deve perdere peso (sottopeso, gravidanza, allattamento, minorenni) parte dal mantenimento.
const limiti = (st) => {
    const dieci = (x) => Math.round(x / 10) * 10;
    const alto = dieci(st.mant + (st.protetto === 'sottopeso' ? 0.0075 : 0.005) * st.kgOggi * (KCAL_KG / 7));
    if (st.protetto) return { min: dieci(st.mant), max: alto, perche: { sottopeso: 'IMC sotto 18,5', gravidanza: 'gravidanza', allattamento: 'allattamento', minorenne: 'minorenne' }[st.protetto] + ': la linea non scende' };
    const ritmo = dieci(st.mant - 0.01 * st.kgOggi * (KCAL_KG / 7));
    const soglia = st.sesso === 'F' ? 1200 : 1500;
    const min = Math.min(dieci(st.mant), Math.max(ritmo, soglia));
    return { min, max: alto, perche: ritmo > soglia ? 'più di così sarebbe oltre l’1% del peso a settimana' : `sotto ${soglia.toLocaleString('it-IT', { useGrouping: 'always' })} kcal serve una scelta esplicita: scrivi il numero` };
};

// Il gesto al contrario: dato il peso d'arrivo e il tempo, le kcal che ci portano lì.
export const kcalPer = (st, { kg, giorni, laf }) => {
    let [a, b] = [st.limiti.min, st.limiti.max];
    const arriva = (k) => simula(st, { kcal: k, laf, giorni }).kg;
    if (kg <= arriva(a)) return { kcal: a, fermo: kg < arriva(a) - 0.15 };
    if (kg >= arriva(b)) return { kcal: b, fermo: kg > arriva(b) + 0.15 };
    for (let i = 0; i < 14; i++) {
        const m = (a + b) / 2;
        if (arriva(m) < kg) a = m;
        else b = m;
    }
    return { kcal: Math.round((a + b) / 20) * 10, fermo: false };
};

// Il ritmo medio nelle prossime 12 settimane: lo stesso numero che si legge accanto alla linea.
export const ritmoMedio = (st, kcal, laf) => (simula(st, { kcal, laf, giorni: 84 }).kg - st.kgOggi) / 12;
// Il ritmo di partenza: serve per le soglie di sicurezza.
export const ritmoSettimana = (st, kcal, laf) => ((kcal - mantenimento(st, st.kgOggi, laf)) * 7) / KCAL_KG;
