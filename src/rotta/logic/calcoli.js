// Rotta — calcoli rapidi. Ogni risultato porta con sé formula e fonte. Le formule sono quelle dell'app; la scelta è del professionista.
import { calculateIdealWeight, calculateRMR, getAdjustedWeight } from '../../components/patient/diet/logic/clinicalFormulas';
import { estimate1RM, loadFromPct, repTable } from '../../components/patient/training/logic/science/oneRm';
import { HRMAX_FORMULAS, hrMax, karvonenZones, percentMaxZones } from '../../components/patient/training/logic/science/heartRate';
import { kcalFromMet, MET_ACTIVITIES, metById } from '../../components/patient/training/logic/science/energy';
import { percentualiDa } from './dieta';
import { it, num } from './base';

export { MET_ACTIVITIES };
const adulto = (e) => e >= 18;

// Equazioni di Schofield 1985 sul solo peso, come riportate in FAO/OMS/UNU 2004 (tab. 5.2): [età da, M: a·kg + b, F: a·kg + b]
const SCHOFIELD = [[0, [59.512, -30.4], [58.317, -31.1]], [3, [22.706, 504.3], [20.315, 485.9]], [10, [17.686, 658.2], [13.384, 692.6]], [18, [15.057, 692.2], [14.818, 486.6]], [30, [11.472, 873.1], [8.126, 845.6]], [60, [11.711, 587.7], [9.082, 658.5]]];
const fasciaS = (eta) => [...SCHOFIELD].reverse().find((x) => eta >= x[0]);
const FAO = [[60, 'schofield_60'], [30, 'schofield_30_59'], [18, 'schofield_18_29'], [10, 'schofield_10_17'], [3, 'schofield_3_9'], [0, 'schofield_0_3']];

export const FORMULE = [
    { id: 'mifflin', nome: 'Mifflin–St Jeor', fonte: 'Mifflin e altri, 1990 (adulti)', serve: ['peso', 'altezza', 'eta'], eta: adulto, scritta: (d) => `10 × ${it(d.kg, 1)} kg + 6,25 × ${it(d.altezza, 1)} cm − 5 × ${d.eta} anni ${d.sesso === 'M' ? '+ 5' : '− 161'}` },
    { id: 'harris', nome: 'Harris–Benedict', fonte: 'revisione di Roza e Shizgal, 1984 (adulti)', serve: ['peso', 'altezza', 'eta'], eta: adulto, scritta: (d) => (d.sesso === 'M' ? `88,362 + 13,397 × ${it(d.kg, 1)} kg + 4,799 × ${it(d.altezza, 1)} cm − 5,677 × ${d.eta} anni` : `447,593 + 9,247 × ${it(d.kg, 1)} kg + 3,098 × ${it(d.altezza, 1)} cm − 4,33 × ${d.eta} anni`) },
    { id: 'katch', nome: 'Katch–McArdle', fonte: 'McArdle, Katch e Katch, 1996 (dalla massa magra)', serve: ['peso', 'fm'], scritta: (d) => `370 + 21,6 × ${it(d.kg * (1 - d.fm / 100), 1)} kg di massa magra` },
    { id: 'fao', nome: 'FAO/OMS/UNU', fonte: 'FAO/OMS/UNU, 1985 (per fascia di età, sul peso)', serve: ['peso', 'eta'], scritta: (d) => `equazione per ${fascia(d.eta)}, ${it(d.kg, 1)} kg` },
    { id: 'schofield', nome: 'Schofield', fonte: 'Schofield, 1985, in FAO/OMS/UNU 2004 (per fascia di età, sul peso)', serve: ['peso', 'eta'], scritta: (d) => { const [a, b] = fasciaS(d.eta)[d.sesso === 'F' ? 2 : 1]; return `${it(a, 3)} × ${it(d.kg, 1)} kg ${b < 0 ? '−' : '+'} ${it(Math.abs(b), 1)}`; } },
];
const fascia = (e) => { const i = SCHOFIELD.findIndex((x) => x === fasciaS(e)); return SCHOFIELD[i + 1] ? `${SCHOFIELD[i][0]}–${SCHOFIELD[i + 1][0] - 1} anni` : '60 anni e oltre'; };
const NOMI = { peso: 'peso', altezza: 'altezza', eta: 'età', fm: 'massa grassa %' };

