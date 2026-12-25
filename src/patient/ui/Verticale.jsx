import React, { useEffect, useState } from 'react';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';

// L'app si usa solo in verticale. iPhone può ignorare quello che chiede il manifesto: girando il telefono si copre tutto
// con «Gira il telefono», e sotto l'app resta viva com'era (allenamento compreso).
// Conta come è girato lo SCHERMO, non la pagina: su Android la tastiera aperta la rende più larga che alta anche in verticale.
const girato = () => {
    const s = window.screen;
    if (!window.matchMedia('(pointer: coarse)').matches || Math.min(s.width, s.height) >= 600) return false;   // computer e tablet
    if (window.innerWidth <= window.innerHeight) return false;
    const tipo = s.orientation?.type;
    return tipo ? tipo.startsWith('landscape') : Math.abs(window.orientation || 0) === 90;
};

export const Verticale = () => {
    const [si, setSi] = useState(girato);
    useEffect(() => {
        // dove si può (app installata su Android) lo schermo non gira proprio
        try { window.screen.orientation?.lock?.('portrait')?.catch(() => {}); } catch { /* non permesso: resta l'avviso */ }
        let t = 0;
        const guarda = () => { setSi(girato()); clearTimeout(t); t = setTimeout(() => setSi(girato()), 350); };   // iPhone aggiorna le misure un attimo dopo
        window.addEventListener('resize', guarda); window.addEventListener('orientationchange', guarda);
        window.screen.orientation?.addEventListener?.('change', guarda);
        return () => { clearTimeout(t); window.removeEventListener('resize', guarda); window.removeEventListener('orientationchange', guarda); window.screen.orientation?.removeEventListener?.('change', guarda); };
    }, []);
    if (!si) return null;
    return <div className="cv" role="alert"><UrbiosLogo size={92} className="cv-logo" /><b>Gira il telefono</b></div>;
};
