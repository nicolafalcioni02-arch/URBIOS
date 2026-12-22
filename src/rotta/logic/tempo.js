// Rotta — il tempo: periodi, scala, giorni interi.
import { giornoBreve } from './base';

export const PERIODI = [[91, '3 mesi'], [183, '6 mesi'], [365, '1 anno'], [730, '2 anni'], [0, 'Tutto']];

export const scala = (d, w) => { const k = w / (d.a - d.da); return { x: (t) => (t - d.da) * k, t: (x) => d.da + x / k, k }; };

// mezzogiorno del giorno più vicino: le date del grafico sono sempre giorni interi
export const alGiorno = (t) => new Date(t).setHours(12, 0, 0, 0);
export const dici = (t, oggi) => (alGiorno(t) === alGiorno(oggi) ? 'oggi' : giornoBreve(t));