export const PESI = [['actual', 'attuale'], ['ideal', 'di Lorentz'], ['adjusted', 'aggiustato']];
export const pesoUsato = ({ sesso, peso, altezza, quale }) => {
    if (quale === 'actual' || !(altezza > 0)) return peso;
    const l = calculateIdealWeight(sesso, altezza);
    return quale === 'ideal' ? l : getAdjustedWeight(peso, l);
};
// l'id con cui l'app conosce la formula: così il piano resta coerente negli altri moduli
export const idApp = (id, eta) => (id === 'fao' || id === 'schofield' ? FAO.find(([da]) => eta >= da)?.[1] : id);

// tutte le formule insieme: { id, nome, fonte, scritta, kcal } oppure { manca }
export const metabolismi = ({ sesso, eta, peso, altezza, fm, quale = 'actual' }) => {
    const d = { sesso, eta: num(eta), peso: num(peso), altezza: num(altezza), fm: num(fm) };
    d.kg = pesoUsato({ ...d, quale });
    return FORMULE.map((f) => {
        const manca = f.serve.filter((k) => !(d[k] > 0) && !(k === 'eta' && d.eta === 0));
        if (manca.length) return { ...f, scritta: '', kcal: null, manca: `manca ${manca.map((k) => NOMI[k]).join(' e ')}` };
        if (f.eta && !f.eta(d.eta)) return { ...f, scritta: '', kcal: null, manca: 'ricavata sugli adulti' };
        if (f.id === 'schofield') { const [a, b] = fasciaS(d.eta)[sesso === 'F' ? 2 : 1]; return { ...f, scritta: f.scritta(d), kcal: a * d.kg + b }; }
        // la formula dell'app vuole un'altezza per partire: dove non serve se ne passa una qualsiasi
        return { ...f, scritta: f.scritta(d), kcal: calculateRMR({ sex: sesso, age: d.eta, weight: d.kg, height: d.altezza || 170, fatPct: d.fm, formula: idApp(f.id, d.eta), weightTarget: 'actual' }) };
    });
};
export const PAL = { v: [1.4, 1.6, 1.8, 2], fonte: 'EFSA, 2013: 1,4 sedentario, 1,6 moderatamente attivo, 1,8 attivo, 2,0 molto attivo' };

// fabbisogno con la scomposizione: metabolismo + attività + allenamento + variazione scritta
export const fabbisogno = ({ rmr, laf, allenamento = 0, variazione = 0 }) => {
    if (!(rmr > 0) || !(num(laf) > 0)) return null;
    const attivita = rmr * (num(laf) - 1), a = num(allenamento) || 0, v = num(variazione) || 0;
    return { rmr, attivita, allenamento: a, variazione: v, tot: rmr + attivita + a + v };
};
export const dispendio = ({ attivita, kg, minuti, volte = 1, netto = true }) => {
    const k = kcalFromMet(metById(attivita), num(kg), num(minuti), { net: netto });
    return k > 0 ? { seduta: k, giorno: (k * (num(volte) || 0)) / 7, met: metById(attivita) } : null;
};

