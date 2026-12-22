// Movimento che spiega: un valore (o un elenco di valori) scorre da quello di prima a quello nuovo.
import { useEffect, useRef, useState } from 'react';

const ridotto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const useScorre = (meta, { subito = false, ms = 360 } = {}) => {
    const elenco = Array.isArray(meta) ? meta : [meta];
    const [ora, setOra] = useState(elenco);
    const vivo = useRef(elenco);
    const firma = elenco.map((x) => Math.round(x * 100) / 100).join();
    useEffect(() => {
        const fine = () => { vivo.current = elenco; setOra(elenco); };
        if (subito || ridotto() || document.hidden || vivo.current.length !== elenco.length) { fine(); return undefined; }
        const da = vivo.current;
        const t0 = performance.now();
        let id = 0;
        const passo = (t) => {
            const k = Math.min(1, Math.max(0, (t - t0) / ms));
            const e = 1 - (1 - k) ** 4;
            vivo.current = elenco.map((x, i) => da[i] + (x - da[i]) * e);
            setOra(vivo.current);
            if (k < 1) id = requestAnimationFrame(passo);
        };
        id = requestAnimationFrame(passo);
        return () => cancelAnimationFrame(id);
    }, [firma, subito]); // eslint-disable-line react-hooks/exhaustive-deps
    const v = ora.length === elenco.length ? ora : elenco;
    return Array.isArray(meta) ? v : v[0];
};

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
