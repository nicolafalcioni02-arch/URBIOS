// Il segno comune: una serie nel tempo. La stessa funzione disegna la riga di un paziente nella lista e il suo grafico intero.
// Punto pieno = misurato o scritto da te. Vuoto = riportato dal paziente. Quadrato = professionista esterno.
import React, { useId } from 'react';
import { GIORNO, SETTIMANA } from '../logic/base';

export const spezzata = (punti, x, y) => punti.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p.v).toFixed(1)}`).join('');
export const Punto = ({ x, y, origine, r = 4 }) => (origine === 'esterno' ? <rect className="pt e" x={x - r} y={y - r} width={r * 2} height={r * 2} /> : <circle className={`pt ${origine === 'paziente' ? 'v' : ''}`} cx={x} cy={y} r={origine === 'paziente' ? r - 0.5 : r} />);

export const Serie = ({ l, x, y, base, finestra: d, da, al, fuoco, mini }) => {
    const id = useId().replace(/:/g, ''), dentro = l.punti.filter((p) => p.t >= d.da - 200 * GIORNO && p.t <= d.a + 200 * GIORNO), mie = dentro.filter((p) => p.origine !== 'paziente' && p.origine !== 'esterno'), sue = dentro.filter((p) => p.origine === 'paziente');
    const filo = mie.length ? mie : sue, r = mini ? 2.5 : fuoco ? 4.5 : 3.5, taglia = da !== undefined && da !== null;
    if (l.forma === 'barre') {
        const w = Math.max(2, x(d.da + SETTIMANA) - x(d.da) - 2);
        return <g className="serie barre">{dentro.map((p, i) => { const h = Math.max(1.5, base - y(p.v)); return <rect key={i} className={`${p.origine === 'paziente' ? 'v' : p.origine === 'esterno' ? 'e' : ''} ${taglia && (p.t < da - SETTIMANA || p.t > al) ? 'fuori' : ''}`} x={x(p.t) + 1} y={base - h} width={w} height={h} rx={Math.min(2, w / 3)} />; })}</g>;
    }
    if (l.forma === 'gradini') {
        const g = l.gradini;
        return (
            <g className="serie gradini">
                {sue.map((p, i) => <circle key={i} className="pt v" cx={x(p.t)} cy={y(p.v)} r={mini ? 1.8 : 2.8} />)}
                {g.map((s, i) => { const dopo = g[i + 1]; return <path key={i} className={`${s.esterno ? 'e' : ''} ${taglia && s.a < da ? 'fuori' : ''}`} d={`M${x(s.da)} ${y(s.v)}H${x(s.a)}${dopo && Math.abs(dopo.da - s.a) < GIORNO && dopo.esterno === s.esterno ? `V${y(dopo.v)}` : ''}`} />; })}
            </g>
        );
    }
    const dd = spezzata(filo, x, y);
    return (
        <g className={`serie ${mie.length ? '' : 'riportata'}`}>
            {taglia && <clipPath id={id}><rect x={x(da)} y={-50} width={Math.max(0, x(al) - x(da))} height={4000} /></clipPath>}
            <path className={taglia ? 'fuori' : ''} d={dd} />
            {taglia && <path d={dd} clipPath={`url(#${id})`} />}
            {(mini ? filo : dentro).map((p, i) => <Punto key={i} x={x(p.t)} y={y(p.v)} origine={p.origine} r={r} />)}
        </g>
    );
};
export const Barretta = ({ v, max, rif, parti }) => { const q = (n) => `${Math.max(0, Math.min(100, (n / (max || 1)) * 100))}%`; return <span className="rt-barretta" aria-hidden="true">{parti ? parti.map((p, i) => <i key={i} className={p.c} style={{ width: q(p.v) }} />) : <i style={{ width: q(v) }} />}{rif > 0 && <u style={{ left: q(rif) }} />}</span>; };
export const macro = (t) => [{ v: t.p * 4, c: 'p' }, { v: t.c * 4, c: 'c' }, { v: t.f * 9, c: 'f' }];
