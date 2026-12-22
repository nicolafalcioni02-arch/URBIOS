// La linea: unico protagonista. A sinistra il vissuto, a destra il possibile. Si tira il futuro, si sfoglia il passato.
// Non sa nulla di nutrizione o allenamento: riceve punti nel tempo e restituisce gesti.
import React, { useMemo, useRef, useState } from 'react';
import { useMisura, useScorre } from './moto';
import { dataBreve } from '../logic/proposte';

const N = 40;
// stessa quantità di punti per ogni futuro: così una linea può scorrere nell'altra
const campiona = (pts) => {
    if (!pts?.length) return null;
    const [a, z] = [pts[0].t, pts[pts.length - 1].t];
    let j = 0;
    return Array.from({ length: N + 1 }, (_, i) => {
        const t = a + ((z - a) * i) / N;
        while (j < pts.length - 2 && pts[j + 1].t < t) j++;
        const [p, q] = [pts[j], pts[Math.min(j + 1, pts.length - 1)]];
        return { t, y: q.t === p.t ? p.y : p.y + ((q.y - p.y) * (t - p.t)) / (q.t - p.t) };
    });
};
const spezzata = (l) => l.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
// curva morbida che non inventa massimi tra un punto e l'altro
const morbida = (l) => {
    if (l.length < 3) return spezzata(l);
    let d = `M${l[0][0].toFixed(1)} ${l[0][1].toFixed(1)}`;
    for (let i = 1; i < l.length; i++) {
        const m = (l[i][0] - l[i - 1][0]) / 2.6;
        const inc = (k) => (k <= 0 || k >= l.length - 1 || (l[k][1] - l[k - 1][1]) * (l[k + 1][1] - l[k][1]) <= 0 ? 0 : (l[k + 1][1] - l[k - 1][1]) / (l[k + 1][0] - l[k - 1][0]));
        d += `C${(l[i - 1][0] + m).toFixed(1)} ${(l[i - 1][1] + inc(i - 1) * m).toFixed(1)} ${(l[i][0] - m).toFixed(1)} ${(l[i][1] - inc(i) * m).toFixed(1)} ${l[i][0].toFixed(1)} ${l[i][1].toFixed(1)}`;
    }
    return d;
};

