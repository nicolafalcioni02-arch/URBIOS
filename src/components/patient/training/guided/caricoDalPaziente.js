// «Usa ultimo carico»: scrive i kg nelle serie di lavoro di un esercizio, e sa rimetterli com'erano. PURO.
// Riscaldamento, defaticamento e drop set hanno carichi loro: non si toccano.
import { chiave } from '../../shared/datiPaziente.js';

const lavoro = (s) => !s.tipo;

// bersaglio: { weekId, exId } oppure { weekId, dayIndex?, nome } (tutti gli esercizi con quel nome nella settimana)
const tocca = (b, w, i, e) => w.id === b.weekId && (b.exId ? e.id === b.exId : (b.dayIndex === undefined || i === b.dayIndex) && chiave(e.name) === chiave(b.nome));

const perSerie = (weeks, f) =>
    weeks.map((w) => ({ ...w, days: w.days.map((d, i) => ({ ...d, exercises: d.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => f(s, w, i, e)) })) })) }));

export const scriviCarico = (weeks, bersaglio, kg) => {
    const valore = String(kg).replace('.', ',');
    const cambi = [];
    const nuove = perSerie(weeks, (s, w, i, e) => {
        if (!lavoro(s) || !tocca(bersaglio, w, i, e) || parseFloat(String(s.load ?? '').replace(',', '.')) === kg) return s;
        cambi.push({ k: `${w.id}|${e.id}|${s.id}`, prima: s.load ?? '', dopo: valore });
        return { ...s, load: valore };
    });
    return { weeks: cambi.length ? nuove : weeks, cambi };
};

const dopoDi = (cambi) => new Map(cambi.map((c) => [c.k, c]));

// rimette solo le serie che hanno ancora il valore scritto da noi: una correzione fatta dopo resta
export const annullabili = (weeks, cambi) => {
    const m = dopoDi(cambi);
    return weeks.some((w) => w.days.some((d) => d.exercises.some((e) => e.sets.some((s) => m.get(`${w.id}|${e.id}|${s.id}`)?.dopo === s.load))));
};

export const annullaCarico = (weeks, cambi) => {
    const m = dopoDi(cambi);
    return perSerie(weeks, (s, w, i, e) => {
        const c = m.get(`${w.id}|${e.id}|${s.id}`);
        return c && c.dopo === s.load ? { ...s, load: c.prima } : s;
    });
};

// esercizio a tempo (45'', 1'30, 20 min): nel diario il numero delle ripetizioni sono secondi
export const aTempo = (sets) => (sets || []).some((s) => /^\s*\d+([.,]\d+)?\s*(''|"|'|s|sec|secondi|min|minuti)(?![a-z])/i.test(String(s.reps || '')));
