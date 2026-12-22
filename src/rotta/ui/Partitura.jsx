// La partitura: una riga per indicatore, tutte sulla stessa scala del tempo; sotto, le barre di ciò che era in uso e le note.
// pieno = misurato o scritto qui · tratteggiato = dato esterno · vuoto = riportato dal paziente · accento = ciò su cui si agisce.
import React, { useMemo, useRef, useState } from 'react';
import { giornoBreve, GIORNO, it, meseBreve, segno } from '../logic/base';
import { ORIGINI, punto, variazione } from '../logic/quadro';
import { uDelta } from '../logic/fatti';
import { useMisura } from './moto';
import { Sel } from './parti';
import { Giu, Su } from './icone';

const passi = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000];
const scalaY = (valori, h, su, giu, minimo, linee = 3) => {
    let a = Math.min(...valori), b = Math.max(...valori);
    if (b - a < minimo) { const m = (a + b) / 2; a = m - minimo / 2; b = m + minimo / 2; }
    const passo = passi.find((x) => (b - a) / x <= linee) || 20000;
    const y0 = a - (b - a) * 0.08, y1 = b + (b - a) * 0.08;
    const y = (v) => su + (1 - (v - y0) / (y1 - y0)) * (h - su - giu);
    const tacche = [];
    for (let v = Math.ceil(y0 / passo) * passo; v <= y1 + 1e-9; v += passo) tacche.push(Math.round(v * 1000) / 1000);
    return { y, tacche, passo, y0, y1 };
};
const MINIMO = { kg: 2, '%': 2, cm: 2, 'kg/m²': 1, '': 0.04, kcal: 200, 'kg/sett.': 1000, 'a sett.': 2 };

// si uniscono solo punti con la stessa origine e lo stesso metodo
const tratti = (punti) => {
    const per = new Map();
    punti.forEach((q) => { const k = `${q.origine}|${q.metodo || ''}`; per.set(k, [...(per.get(k) || []), q]); });
    return [...per.values()];
};
const Segno = ({ x, y, o, r = 3.5, c = '' }) => <circle className={`rt-pt ${o} ${c}`} cx={x} cy={y} r={o === 'paziente' || o === 'esterno' ? r : r + 0.4} />;

const Serie = ({ punti, x, y, classe = '' }) => tratti(punti).map((l) => (
    <g key={`${l[0].origine}|${l[0].metodo || ''}`} className={classe}>
        {l.length > 1 && <path className={`rt-l ${l[0].origine}`} d={l.map((q, i) => `${i ? 'L' : 'M'}${x(q.t).toFixed(1)},${y(q.v).toFixed(1)}`).join('')} />}
        {l.map((q, i) => <Segno key={`${q.t}-${i}`} x={x(q.t)} y={y(q.v)} o={q.origine} r={l.length > 40 ? 2 : 3.5} />)}
    </g>
));

const mesi = (da, a, w) => {
    const out = [], n = (a - da) / (30.4 * GIORNO), min = w < 420 ? 62 : 78, ogni = [1, 2, 3, 6, 12, 24].find((k) => (w / n) * k > min) || 36;
    if (n < 2.2) { const p = [1, 2, 7, 14].find((k) => (w / ((a - da) / GIORNO)) * k > 58) || 14; for (let t = da; t <= a; t += p * GIORNO) out.push({ t, testo: giornoBreve(t, false) }); return out; }
    const d = new Date(da); d.setDate(1); d.setHours(12, 0, 0, 0); d.setMonth(d.getMonth() + 1);
    while (d.getTime() <= a) { const m = d.getMonth(); if ((d.getFullYear() * 12 + m) % ogni === 0) out.push({ t: d.getTime(), testo: ogni >= 12 || m === 0 ? `${m === 0 ? '' : `${meseBreve(d.getTime())} `}${d.getFullYear()}` : meseBreve(d.getTime()), anno: m === 0 }); d.setMonth(m + 1); }
    return out;
};

