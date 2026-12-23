import { useEffect, useState } from 'react';

export const CORICATO = '(orientation: landscape) and (max-height: 500px)';
export const TELEFONO = `(max-width: 639px), ${CORICATO}`;

export const useMedia = (query) => {
    const [vale, setVale] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
    useEffect(() => {
        const mq = window.matchMedia(query);
        const on = (e) => setVale(e.matches);
        mq.addEventListener('change', on);
        setVale(mq.matches);
        return () => mq.removeEventListener('change', on);
    }, [query]);
    return vale;
};

// Vero quando lo schermo e' stretto (telefono, tablet in verticale): li' si usano le viste pensate per il pollice.
export const useCompact = (maxWidth = 900) =>
    // 639 = «telefono»: vale anche coricato (largo ma basso), così l'app resta la stessa nei due versi
    useMedia(maxWidth === 639 ? TELEFONO : `(max-width: ${maxWidth}px)`);
