import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import ReactDOM from 'react-dom';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { measureLabel } from '../patient/measureLabels';

// Registrazione componenti Chart.js (Obbligatorio in React moderno)
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const RISULTATI = { fm_percent: ['Massa grassa', '%'], fm_kg: ['Grasso', 'kg'], ffm_kg: ['Massa magra', 'kg'] };
const nomeMisura = (k) => (k === 'peso' ? 'Peso' : RISULTATI[k]?.[0] || measureLabel(k));
const unitaMisura = (k) => RISULTATI[k]?.[1] ?? (k === 'peso' ? 'kg' : k === 'altezza' || /^(cm|circ|dm|len)_/.test(k) ? 'cm' : /^pl_/.test(k) ? 'mm' : '');
// inchiostro, accento e pochi toni dei token: il colore segue l'ordine di scelta
const COLORI = ['#17181C', '#4F46C8', '#8A8781', '#3E9A5E', '#B7791F', '#C2453C'];
const it = (n) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 });
const GRUPPI = [
    ['Generali', (k) => k === 'peso' || k === 'altezza'],
    ['Composizione', (k) => k in RISULTATI],
    ['Circonferenze', (k) => /^(cm|circ|len)_/.test(k)],
    ['Diametri', (k) => /^dm_/.test(k)],
    ['Pliche', (k) => /^pl_/.test(k)],
];
const perGruppo = (chiavi) => {
    const resto = new Set(chiavi);
    const out = GRUPPI.map(([nome, di]) => [nome, chiavi.filter((k) => di(k) && resto.delete(k))]);
    return [...out, ['Altro', [...resto]]].filter(([, v]) => v.length);
};
const numerico = (v) => typeof v !== 'object' && v !== '' && !isNaN(parseFloat(v));

