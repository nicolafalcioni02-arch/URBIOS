// Hacker mode — righe di risposta, date e ore scritte a mano. Puro.
import { normalize } from '../ai/foodMatcher';
import { addDays, dateKey } from '../components/agenda/agendaLogic';

// ---- righe di risposta ----
export const r = (t, tono) => ({ t, tono });
export const ok = (t) => r(t, 'ok');
export const no = (t) => r(t, 'bad');
export const att = (t) => r(t, 'warn');
export const sotto = (t) => r(t, 'muted');
export const tabella = (righe) => {
    const larghezze = righe[0].map((_, i) => Math.max(...righe.map((x) => String(x[i] ?? '').length)));
    // t: il testo allineato (prove, lettori di schermo); celle: per disegnare una tabella vera
    return righe.map((x, n) => ({ ...r(x.map((c, i) => String(c ?? '').padEnd(larghezze[i])).join('  ').trimEnd(), n === 0 ? 'muted' : undefined), celle: x.map((c) => String(c ?? '')), testa: n === 0 }));
};

// ---- date e ore scritte a mano ----
const GIORNI = ['domenica', 'lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato'];
export const leggiData = (testo, oggi = new Date()) => {
    const t = normalize(testo);
    const base = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate());
    const rel = { oggi: 0, domani: 1, dopodomani: 2 }[t];
    if (rel !== undefined) return dateKey(addDays(base, rel));
    const g = t.length > 2 ? GIORNI.findIndex((x) => x.startsWith(t)) : -1;
    if (g >= 0) return dateKey(addDays(base, ((g - base.getDay() + 6) % 7) + 1));
    const m = String(testo).trim().match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}|\d{2}))?$/);
    if (!m) return null;
    const anno = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : base.getFullYear();
    const crea = (a) => { const d = new Date(a, +m[2] - 1, +m[1]); return d.getMonth() === +m[2] - 1 && d.getDate() === +m[1] ? d : null; };
    let d = crea(anno);
    if (d && !m[3] && d < base) d = crea(anno + 1); // senza anno: la prossima volta che capita
    return d ? dateKey(d) : null;
};
export const leggiNascita = (testo) => {
    const m = String(testo).trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
    if (!m) return null;
    const d = new Date(+m[3], +m[2] - 1, +m[1]);
    return d.getMonth() === +m[2] - 1 && d.getDate() === +m[1] && d <= new Date() && +m[3] > 1900 ? dateKey(d) : null;
};
export const leggiOra = (testo) => {
    const m = String(testo).trim().match(/^(\d{1,2})(?:[:.](\d{2}))?$/);
    return m && +m[1] < 24 && +(m[2] || 0) < 60 ? `${m[1].padStart(2, '0')}:${m[2] || '00'}` : null;
};
