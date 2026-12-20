import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
const GROUPS = [
    ['', 'Tutte', () => true],
    ['comp', 'Peso e composizione', (id) => ['peso', 'bmi', 'grassop', 'grasso', 'magra'].includes(id)],
    ['circ', 'Circonferenze', (id) => CIRC_SITES.some((s) => s.id === id)],
    ['pli', 'Pliche', (id) => id.startsWith('pl_')],
];
const fmt = (n) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 });
const day = (d, long) => new Date(d).toLocaleDateString('it-IT', { day: 'numeric', month: long ? 'long' : 'short', year: 'numeric' });
const diff = (now, then, unit) => {
    const d = Math.round((now - then) * 10) / 10;
    return d === 0 ? 'invariato' : `${fmt(Math.abs(d))}${unit ? ` ${unit}` : ' punti'} in ${d < 0 ? 'meno' : 'più'}`;
};

// tutte le misure sullo stesso grafico: unità diverse, quindi si confronta la variazione % dalla partenza
// un grafico solo, una corsia per misura: le linee non si toccano mai e le date sono in comune.
// Ogni corsia ha la sua scala: si confronta la forma dell'andamento, i numeri a destra dicono quanto.
const AllChart = ({ series, pick, onPick }) => {
    // disegnato alla misura vera del riquadro: niente margini casuali né scritte scalate
    const box = useRef(null);
    const [[W, H], setSize] = useState([1000, 560]);
    useEffect(() => {
        const watch = new ResizeObserver(([e]) => e.contentRect.width && setSize([e.contentRect.width, e.contentRect.height]));
        watch.observe(box.current);
        return () => watch.disconnect();
    }, []);
    const LEFT = 210;
    const RIGHT = W - 130;
    const dates = [...new Set(series.flatMap((m) => m.points.map((p) => p.date)))].sort((a, b) => new Date(a) - new Date(b));
    const lines = series.map((m) => ({ ...m, rel: m.points.map((p) => ({ date: p.date, v: (p.v - m.points[0].v) / noiseOf(m.id) })) }));
    const lane = Math.min(90, (H - 30) / lines.length);
    const x = (d) => (dates.length === 1 ? LEFT : LEFT + (dates.indexOf(d) * (RIGHT - LEFT)) / (dates.length - 1));
    const real = (l) => {
        const d = Math.round((l.points.at(-1).v - l.points[0].v) * 10) / 10;
        return `${d > 0 ? '+' : ''}${fmt(d)}${l.unit ? ` ${l.unit}` : ''}`;
    };
    const every = Math.ceil(dates.length / 6);
    return (
        <div className="plot" ref={box}>
        <svg className="all" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Variazione di tutte le misure">
            {lines.map((l, i) => {
                const mid = i * lane + lane / 2;
                // ogni linea riempie la sua corsia; sotto 3 errori di misura resta schiacciata, così il rumore non sembra un andamento
                const vs = l.rel.map((p) => p.v);
                const min = Math.min(...vs);
                const max = Math.max(...vs);
                const y = (v) => mid - ((v - (min + max) / 2) / Math.max(max - min, 3)) * lane * 0.74;
                return (
                    <g key={l.id} className={`lane ${l.id === pick ? 'sel' : ''}`} onClick={() => onPick(l.id)}>
                        <rect x="0" y={i * lane} width={W} height={lane} />
                        <line x1={LEFT} x2={RIGHT} y1={mid} y2={mid} />
                        <text x="12" y={mid + 5}>{l.label}</text>
                        <polyline points={l.rel.map((p) => `${x(p.date)},${y(p.v)}`).join(' ')} />
                        {l.rel.map((p) => <circle key={p.date} cx={x(p.date)} cy={y(p.v)} r="3" />)}
                        <text x={W - 12} y={mid + 5} className="val">{real(l)}</text>
                    </g>
                );
            })}
            {dates.map((d, i) => i % every === 0 && <text key={d} className="date" x={x(d)} y={H - 8} style={{ textAnchor: i === 0 ? 'start' : i === dates.length - 1 ? 'end' : 'middle' }}>{day(d)}</text>)}
        </svg>
        </div>
    );
};

