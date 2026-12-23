import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCompact } from '../../../hooks/useCompact';
import { UrbiosLogo } from '../../../brand/UrbiosLogo';
import { CIRC_SITES, PLI_SITES } from '../../../views/analisi/sections/measureSites';
import { getComposition } from '../../../views/analisi/logic/composition';

// "Mostra al paziente": schermo intero da guardare insieme. Numeri grandi, parole semplici, nessun giudizio
// (un valore che sale o scende può essere un bene o un male: lo spiega il professionista).
const num = (v) => parseFloat(String(v ?? '').replace(',', '.')) || 0;
// tutte le misure prese: compaiono solo quelle con almeno un valore
const METRICS = [
    ['peso', 'Peso', 'kg', (c) => num(c.visitData.peso)],
    ['bmi', 'BMI', '', (c) => { const h = num(c.visitData.altezza) / 100; return h ? num(c.visitData.peso) / (h * h) : 0; }],
    ['grassop', 'Massa grassa %', '%', (c) => c.comp.fm],
    ['grasso', 'Massa grassa', 'kg', (c) => c.comp.fmKg],
    ['magra', 'Massa magra', 'kg', (c) => c.comp.ffmKg],
    ...[...CIRC_SITES, ...PLI_SITES].map((m) => [m.id, m.id.startsWith('pl_') ? `Plica ${m.label.toLowerCase()}` : m.label.replace(' (min)', '').replace(' (max)', '').replace(' (dx)', ''), m.unit, (c) => num(c.visitData[m.key] ?? c.visitData[m.key.replace(/_dx$/, '')])]),
];
// Normalizzazione per "Tutte insieme": ogni variazione è divisa per la soglia sotto la quale può essere solo errore di misura.
// Valori indicativi, da correggere secondo il proprio metodo. Le pliche valgono tutte 1 mm, le altre circonferenze 1 cm.
const NOISE = { peso: 0.5, bmi: 0.2, grassop: 1, grasso: 0.7, magra: 0.7, collo: 0.5, braccio: 0.5, polpaccio: 0.5 };
const noiseOf = (id) => NOISE[id] || 1;
const fmt = (n) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 });
const day = (d, long) => new Date(d).toLocaleDateString('it-IT', { day: 'numeric', month: long ? 'long' : 'short', year: 'numeric' });
const diff = (now, then, unit) => {
    const d = Math.round((now - then) * 10) / 10;
    return d === 0 ? 'invariato' : `${fmt(Math.abs(d))}${unit ? ` ${unit}` : ' punti'} in ${d < 0 ? 'meno' : 'più'}`;
};

// tutte le misure sullo stesso grafico: unità diverse, quindi si confronta la variazione % dalla partenza
// i grafici sono disegnati alla misura vera del riquadro: riempiono lo spazio e le scritte restano della loro grandezza
const useSize = () => {
    const box = useRef(null);
    const [size, setSize] = useState([1000, 600]);
    // misura subito, prima di dipingere: altrimenti a ogni cambio si vede un fotogramma alla grandezza sbagliata
    useLayoutEffect(() => {
        const el = box.current;
        if (el.offsetWidth) setSize([el.offsetWidth, el.offsetHeight]);
        const watch = new ResizeObserver(([e]) => e.contentRect.width && setSize([e.contentRect.width, e.contentRect.height]));
        watch.observe(box.current);
        return () => watch.disconnect();
    }, []);
    return [box, ...size];
};
const dateLabels = (first, last, x1, x2, y) => (
    <>
        <text className="date" x={x1} y={y}>{day(first)}</text>
        {last !== first && <text className="date end" x={x2} y={y}>{day(last)}</text>}
    </>
);

