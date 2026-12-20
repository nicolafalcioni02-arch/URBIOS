import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { WeekLoadChart } from './WeekLoadChart';
import { Info, n1 } from '../tools/ui';
import { weeklySetsRange } from '../logic/science/guidelines';
import { fmtDuration } from '../logic/science/parse';

// Aspetto Nuovo: l'analisi in un colpo d'occhio, una settimana alla volta. I dati completi stanno in "Tutti i dati".
const STATI = { poche: 'Poche', giuste: 'Giuste', tante: 'Tante' };

const has = (v) => v !== null && v !== undefined && v !== 0;
const kg = (v) => (has(v) ? `${Math.round(v)} kg` : '-');
const int = (v) => (has(v) ? Math.round(v) : '-');
const dec = (v, d) => (has(v) ? n1(v, d) : '-');

// [voce, spiegazione, valori]
const dayRows = (days) => [
    ['Serie', 'Serie di lavoro, senza il riscaldamento.', days.map((d) => int(d.workSets))],
    ['Chili spostati', 'Serie × ripetizioni × carico.', days.map((d) => kg(d.volumeLoad))],
    ['Intensità', 'Carico medio in percentuale del massimale.', days.map((d) => (d.avgPct !== null ? `${Math.round(d.avgPct)}%` : '-'))],
    ['Sforzo (RPE)', 'Quanto è dura la seduta, da 1 a 10.', days.map((d) => (d.trains ? dec(d.sessionRpe) : '-'))],
    ['Durata', 'Stima: esecuzione, recuperi e cambi attrezzo.', days.map((d) => (d.trains ? `${Math.round(d.minutes)} min` : '-'))],
    ['Chili al minuto', 'Quanto lavoro si fa nel tempo (densità).', days.map((d) => dec(d.density, 0))],
    ['Fatica', 'Sforzo della seduta per i minuti.', days.map((d) => (d.trains ? int(d.loadAU) : '-'))],
    ['kcal', 'Energia spesa, stimata da peso e intensità.', days.map((d) => (d.trains ? int(d.kcal) : '-'))],
    ['Minuti di cardio', 'Lavoro aerobico.', days.map((d) => int(d.cardioMin))],
];
const weekRows = (weeks) => [
    ['Serie', 'Serie di lavoro della settimana.', weeks.map((w) => int(w.workSets))],
    ['Chili spostati', 'Serie × ripetizioni × carico.', weeks.map((w) => kg(w.volumeLoad))],
    ['Sforzo medio (RPE)', 'Sforzo medio delle sedute, da 1 a 10.', weeks.map((w) => dec(w.avgRpe))],
    ['Durata totale', 'Tempo di tutte le sedute della settimana.', weeks.map((w) => (w.minutes ? fmtDuration(w.minutes * 60) : '-'))],
    ['Fatica', 'Somma della fatica delle sedute.', weeks.map((w) => int(w.weekLoad))],
    ['kcal', 'Energia spesa nella settimana.', weeks.map((w) => int(w.kcal))],
    ['Monotonia', 'Quanto si somigliano i giorni. Sopra 2 c’è poca alternanza tra duro e leggero.', weeks.map((w) => dec(w.monotony, 2))],
    ['Strain', 'Fatica × monotonia: quanto pesa la settimana nel complesso.', weeks.map((w) => int(w.strain))],
    ['ACWR', 'Fatica della settimana rispetto alle 4 precedenti. La zona consigliata è 0,8-1,3.', weeks.map((w) => dec(w.acwr, 2))],
];

// barre orizzontali: [etichetta, valore, testo]; "band" segna la fascia indicata
const Bars = ({ rows, band }) => {
    const max = Math.max(...rows.map((r) => r[1]), band ? band[1] : 0, 1) * 1.05;
    return (
        <ul className="nv-bars">
            {rows.map(([label, value, text]) => (
                <li key={label}>
                    <span>{label}</span>
                    <div>
                        {band && <u style={{ left: `${(band[0] / max) * 100}%`, width: `${((band[1] - band[0]) / max) * 100}%` }}></u>}
                        <i style={{ width: `${(value / max) * 100}%` }}></i>
                    </div>
                    <b>{text ?? value}</b>
                </li>
            ))}
        </ul>
    );
};

