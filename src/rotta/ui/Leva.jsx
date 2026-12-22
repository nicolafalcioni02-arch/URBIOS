// Un numero della frase che si può tirare di lato, regolare con le frecce o riscrivere. Accanto, se c'è, la proposta di URBIOS.
import React, { useRef, useState } from 'react';
import { useScorre } from './moto';

export const Leva = ({ nome, valore, mostra, unita = '', passo = 1, pixel = 7, onCambia, cambiata = false, proposta = null, leggi = null }) => {
    const [scrivi, setScrivi] = useState(null);
    const [preso, setPreso] = useState(false);
    const g = useRef(null);
    const v = useScorre(valore, { subito: preso });
    const invia = () => {
        const n = parseFloat(String(scrivi).replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
        setScrivi(null);
        if (Number.isFinite(n)) onCambia(leggi ? leggi(n) : n);
    };
    if (scrivi !== null)
        return (
            <span className="rt-leva scrive">
                <input autoFocus inputMode="decimal" aria-label={nome} value={scrivi} size={Math.max(3, scrivi.length + 1)} onFocus={(e) => e.target.select()} onChange={(e) => setScrivi(e.target.value)} onBlur={invia}
                    onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') invia(); if (e.key === 'Escape') setScrivi(null); }} />
                {unita && <small>{unita}</small>}
            </span>
        );
    return (
        <span
            className={`rt-leva ${cambiata ? 'cambiata' : ''} ${preso ? 'presa' : ''}`} role="spinbutton" tabIndex={0} aria-label={nome} aria-valuenow={Math.round(valore * 100) / 100} aria-valuetext={`${mostra(valore)} ${unita}`} title={`${nome}: trascina di lato, oppure tocca e scrivi`}
            onPointerDown={(e) => { if (e.button > 0) return; e.currentTarget.setPointerCapture?.(e.pointerId); g.current = { x: e.clientX, v: valore, mosso: false }; }}
            onPointerMove={(e) => { const c = g.current; if (!c) return; const d = e.clientX - c.x; if (!c.mosso && Math.abs(d) < 4) return; c.mosso = true; setPreso(true); onCambia(c.v + Math.round(d / pixel) * passo); }}
            onPointerUp={() => { const c = g.current; g.current = null; setPreso(false); if (c && !c.mosso) setScrivi(mostra(valore).replace(/^[−-]/, '-').replace('+', '')); }}
            onPointerCancel={() => { g.current = null; setPreso(false); }}
            onKeyDown={(e) => {
                const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
                if (d) { e.preventDefault(); e.stopPropagation(); onCambia(valore + d * passo * (e.shiftKey ? 5 : 1)); }
                if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); setScrivi(mostra(valore).replace('−', '-').replace('+', '')); }
            }}
        >
            <b>{mostra(v)}</b>{unita && <small>{unita}</small>}{proposta && <i>{proposta}</i>}
        </span>
    );
};
