// Una misura nel tempo. A sinistra di oggi ciò che è stato, a destra, sul verde, ciò che si fissa. Una scala sola, i valori scritti sui punti.
// Un tocco porta una data in «Dal»; la maniglia nel verde è un obiettivo: valore in verticale, data in orizzontale.
import React, { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { estensione, leggi } from '../logic/livelli';
import { tracciabile } from '../logic/scenario';
import { alGiorno } from '../logic/tempo';
import { clamp, GIORNO, giornoBreve, it, ms, SETTIMANA } from '../logic/base';
import { Serie } from './linea';
import { useMisura } from './moto';

const annoDi = (t) => new Date(t).getFullYear();
// si tengono le etichette che non si toccano, dalla più importante
const senzaUrti = (l, largo, occupati = []) => { const presi = [...occupati], ok = new Set(); l.forEach((e) => { const w = typeof largo === 'function' ? largo(e) : largo; if (presi.every(([x, z]) => Math.abs(x - e.x) >= (w + z) / 2)) { presi.push([e.x, w]); ok.add(e); } }); return ok; };

const Maniglia = ({ id, px, py, attiva, nome, v, testo, onKeyDown, children }) => <g className={`maniglia ${attiva ? 'qui' : ''}`} data-maniglia={id} role="slider" tabIndex={0} aria-label={nome} aria-valuenow={v} aria-valuetext={testo} onKeyDown={onKeyDown} transform={`translate(${px} ${py})`}><circle r="28" className="presa" /><circle r="14" className="bot" />{children}</g>;

export const Grafico = ({ l, oggi, inizio, fino = 0, da, al, lato, stretta, alto, striscia = [], pause = [], obiettivi = [], traccia = [], scelto, app, date = true, partenza, on = {} }) => {
    const [ref, m] = useMisura(), svg = useRef(null), mossa = useRef(null), fermo = useRef(null), fuoco = useRef(false), taglio = useId().replace(/:/g, ''), [cur, setCur] = useState(null), [tira, setTira] = useState(null);
    const W = m.w || 1180, D = Math.min(lato, W * 0.6), X = W - D, H = alto || (stretta ? 190 : globalThis.innerHeight < 700 ? 168 : 232), /* finestra bassa: la linea cede il posto alle misure */ ASSE = H + 24, FONDO = H + (date ? 40 : 6) + (date && striscia.length ? 42 : 0), M = stretta ? 24 : 44;
    const k0 = Math.min((X - M) / Math.max(28 * GIORNO, oggi - inizio), (D - 60) / Math.max(28 * GIORNO, fino - oggi)), vivi = traccia.map(({ sc, r }) => (r.l.id === l.id ? { sc, r, pid: l.id, v: r.valore } : l.id === 'kcal' && r.kcal > 0 ? { sc, r, pid: 'kcal', v: r.kcal } : null)).filter(Boolean), mete = vivi.length ? [] : obiettivi.filter((o) => o.ind === l.id && ms(o.entro) > oggi);
    const ora = leggi(l, oggi), dom0 = { da: oggi - (X / k0), a: oggi + D / k0 }, est0 = useMemo(() => estensione(l, dom0, [...vivi.map((x) => x.v), ...mete.map((o) => +o.valore)], 0.12), [l, dom0.da, dom0.a, traccia, obiettivi]); // eslint-disable-line react-hooks/exhaustive-deps
    // la scala resta ferma mentre si trascina e anche dopo, finché tutto ci sta: si muove solo ciò che si tiene
    const chiave = `${l.id}|${H}|${W}|${lato}|${inizio}|${l.punti.length}`, ci = (z) => vivi.every((q) => q.v > z.est.a && q.v < z.est.b && (q.r.t - oggi) * z.k < D - 20);
    if (!tira && !(fermo.current?.chiave === chiave && m.w && ci(fermo.current))) fermo.current = { chiave, k: k0, est: est0, dom: dom0 };
    const { k, est, dom } = fermo.current;
    const x = (t) => X + (t - oggi) * k, su = 44, giu = H - 14, y = (v) => giu - ((v - est.a) / (est.b - est.a)) * (giu - su), V = (py) => est.a + ((giu - py) / (giu - su)) * (est.b - est.a);

    // aprendo dall'elenco, la linea della riga si allarga fino a qui
    useLayoutEffect(() => {
        const el = ref.current, r = el?.getBoundingClientRect();
        if (!partenza || !r?.width || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        svg.current.animate([{ transform: `translate(${partenza.x - r.left}px, ${partenza.y - r.top}px) scale(${partenza.w / X}, ${partenza.h / H})`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }, [m.w > 0]); // eslint-disable-line react-hooks/exhaustive-deps

    // dal primo tasto nasce un'altra maniglia al posto di quella toccata: il fuoco la segue
    useLayoutEffect(() => { if (fuoco.current && traccia.length) { fuoco.current = false; svg.current?.querySelector('.maniglia.qui')?.focus(); } }, [traccia]);

    // ---- cosa si scrive sui punti ----
    const barre = l.forma === 'barre', mie = l.punti.some((p) => p.origine !== 'paziente') ? l.punti.filter((p) => p.origine !== 'paziente') : l.punti;
    const punti = (l.gradini?.length ? l.gradini.map((g) => ({ t: g.da, v: g.v })) : mie.map((p) => ({ t: p.t + (barre ? SETTIMANA / 2 : 0), v: p.v, g: p.t }))).map((p) => ({ ...p, x: x(p.t), y: y(p.v) })).filter((p) => p.x > 8 && p.x < X + 2);
    const dentro = (p) => (p ? [p] : []), vicinoA = (t) => (t ? punti.filter((p) => Math.abs((p.g ?? p.t) - t) < GIORNO) : []), ordine = [...new Set([...dentro(punti[punti.length - 1]), ...dentro(punti[0]), ...vicinoA(da), ...vicinoA(al), ...[...punti].reverse()])];
    const largoV = (e) => it(e.v, l.dec).length * 9 + 14, scritti = senzaUrti(ordine, largoV), annoOra = annoDi(oggi), testoData = (t) => giornoBreve(t, annoDi(t) !== annoOra), datati = senzaUrti(ordine.filter((p) => Math.abs(p.t - oggi) > GIORNO), (e) => testoData(e.g ?? e.t).length * 7.5 + 16, [[X - 26, 40]]);
    const posto = (p) => { const i = punti.indexOf(p), a = punti[i - 1], b = punti[i + 1], valle = !barre && !l.gradini?.length && (a || b) && (!a || a.y < p.y - 14) && (!b || b.y < p.y - 14); return valle && p.y < H - 34 ? p.y + 28 : p.y - 15; };
    const ancora = (px) => (px < 40 ? 'start' : 'middle'), pressoCur = cur === null ? null : punti.reduce((a, p) => (Math.abs(p.x - cur) < Math.abs((a?.x ?? 1e9) - cur) ? p : a), null), tocco = pressoCur && Math.abs(pressoCur.x - cur) < 60 ? pressoCur : null;

    // ---- puntatore ----
    const dove = (e) => { const r = svg.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const premi = (e) => { if (e.button) return; const id = e.target.closest('[data-maniglia]')?.dataset.maniglia, [px, py] = dove(e); mossa.current = { id, px, py }; if (id) { svg.current.setPointerCapture(e.pointerId); setTira(id); e.preventDefault(); } };
    const muovi = (e) => {
        const [px, py] = dove(e), z = mossa.current;
        if (!z?.id) { setCur(e.pointerType === 'touch' || px > X ? null : px); return; }
        if (!z.mosso && Math.hypot(px - z.px, py - z.py) < 4) return;
        z.mosso = true;
        const [chi, pid] = z.id.split('|'), dec = 10 ** Math.min(1, l.dec);
        on.traccia?.(chi, pid, Math.max(1 / dec, Math.round(V(clamp(py, 8, H - 8)) * dec) / dec) /* il dito fuori dal grafico non manda il valore a zero */, clamp(alGiorno(oggi + (px - X) / k), oggi + SETTIMANA, oggi + Math.max(SETTIMANA * 2, (D - 24) / k)));
    };
    const lascia = (e) => { const z = mossa.current; mossa.current = null; setTira(null); if (!z) return; if (z.id) { if (z.mosso) on.posa?.(); else if (z.id.startsWith('nuovo')) on.nuovo?.(); else on.scegli?.(z.id.split('|')[0]); return; } const [px, py] = dove(e); if (px < X && py < ASSE + 14 && Math.hypot(px - z.px, py - z.py) < 10) on.punto?.(alGiorno(oggi + (px - X) / k)); };
    const tasti = (chi, pid, v, t) => (e) => { const passo = l.dec ? 0.5 : 25, d = { ArrowUp: [passo, 0], ArrowDown: [-passo, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1] }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); fuoco.current = chi === 'nuovo'; on.traccia?.(chi, pid, Math.round((v + d[0]) * 10) / 10, Math.max(oggi + SETTIMANA, t + d[1] * SETTIMANA)); on.posa?.(); };

    // l'obiettivo già scritto è la stessa maniglia, al suo posto; senza obiettivo la maniglia aspetta a metà del verde
    const o = mete[0], fantasma = !vivi.length && ora && tracciabile(l) && on.traccia ? { x: o ? clamp(x(ms(o.entro)), X + 30, W - 50) : X + D * 0.5, y: y(o ? +o.valore : ora.v), o } : null, uV = l.unita ? ` ${l.unita}` : '';
    return (
        <div className="rt-grafico" ref={ref} style={{ height: FONDO }}>
            <svg ref={svg} width={W} height={FONDO} role="group" aria-label={`${l.nome} nel tempo`} onPointerDown={premi} onPointerMove={muovi} onPointerUp={lascia} onPointerCancel={lascia} onPointerLeave={() => setCur(null)}>
                {stretta && <rect className="dopo" x={X} y={0} width={D} height={FONDO} />}
                <rect x={0} y={0} width={X} height={ASSE + 14} fill="transparent" className="tocca" />
                {pause.filter((z) => ms(z.da) < oggi).map((z) => { const a = Math.max(0, x(ms(z.da))), b = Math.min(X, z.a ? x(ms(z.a)) : X); return b > 0 && <g key={z.id} className="pausa"><rect x={a} y={0} width={Math.max(4, b - a)} height={H} rx="8" /><text x={a + 10} y={20}>{(z.nota || 'interruzione').slice(0, Math.max(4, Math.floor((b - a) / 8)))}</text></g>; })}
                {[da, al].filter(Boolean).map((t) => x(t) > 0 && <line key={t} className="scelta" x1={x(t)} x2={x(t)} y1={su - 6} y2={H + 6} />)}
                <clipPath id={taglio}><rect x={0} y={0} width={X + 7} height={FONDO} /></clipPath>
                <g clipPath={`url(#${taglio})`}><Serie l={l} x={x} y={y} base={giu} finestra={dom} /></g>
                {ora && !barre && <path className="resta" d={`M${Math.min(X, l.gradini?.length ? X : x(ora.t))} ${y(ora.v)}H${X}`} />}

                {fantasma && !tira && (
                    <>
                        <path className="futuro" d={`M${X} ${y(ora.v)}L${fantasma.x - 16} ${fantasma.y}`} />
                        <Maniglia id={`nuovo|${l.id}`} px={fantasma.x} py={fantasma.y} nome={o ? `Obiettivo scritto: ${l.nome}` : `Fissa un obiettivo su ${l.nome}`} v={o ? +o.valore : ora.v} testo={`${it(o ? +o.valore : ora.v, l.dec)}${uV}`} onKeyDown={tasti('nuovo', l.id, o ? +o.valore : ora.v, o ? ms(o.entro) : oggi + 84 * GIORNO)}>{!o && <path className="piu" d="M-5 0H5M0 -5V5" />}</Maniglia>
                        {o ? <><text className="valore" x={fantasma.x} y={fantasma.y - 42} textAnchor="middle">{it(+o.valore, l.dec)}{uV}</text><text className="guida" x={fantasma.x} y={fantasma.y - 23} textAnchor="middle">{giornoBreve(ms(o.entro), annoDi(ms(o.entro)) !== annoOra)}</text></> : <text className="guida" x={fantasma.x} y={fantasma.y > H / 2 ? fantasma.y - 28 : fantasma.y + 38} textAnchor="middle">{stretta ? 'trascina' : 'trascina per un obiettivo'}</text>}
                    </>
                )}
                {vivi.map(({ sc, r, pid, v }) => {
                    const px = x(r.t), py = clamp(y(v), 16, H - 8), qui = sc.id === scelto || vivi.length === 1, sotto = py < 64, a = px > W - 50 ? 'end' : px < X + 46 ? 'start' : 'middle', tx = a === 'end' ? W - 12 : a === 'start' ? X + 8 : px, // con una data vicina l'etichetta resta tutta nel verde
                         id = `${sc.id}|${pid}`;
                    return <g key={sc.id}><path className={`futuro ${qui ? 'qui' : ''}`} d={`M${X} ${y(ora?.v ?? v)}L${px} ${py}`} /><Maniglia id={id} px={px} py={py} attiva={qui} nome={`Obiettivo ${sc.nome}: ${l.nome}`} v={v} testo={`${it(v, l.dec)}${uV}, ${giornoBreve(r.t)}`} onKeyDown={tasti(sc.id, pid, v, r.t)}>{vivi.length > 1 && <text className="lettera" y="5" textAnchor="middle">{sc.nome}</text>}</Maniglia>{qui && <><text className="valore meta" x={tx} y={sotto ? py + 36 : py - 42} textAnchor={a}>{it(v, l.dec)}{uV}</text><text className="meta" x={tx} y={sotto ? py + 55 : py - 23} textAnchor={a}>{giornoBreve(r.t, annoDi(r.t) !== annoOra)}</text></>}</g>;
                })}

                {punti.filter((p) => scritti.has(p)).map((p) => <text key={p.t} className={`valore ${da && Math.abs((p.g ?? p.t) - da) < GIORNO ? 'da' : ''}`} x={p.x < 40 ? Math.max(6, p.x - 6) : p.x} y={posto(p)} textAnchor={ancora(p.x)}>{it(p.v, l.dec)}</text>)}
                {tocco && !tira && <g className="cursore"><circle cx={tocco.x} cy={tocco.y} r="11" />{!scritti.has(tocco) && <text className="valore alone" x={clamp(tocco.x, 40, X - 30)} y={posto(tocco)} textAnchor="middle">{it(tocco.v, l.dec)}</text>}{date && !datati.has(tocco) && <text className="alone" x={clamp(tocco.x, 40, X - 40)} y={ASSE} textAnchor="middle">{testoData(tocco.g ?? tocco.t)}</text>}</g>}
                {date && (
                    <g className="date">
                        {punti.filter((p) => datati.has(p)).map((p) => <text key={p.t} x={p.x < 40 ? Math.max(6, p.x - 6) : p.x} y={ASSE} textAnchor={ancora(p.x)} className={tocco && !datati.has(tocco) && Math.abs(tocco.x - p.x) < 80 ? 'via' : ''}>{testoData(p.g ?? p.t)}</text>)}
                        <text className="oggi" x={X - 12} y={ASSE} textAnchor="end">oggi</text>
                        {app > oggi && x(app) < W - 30 && <text x={Math.max(X + 64, x(app))} y={ASSE} textAnchor="middle">visita {giornoBreve(app, false)}</text>}
                    </g>
                )}
                {date && striscia.map((z, i) => { const a = Math.max(0, x(z.t)) + 1, b = Math.min(X, x(z.a)) - 1, n = Math.floor((b - a - 20) / 7.2); return b > a + 4 && <g key={`${z.id}${i}`} className="striscia" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={() => on.apri?.(z.tipo, z.id)}><title>{z.nome}</title><rect x={a} y={ASSE + 18} width={b - a} height={30} rx="8" />{n > 3 && <text x={a + 10} y={ASSE + 38}>{z.nome.length > n ? `${z.nome.slice(0, n - 1).trim()}…` : z.nome}</text>}</g>; })}
            </svg>
        </div>
    );
};
