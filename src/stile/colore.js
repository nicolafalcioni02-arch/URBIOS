// Colore scelto dall'utente (db.colore): menu del paziente, voci attive, barre.
// Il testo sopra diventa bianco quando il colore è scuro.
export const COLORI = [
    { id: '#8ECDF2', name: 'Azzurro' },
    { id: '#BDE3F8', name: 'Celeste' },
    { id: '#B9D8C2', name: 'Salvia' },
    { id: '#E6DCC8', name: 'Sabbia' },
    { id: '#D9DEE3', name: 'Grigio' },
    { id: '#2F4A5F', name: 'Ardesia' },
];

export const coloreOf = (db) => (/^#[0-9a-f]{6}$/i.test(db?.colore) ? db.colore : COLORI[0].id);

export const applyColore = (c) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const st = document.documentElement.style;
    st.setProperty('--c', c);
    st.setProperty('--c-text', r * 0.3 + g * 0.59 + b * 0.11 < 140 ? '#ffffff' : '#111820');
};