const G = { c: 4, p: 4, f: 9 };
// modo: 'pct' (kcal + %), 'g' (grammi), 'gkg' (grammi per kg). Con g e g/kg le kcal si ricavano; il macro lasciato vuoto prende le kcal che restano.
export const ripartisci = ({ modo, kcal, kg, c, p, f }) => {
    const K = num(kcal), W = num(kg), v = { c: num(c), p: num(p), f: num(f) };
    let g;
    if (modo === 'pct') { if (!(K > 0)) return null; g = Object.fromEntries(Object.keys(G).map((k) => [k, (K * (v[k] || 0)) / 100 / G[k]])); }
    else {
        if (modo === 'gkg' && !(W > 0)) return null;
        g = Object.fromEntries(Object.keys(G).map((k) => [k, v[k] === null ? null : v[k] * (modo === 'gkg' ? W : 1)]));
        const vuoti = Object.keys(G).filter((k) => g[k] === null);
        if (vuoti.length === 3) return null;
        const scritte = Object.keys(G).reduce((a, k) => a + (g[k] || 0) * G[k], 0);
        vuoti.forEach((k, i) => { g[k] = i === 0 && K > 0 ? Math.max(0, (K - scritte) / G[k]) : 0; });
        g.resto = vuoti[0] && K > 0 ? vuoti[0] : null;
    }
    const tot = Object.keys(G).reduce((a, k) => a + g[k] * G[k], 0);
    return { g: { c: g.c, p: g.p, f: g.f }, resto: g.resto || null, tot, pct: percentualiDa(g).macro, somma: modo === 'pct' ? (v.c || 0) + (v.p || 0) + (v.f || 0) : 100, perKg: W > 0 ? { c: g.c / W, p: g.p / W, f: g.f / W } : null };
};

export const KCAL_KG = 7700;
export const FONTE_KG = 'costante convenzionale di 7.700 kcal per kg (Wishnofsky, 1958: 3.500 kcal per libbra)';
export const daEnergia = (kcalGiorno, settimane) => { const k = num(kcalGiorno), s = num(settimane); return k !== null && s > 0 ? (k * 7 * s) / KCAL_KG : null; };
export const daPeso = (kg, settimane) => { const k = num(kg), s = num(settimane); return k !== null && s > 0 ? (k * KCAL_KG) / (7 * s) : null; };
export const durata = (kg, kcalGiorno) => { const k = num(kg), g = num(kcalGiorno); return k && g && Math.sign(k) === Math.sign(g) ? (k * KCAL_KG) / g / 7 : null; };

export const ACQUA = { M: 2500, F: 2000, fonte: 'EFSA, 2010: acqua totale al giorno, bevande e alimenti (adulti)' };

// grammi di b con la stessa energia (o lo stesso macro) di a
export const equivalenti = (a, grammi, b, per = 'kcal') => { const x = num(a?.[per]), y = num(b?.[per]), g = num(grammi); return x >= 0 && y > 0 && g > 0 ? (x * g) / y : null; };

export const massimale = (kg, reps) => estimate1RM(num(kg), num(reps));
export const tabella = (rm) => repTable(num(rm)).slice(0, 12);
export const percentuale = (rm, pct, passo = 2.5) => loadFromPct(num(rm), num(pct), passo);
const FC = { tanaka: ['Tanaka', '208 − 0,7 × età', 'Tanaka e altri, 2001'], gellish: ['Gellish', '207 − 0,7 × età', 'Gellish e altri, 2007'], nes: ['Nes', '211 − 0,64 × età', 'Nes e altri, 2013'], fox: ['Fox', '220 − età', 'Fox e altri, 1971'] };
export const FC_MAX = HRMAX_FORMULAS.map((x) => ({ id: x.id, nome: FC[x.id][0], formula: FC[x.id][1], fonte: FC[x.id][2] }));
export const zone = ({ eta, formula, max, riposo }) => {
    const m = num(max) || hrMax(num(eta), formula);
    if (!m) return null;
    const z = num(riposo) > 0 ? karvonenZones(m, num(riposo)) : percentMaxZones(m);
    return z ? { max: m, zone: z.map((x) => ({ z: x.z, da: x.bpmFrom, a: x.bpmTo, pct: `${x.from * 100}–${x.to * 100}%` })), metodo: num(riposo) > 0 ? 'riserva cardiaca (Karvonen e altri, 1957)' : 'percentuale della frequenza massima' } : null;
};
export const tonnellaggio = (serie, reps, kg) => { const x = [serie, reps, kg].map(num); return x.every((y) => y > 0) ? x[0] * x[1] * x[2] : null; };
