// Hacker mode — colore del fosforo, carattere e grandezza, scelti dal professionista. Puro.
// Vivono nel file archivio (db.terminale), mai in localStorage. Un solo colore sul nero.

export const TEMI = {
    verde: { nome: 'Verde', fosforo: '#39ff6a' },
    ambra: { nome: 'Ambra', fosforo: '#ffb000' },
    azzurro: { nome: 'Azzurro', fosforo: '#4cc9ff' },
    bianco: { nome: 'Bianco', fosforo: '#f2f2f2' },
};

export const CARATTERI = {
    sistema: { nome: 'Predefinito', css: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace' },
    menlo: { nome: 'Menlo', css: 'Menlo, monospace', famiglia: 'Menlo' },
    monaco: { nome: 'Monaco', css: 'Monaco, monospace', famiglia: 'Monaco' },
    consolas: { nome: 'Consolas', css: 'Consolas, monospace', famiglia: 'Consolas' },
    courier: { nome: 'Courier', css: '"Courier New", Courier, monospace', famiglia: 'Courier New' },
};

export const CORPO = { min: 12, max: 22, base: 14 };
const colore = (x) => (/^#[0-9a-f]{6}$/i.test(x || '') ? x : null);

// ciò che è scritto in archivio, ripulito: un valore strano torna quello di partenza
export const preferenze = (db) => {
    const x = db?.terminale || {};
    const tema = TEMI[x.tema] ? x.tema : 'verde';
    const mio = Object.fromEntries(['sfondo', 'testo', 'accento'].map((k) => [k, colore(x.colori?.[k])]).filter(([, v]) => v));
    const f = TEMI[tema].fosforo;
    return {
        tema, colori: mio,
        carattere: CARATTERI[x.carattere] ? x.carattere : 'sistema',
        corpo: Math.min(CORPO.max, Math.max(CORPO.min, +x.corpo || CORPO.base)),
        sfondo: '#000000', testo: f, accento: f, ...mio,
    };
};

const luce = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
    return .2126 * r + .7152 * g + .0722 * b;
};
export const contrasto = (a, b) => { const [x, y] = [luce(a), luce(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };

// le variabili CSS del terminale: tutto il resto si ricava da sfondo, testo e accento
export const variabili = (pref) => {
    const { sfondo, testo, accento } = pref, chiaro = luce(sfondo) > .35;
    const misto = (q) => `color-mix(in srgb, ${testo} ${q}%, ${sfondo})`;
    return {
        '--paper': sfondo, '--ink': testo, '--ok': accento, '--ok-velo': `color-mix(in srgb, ${accento} 13%, transparent)`,
        '--muted': misto(72), '--line': misto(22), '--line2': misto(45), '--surface': misto(5), '--soft': misto(9),
        '--warn': chiaro ? '#8a5a00' : '#e8b339', '--bad': chiaro ? '#b3261e' : '#f87171',
        colorScheme: chiaro ? 'light' : 'dark', fontFamily: CARATTERI[pref.carattere].css, fontSize: pref.corpo,
    };
};
