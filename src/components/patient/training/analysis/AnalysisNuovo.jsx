import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { WeekLoadChart } from './WeekLoadChart';
import { Info, Table, n1 } from '../tools/ui';
import { weeklySetsRange } from '../logic/science/guidelines';
import { fmtDuration } from '../logic/science/parse';

// Aspetto Nuovo: l'analisi in un colpo d'occhio, una settimana alla volta. I dati completi stanno in "Tutti i dati".
const STATI = { poche: 'Poche', giuste: 'Giuste', tante: 'Tante' };

export const AnalysisNuovo = ({ A, onClose }) => {
    const [sel, setSel] = useState(A.weeks[0]?.id);
    const [all, setAll] = useState(false);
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

                <div className="nv-an-weeks" role="tablist" aria-label="Settimana">
                    {A.weeks.map((w, i) => (
                        <button key={w.id} type="button" role="tab" aria-selected={w.id === W.id} className={w.id === W.id ? 'on' : ''} onClick={() => setSel(w.id)}>
                            {w.title || `Settimana ${i + 1}`}
                        </button>
                    ))}
                </div>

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
                        <h3>
                            Fatica per settimana <Info label="Cos'è: grafico" text="Una barra per settimana. Chiara: scarico. Scura: la fatica è salita molto rispetto alle settimane prima." />
                        </h3>
                        <WeekLoadChart weeks={A.weeks} />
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

                <button type="button" className="nv-more" onClick={() => setAll(!all)} aria-expanded={all}>
                    {all ? 'Nascondi i dati completi' : 'Tutti i dati'}
                </button>
                {all && W && (
                    <>
                        <Table
                            small
                            head={['Giorno', 'Serie', 'Volume', 'Intens.', 'RPE seduta', 'Durata', 'Densità', 'Carico', 'kcal', 'Cardio']}
                            rows={W.days.map((d, i) => [
                                d.title || `Giorno ${i + 1}`,
                                d.workSets,
                                d.volumeLoad ? `${Math.round(d.volumeLoad)} kg` : '-',
                                d.avgPct !== null ? `${Math.round(d.avgPct)}%` : '-',
                                d.sessionRpe !== null ? n1(d.sessionRpe) : '-',
                                d.trains ? `${Math.round(d.minutes)} min` : '-',
                                d.density ? `${n1(d.density, 0)} kg/min` : '-',
                                Math.round(d.loadAU),
                                d.kcal !== null ? Math.round(d.kcal) : '-',
                                d.cardioMin ? `${Math.round(d.cardioMin)} min` : '-',
                            ])}
                        />
                        <Table
                            small
                            head={['Settimana', 'Volume', 'RPE medio', 'Durata', 'kcal', 'Monotonia', 'Strain', 'ACWR']}
                            rows={A.weeks.map((w, i) => [
                                w.title || `Settimana ${i + 1}`,
                                w.volumeLoad ? `${Math.round(w.volumeLoad)} kg` : '-',
                                w.avgRpe !== null ? n1(w.avgRpe) : '-',
                                fmtDuration(w.minutes * 60),
                                w.kcal !== null ? Math.round(w.kcal) : '-',
                                w.monotony !== null ? n1(w.monotony, 2) : '-',
                                w.strain !== null ? Math.round(w.strain) : '-',
                                w.acwr !== null ? n1(w.acwr, 2) : '-',
                            ])}
                        />
                    </>
                )}
            </div>
        </div>,
        document.body
    );
};
