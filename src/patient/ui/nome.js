// Il nome scritto al primo accesso: resta su questo telefono (non viene mai inviato).
// Serve a salutare e a firmare il riassunto PDF, così le stampe di persone diverse non si confondono.
const K = 'urbios_pt_nome';
// nella demo («niente viene salvato») il nome vale finché resta aperta: quello vero non si tocca
const DEMO = typeof location !== 'undefined' && (/[?&]prova\b/.test(location.search) || /demo\.html$/.test(location.pathname));
let finto = null;
export const getNome = () => { if (finto !== null) return finto; try { return localStorage.getItem(K) || ''; } catch { return ''; } };
export const setNome = (n) => {
    try {
        const x = String(n || '').replace(/\s+/g, ' ').trim().slice(0, 40);
        if (DEMO) { finto = x; return; }
        if (x) localStorage.setItem(K, x); else localStorage.removeItem(K);
    } catch { /* senza archivio si va avanti senza nome */ }
};
export const primoNome = () => getNome().split(' ')[0] || '';
export const saluto = (h = new Date().getHours()) => (h < 5 || h >= 18 ? 'Buonasera' : 'Buongiorno');
