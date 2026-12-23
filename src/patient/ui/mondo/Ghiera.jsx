import React, { useEffect, useRef } from 'react';

// Ghiera da bilancia ad arco sopra il tasto: la si gira col dito, l'ago in cima è fermo. Una tacca = un etto.
const GRADI = 4;   // per etto
const punto = (a, r) => [Math.sin(a * Math.PI / 180) * r, -Math.cos(a * Math.PI / 180) * r];
const ARCO = `M-76 0A76 76 0 0 1 76 0`;

export const Ghiera = ({ valore, testo, onMuovi, meno, piu, children }) => {
    const svg = useRef(null), presa = useRef(null), giro = useRef(0), muovi = useRef(onMuovi);
    muovi.current = onMuovi;
    useEffect(() => () => cancelAnimationFrame(giro.current), []);
    const angolo = (e) => { const r = svg.current.getBoundingClientRect(); return Math.atan2(e.clientX - (r.left + r.width / 2), r.top + 100 - e.clientY) * 180 / Math.PI; };
    // girando verso destra le tacche seguono il dito: sotto l'ago arrivano i numeri più bassi
    const ruota = (p, gradi) => { p.resto += gradi; const n = Math.trunc(p.resto / GRADI); if (n) { p.resto -= n * GRADI; muovi.current(-n / 10); } };
    const giu = (e) => {
        cancelAnimationFrame(giro.current); e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId);
        presa.current = { a: angolo(e), t: e.timeStamp, v: 0, resto: 0 };
    };
    const muovo = (e) => {
        const p = presa.current; if (!p) return;
        const a = angolo(e), d = ((a - p.a + 540) % 360) - 180, dt = e.timeStamp - p.t;
        if (dt > 0) p.v = .6 * p.v + .4 * (d / dt);
        p.a = a; p.t = e.timeStamp; ruota(p, d);
    };
    const su = (e) => {   // lanciata, continua a girare e rallenta
        const p = presa.current; if (!p) return; presa.current = null;
        let v = e.timeStamp - p.t > 80 ? 0 : p.v * 16;
        const passo = () => { if (Math.abs(v) < .5) return; ruota(p, v); v *= .93; giro.current = requestAnimationFrame(passo); };
        passo();
    };
    const tasto = (e) => { const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? .1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -.1 : 0; if (d) { e.preventDefault(); muovi.current(d); } };
    const centro = Math.round(valore * 10), tacche = [];
    for (let k = centro - 23; k <= centro + 23; k++) {
        const a = (k - valore * 10) * GRADI;
        if (Math.abs(a) > 90) continue;
        const chilo = k % 10 === 0, mezzo = k % 5 === 0, [x1, y1] = punto(a, chilo ? 77 : mezzo ? 81 : 85), [x2, y2] = punto(a, 91), [tx, ty] = punto(a, 66);
        tacche.push(<g key={k} opacity={1 - Math.pow(Math.abs(a) / 90, 4)}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} className={chilo ? 'mo-kg' : mezzo ? 'mo-mz' : ''} />
            {chilo ? <text x={tx} y={ty} transform={`rotate(${a} ${tx} ${ty})`}>{k / 10}</text> : null}
        </g>);
    }
    return (
        <div className="mo-ghiera">
            <span className="mo-kg-n" aria-hidden="true"><b>{testo}</b> kg</span>
            <svg ref={svg} viewBox="-100 -100 200 100">
                <path d={ARCO} className="mo-banda" />
                {tacche}
                <path d="M-6-101H6L0-88Z" className="mo-ago" />
                <path d={ARCO} className="mo-presa" role="slider" tabIndex={0} aria-label="Peso" aria-valuenow={valore} aria-valuetext={testo + ' chili'} aria-valuemin={20} aria-valuemax={300}
                    onPointerDown={giu} onPointerMove={muovo} onPointerUp={su} onPointerCancel={su} onKeyDown={tasto} />
            </svg>
            <div className="mo-capo is-meno">{meno}</div>
            {children}
            <div className="mo-capo is-piu">{piu}</div>
        </div>
    );
};