// un grafico solo, una corsia per misura: le linee non si toccano mai e le date sono in comune.
// Ogni corsia ha la sua scala: si confronta la forma dell'andamento, i numeri a destra dicono quanto.
const AllChart = ({ series, pick, onPick }) => {
    const [box, W, H] = useSize();
    const phone = useCompact(639);
    const LEFT = phone ? 118 : 240;
    const RIGHT = W - (phone ? 66 : 140);
    const dates = [...new Set(series.flatMap((m) => m.points.map((p) => p.date)))].sort((a, b) => new Date(a) - new Date(b));
    const lane = (H - 36) / series.length;
    const x = (d) => (dates.length === 1 ? LEFT : LEFT + (dates.indexOf(d) * (RIGHT - LEFT)) / (dates.length - 1));
    const real = (m) => {
        const d = Math.round((m.points.at(-1).v - m.points[0].v) * 10) / 10;
        return `${d > 0 ? '+' : d < 0 ? '−' : ''}${fmt(Math.abs(d))}${m.unit ? ` ${m.unit}` : ''}`;
    };
    return (
        <div className="plot" ref={box}>
            <svg className="all" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Variazione di tutte le misure">
                {series.map((m, i) => {
                    // sotto 3 errori di misura la linea resta schiacciata, così il rumore non sembra un andamento
                    const vs = m.points.map((p) => (p.v - m.points[0].v) / noiseOf(m.id));
                    const min = Math.min(...vs);
                    const max = Math.max(...vs);
                    const mid = i * lane + lane / 2;
                    const y = (v) => mid - ((v - (min + max) / 2) / Math.max(max - min, 3)) * lane * 0.6;
                    return (
                        <g key={m.id} className={`lane ${m.id === pick ? 'sel' : ''}`} onClick={() => onPick(m.id)}>
                            <rect x="-12" y={i * lane} width={W + 24} height={lane} />
                            <text x="0" y={mid + (phone ? 4 : 6)}>{phone && m.label.length > 15 ? `${m.label.slice(0, 14)}…` : m.label}</text>
                            <polyline points={m.points.map((p, k) => `${x(p.date)},${y(vs[k])}`).join(' ')} />
                            <circle cx={x(m.points.at(-1).date)} cy={y(vs.at(-1))} r="4" />
                            <text x={W} y={mid + (phone ? 4 : 6)} className="val end">{real(m)}</text>
                        </g>
                    );
                })}
                {dateLabels(dates[0], dates.at(-1), LEFT, RIGHT, H - 8)}
            </svg>
        </div>
    );
};