export const SmartPlotModal = ({ patient, onClose }) => {
    const allMetrics = useMemo(() => {
        const keys = new Set(['peso']);
        (patient.visite || []).forEach((visit) => {
            const d = visit.dettagli || {};
            Object.entries(d).forEach(([k, v]) => { if (numerico(v)) keys.add(k); });
            Object.entries(d.risultati_metodo_A || {}).forEach(([k, v]) => { if (numerico(v)) keys.add(k); });
        });
        return Array.from(keys);
    }, [patient]);

    const [activeMetrics, setActiveMetrics] = useState(['peso']);

    const [scelta, setScelta] = useState(false);


    // girando il telefono Chart.js tiene la vecchia altezza: lo si ridisegna sulla misura del riquadro
    const grafico = useRef(null);
    const osserva = useRef(null);
    const tela = useCallback((el) => {
        osserva.current?.disconnect();
        if (!el || !window.ResizeObserver) return;
        osserva.current = new ResizeObserver(() => grafico.current?.resize(el.clientWidth, el.clientHeight));
        osserva.current.observe(el);
    }, []);

    const toggleMetric = (id) => {
        setActiveMetrics((prev) => (prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]));
    };

    const getDeepValue = (visit, id) => {
        const v = parseFloat(id === 'peso' ? visit.peso : (visit.dettagli?.[id] ?? visit.dettagli?.risultati_metodo_A?.[id]));
        return isNaN(v) ? null : v;
    };

    // Preparazione Dati
    const sortedVisits = [...(patient.visite || [])].sort((a, b) => new Date(a.data) - new Date(b.data));

    const serie = activeMetrics.filter((id) => allMetrics.includes(id)).map((id, i) => {
        const valori = sortedVisits.map((v) => getDeepValue(v, id));
        const pieni = valori.filter((v) => v !== null);
        return { id, nome: nomeMisura(id), unita: unitaMisura(id), colore: COLORI[i % COLORI.length], valori, ultimo: pieni.at(-1), delta: pieni.length > 1 ? pieni.at(-1) - pieni[0] : null };
    });

    const chartData = {
        labels: sortedVisits.map((v) => new Date(v.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: '2-digit' })),
        datasets: serie.map((m) => ({
            label: m.unita ? `${m.nome} (${m.unita})` : m.nome,
            data: m.valori,
            borderColor: m.colore,
            backgroundColor: m.colore,
            borderWidth: 2.5,
            tension: 0, // linee dritte: la curva morbida inventava andamenti tra una visita e l'altra
            spanGaps: true,
            pointRadius: 4,
            pointHoverRadius: 6,
            pointBackgroundColor: '#fff',
            pointBorderWidth: 2,
        })),
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        layout: { padding: { top: 6, right: 6 } },
        plugins: {
            legend: { display: false }, // la legenda è il riepilogo sopra il grafico
            tooltip: { backgroundColor: '#17181C', padding: 10, cornerRadius: 12, usePointStyle: true },
        },
        scales: {
            x: { grid: { display: false }, border: { display: false }, ticks: { color: '#8A8781', maxRotation: 50, autoSkip: sortedVisits.length > 10, autoSkipPadding: 14 } },
            y: { grace: '8%', grid: { color: 'rgba(23,24,28,.07)' }, border: { display: false }, ticks: { color: '#8A8781', maxTicksLimit: 6 } },
        },
    };

    return ReactDOM.createPortal(
        <div className="sp-root">
            <div className="sp-velo" onClick={onClose}></div>
            <div className="sp-foglio fade-enter" role="dialog" aria-label="Grafico libero">
                <header className="sp-testa">
                    <div className="min-w-0">
                        <h2>Grafico libero</h2>
                        <p>{patient.nome} {patient.cognome} · {sortedVisits.length} {sortedVisits.length === 1 ? 'visita' : 'visite'}</p>
                    </div>
                    <button onClick={onClose} className="sp-close" aria-label="Chiudi">
                        <i className="ph ph-x"></i>
                    </button>
                </header>

                <aside className="sp-lato">
                    {serie.length > 0 && (
                        <div className="sp-ultimi">
                            {serie.map((m) => (
                                <div key={m.id}>
                                    <span><i style={{ background: m.colore }}></i>{m.nome}</span>
                                    <b>{m.ultimo === undefined ? '–' : it(m.ultimo)}<small> {m.unita}</small></b>
                                    <em>{m.delta === null ? 'una sola misura' : `${m.delta > 0 ? '+' : m.delta < 0 ? '−' : ''}${it(Math.abs(m.delta))} ${m.unita} dalla prima`}</em>
                                </div>
                            ))}
                        </div>
                    )}
                    <button type="button" className="sp-scegli" onClick={() => setScelta(true)}>
                        <i className="ph ph-sliders-horizontal"></i> Scegli le misure
                    </button>
                </aside>

                <div className="sp-grafico">
                    {serie.length ? <div className="sp-tela" ref={tela}><Line ref={grafico} data={chartData} options={options} /></div> : <p>Scegli una misura per vedere l'andamento.</p>}
                </div>

                {scelta && (
                    <div className="sp-scelta" onClick={(e) => e.target === e.currentTarget && setScelta(false)}>
                        <div className="sp-pannello" role="dialog" aria-label="Scegli le misure">
                            <div className="sp-pannello-testa">
                                <h3>Misure nel grafico</h3>
                                <button type="button" onClick={() => setScelta(false)}>Fatto</button>
                            </div>
                            <div className="sp-elenco">
                                {perGruppo(allMetrics).map(([gruppo, chiavi]) => (
                                    <section key={gruppo}>
                                        <h4>{gruppo}</h4>
                                        <div>
                                            {chiavi.map((id) => (
                                                <button key={id} type="button" onClick={() => toggleMetric(id)} aria-pressed={activeMetrics.includes(id)}>
                                                    <span>{nomeMisura(id)}</span>
                                                    <i className="ph-bold ph-check"></i>
                                                </button>
                                            ))}
                                        </div>
                                    </section>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
};