const Grande = ({ ind, sopra, x, w, h, da, al, inizi }) => {
    const val = [...ind.punti.map((q) => q.v), ...(ind.gradini || []).map((g) => g.v)];
    const S = scalaY(val, h, 16, 10, MINIMO[ind.unita] ?? 1);
    // l'altra serie ha la sua scala, a destra: si affiancano nel tempo, non si misurano una con l'altra
    const Z = sopra && scalaY(sopra.punti.map((q) => q.v), h, 16, 10, MINIMO[sopra.unita] ?? 1);
    const t = (ind.tacche?.v || []).filter((v) => v > S.y0 && v < S.y1);
    return (
        <>
            {S.tacche.map((v) => <g key={v}><line className="rt-gr" x1="0" x2={w} y1={S.y(v)} y2={S.y(v)} /><text className="rt-ax" x={w > 520 ? -7 : 0} y={S.y(v) + (w > 520 ? 4 : -4)} textAnchor={w > 520 ? 'end' : 'start'}>{it(v, S.passo < 0.1 ? 2 : S.passo < 1 ? 1 : 0)}</text></g>)}
            {Z && Z.tacche.map((v) => <text key={`z${v}`} className="rt-ax acc" x={w} y={Z.y(v) - 4} textAnchor="end">{it(v, Z.passo < 0.1 ? 2 : Z.passo < 1 ? 1 : 0)}</text>)}
            {inizi.map((b) => <line key={b.id} className="rt-iniz" x1={x(b.t)} x2={x(b.t)} y1="0" y2={h} />)}
            {t.map((v) => <g key={`t${v}`}><line className="rt-tacca" x1="0" x2={w} y1={S.y(v)} y2={S.y(v)} /><text className="rt-ax" x={w / 2} y={S.y(v) - 4} textAnchor="middle">riferimento {it(v, 2)}</text></g>)}
            {(ind.gradini || []).map((g, i) => <line key={i} className={`rt-gradino ${g.esterno ? 'esterno' : ''}`} x1={x(g.da)} x2={x(g.a)} y1={S.y(g.v)} y2={S.y(g.v)} />)}
            {Z && <Serie punti={sopra.punti} x={x} y={Z.y} classe="acc" />}
            <Serie punti={ind.punti} x={x} y={S.y} />
            {[da, al].map((q, i) => { const y = q && punto(ind, q, { avanti: !i }); return y ? <circle key={i} className="rt-anello" cx={x(y.t)} cy={S.y(y.v)} r="7.5" /> : null; })}
        </>
    );
};

const Lettura = ({ ind, da, al, fermo }) => {
    const x = variazione(ind, da, al);
    if (!x) return <div className="rt-lett vuota">—</div>;
    return (
        <div className="rt-lett" title={`${giornoBreve(x.b.t)}, ${ORIGINI[x.b.origine]}${x.b.metodo ? `, ${x.b.metodo}` : ''}`}>
            <b>{it(x.b.v, ind.dec)}<small>{ind.unita}</small></b>
            <span>{fermo ? giornoBreve(x.b.t) : x.a ? (Math.round(x.delta * 10 ** ind.dec) === 0 ? 'invariato' : `${segno(x.delta, ind.dec)}${uDelta(ind)}`) + (x.fino ? ` al ${giornoBreve(x.fino.t, false)}` : '') : x.nonConfrontabile ? 'origine diversa' : giornoBreve(x.b.t)}</span>
        </div>
    );
};

