// Schema unico del database URBIOS + normalizzazione/migrazione.
// Ogni volta che il formato cambia: incrementare SCHEMA_VERSION e gestire il passaggio in `normalizeDb`.
import { DEFAULT_FORMULAS, DEFAULT_RANGE_EMATO, EMPTY_DB } from '../logic/db_defaults.js';

export const SCHEMA_VERSION = 1;

// Gli archivi già salvati ricevono le formule di pliche aggiunte dopo; le due Durnin iniziali (solo 17-19 anni) si aggiornano se non modificate.
const OLD_DURNIN = ['1.1620 - 0.0630 * data.logSomma', '1.1549 - 0.0678 * data.logSomma'];
const withDefaultFormulas = (list) => {
    if (!Array.isArray(list) || !list.length) return DEFAULT_FORMULAS;
    const kept = list.map((f) => (OLD_DURNIN.includes(f.equazione) && DEFAULT_FORMULAS.find((d) => d.id === f.id)) || f);
    const added = DEFAULT_FORMULAS.filter((d) => (d.categoria === 'Densità Corporea' || d.id === 202) && !kept.some((f) => f.id === d.id));
    return [...kept, ...added];
};

export const createEmptyDb = () => normalizeDb(JSON.parse(JSON.stringify(EMPTY_DB)));

// Rende "sano" un database qualsiasi (nuovo, vecchio, importato).
// Le chiavi sconosciute vengono CONSERVATE (es. diet_food_db, diet_drv_db, training_exercise_db...).
export const normalizeDb = (raw) => {
    const src = raw && typeof raw === 'object' ? raw : {};
    return {
        ...src,
        schemaVersion: SCHEMA_VERSION,
        utente: src.utente || { nome: 'Dottore', cognome: '' },
        pazienti: Array.isArray(src.pazienti) ? src.pazienti : [],
        formule: withDefaultFormulas(src.formule),
        rangeEmato: src.rangeEmato || DEFAULT_RANGE_EMATO,
    };
};
