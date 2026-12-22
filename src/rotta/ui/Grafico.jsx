// Il grafico su cui si lavora: una tabella in cui ogni riga ha il suo nome, il valore di allora, quello di oggi, la differenza e la linea che li unisce.
// L'altezza la decide il contenuto, mai lo schermo: la riga in primo piano è alta, le altre basse. A destra della soglia di oggi si traccia.
// Un tocco sceglie «allora»; trascinando si sceglie un intervallo; la maniglia oltre oggi è uno scenario: un valore e una data scritti a mano.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { alGiorno, dici, scala, tacche } from '../logic/tempo';
import { differenza, estensione, leggi, passi, riportato } from '../logic/livelli';
import { tracciabile } from '../logic/scenario';
import { ORIGINI } from '../logic/quadro';
import { clamp, GIORNO, giornoBreve, it, ms, quanto, segno, SETTIMANA } from '../logic/base';
import { useMisura } from './moto';
import { Serie } from './linea';
import { Chiudi } from './icone';

const ASSE = 34, ALTRA = 40, CORSIA = 30, FUOCO = 208, INSIEME = 4; // più di quattro linee sovrapposte non si seguono
const u = (l) => (l.unita ? ` ${l.unita}` : '');

export const Grafico = ({ oggi, livs, attivi, insieme, dom, inizio, ultima, da, al, corsie, eventi, pause, app, obiettivi, traccia, scelto, compatto, stretta, partenza, aperto, comandi, on }) => {
    const [box, m] = useMisura(), G = stretta ? 0 : compatto ? 168 : m.w < 860 ? 300 : 372, W = Math.max(0, m.w - G), s = useMemo(() => scala(dom, W || 1), [dom, W]);
    const [cur, setCur] = useState(null), [acceso, setAcceso] = useState(null), [tira, setTira] = useState(null), mossa = useRef(null), svg = useRef(null), scena = useRef(null), fermo = useRef(null);
    const B = al ?? oggi, A = Math.min(da ?? inizio, B), lst = attivi.map((id) => livs.find((l) => l.id === id)).filter(Boolean), vista = compatto ? [] : lst;
    const giu = corsie.length * CORSIA + (eventi.length || app ? CORSIA : 0) + 6, testa = stretta ? 30 : 0, un = stretta ? 68 : ALTRA, H = !vista.length ? 0 : Math.max(insieme ? 320 : 0, FUOCO + (vista.length - 1) * un);
    const f = H - (vista.length - 1) * un, piste = vista.map((l, i) => { return { l, i, h: i ? un : f, y: ASSE + (i ? f + (i - 1) * un : 0) }; });
    const fondo = ASSE + H, X = s.x(oggi), xa = da ? s.x(da) : null, xb = s.x(B);

    // un mese non si scrive dove c'è già una data
    const libera = (x) => x > (stretta ? 14 : 34) && x < W - 14 && [X, xa, al && xb].every((y) => typeof y !== 'number' || Math.abs(y - x) > (y === X ? 46 : 80));

    // due dita (o rotella) spostano, con Ctrl o pizzicando si ingrandisce
    useEffect(() => {
        const el = box.current;
        if (!el) return undefined;
        const f = (e) => { if (e.ctrlKey) { e.preventDefault(); on.zoom(Math.exp(e.deltaY * 0.01)); } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); on.sposta(e.deltaX / s.k); } };
        el.addEventListener('wheel', f, { passive: false });
        return () => el.removeEventListener('wheel', f);
    });

    // ---- scala verticale di ogni pista: ferma mentre si trascina ----
    const righe = piste.map((q) => {
        const suoi = [...traccia.filter((t) => t.r).flatMap((t) => (t.r.l.id === q.l.id ? [t.r.valore] : q.l.id === 'kcal' && t.r.kcal ? [t.r.kcal] : [])), ...obiettivi.filter((o) => o.ind === q.l.id).map((o) => o.valore)];
        const larga = !q.i && tracciabile(q.l) && !compatto, est = tira && fermo.current?.[q.l.id] ? fermo.current[q.l.id] : estensione(q.l, dom, suoi, larga ? 0.28 : 0.2), su = q.y + testa + (q.i ? 9 : 22), b = q.y + q.h - (q.i ? 9 : 16);
        return { ...q, est, su, b, Y: (v) => b - ((v - est.a) / (est.b - est.a)) * (b - su), V: (y) => est.a + ((b - y) / (b - su)) * (est.b - est.a) };
    });
    // la riga della lista si allarga fino a diventare il grafico
    useEffect(() => {
        if (!partenza || !scena.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const r = svg.current.getBoundingClientRect(), q = righe[0];
        if (!q || !(r.width > 0)) return;
        scena.current.animate([{ transform: `translate(${partenza.x - r.left}px, ${partenza.y - r.top - q.su}px) scale(${partenza.w / r.width}, ${partenza.h / (q.b - q.su)})`, opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }, [m.w > 0]); // eslint-disable-line react-hooks/exhaustive-deps
    const pista = (id) => righe.find((q) => q.l.id === id);

    // ---- puntatore ----
    const xDi = (e) => clamp(e.clientX - svg.current.getBoundingClientRect().left, 0, W), yDi = (e) => e.clientY - svg.current.getBoundingClientRect().top;
    const agganci = useMemo(() => [...new Set([...lst.flatMap((l) => l.punti.map((p) => p.t)), ...eventi.filter((e) => e.tipo === 'visita').map((e) => e.t)])], [livs, attivi, eventi]); // eslint-disable-line react-hooks/exhaustive-deps
    const aggancia = (x) => { const t = s.t(x), v = agganci.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a), Infinity); return Math.abs(s.x(v) - x) < 14 ? v : Math.min(alGiorno(t), oggi); };
    const premi = (e) => { if (e.button) return; const id = e.target.closest('[data-maniglia]')?.dataset.maniglia; svg.current.setPointerCapture(e.pointerId); mossa.current = { x: xDi(e), y: yDi(e), id, tocco: e.pointerType === 'touch', asse: yDi(e) < ASSE, u: xDi(e) }; if (id) { fermo.current = Object.fromEntries(righe.map((q) => [q.l.id, q.est])); setTira(id); e.preventDefault(); } };
    const muovi = (e) => {
        const x = xDi(e), k = mossa.current;
        setCur(!k || !k.mosso ? x : null);
        if (!k) return;
        if (!k.mosso && Math.hypot(x - k.x, yDi(e) - k.y) < 4) return;
        k.mosso = true;
        if (k.id) { const [chi, pid] = k.id.split('|'), q = pista(pid), t = clamp(alGiorno(s.t(x)), oggi + SETTIMANA, dom.a - 2 * GIORNO), v = q.V(clamp(yDi(e), q.su - 12, q.b + 10)); on.traccia(chi, pid, Math.max(1 / 10 ** q.l.dec, Math.round(v * 10 ** q.l.dec) / 10 ** q.l.dec), t); return; }
        if (k.tocco || k.asse || compatto) { on.sposta((k.u - x) / s.k); k.u = x; return; }
        const a = aggancia(Math.min(k.x, x)), b = Math.min(oggi, aggancia(Math.max(k.x, x)));
        if (b - a > GIORNO) on.intervallo(a, b >= oggi - GIORNO ? null : b);
    };
    const lascia = (e) => { const k = mossa.current; mossa.current = null; setTira(null); if (!k) return; if (k.id) { if (k.mosso) on.posa(); return; } if (!k.mosso && (!k.asse || compatto) && xDi(e) <= X + 6) on.punto(aggancia(xDi(e))); };
    const tasti = (chi, pid, l, r) => (e) => { const passo = l.dec ? 0.5 : 25, d = { ArrowUp: [passo, 0], ArrowDown: [-passo, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1] }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); on.traccia(chi, pid, Math.round(((pid === 'kcal' ? r.kcal : r.valore) + d[0]) * 10) / 10, clamp(r.t + d[1] * SETTIMANA, oggi + SETTIMANA, dom.a - 2 * GIORNO)); on.posa(); };

    const Tk = tacche(dom, W, stretta ? 46 : 60), tc = cur !== null && !tira ? aggancia(cur) : null, xc = tc !== null && cur <= X + 6 ? s.x(tc) : null;
    const primo = righe[0], fantasma = primo && !compatto && !insieme && !traccia.length && tracciabile(primo.l) && leggi(primo.l, oggi), xf = X + (W - X) * 0.55;

    // ---- insieme: ogni linea parte da zero alla data «allora» ----
    const fascio = useMemo(() => {
        if (!insieme || compatto) return null;
        const l = lst.slice(0, INSIEME).map((x) => { const p = x.gradini?.length ? x.gradini.flatMap((g) => [{ t: g.da, v: g.v }, { t: g.a, v: g.v }]) : x.punti.filter((q) => q.origine === (x.punti.some((z) => z.origine !== 'paziente') ? x.punti.find((z) => z.origine !== 'paziente').origine : 'paziente')); const z = [...p].reverse().find((q) => q.t <= A + GIORNO / 2) || p[0]; return z && p.length > 1 ? { l: x, p: p.map((q) => ({ t: q.t, v: (q.v / z.v - 1) * 100 })), z } : null; }).filter(Boolean);
        const v = l.flatMap((x) => x.p.filter((q) => q.t >= dom.da && q.t <= dom.a).map((q) => q.v)), a = Math.min(-2, ...v), b = Math.max(2, ...v), g = (b - a) * 0.12;
        return { l, a: a - g, b: b + g };
    }, [insieme, compatto, lst.map((x) => x.id).join(), A, dom, livs]); // eslint-disable-line react-hooks/exhaustive-deps
    const Yf = fascio && ((v) => fondo - 14 - ((v - fascio.a) / (fascio.b - fascio.a)) * (H - 34 - testa));
    const targhe = fascio ? fascio.l.map((x) => { const f = x.p.filter((q) => q.t <= B + GIORNO / 2).pop() || x.p[0]; return { x, f, y: Yf(f.v) }; }).sort((a, b) => a.y - b.y).reduce((o, z) => [...o, { ...z, y: Math.max(z.y, o.length ? o[o.length - 1].y + 24 : ASSE + 12) }], []) : [];
    
    return (
        <div className={`gr ${tira ? 'tira' : ''} ${compatto ? 'compatto' : ''} ${G === 300 ? 'minuto' : ''}`} ref={box} style={{ '--g': `${G}px`, height: fondo + giu }} role="group" aria-label="Linea del tempo">
            <div className="gr-com" style={{ height: ASSE }}>{comandi}</div>
            {W > 0 && (
                <>
                    {!compatto && !stretta && <div className="gr-capo" aria-hidden="true"><span /><span>{giornoBreve(A, false)}</span><span>{al ? giornoBreve(al, false) : 'oggi'}</span><span>diff.</span></div>}
                    {righe.map((q) => { const x = differenza(q.l, A, B), v = x.b, r = !q.i && !stretta && q.l.punti.filter((z) => z.origine === 'paziente' && z.t <= B).pop(), fuoco = !q.i; const vecchio = q.l.gruppo === 'corpo' && v && v.t < ultima - GIORNO; return (
                        <div key={q.l.id} className={`gr-eti ${vecchio ? 'vecchia' : ''} ${fuoco ? 'fuoco' : ''} ${acceso === q.l.id ? 'accesa' : ''} ${insieme && righe.indexOf(q) >= INSIEME ? 'spenta' : ''}`} style={{ top: q.y, height: stretta ? testa : q.h }} onPointerEnter={() => insieme && setAcceso(q.l.id)} onPointerLeave={() => setAcceso(null)}>
                            <button className="n" title={fuoco ? '' : `Porta ${q.l.nome.toLowerCase()} in primo piano`} onClick={() => on.fuoco(q.l.id)}>{q.l.nome}{vecchio ? <small>{giornoBreve(v.t, false)}</small> : !stretta && q.l.unita ? <small>{q.l.unita}</small> : null}</button>
                            {!stretta && <span className="a">{x.a ? it(x.a.v, q.l.dec) : '–'}</span>}
                            <span className="b"><b>{v ? it(v.v, q.l.dec) : '–'}</b>{stretta && u(q.l)}</span>
                            <span className="d">{x.delta !== null && x.a && x.a.t !== v.t ? (Math.abs(x.delta) < 0.5 / 10 ** q.l.dec ? '=' : segno(x.delta, q.l.dec)) : ''}</span>
                            {fuoco && !stretta && <span className="sotto">{v && <em>{ORIGINI[v.origine] || 'misurato'}{v.metodo ? `, ${v.metodo}` : ''}, {giornoBreve(v.t)}{B - v.t > 13 * GIORNO && !al ? <>, {quanto(v.t, B)} fa</> : ''}</em>}{r && v?.origine !== 'paziente' && r.t > v.t && <em>riportato poi dal paziente: {it(r.v, q.l.dec)}{u(q.l)}, {giornoBreve(r.t, false)}</em>}{obiettivi.filter((o) => o.ind === q.l.id).map((o) => <em key={o.id}>obiettivo scritto: {it(o.valore, q.l.dec)}{u(q.l)}{o.entro ? `, ${giornoBreve(o.entro)}` : ''}</em>)}{q.l.tacche && <em>riferimenti {q.l.tacche.v.map((z) => it(z, 2)).join(', ')} ({q.l.tacche.fonte})</em>}</span>}
                            {!stretta && lst.length > 1 && <button className="x" aria-label={`Togli ${q.l.nome} dal grafico`} title="Togli questa riga" onClick={() => on.togli(q.l.id)}><Chiudi size={14} /></button>}
                        </div>
                    ); })}

                    <svg ref={svg} className="gr-svg" style={{ left: G }} width={W} height={fondo} onPointerDown={premi} onPointerMove={muovi} onPointerUp={lascia} onPointerCancel={lascia} onPointerLeave={() => setCur(null)}>
                        <rect className="domani" x={X} y={ASSE} width={Math.max(0, W - X)} height={fondo - ASSE} />
                        {pause.map((x) => { const a = s.x(ms(x.da)), b = s.x(x.a ? ms(x.a) : oggi); return <g key={x.id} className="pausa"><rect x={a} y={ASSE} width={Math.max(3, b - a)} height={fondo - ASSE} /><text x={a + 6} y={ASSE + 16}>{x.nota || 'interruzione'}</text></g>; })}
                        {Tk.map((k) => <g key={k.t} className="tacca"><path d={`M${s.x(k.t)} ${ASSE}V${fondo}`} />{libera(s.x(k.t)) && <text x={s.x(k.t)} y={ASSE - 12}>{k.testo}{k.anno && !stretta ? ` ${k.anno}` : ''}</text>}</g>)}
                        <clipPath id="rt-campo"><rect x={-5} y={0} width={W + 5} height={fondo} /></clipPath>
                        <g clipPath={compatto ? undefined : 'url(#rt-campo)'}><g ref={scena} className="scena">
                            {(insieme ? [] : righe).map((q) => (
                                <g key={q.l.id} className={q.i ? 'altra' : 'fuoco'}>
                                    {q.i > 0 && <path className="divide" d={`M${-G} ${q.y}H${W}`} />}
                                    {!q.i && !compatto && passi(q.est, 3).map((v) => <g key={v} className="griglia"><path d={`M0 ${q.Y(v)}H${W}`} /></g>)}
                                    {q.l.tacche && !q.i && q.l.tacche.v.filter((v) => v > q.est.a && v < q.est.b).map((v) => <g key={v} className="rif"><path d={`M${X - 26} ${q.Y(v)}h20`} /><text x={X - 30} y={q.Y(v) + 5}>{it(v, 2)}<title>{q.l.tacche.fonte}</title></text></g>)}
                                    <Serie l={q.l} x={s.x} y={q.Y} base={q.b} finestra={dom} da={da} al={B} fuoco={!q.i} />
                                    {!q.i && !compatto && passi(q.est, 3).filter((v) => !stretta || q.Y(v) > q.y + 40).map((v) => <text key={v} className="scala" x={6} y={q.Y(v) - 5}>{it(v, q.l.dec)}</text>)}
                                    {!q.i && [da, B].map((t, i) => { const z = t && leggi(q.l, t); if (!z || z.t < dom.da || (i && da && z.t === leggi(q.l, da)?.t)) return null; const x = s.x(q.l.gradini?.length ? t : z.t), lato = i > 0 && X - x > 64, tocca = !i && xa !== null && xa - x > -4 && xa - x < 36; return <text key={i} className="valore" x={lato ? x + 10 : tocca ? xa - 6 : x} y={q.Y(z.v) + (lato ? 5 : -12)} textAnchor={lato || x < 30 ? 'start' : i || tocca ? 'end' : 'middle'}>{it(z.v, q.l.dec)}</text>; })}
                                    {obiettivi.filter((o) => o.ind === q.l.id).map((o) => { const x = o.entro ? s.x(ms(o.entro)) : W - 14; return x > 0 && <g key={o.id} className="obiettivo"><path d={`M${X} ${q.Y(o.valore)}H${Math.min(x, W)}`} />{x <= W && <circle cx={x} cy={q.Y(o.valore)} r={5} />}{!traccia.some((t) => t.r?.l.id === q.l.id) && <text x={stretta ? X + 8 : Math.min(x, W) - 10} y={q.Y(o.valore) + 20} textAnchor={stretta ? 'start' : 'end'}>obiettivo {it(o.valore, q.l.dec)}</text>}</g>; })}
                                </g>
                            ))}
                        </g></g>
                        {fascio && (
                            <g className="fascio">
                                {passi(fascio, 5).map((v) => <g key={v} className={`griglia ${v === 0 ? 'zero' : ''}`}><path d={`M0 ${Yf(v)}H${W}`} /><text className="scala" x={6} y={Yf(v) - 5}>{segno(v, 0)}%</text></g>)}
                                {fascio.l.map((x, i) => <path key={x.l.id} className={`f${i} ${acceso && acceso !== x.l.id ? 'spenta' : ''}`} d={x.p.map((q, j) => `${j ? 'L' : 'M'}${s.x(q.t)} ${Yf(q.v)}`).join('')} />)}
                                {targhe.map(({ x, f, y }) => <g key={x.l.id} className={`targa ${acceso && acceso !== x.l.id ? 'spenta' : ''}`} onPointerEnter={() => setAcceso(x.l.id)} onPointerLeave={() => setAcceso(null)}><path d={`M${s.x(f.t) + 3} ${Yf(f.v)}L${X + 14} ${y - 5}`} /><text x={(x.l.nome.length + 7) * 7.4 > W - X - 22 ? W - 4 : X + 18} textAnchor={(x.l.nome.length + 7) * 7.4 > W - X - 22 ? 'end' : 'start'} y={y}>{x.l.nome} <tspan>{segno(f.v, 1)}%</tspan></text></g>)}
                            </g>
                        )}
                        {/* le due date */}
                        {xa !== null && xa >= 0 && <path className="allora" d={`M${xa} ${ASSE - 4}V${fondo}`} />}
                        {al && <path className="allora" d={`M${xb} ${ASSE - 4}V${fondo}`} />}
                        <path className="oggi" d={`M${X} ${ASSE - 4}V${fondo}`} />
                        {xc !== null && <path className="cursore" d={`M${xc} ${ASSE}V${fondo}`} />}
                        {/* gli scenari: si tracciano, si trascinano */}
                        {!insieme && traccia.map(({ sc, r }) => r && righe.map((q) => {
                            const suo = q.l.id === r.l.id, cibo = q.l.id === 'kcal' && r.kcal > 0, attivo = sc.id === scelto, xt = s.x(r.t);
                            if ((!suo && !cibo) || xt < X || compatto) return null;
                            const y = q.Y(suo ? r.valore : r.kcal), y0 = q.Y(suo ? r.da.v : r.base.kcal), id = `${sc.id}|${q.l.id}`, muovibile = suo || r.l.id === 'peso', dx = xt > W - 150;
                            return (
                                <g key={id} className={`scenario ${attivo ? 'attivo' : ''}`}>
                                    <path d={suo ? `M${X} ${y0}L${xt} ${y}` : `M${X} ${y0}V${y}H${xt}`} />
                                    {suo && r.carichi && attivo && r.carichi.map((v, i) => <circle key={i} className="passo" cx={X + ((xt - X) * (i + 1)) / r.carichi.length} cy={q.Y(v)} r={2} />)}
                                    <g className="maniglia" data-maniglia={muovibile ? id : undefined} role={muovibile ? 'slider' : undefined} tabIndex={muovibile ? 0 : undefined} aria-label={`Scenario ${sc.nome}, ${q.l.nome.toLowerCase()}`} aria-valuenow={suo ? r.valore : r.kcal} aria-valuetext={`${it(suo ? r.valore : r.kcal, q.l.dec)}${u(q.l)} il ${giornoBreve(r.t)}`} onKeyDown={muovibile ? tasti(sc.id, q.l.id, q.l, r) : undefined} onFocus={() => on.scegli(sc.id)}>
                                        <circle className="presa" cx={xt} cy={y} r={20} /><circle className="testa" cx={xt} cy={y} r={suo && !q.i ? 9 : 5} />{suo && !q.i && <text className="lettera" x={xt} y={y + 5}>{sc.nome}</text>}
                                    </g>
                                    <text className="detta" x={dx ? Math.min(W - 4, Math.max(xt + 10, X + 92)) : xt + 16} y={!dx ? (q.i ? y + 5 : y - 2) : q.i ? (y - q.y > 24 ? y - 8 : y + 18) : r.delta < 0 && !obiettivi.some((o) => o.ind === q.l.id && Math.abs(q.Y(o.valore) - y - 28) < 26) ? y + 28 : y - 34} textAnchor={dx ? 'end' : 'start'}>{it(suo ? r.valore : r.kcal, q.l.dec)}{u(q.l)}{!q.i && <tspan x={dx ? Math.min(W - 4, Math.max(xt + 10, X + 92)) : xt + 16} dy={18}>{giornoBreve(r.t, false)}</tspan>}</text>
                                </g>
                            );
                        }))}
                        {fantasma && X < W - 60 && (
                            <g className="fantasma">
                                <path d={`M${X} ${primo.Y(fantasma.v)}H${xf}`} />
                                <g className="maniglia" data-maniglia={`nuovo|${primo.l.id}`} role="slider" tabIndex={0} aria-label={`Traccia uno scenario su ${primo.l.nome.toLowerCase()}`} aria-valuenow={fantasma.v} onKeyDown={tasti('nuovo', primo.l.id, primo.l, { valore: fantasma.v, t: alGiorno(s.t(xf)) })}><circle className="presa" cx={xf} cy={primo.Y(fantasma.v)} r={22} /><circle className="testa" cx={xf} cy={primo.Y(fantasma.v)} r={9} /><path className="croce" d={`M${xf - 4} ${primo.Y(fantasma.v)}h8M${xf} ${primo.Y(fantasma.v) - 4}v8`} /></g>
                                <text x={xf} y={primo.Y(fantasma.v) - 18} textAnchor="middle">{W - X < 170 ? 'trascina' : 'trascina: scenario'}</text>
                            </g>
                        )}
                    </svg>

                    {/* le date sull'asse */}
                    {xa !== null && xa >= 0 && X - xa > 40 && <button className={`gr-data ${al ? '' : 'sola'}`} style={{ left: G + clamp(xa, 44, W - 60) }} title="Togli questa data" onClick={() => on.punto(null)}>{stretta ? giornoBreve(da, false) : dici(da, oggi)}<Chiudi size={13} /></button>}
                    {al && xb > 0 && xb - (xa ?? 0) > 60 && <span className="gr-data" style={{ left: G + xb }}>{giornoBreve(al, !stretta)}</span>}
                    {X > 0 && X < W && !(al && X - xb < (stretta ? 52 : 74)) && <button className="gr-data oggi" style={{ left: G + X }} title="Confronta con oggi" onClick={() => on.oggi()}>oggi</button>}

                    {xc !== null && !tira && (
                        <div className="gr-legge" style={{ left: G + xc, top: ASSE + 8, transform: `translateX(${xc > W * 0.55 ? 'calc(-100% - 12px)' : '12px'})` }} aria-hidden="true">
                            <b>{giornoBreve(tc)}</b>{lst.map((l) => { const z = leggi(l, tc), r = riportato(l, tc); return <React.Fragment key={l.id}>{z && z.origine !== 'paziente' && <span>{l.nome}<i>{it(z.v, l.dec)}{u(l)}</i>{z.origine === 'esterno' && 'esterno'}</span>}{r && <span>{l.nome}, riportato<i>{it(r.v, l.dec)}{u(l)}</i></span>}</React.Fragment>; })}
                        </div>
                    )}

                    {/* ciò che era in uso */}
                    <div className="gr-corsie" style={{ top: fondo, '--g': `${G}px` }}>
                        <i className="soglia" style={{ left: G + X }} />
                        {corsie.map((c) => (
                            <div key={c.id} className="corsia">{!stretta && <span>{c.nome}</span>}<div style={{ left: G }}>
                                {c.voci.map((v, i) => { const a = Math.max(-4, s.x(v.t)), b = Math.min(W + 4, v.bozza ? Math.max(s.x(v.a ?? v.fine ?? v.t), a + 120) : s.x(v.a)); const dopo = c.voci[i + 1] ? s.x(c.voci[i + 1].t) - 8 : v.tipo === 'scheda' && !v.bozza ? X - 8 : 0, w = Math.max(6, Math.min(b, W) - a - 2), fuori = w < 110 && dopo - a > w + 60 ? dopo - a : 0; return b - a > 1 && b > 0 && a < W && <button key={v.id} className={`${v.tipo} ${fuori ? 'fuori' : ''} ${v.bozza ? 'bozza' : ''} ${aperto === `${v.tipo}|${v.id}` ? 'aperto' : ''} ${v.aperta ? 'inuso' : ''}`} style={{ left: a, width: fuori || w, '--w': `${w}px` }} title={`${v.nome}, dal ${giornoBreve(v.t)}${v.bozza ? ', bozza' : ''}`} onClick={() => on.apri(v.tipo, v.id)}>{b - a > 34 || fuori ? <span>{v.nome}</span> : null}</button>; })}
                            </div></div>
                        ))}
                        {(eventi.length > 0 || app) && (
                            <div className="corsia eventi">{!stretta && <span>Visite e note</span>}<div style={{ left: G }}>
                                {[...eventi].reverse().filter((e) => e.t >= dom.da && e.t <= dom.a).map((e) => <button key={e.id} className={`${e.tipo} ${aperto === `${e.tipo}|${e.rif}` ? 'aperto' : ''}`} style={{ left: s.x(e.t) }} title={`${giornoBreve(e.t)}: ${e.titolo.toLowerCase()}${e.tipo === 'appunto' ? `, ${e.nota}` : e.testo ? `, ${e.testo}` : ''}`} aria-label={`${e.titolo} del ${giornoBreve(e.t)}`} onClick={() => on.apri(e.tipo, e.rif, e.t)}><i /></button>)}
                                {app && app <= dom.a && <button className="app" style={{ left: s.x(app) }} title={`Appuntamento, ${giornoBreve(app)}`} aria-label={`Appuntamento del ${giornoBreve(app)}`} onClick={() => on.apri('agenda')}><i /></button>}
                            </div></div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
};