const Chart = ({ points, unit }) => {
    const [box, W, H] = useSize();
    const phone = useCompact(639);
    const values = points.map((p) => p.v);
    const min = Math.min(...values);
    const range = Math.max(...values) - min;
    // ai due lati c'è una colonna per i numeri grandi: la linea non ci passa mai sopra
    // sul telefono quelle colonne non ci stanno: i due numeri vanno sopra i loro punti
    const side = phone ? 14 : 210;
    const x = (i) => (points.length === 1 ? W / 2 : side + (i * (W - 2 * side)) / (points.length - 1));
    const y = (v) => (range ? (phone ? 44 : 40) + (1 - (v - min) / range) * (H - (phone ? 128 : 160)) : H / 2);
    const first = points[0];
    const last = points.at(-1);
    // sul telefono il numero sta dalla parte opposta della linea, sopra o sotto il suo punto
    const firstDy = points[1] && points[1].v > first.v ? 30 : -18;
    const lastDy = points.length > 1 && points.at(-2).v > last.v ? 30 : -18;
    return (
        <div className="plot" ref={box}>
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={points.map((p) => `${day(p.date)}: ${fmt(p.v)} ${unit}`).join('; ')}>
                <polyline points={points.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')} />
                {/* i valori intermedi stanno tutti in riga sotto il grafico: la linea non può tagliarli. Con tante visite se ne salta qualcuno */}
                {points.map((p, i) => {
                    if (i === 0 || i === points.length - 1 || i % Math.ceil(points.length / (phone ? 6 : 14))) return null;
                    return (
                        <g key={i}>
                            <line x1={x(i)} x2={x(i)} y1={y(p.v)} y2={H - 74} className="guide" />
                            <circle cx={x(i)} cy={y(p.v)} r="5" />
                            {/* sul telefono, accanto ai due estremi il numero finirebbe sopra quello grande */}
                            {!(phone && Math.min(x(i) - x(0), x(points.length - 1) - x(i)) < 80) && <text x={x(i)} y={H - 46} className="mid">{fmt(p.v)}</text>}
                        </g>
                    );
                })}
                {points.length > 1 && <circle cx={x(0)} cy={y(first.v)} r="8" />}
                <circle cx={x(points.length - 1)} cy={y(last.v)} r="8" className="last" />
                {points.length > 1 && <text x={x(0) + (phone ? -8 : -24)} y={y(first.v) + (phone ? firstDy : 30)} className={phone ? 'value' : 'value end'}>{fmt(first.v)}</text>}
                <text x={x(points.length - 1) + (phone ? (points.length > 1 ? 8 : -20) : 24)} y={y(last.v) + (phone ? lastDy : points.length > 1 ? 30 : -26)} className={phone && points.length > 1 ? 'value end' : 'value'}>{fmt(last.v)}</text>
                {dateLabels(first.date, last.date, x(0), x(points.length - 1), H - 8)}
            </svg>
        </div>
    );
};

export const PatientShow = ({ patient, visits, visitCtx, onClose }) => {
    const [sel, setSel] = useState('');
    const [all, setAll] = useState(false); // tutte le misure in un grafico
    const [intro, setIntro] = useState(true); // il tempo di girare lo schermo; clic o un tasto per saltare
    useEffect(() => {
        const t = setTimeout(() => setIntro(false), 2800);
        return () => clearTimeout(t);
    }, []);

    const rows = [...visits]
        .sort((a, b) => new Date(a.data) - new Date(b.data))
        .map((v) => {
            const c = visitCtx(v);
            return { ...c, date: v.data, comp: getComposition(c.visitData, v.dettagli?.report, c.sesso, c.eta) };
        });
    const metrics = METRICS.map(([id, label, unit, read]) => ({ id, label, unit, points: rows.map((r) => ({ date: r.date, v: read(r) })).filter((p) => p.v > 0) })).filter((m) => m.points.length);
    const metric = metrics.find((m) => m.id === sel) || metrics[0];
    const now = (m) => m.points.at(-1);
    const change = (m) => (m.points.length > 1 ? diff(now(m).v, m.points[0].v, m.unit) : 'prima misura');
    // una riga più marcata dove si passa da composizione a circonferenze e a pliche
    const starts = [CIRC_SITES, PLI_SITES].map((sites) => metrics.find((m) => sites.some((x) => x.id === m.id))?.id);

    // frecce per passare da una misura all'altra, Esc per chiudere
    useEffect(() => {
        const key = (e) => {
            if (e.key === 'Escape') return onClose();
            if (intro) return setIntro(false);
            const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
            if (!step || !metrics.length) return;
            e.preventDefault();
            setSel(metrics[(metrics.indexOf(metric) + step + metrics.length) % metrics.length].id);
        };
        window.addEventListener('keydown', key);
        return () => window.removeEventListener('keydown', key);
    });

    return createPortal(
        <div className="nv-show" role="dialog" aria-modal="true" aria-label={`Progressi di ${patient.nome}`}>
            {intro && (
                <button type="button" className="intro" autoFocus onClick={() => setIntro(false)}>
                    <UrbiosLogo size="min(42vh, 60vw)" />
                    <span>Gira lo schermo verso il paziente</span>
                </button>
            )}
            <header>
                <span className="brand"><UrbiosLogo size={34} />URBIOS</span>
                <h2>{patient.nome} {patient.cognome}</h2>
                {metric && (
                    <div className="seg-apple" role="group" aria-label="Vista">
                        {[[false, 'Una alla volta'], [true, 'Confronta']].map(([v, l]) => (
                            <button key={l} type="button" className={all === v ? 'sel' : ''} aria-pressed={all === v} onClick={() => setAll(v)}>{l}</button>
                        ))}
                    </div>
                )}
                <button type="button" className="close" onClick={onClose} aria-label="Chiudi" title="Chiudi"><i className="ph ph-x" aria-hidden="true"></i></button>
            </header>
            {!metric ? (
                <main><h3>Ancora nessuna misura da mostrare.</h3></main>
            ) : all ? (
                <main className="all">
                    <h3>{metric.label}: {change(metric)}</h3>
                    <AllChart series={metrics} pick={metric.id} onPick={setSel} />
                </main>
            ) : (
                <>
                    <nav>
                        {metrics.map((m) => (
                            <button key={m.id} type="button" className={`${m.id === metric.id ? 'on' : ''} ${starts.includes(m.id) ? 'start' : ''}`} aria-pressed={m.id === metric.id} onClick={() => setSel(m.id)}>
                                <span>{m.label}</span>
                                <b>{fmt(now(m).v)}</b>
                                <small>{m.unit}</small>
                            </button>
                        ))}
                    </nav>
                    <main>
                        <h3>{metric.label}: {change(metric)}</h3>
                        <Chart points={metric.points} unit={metric.unit} />
                    </main>
                </>
            )}
        </div>,
        document.body
    );
};