export const Partitura = ({ inds, tutte, barre, note, range, da, al, setAl, aperta, setAperta, sopra, setSopra, onBarra, onTabella }) => {
    const [ref, { w }] = useMisura();
    const [passa, setPassa] = useState(null); // giorno sotto il puntatore
    const [notaSu, setNotaSu] = useState(null);
    const tocco = useRef(false);
    const M = 8, x = (t) => M + ((t - range.da) / (range.a - range.da)) * (w - 2 * M);
    const dentro = (q) => q.t >= range.da && q.t <= range.a;
    const date = useMemo(() => [...new Set(inds.flatMap((i) => i.punti.map((q) => q.t)))].filter((t) => t >= range.da && t <= range.a), [inds, range.da, range.a]);
    const vicino = (e) => { const r = e.currentTarget.getBoundingClientRect(), t = range.da + ((e.clientX - r.left - M) / (w - 2 * M)) * (range.a - range.da); return date.reduce((b, d) => (b === null || Math.abs(d - t) < Math.abs(b - t) ? d : b), null); };
    const muovi = { onPointerMove: (e) => { tocco.current = e.pointerType !== 'mouse'; if (!tocco.current) setPassa(vicino(e)); }, onPointerLeave: () => setPassa(null), onClick: (e) => { const t = vicino(e); if (t) setAl(t); } };
    const ora = passa ?? al, assi = w ? mesi(range.da, range.a, w) : [];
    const inizi = barre.filter((b) => !b.esterno).flatMap((b) => b.voci).filter(dentro);
    const vicine = note.filter(dentro);
    // giorni troppo vicini per stare in fila diventano un segno solo, con il numero
    const gruppi = [...vicine].sort((a, b) => a.t - b.t).reduce((g, n) => { const u = g[g.length - 1]; if (u && x(n.t) - x(u[0].t) < 24) u.push(n); else g.push([n]); return g; }, []);

    return (
        <div className="rt-part">
            <div className="rt-r testa"><div /><div className="rt-plot" ref={ref}>{w > 0 && <svg width={w} height="22">{assi.map((m) => <text key={m.t} className={m.anno ? 'anno' : ''} x={Math.min(w - 4, Math.max(0, x(m.t)))} y="14" textAnchor={x(m.t) > w - 30 ? 'end' : x(m.t) < 14 ? 'start' : 'middle'}>{m.testo}</text>)}</svg>}</div><div className="rt-lett quando">{passa ? <b>{giornoBreve(passa)}</b> : <span>al {giornoBreve(al)}</span>}</div></div>
            {w > 0 && inds.map((ind) => {
                const su = aperta === ind.id, h = su ? 210 : 52, p = ind.punti.filter(dentro);
                const S = !su && p.length ? scalaY(p.map((q) => q.v), h, 11, 11, MINIMO[ind.unita] ?? 1) : null;
                const altra = su && sopra ? tutte.find((i) => i.id === sopra && i.id !== ind.id) : null;
                const dati = { ...ind, punti: p, gradini: ind.gradini?.filter((g) => g.a > range.da && g.da < range.a).map((g) => ({ ...g, da: Math.max(g.da, range.da), a: Math.min(g.a, range.a) })) };
                const metodi = [...new Set(ind.punti.map((q) => q.metodo).filter(Boolean))];
                return (
                    <section key={ind.id} className={`rt-r ${su ? 'su' : ''}`}>
                        <button className="rt-nome" aria-expanded={su} onClick={() => setAperta(su ? null : ind.id)}>
                            <b>{ind.nome}{tutte.some((i) => i !== ind && i.nome === ind.nome) && <em> {ind.unita}</em>}</b>
                            <small>{ind.punti.length === 1 ? 'un dato' : `${ind.punti.length} dati`}{metodi.length === 1 && su ? `, ${metodi[0]}` : metodi.length > 1 && su ? `, ${metodi.length} metodi` : ''}</small>
                            {su ? <Su size={15} /> : <Giu size={15} />}
                        </button>
                        <div className="rt-plot" {...muovi}>
                            <svg width={w} height={h} role="img" aria-label={`${ind.nome}: ${p.map((q) => `${giornoBreve(q.t)} ${it(q.v, ind.dec)} ${ind.unita}`).slice(-8).join(', ')}`}>
                                {[da, al].map((t, i) => t && dentro({ t }) && <line key={i} className="rt-data" x1={x(t)} x2={x(t)} y1="0" y2={h} />)}
                                {passa && <line className="rt-passa" x1={x(passa)} x2={x(passa)} y1="0" y2={h} />}
                                {su ? (p.length ? <Grande ind={dati} sopra={altra && { ...altra, punti: altra.punti.filter(dentro) }} x={x} w={w} h={h} da={da} al={ora} inizi={inizi} /> : null) : S && <Serie punti={p} x={x} y={S.y} />}
                            </svg>
                            {!p.length && <span className="rt-fuori">nessun dato in questo periodo</span>}
                        </div>
                        <Lettura ind={ind} da={da} al={ora} fermo={!!passa} />
                        {su && (
                            <div className="rt-sotto">
                                <Sel nome={`Sovrapponi a ${ind.nome}`} className="lieve" value={sopra || ''} onChange={(v) => setSopra(v || null)} voci={[['', 'Sovrapponi un’altra riga'], ...tutte.filter((i) => i.id !== ind.id).map((i) => [i.id, `${i.nome}${i.unita ? `, ${i.unita}` : ''}`])]} />
                                <button className="rt-t" onClick={() => onTabella(ind.id)}>Tutti i valori</button>
                                {(ind.tacche || ind.formula) && <small>{[ind.formula, ind.tacche && `riferimenti ${ind.tacche.v.map((v) => it(v, 2)).join(', ')}: ${ind.tacche.fonte}`].filter(Boolean).join('; ')}</small>}
                                {altra && <small><i className="rt-filo" /> {altra.nome} ha la sua scala, a destra. Le due serie sono solo affiancate.</small>}
                            </div>
                        )}
                    </section>
                );
            })}
            {w > 0 && barre.map((b) => {
                const v = b.voci.filter((y) => y.a > range.da && y.t < range.a), ultimo = [...b.voci].reverse().find((y) => y.t <= ora && y.a >= ora);
                return (
                    <section key={b.id} className="rt-r barre">
                        <div className="rt-nome fermo"><b>{b.nome}</b></div>
                        <div className="rt-plot">
                            {v.map((y, i) => { const x1 = Math.max(0, x(y.t)), x2 = Math.min(w, x(y.a)), stretta = x2 - x1 < 84, posto = Math.max((v[i + 1] ? x(v[i + 1].t) : w) - x1 - 4, x2 - x1 - 3); return <button key={y.id} className={`rt-barra ${b.esterno ? 'esterna' : ''} ${stretta ? 'stretta' : ''}`} style={{ left: x1, width: stretta ? posto : x2 - x1 - 3, '--l': `${Math.max(8, x2 - x1 - 3)}px` }} title={`${y.nome}${y.sotto ? `, ${y.sotto}` : ''}, dal ${giornoBreve(y.t)}`} onClick={() => onBarra(b, y)}><span>{y.nome}</span></button>; })}
                        </div>
                        <div className="rt-lett"><span>{ultimo ? ultimo.sotto || 'in uso' : 'nessuno a questa data'}</span></div>
                    </section>
                );
            })}
            {w > 0 && vicine.length > 0 && (
                <section className="rt-r barre note">
                    <div className="rt-nome fermo"><b>Note del paziente</b></div>
                    <div className="rt-plot">
                        {gruppi.map((l) => <button key={l[0].t} className="rt-segnonota" aria-pressed={notaSu === l[0].t} style={{ left: (x(l[0].t) + x(l[l.length - 1].t)) / 2 }} aria-label={`${l.length === 1 ? 'Una nota' : `${l.length} note`} dal ${giornoBreve(l[0].t)}`} title={l.length > 1 ? `${l.length} note` : 'Una nota'} onClick={() => setNotaSu(notaSu === l[0].t ? null : l[0].t)}>{l.length > 1 ? l.length : ''}</button>)}
                    </div>
                    <div className="rt-lett"><span>{vicine.length === 1 ? 'una nota' : `${vicine.length} note`}</span></div>
                    {notaSu && <div className="rt-sotto testo">{(gruppi.find((l) => l[0].t === notaSu) || []).map((n) => <blockquote key={n.id}>{n.testo}<cite>{giornoBreve(n.t)}{n.dove ? `, ${n.dove.toLowerCase()}` : ''}, scritto dal paziente</cite></blockquote>)}</div>}
                </section>
            )}
        </div>
    );
};
