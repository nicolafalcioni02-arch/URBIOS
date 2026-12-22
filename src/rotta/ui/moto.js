// La misura di un elemento, aggiornata quando cambia.
import { useEffect, useRef, useState } from 'react';

export const useMisura = () => {
    const ref = useRef(null);
    const [m, setM] = useState({ w: 0, h: 0 });
    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        const leggi = () => setM({ w: el.clientWidth, h: el.clientHeight });
        const ro = new ResizeObserver(leggi);
        ro.observe(el);
        leggi();
        return () => ro.disconnect();
    }, []);
    return [ref, m];
};
