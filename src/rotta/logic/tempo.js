// Rotta — la scala del tempo. La finestra è lunga quanto serve: non mostra mesi vuoti prima del primo dato e lascia dopo oggi solo lo spazio per tracciare.
import { GIORNO, giornoBreve, meseBreve } from './base';

export const PERIODI = [[91, '3 mesi'], [183, '6 mesi'], [365, '1 anno'], [730, '2 anni'], [0, 'Tutto']];

// `primo` = la prima data che c'è; `fino` = l'obiettivo o lo scenario più lontano
export const passatoDi = (oggi, giorni, primo) => Math.min(giorni ? giorni * GIORNO : Infinity, Math.max(56 * GIORNO, (oggi - primo) * 1.06));
export const finestra = (oggi, giorni, { primo = 0, fino = 0, sposta = 0 } = {}) => {
    const P = passatoDi(oggi, giorni, primo);
    return { da: oggi - P + sposta, a: oggi + Math.max(P * 0.24, 70 * GIORNO, Math.min(P * 1.2, (fino - oggi) * 1.12)) + sposta };
};
// nella lista il futuro non serve: basta il margine per vedere la soglia
export const finestraLista = (oggi, giorni) => ({ da: oggi - giorni * GIORNO, a: oggi + giorni * GIORNO * 0.05 });
export const scala = (d, w) => { const k = w / (d.a - d.da); return { x: (t) => (t - d.da) * k, t: (x) => d.da + x / k, k }; };

// tacche sui primi del mese, diradate quando non c'è posto. L'anno si legge a gennaio e sulla prima tacca.
export const tacche = (d, w, minimo = 56) => {
    const mese = (w / (d.a - d.da)) * 30.4 * GIORNO, passo = [1, 2, 3, 6, 12, 24].find((n) => n * mese >= minimo) || 60, out = [];
    const c = new Date(d.da); c.setDate(1); c.setHours(12, 0, 0, 0); c.setMonth(Math.floor(c.getMonth() / Math.min(passo, 12)) * Math.min(passo, 12));
    for (; c.getTime() <= d.a; c.setMonth(c.getMonth() + passo)) if (c.getTime() >= d.da) out.push({ t: c.getTime(), testo: passo >= 12 ? String(c.getFullYear()) : meseBreve(c.getTime()), anno: passo < 12 && (c.getMonth() === 0 || !out.length) ? c.getFullYear() : null });
    return out;
};
// mezzogiorno del giorno più vicino: le date del grafico sono sempre giorni interi
export const alGiorno = (t) => new Date(t).setHours(12, 0, 0, 0);
export const dici = (t, oggi) => (alGiorno(t) === alGiorno(oggi) ? 'oggi' : giornoBreve(t));