// voci in riga e sedute (o settimane) in colonna; le voci senza nessun dato non compaiono
const Pivot = ({ columns, rows }) => (
    <div className="nv-an-scroll">
        <table className="nv-an-table">
            <thead>
                <tr>
                    <th></th>
                    {columns.map((c, i) => <th key={i}>{c}</th>)}
                </tr>
            </thead>
            <tbody>
                {rows.filter(([, , values]) => values.some((v) => v !== '-')).map(([label, info, values]) => (
                    <tr key={label}>
                        <th scope="row">{label} <Info text={info} label={`Cos'è: ${label}`} /></th>
                        {values.map((v, i) => <td key={i}>{v}</td>)}
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
);

export const AnalysisNuovo = ({ A, onClose }) => {
    const [sel, setSel] = useState(A.weeks[0]?.id);
    const [all, setAll] = useState(false);
    const [view, setView] = useState('sedute');
    const W = A.weeks.find((w) => w.id === sel) || A.weeks[0];
    const range = A.goal && A.level ? weeklySetsRange(A.goal.id, A.level) : null;
    const deload = W?.kind === 'deload';
    const muscles = W ? Object.entries(W.muscles).sort((a, b) => b[1].direct - a[1].direct || b[1].weighted - a[1].weighted) : [];
    const direct = muscles.filter(([, v]) => v.direct > 0);
    const helpers = muscles.filter(([, v]) => !v.direct).map(([m]) => m);
    const stato = (v) => (!range || deload || !v.direct ? '' : v.direct < range[0] ? 'poche' : v.direct > range[1] ? 'tante' : 'giuste');
    // gli avvisi sulle serie di un muscolo sono già nella tabella: qui restano gli altri
    const notes = A.warnings.filter((w) => w.week === W?.id && !muscles.some(([m]) => w.text.startsWith(`${m}:`)));
    const trained = W ? W.days.filter((d) => d.trains) : [];
    const minutes = trained.length ? trained.reduce((a, d) => a + d.minutes, 0) / trained.length : 0;

    const numbers = W
        ? [
              ['Sedute', W.trainingDays, 'Quante sedute con esercizi ci sono nella settimana.'],
              ['Serie', W.workSets, 'Serie di lavoro di tutta la settimana, senza il riscaldamento.'],
              ['Durata media', minutes ? `${Math.round(minutes)} min` : '-', 'Media delle sedute della settimana. La durata di ognuna è nella tabella sotto.'],
              ['Fatica', Math.round(W.weekLoad), 'Sforzo della seduta (RPE) per i minuti, sommato sulla settimana. Serve a confrontare le settimane tra loro.'],
          ]
        : [];

    return ReactDOM.createPortal(
        <div className="t-modal-overlay" style={{ display: 'flex', zIndex: 25000 }} onClick={onClose}>
            <div className="t-modal-card nv-an" onClick={(e) => e.stopPropagation()}>
                <header className="nv-an-head">
                    <div>
                        <h2>Analisi della scheda</h2>
                        <p>{A.goal ? A.goal.label : 'Obiettivo non scelto'}{A.level ? `, livello ${A.level}` : ''}</p>
                    </div>
                    <button type="button" onClick={onClose} className="t-icon-btn" aria-label="Chiudi">
                        <i className="ph-bold ph-x"></i>
                    </button>
                </header>

                <div className="nv-an-weeks" role="tablist" aria-label="Settimana" hidden={all && view === 'settimane'}>
                    {A.weeks.map((w, i) => (
                        <button key={w.id} type="button" role="tab" aria-selected={w.id === W.id} className={w.id === W.id ? 'on' : ''} onClick={() => setSel(w.id)}>
                            {w.title || `Settimana ${i + 1}`}
                        </button>
                    ))}
                </div>

                <div className="nv-an-layout">
                <aside>
                    <h3>
                        Serie per muscolo <Info label="Cos'è: Serie per muscolo" text="Serie della settimana, contando a metà quelle in cui il muscolo aiuta. Il riquadro grigio è la quantità indicata per obiettivo e livello." />
                    </h3>
                    <Bars rows={muscles.map(([m, v]) => [m, v.weighted, n1(v.weighted)])} band={deload ? null : range} />
                </aside>
                <div>
                {!all && (
                <>
                <dl className="nv-an-numbers">
                    {numbers.map(([label, value, info]) => (
                        <div key={label}>
                            <dt>{label} <Info text={info} label={`Cos'è: ${label}`} /></dt>
                            <dd>{value}</dd>
                        </div>
                    ))}
                </dl>

                {W && (
                    <table className="nv-an-table nv-an-days">
                        <thead>
                            <tr>
                                <th>Seduta</th>
                                <th>Serie</th>
                                <th>Durata <Info label="Cos'è: Durata" text="Stima: esecuzione delle serie, recuperi e cambi attrezzo." /></th>
                                <th>Fatica <Info label="Cos'è: Fatica" text="Sforzo della seduta (RPE) per i minuti." /></th>
                            </tr>
                        </thead>
                        <tbody>
                            {W.days.map((d, i) => (
                                <tr key={i}>
                                    <td>{d.title || `Seduta ${i + 1}`}</td>
                                    <td>{d.trains ? d.workSets : 'Vuota'}</td>
                                    <td>{d.trains ? `${Math.round(d.minutes)} min` : '-'}</td>
                                    <td>{d.trains ? Math.round(d.loadAU) : '-'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

                <div className="nv-an-cols">
                    <section>
                        <h3>
                            Muscoli <Info label="Cos'è: Muscoli" text="Serie di tutta la settimana (tutte le sedute insieme) in cui il muscolo è il principale. Il giudizio le confronta con quelle indicate per obiettivo e livello. Nelle settimane di scarico non si giudica." />
                        </h3>
                        {direct.length ? (
                            <table className="nv-an-table">
                                <thead>
                                    <tr><th>Muscolo</th><th>Serie</th><th>Indicate</th><th>Giudizio</th></tr>
                                </thead>
                                <tbody>
                                    {direct.map(([m, v]) => (
                                        <tr key={m}>
                                            <td>{m}</td>
                                            <td>{n1(v.direct)}</td>
                                            <td>{range ? `${range[0]}-${range[1]}` : '-'}</td>
                                            <td className={stato(v)}>{STATI[stato(v)] || '-'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p className="nv-an-empty">Nessuna serie in questa settimana.</p>
                        )}
                        {helpers.length > 0 && <p className="nv-an-help">Lavorano solo di aiuto: {helpers.join(', ')}.</p>}
                    </section>
                    <section>
                        {notes.length > 0 && (
                            <>
                                <h3>Da controllare</h3>
                                <ul className="nv-an-notes">
                                    {notes.slice(0, 6).map((w, i) => (
                                        <li key={i}>{w.text}</li>
                                    ))}
                                </ul>
                            </>
                        )}
                    </section>
                </div>

                </>
                )}

                {all && W && (
                    <>
                        <div className="nv-an-weeks">
                            {[['sedute', 'Per seduta'], ['settimane', 'Per settimana']].map(([id, label]) => (
                                <button key={id} type="button" aria-pressed={view === id} className={view === id ? 'on' : ''} onClick={() => setView(id)}>
                                    {label}
                                </button>
                            ))}
                        </div>
                        <Pivot
                            columns={view === 'sedute' ? W.days.map((d, i) => d.title || `Seduta ${i + 1}`) : A.weeks.map((w, i) => w.title || `Settimana ${i + 1}`)}
                            rows={view === 'sedute' ? dayRows(W.days) : weekRows(A.weeks)}
                        />
                    </>
                )}

                <button type="button" className="nv-more" onClick={() => setAll(!all)}>
                    {all ? 'Torna al riepilogo' : 'Tutti i dati'}
                </button>
                </div>
                <aside>
                    <h3>
                        Fatica per settimana <Info label="Cos'è: Fatica per settimana" text="Una barra per settimana. Chiara: scarico. Scura: la fatica è salita molto rispetto alle settimane prima." />
                    </h3>
                    <WeekLoadChart weeks={A.weeks} />
                    <h3>Serie per settimana</h3>
                    <Bars rows={A.weeks.map((w, i) => [`S${i + 1}`, w.workSets])} />
                    <h3>Durata delle sedute</h3>
                    <Bars rows={(W?.days || []).map((d, i) => [d.title || `Seduta ${i + 1}`, d.trains ? Math.round(d.minutes) : 0, d.trains ? `${Math.round(d.minutes)} min` : '-'])} />
                </aside>
                </div>
            </div>
        </div>,
        document.body
    );
};