export const Linea = ({ chiave, oggi, passato, gruppi = null, stima, oraY, futuro, bozza, riferimento, fantasma, altre = [], banda, ventaglio, bordi, fisso, coda, codaRif, incerto, piani = [], scelto, onScorri, onTira, orizzonte, manico, fmt, capo, sottoCapo, invito, numero, stretta, etichetta }) => {
    const [ref, { w, h }] = useMisura();
    const [tira, setTira] = useState(false);
    const [punta, setPunta] = useState(null); // tempo sotto il puntatore, nel passato
    const gesto = useRef(null);

    const alto = stretta ? 92 : 118;
    const basso = stretta ? 84 : 46;
    const lato = stretta ? 18 : 56;
    const primo = passato.length ? Math.max(passato[0].t, oggi - 730 * 864e5) : oggi;
    const xOra = Math.round(w * (oggi - primo < 21 * 864e5 ? 0.3 : stretta ? 0.42 : 0.54));
    const fineX = w - (stretta ? 30 : 60);
    const X = (t) => (t <= oggi ? (oggi === primo ? xOra : lato + ((t - primo) / (oggi - primo)) * (xOra - lato)) : xOra + ((t - oggi) / orizzonte) * (fineX - xOra));
    const T = (x) => (x < xOra ? primo + ((x - lato) / Math.max(1, xOra - lato)) * (oggi - primo) : oggi + ((x - xOra) / (fineX - xOra)) * orizzonte);

    const vis = passato.filter((p) => p.t >= primo);
    // la scala verticale resta ferma mentre si tira: cambia solo con il paziente o se il manico ne esce
    const dominio = useMemo(() => {
        const ys = [...vis.map((p) => p.y), oraY, ...(ventaglio ? [ventaglio.su, ventaglio.giu].map((l) => l[Math.floor(l.length / 2)].y) : []), ...(banda ? banda.flatMap((b) => [b.lo, b.hi]) : []), ...(fisso || []).map((p) => p.y), ...(coda ? [coda.y * 0.97] : []), ...(codaRif ? [codaRif.y * 0.97] : [])].filter(Number.isFinite);
        const [a, z] = [Math.min(...ys), Math.max(...ys)];
        const m = Math.max((z - a) * 0.08, Math.abs(oraY) * 0.012);
        return [a - m, z + m];
    }, [chiave, vis.length, oraY]); // eslint-disable-line react-hooks/exhaustive-deps
    const [y0, y1] = manico ? [Math.min(dominio[0], manico.y * (manico.y > 0 ? 0.995 : 1)), Math.max(dominio[1], manico.y * 1.005)] : dominio;
    const Y = (v) => alto + ((y1 - v) / (y1 - y0)) * (h - alto - basso);
    const V = (y) => y1 - ((y - alto) / (h - alto - basso)) * (y1 - y0);

    const F = campiona(futuro) || [];
    const piatto = useScorre(F.flatMap((p) => [p.t, p.y]), { subito: tira });
    const linea = F.map((_, i) => [X(piatto[2 * i]), Y(piatto[2 * i + 1])]);
    const mano = useScorre(manico ? [manico.t, manico.y] : [oggi, oraY], { subito: tira });
    const [mx, my] = [X(mano[0]), Y(mano[1])];

    const locale = (e) => { const r = ref.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const muovi = (x, y, fine) => onTira?.({ t: T(Math.min(fineX, Math.max(xOra + 8, x))), y: V(y) }, fine);
    const giu = (e) => {
        if (e.button > 0) return;
        const [x, y] = locale(e);
        e.currentTarget.setPointerCapture?.(e.pointerId);
        if (x > xOra + 14 && onTira) {
            // si afferra il manico da vicino (con lo scarto del dito), altrimenti lo si chiama dove si tocca
            const vicino = Math.hypot(x - mx, y - my) < 44;
            gesto.current = { tipo: 'tira', dx: vicino ? mx - x : 0, dy: vicino ? my - y : 0, x, y, mosso: !vicino };
            if (!vicino) { setTira(true); muovi(x, y, false); }
        } else if (x <= xOra + 14) {
            gesto.current = { tipo: 'sfoglia' };
            onScorri?.(T(x));
        }
    };
    const mossa = (e) => {
        const [x, y] = locale(e);
        const g = gesto.current;
        if (!g) return setPunta(e.pointerType === 'mouse' && x < xOra - 6 && x > lato - 20 ? T(x) : null);
        if (g.tipo === 'sfoglia') return onScorri?.(T(Math.min(x, xOra)));
        if (!g.mosso && Math.hypot(x - g.x, y - g.y) < 3) return undefined;
        g.mosso = true;
        if (!tira) setTira(true);
        return muovi(x + g.dx, y + g.dy, false);
    };
    const su = () => { gesto.current = null; setTira(false); };

    const pronto = w > 0 && h > 120;
    const tv = scelto ?? punta;
    // valore del vissuto nel punto puntato (tra due misure: interpolato)
    const valoreA = (t) => {
        const l = [...vis, ...(stima?.length ? [stima[stima.length - 1]] : [])];
        const i = l.findIndex((p) => p.t >= t);
        if (i <= 0) return l[i === 0 ? 0 : l.length - 1]?.y;
        return l[i - 1].y + ((l[i].y - l[i - 1].y) * (t - l[i - 1].t)) / (l[i].t - l[i - 1].t || 1);
    };
    const xs = vis.map((p) => [X(p.t), Y(p.y)]);
    const pezzi = gruppi ? [...new Set(gruppi)].map((g) => xs.filter((_, i) => gruppi[i + passato.length - vis.length] === g)) : [xs];
    let ultimoX = -999;
    const fitto = vis.length > (stretta ? 12 : 28); // tante pesate: parla la linea, non i punti
    const capoDx = mx + 170 < w;
    // sul telefono l'etichetta sta dalla parte dove la linea non passa
    const sottoMano = my >= Y(oraY) - 4;

    return (
        <div ref={ref} className={`rt-linea ${tira ? 'tira' : ''}`}>
            {pronto && (
                <svg key={chiave} width={w} height={h} onPointerDown={giu} onPointerMove={mossa} onPointerUp={su} onPointerCancel={su} onPointerLeave={() => setPunta(null)} aria-hidden="true">
                    {ventaglio && <path className="rt-ventaglio" d={`${spezzata(ventaglio.su.map((p) => [X(p.t), Y(p.y)]))}${spezzata([...ventaglio.giu].reverse().map((p) => [X(p.t), Y(p.y)])).replace('M', 'L')}Z`} />}
                    {banda && <path className="rt-ventaglio" d={`${spezzata(banda.map((p) => [X(p.t), Y(p.hi)]))}${spezzata([...banda].reverse().map((p) => [X(p.t), Y(p.lo)])).replace('M', 'L')}Z`} />}
                    {bordi && [['su', 1], ['giu', -1]].filter(([k]) => !stretta || (ventaglio && (k === 'su' ? sottoMano : !sottoMano || my < h - 165))).map(([k, v]) => {
                        const l = ventaglio ? ventaglio[k] : banda.map((q) => ({ t: q.t, y: v > 0 ? q.hi : q.lo }));
                        const q = l[l.length - 1];
                        const [x, y] = [X(q.t), Y(q.y)];
                        const fuori = ventaglio ? { x: x - 6, textAnchor: 'end' } : { x: x + 8 };
                        return <text key={k} className="rt-bordo" {...fuori} y={ventaglio ? Math.min(h - 6, Math.max(alto - 20, y + (v > 0 ? -8 : 18))) : y + 4}>{bordi[k]}</text>;
                    })}
                    <line className="rt-oggi" x1={xOra} x2={xOra} y1={alto - 22} y2={h - 34} />

                    {/* cosa era prescritto, quando */}
                    {piani.map((p, i) => {
                        const a = Math.max(lato, X(Math.max(p.t, primo)));
                        const z = i < piani.length - 1 ? X(piani[i + 1].t) : Math.max(xOra, X(p.t));
                        if (z - a < 2) return null;
                        const on = tv != null && p.t <= tv && (i === piani.length - 1 || piani[i + 1].t > tv);
                        return (
                            <g key={p.id} className={`rt-piano ${on ? 'on' : ''}`}>
                                <line x1={a + 2} x2={z - 2} y1={h - 30} y2={h - 30} />
                                {z - a > 44 && <text x={a + 2} y={h - 12}>{p.nome}</text>}
                            </g>
                        );
                    })}

                    {stima?.length > 1 && <path className="rt-stima" d={spezzata(campiona(stima).map((p) => [X(p.t), Y(p.y)]))} />}
                    {gruppi && pezzi.map((l, i) => { const q = pezzi[i + 1]?.[0] || [xOra, Y(oraY)]; const u = l[l.length - 1]; return q[0] - u[0] > 12 && <path key={'v' + i} className="rt-stima" d={spezzata([u, q])} />; })}
                    {pezzi.map((l, i) => <path key={i} className="rt-vissuto" pathLength="1" d={morbida(l)} />)}
                    {vis.map((p, i) => {
                        const x = X(p.t);
                        const mostra = i === vis.length - 1 || (x - ultimoX > (fitto ? 96 : 62) && X(vis[vis.length - 1].t) - x > 50);
                        if (mostra) ultimoX = x;
                        return (
                            <g key={p.t + ':' + i}>
                                {(!fitto || mostra) && <circle className={`rt-punto ${p.scarico ? 'vuoto' : ''}`} cx={x} cy={Y(p.y)} r="3.5" />}
                                {mostra && tv == null && xOra - x > 24 && <text className="rt-val" x={x} y={Y(p.y) - 14} textAnchor={i === 0 ? 'start' : 'middle'}>{fmt(p.y)}</text>}
                            </g>
                        );
                    })}

                    {altre.map((a) => (
                        <g key={a.lettera} className="rt-altra"><path d={spezzata(campiona(a.punti).map((p) => [X(p.t), Y(p.y)]))} /><text x={X(a.punti[a.punti.length - 1].t) + 6} y={Y(a.punti[a.punti.length - 1].y) + 4}>{a.lettera}</text></g>
                    ))}
                    {riferimento && <path className="rt-rif" d={spezzata(campiona(riferimento).map((p) => [X(p.t), Y(p.y)]))} />}
                    {fantasma && <path className="rt-fantasma" d={spezzata(campiona(fantasma).map((p) => [X(p.t), Y(p.y)]))} />}
                    {fisso && <g className="rt-fisso"><path d={spezzata([[xOra, Y(oraY)], ...fisso.map((p) => [X(p.t), Y(p.y)])])} />{fisso.map((p) => <circle key={p.t} className={`rt-punto ${p.scarico ? 'vuoto' : ''}`} cx={X(p.t)} cy={Y(p.y)} r="3" />)}{futuro[0] && <><line x1={X(futuro[0].t) - 14} x2={X(futuro[0].t) - 14} y1={alto - 6} y2={h - 34} /><text x={X(futuro[0].t) - 8} y={h - 12}>ciclo dopo</text></>}</g>}
                    {coda && <g className={`rt-coda ${bozza ? 'bozza' : ''}`}><line x1={linea[N][0]} y1={linea[N][1]} x2={X(coda.t)} y2={Y(coda.y)} /><circle cx={X(coda.t)} cy={Y(coda.y)} r="4" />{!stretta && <text x={X(coda.t) + 10} y={Y(coda.y) + 4}>scarico</text>}</g>}
                    {incerto > 0 && [mano[1] + incerto, mano[1] - incerto].map((v) => {
                        const y = Math.min(h - 40, Math.max(alto - 4, Y(v)));
                        return <path key={v > mano[1] ? 's' : 'g'} className={`rt-incerto ${bozza ? 'bozza' : ''}`} d={`M${mx} ${my}V${y}${Math.abs(y - Y(v)) < 1 ? `M${mx - 5} ${y}h10` : ''}`} />;
                    })}
                    {linea.length > 0 && <path className={`rt-futuro ${bozza ? 'bozza' : ''}`} d={spezzata(linea)} />}
                    {futuro.length < 12 && futuro.map((p) => <circle key={p.t} className={`rt-tappa ${p.scarico ? 'vuoto' : ''} ${bozza ? 'bozza' : ''}`} cx={X(p.t)} cy={Y(p.y)} r="3" />)}

                    <circle className="rt-ora" cx={xOra} cy={Y(oraY)} r="5" />
                    {tv != null && <g className="rt-cursore"><line x1={X(tv)} x2={X(tv)} y1={alto - 22} y2={h - 38} /><circle cx={X(tv)} cy={Y(valoreA(tv))} r="5" /></g>}
                    {manico && (
                        <g className={`rt-manico ${bozza ? 'bozza' : ''}`} transform={`translate(${mx.toFixed(1)} ${my.toFixed(1)})`}>
                            <circle r="22" className="alone" /><circle r="11" /><path d="M-3.5 -2.5 0 -6 3.5 -2.5M-3.5 2.5 0 6 3.5 2.5" />
                        </g>
                    )}
                </svg>
            )}
            {pronto && (
                <>
                    <div className="rt-numero" style={{ left: xOra, maxWidth: w - xOra }}>{numero}</div>
                    {tv != null && <div className="rt-allora" style={{ left: Math.min(Math.max(X(tv), 70), xOra - 10), top: alto - 54 }}><b>{fmt(valoreA(tv))}</b> {dataBreve(tv, true)}</div>}
                    {manico && (
                        <div className={`rt-capo ${bozza ? 'bozza' : ''} ${stretta ? 'st' : capoDx ? '' : 'sx'}`} style={stretta ? { right: 18, maxWidth: w - xOra - 26, top: sottoMano ? my + 24 : my - (invito ? 104 : 82) } : { left: capoDx ? mx + 26 : mx + 14, top: capoDx ? my - 22 : my + (my > h * 0.55 ? -84 : 22) }} role="slider" tabIndex={0} aria-label={etichetta} aria-valuenow={Math.round(manico.y * 10) / 10} aria-valuetext={`${capo}, ${sottoCapo}`}>
                            <b>{capo}</b><span>{sottoCapo}</span>{invito && <em>{invito}</em>}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};
