// La firma di Rotta: la persona disegnata dalle sue misure. Geometria in logic/figura.js.
import React, { memo, useMemo } from 'react';
import { CHIAVI, disegna, percorso, rapporti, riempi } from '../logic/figura';
import { useScorre } from './moto';

const STATURA = 170; // solo per disegnare chi non ha ancora un'altezza
const forma = (note, statura, sesso) => riempi(rapporti(note, statura || STATURA, sesso));

// corpo: { sue, note, statura }; rif: lo stesso, alla data di confronto. `h` è l'altezza in pixel.
export const Figura = ({ corpo, rif, sesso, h, children, segni = true }) => {
    const ora = useScorre(forma(corpo.note, corpo.statura, sesso));
    const d = disegna(ora, sesso, Math.max(0.0098, 5.6 / h));
    const q = useMemo(() => (rif ? disegna(forma(rif.note, rif.statura, sesso), sesso, 0.5) : null), [rif, sesso]);
    const largo = h * 0.4;
    return (
        <svg className="rt-figura" width={largo} height={h} viewBox={`${-largo / 2} 0 ${largo} ${h}`} fill="none" aria-hidden="true" focusable="false">
            <path className="filo" d={percorso(d.fili, h)} />
            {segni && CHIAVI.filter((k) => corpo.sue[k]).map((k) => {
                const a = d.tratto(k), b = q && rif.note[k] && rif !== corpo ? q.tratto(k) : null;
                return <g key={k}>{b && <path className="diff" d={percorso(b.map((x, i) => [x[0], Math.min(x[1], a[i][1]), Math.max(x[2], a[i][2])]), h)} />}<path className="segno" d={percorso(b ? a.map((x, i) => [x[0], Math.max(x[1], b[i][1]), Math.min(x[2], b[i][2])]) : a, h)} /></g>;
            })}
            {children}
        </svg>
    );
};
// ferma e leggera: per l'elenco delle persone e accanto al nome
export const Sagoma = memo(({ corpo, sesso, h, passo = 0.024 }) => {
    const d = useMemo(() => percorso(disegna(forma(corpo?.note || {}, corpo?.statura, sesso), sesso, passo).fili, h), [corpo, sesso, h, passo]);
    return <svg className="rt-sagoma" width={h * 0.44} height={h} viewBox={`${-h * 0.22} 0 ${h * 0.44} ${h}`} fill="none" aria-hidden="true" focusable="false"><path d={d} /></svg>;
});
Sagoma.displayName = 'Sagoma';
export { STATURA };
