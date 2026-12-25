import React, { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import { motore, N } from './motore.js';

// Una sola tela di bollicine per tutta l'app, sotto i contenuti: così le forme si trasformano passando da una schermata all'altra.
// Ogni schermata mette un <Palco> dove vuole la forma e dice quale: {chiave, crea}. Senza palchi la tela si spegne (batteria).
const Ctx = createContext(null);
export const useMondo = () => useContext(Ctx);

const regia = (tela) => {
    let m = null, rotto = false, palchi = 0, ultima = null, sordo = false;
    const gia = new Map();   // forme già calcolate (le ultime 20)
    const mot = () => {
        if (m || rotto || !tela.current) return m;
        m = motore(tela.current, { calmo: window.matchMedia('(prefers-reduced-motion: reduce)').matches });
        rotto = !m;   // senza WebGL l'app resta usabile, solo senza forme
        return m;
    };
    return {
        entra: (el) => {
            const x = mot(); palchi += 1;
            if (x) { x.stato.box = el; tela.current.style.opacity = '1'; x.attivo(true); }
            return () => { palchi -= 1; if (!palchi && m) { m.attivo(false); m.stato.carica = 0; m.stato.dito = null; sordo = false; if (tela.current) tela.current.style.opacity = '0'; } };
        },
        forma: (chiave, crea, vortice = 1) => {
            const x = mot(); if (!x || ultima === chiave) return;
            ultima = chiave;
            let f = gia.get(chiave);
            if (!f) { f = crea(N); gia.set(chiave, f); if (gia.size > 20) gia.delete(gia.keys().next().value); }
            x.vai(f, vortice);
        },
        // calcola prima le forme che serviranno, una alla volta: al momento del cambio non c'è attesa. Restituisce come smettere
        prepara: (lista) => {
            let k = 0, t = 0;
            const una = () => { const f = lista[k++]; if (!f) return; if (!gia.has(f.chiave)) gia.set(f.chiave, f.crea(N)); t = setTimeout(una, 60); };
            t = setTimeout(una, 900);
            return () => clearTimeout(t);
        },
        scoppio: (f) => m?.scoppio(f),
        pioggia: () => m?.pioggia(),
        carica: (v) => { if (m) m.stato.carica = v; },
        dito: (p) => { if (!p) sordo = false; if (m && !sordo) m.stato.dito = p; },
        molla: () => { if (m?.stato.dito) { sordo = true; m.stato.dito = null; } },   // si è cambiato gioco col dito ancora giù: quel dito non conta più finché non si alza
        schizzo: (x, y) => m?.schizzo(x, y),
        presa: () => !!m?.stato.forma?.presa?.(),   // un momento tiene qualcosa in mano: il dito non cambia gioco
        viva: () => !!mot(),   // il 3D c'è
    };
};

export const Mondo = ({ children }) => {
    const tela = useRef(null);
    const [api] = useState(() => regia(tela));
    return <Ctx.Provider value={api}><canvas ref={tela} className="mo-tela" aria-hidden="true" />{children}</Ctx.Provider>;
};

// Il posto della forma nella schermata. Con `dentro` le sferette non toccano mai il bordo alto e basso: escono solo dai lati.
// Toccando, le sferette schizzano via dal dito e si ricompongono.
export const Palco = ({ chiave, crea, vortice, etichetta, dentro }) => {
    const r = useRef(null), prec = useRef(null), mondo = useMondo();
    useLayoutEffect(() => mondo.entra(r.current), [mondo]);
    useLayoutEffect(() => { mondo.forma(chiave, crea, vortice); }, [mondo, chiave]); // eslint-disable-line react-hooks/exhaustive-deps
    const giu = (e) => { prec.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture?.(e.pointerId); mondo.schizzo(e.clientX, e.clientY); mondo.dito(prec.current); };
    const muovi = (e) => { if (!prec.current) return; prec.current = { x: e.clientX, y: e.clientY }; mondo.dito(prec.current); };
    const lascia = () => { prec.current = null; mondo.dito(null); };
    return <div ref={r} className="mo-palco" data-dentro={dentro ? '' : undefined} role="img" aria-label={etichetta} onPointerDown={giu} onPointerMove={muovi} onPointerUp={lascia} onPointerCancel={lascia} />;
};