const Chart = ({ points, unit }) => {
    const W = 800;
    const H = 380;
    const values = points.map((p) => p.v);
    const pad = (Math.max(...values) - Math.min(...values)) * 0.25 || 2;
    const min = Math.min(...values) - pad;
    const max = Math.max(...values) + pad;
    const x = (i) => (points.length === 1 ? W / 2 : 60 + (i * (W - 120)) / (points.length - 1));
    const y = (v) => 40 + ((max - v) / (max - min)) * (H - 100);
    // con tante visite si scrive solo la prima, l'ultima e qualcuna in mezzo
    const every = Math.ceil(points.length / 7);
    const labelled = (i) => i === points.length - 1 || (i % every === 0 && points.length - 1 - i >= every);
    return (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={points.map((p) => `${day(p.date)}: ${fmt(p.v)} ${unit}`).join('; ')}>
            <line x1="20" x2={W - 20} y1={H - 50} y2={H - 50} className="axis" />
            <polyline points={points.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')} />
            {points.map((p, i) => (
                <g key={i}>
                    <circle cx={x(i)} cy={y(p.v)} r={i === points.length - 1 ? 9 : 6} className={i === points.length - 1 ? 'last' : ''} />
                    {labelled(i) && (
                        <>
                            <text x={x(i)} y={y(p.v) - 18} className="value">{fmt(p.v)}</text>
                            <text x={x(i)} y={H - 24}>{day(p.date)}</text>
                        </>
                    )}
                </g>
            ))}
        </svg>
    );
};

export const PatientShow = ({ patient, visits, visitCtx, onClose }) => {
    const [sel, setSel] = useState('');
    const [all, setAll] = useState(false); // tutte le misure in una schermata
    const [group, setGroup] = useState('');
    const [since, setSince] = useState('first'); // confronto con la prima visita o con la precedente

    const rows = [...visits]
        .sort((a, b) => new Date(a.data) - new Date(b.data))
        .map((v) => {
            const c = visitCtx(v);
            return { ...c, date: v.data, comp: getComposition(c.visitData, v.dettagli?.report, c.sesso, c.eta) };
        });
    const metrics = METRICS.map(([id, label, unit, read]) => ({ id, label, unit, points: rows.map((r) => ({ date: r.date, v: read(r) })).filter((p) => p.v > 0) })).filter((m) => m.points.length);
    const metric = metrics.find((m) => m.id === sel) || metrics[0];
    // la misura scelta con le frecce resta visibile anche quando l'elenco è lungo
    useEffect(() => {
        document.querySelector('.nv-show nav button.on')?.scrollIntoView({ block: 'nearest' });
    }, [sel]);
    // frecce per passare da una misura all'altra, Esc per chiudere
    useEffect(() => {
        const key = (e) => {
            if (e.key === 'Escape') return onClose();
            const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
            if (!step || !metrics.length) return;
            e.preventDefault();
            setSel(metrics[(metrics.indexOf(metric) + step + metrics.length) % metrics.length].id);
        };
        window.addEventListener('keydown', key);
        return () => window.removeEventListener('keydown', key);
    });
    const base = (m) => m.points[since === 'first' ? 0 : Math.max(0, m.points.length - 2)];
    const now = (m) => m.points[m.points.length - 1];
    const change = (m) => (m.points.length > 1 ? diff(now(m).v, base(m).v, m.unit) : 'prima misura');

    return createPortal(
        <div className="nv-show" role="dialog" aria-modal="true" aria-label={`Progressi di ${patient.nome}`}>
            <header>
                <h2>{patient.nome}, ecco come sta andando</h2>
                {rows.length > 1 && (
                    <div role="group" aria-label="Confronto">
                        <button type="button" className={since === 'first' ? 'on' : ''} aria-pressed={since === 'first'} onClick={() => setSince('first')}>Dall’inizio</button>
                        <button type="button" className={since === 'last' ? 'on' : ''} aria-pressed={since === 'last'} onClick={() => setSince('last')}>Dall’ultima visita</button>
                    </div>
                )}
                <button type="button" className={all ? 'on' : ''} aria-pressed={all} onClick={() => setAll(!all)}>Tutte insieme</button>
                <button type="button" className="close" onClick={onClose}>Chiudi</button>
            </header>
            {metric && all ? (
                <main className="all">
                    <div className="head">
                    <p>
                        <b>{metric.label}: {change(metric)}</b>
                        <span>Ogni riga è una misura: la linea sale se è aumentata e scende se è diminuita. A destra c’è di quanto.</span>
                    </p>
                        <div className="groups" role="group" aria-label="Quali misure">
                        {GROUPS.filter(([, , has]) => metrics.some((m) => has(m.id))).map(([id, label]) => (
                            <button key={id} type="button" className={group === id ? 'on' : ''} aria-pressed={group === id} onClick={() => setGroup(id)}>{label}</button>
                        ))}
                    </div>
                    </div>
                    <AllChart
                        series={metrics.filter((m) => GROUPS.find(([id]) => id === group)[2](m.id)).map((m) => (since === 'first' ? m : { ...m, points: m.points.slice(-2) }))}
                        pick={metric.id} onPick={setSel}
                    />
                </main>
            ) : metric ? (
                <>
                    <nav>
                        {metrics.map((m) => (
                            <button key={m.id} type="button" className={m.id === metric.id ? 'on' : ''} aria-pressed={m.id === metric.id} onClick={() => setSel(m.id)}>
                                <span>{m.label}</span>
                                <b>{fmt(now(m).v)} <small>{m.unit}</small></b>
                                <em>{change(m)}</em>
                            </button>
                        ))}
                    </nav>
                    <main>
                        <p>
                            <b>{metric.label}: {change(metric)}</b>
                            {metric.points.length > 1 && <span>Dal {day(base(metric).date, true)} ({fmt(base(metric).v)} {metric.unit}) al {day(now(metric).date, true)} ({fmt(now(metric).v)} {metric.unit})</span>}
                        </p>
                        <Chart points={metric.points} unit={metric.unit} />
                    </main>
                </>
            ) : (
                <main><p><b>Ancora nessuna misura da mostrare.</b></p></main>
            )}
        </div>,
        document.body
    );
};
