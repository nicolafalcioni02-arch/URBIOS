// Rotta — numeri, date e identificatori. Funzioni pure.
export const GIORNO = 86400000;
export const SETTIMANA = 7 * GIORNO;

export const num = (v) => {
    const n = parseFloat(String(v ?? '').replace(',', '.'));
    return Number.isFinite(n) ? n : null;
};
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const uid = (x = 'r') => `${x}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

// date come giorni (mezzogiorno locale: nessun salto con l'ora legale)
export const ms = (iso) => {
    const t = new Date(String(iso || '').slice(0, 10) + 'T12:00').getTime();
    return Number.isNaN(t) ? null : t;
};
export const isoDi = (t) => new Date(t).toLocaleDateString('en-CA');
export const oggiIso = () => isoDi(Date.now());
export const piuGiorni = (iso, n) => isoDi(ms(iso) + n * GIORNO);

// it(1234.5, 1) → "1.234,5" anche sotto le cinque cifre
export const it = (v, d = 0) => (v === null || v === undefined || !Number.isFinite(+v) ? '—' : (+v).toLocaleString('it-IT', { maximumFractionDigits: d, useGrouping: 'always' }).replace('-', '−'));
export const segno = (v, d = 1) => {
    const x = Math.round(v * 10 ** d) / 10 ** d;
    return x === 0 ? '0' : `${x > 0 ? '+' : '−'}${it(Math.abs(x), d)}`;
};
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
export const giornoBreve = (x, anno = true) => {
    const d = new Date(typeof x === 'number' ? x : ms(x));
    return Number.isNaN(d.getTime()) ? '' : `${d.getDate()} ${MESI[d.getMonth()]}${anno ? ` ${d.getFullYear()}` : ''}`;
};
export const giornoLungo = (x) => new Date(typeof x === 'number' ? x : ms(x)).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
export const meseBreve = (t) => MESI[new Date(t).getMonth()];
export const quanto = (da, a) => {
    const g = Math.round((a - da) / GIORNO);
    if (g < 14) return `${g} ${g === 1 ? 'giorno' : 'giorni'}`;
    if (g < 70) return `${Math.round(g / 7)} settimane`;
    const m = Math.round(g / 30.4);
    return m < 24 ? `${m} mesi` : `${it(g / 365.25, 1)} anni`;
};
export const plurale = (n, uno, molti) => `${it(n)} ${n === 1 ? uno : molti}`;

export const etaAl = (p, iso = oggiIso()) => {
    const n = ms(p?.dataNascita);
    if (!n) return null;
    const a = new Date(n), b = new Date(ms(iso));
    const e = b.getFullYear() - a.getFullYear() - (b.getMonth() < a.getMonth() || (b.getMonth() === a.getMonth() && b.getDate() < a.getDate()) ? 1 : 0);
    return e >= 0 && e < 130 ? e : null;
};
export const sessoDi = (p) => (String(p?.sesso || 'M').toUpperCase().startsWith('F') ? 'F' : 'M');

// distanza di battitura (Damerau–Levenshtein, scambio di lettere vicine = 1), con arresto oltre `max`
export const distanza = (a, b, max = 3) => {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++)
        for (let j = 1; j <= b.length; j++) {
            d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
    return d[a.length][b.length];
};
