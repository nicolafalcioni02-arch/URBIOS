// Il nome scritto al primo accesso: resta su questo telefono (non viene mai inviato).
// Serve a salutare e a firmare il riassunto PDF, così le stampe di persone diverse non si confondono.
const K = 'urbios_pt_nome';
export const getNome = () => { try { return localStorage.getItem(K) || ''; } catch { return ''; } };
export const setNome = (n) => {
    try {
        const x = String(n || '').replace(/\s+/g, ' ').trim().slice(0, 40);
        if (x) localStorage.setItem(K, x); else localStorage.removeItem(K);
    } catch { /* senza archivio si va avanti senza nome */ }
};
export const primoNome = () => getNome().split(' ')[0] || '';
export const saluto = (h = new Date().getHours()) => (h < 5 || h >= 18 ? 'Buonasera' : 'Buongiorno');
