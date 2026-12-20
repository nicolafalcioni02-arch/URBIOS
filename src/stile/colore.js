// Colore scelto dall'utente (db.colore): menu del paziente, voci attive, barre.
// Il testo sopra diventa bianco quando il colore è scuro.
// Azzurro di serie, gli altri volutamente pazzi (niente giallo)
export const COLORI = [
    { id: '#8ECDF2', name: 'Azzurro' },
    { id: '#FF2DAA', name: 'Fucsia fluo' },
    { id: '#39FF14', name: 'Verde acido' },
    { id: '#FF6A00', name: 'Arancio fluo' },
    { id: '#00F0D0', name: 'Turchese laser' },
    { id: '#8A2BE2', name: 'Viola elettrico' },
    { id: '#2323FF', name: 'Blu elettrico' },
    { id: '#FF9BD6', name: 'Chewing gum' },
    { id: '#FF3B4E', name: 'Rosso fuoco' },
];

export const coloreOf = (db) => (/^#[0-9a-f]{6}$/i.test(db?.colore) ? db.colore : COLORI[0].id);

export const applyColore = (c) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const st = document.documentElement.style;
    st.setProperty('--c', c);
    st.setProperty('--c-text', r * 0.3 + g * 0.59 + b * 0.11 < 140 ? '#ffffff' : '#111820');
};
