import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { SetRowCompact } from '../views/dayEditor/SetRow';
import { oneRmFor } from '../logic/analysis';
import { blankExercise, genId } from '../logic/trainingModel';
import { loadFromPct, pctFromLoad } from '../logic/science/oneRm';
import { Info, isNuovo } from '../tools/ui';

// Pannello della griglia: UN esercizio, una settimana alla volta.
// In alto il nome dell'esercizio, poi le settimane (si passa dall'una all'altra senza chiudere), sotto le sue serie.
const norm = (s) => String(s || '').trim().toLowerCase();

// Aspetto Nuovo: tutte le serie in una tabella, senza "Dettagli" da aprire.
const COLS = [['reps', 'Ripetizioni'], ['load', 'Kg'], ['pct', '% massimale'], ['rpe', 'Sforzo (RPE)'], ['rec', 'Recupero'], ['tempo', 'Tempo'], ['note', 'Nota']];
const PH = { reps: '10', load: 'kg', pct: '%', rpe: '8', rec: "90''", tempo: '3-1-1-0', note: '' };

export const CellPanel = ({ weeks, setWeeks, dayIndex, exKey, startWeekId, massimali, ops, onClose, exerciseDB = [] }) => {
    const [weekId, setWeekId] = useState(startWeekId);
    const [detail, setDetail] = useState(false);
    const [key, setKey] = useState(exKey);
    const [draft, setDraft] = useState(null); // nome mentre lo si scrive
    const week = weeks.find((w) => w.id === weekId) || weeks[0];
    const day = week.days[dayIndex];
    const ex = day && day.exercises.find((e) => norm(e.name) === key);
    const anyDay = weeks.map((w) => w.days[dayIndex]).find(Boolean);
    const name = (weeks.map((w) => w.days[dayIndex] && w.days[dayIndex].exercises.find((e) => norm(e.name) === key)).find(Boolean) || {}).name || '';
    const oneRm = oneRmFor(massimali, name);
    const cardio = false;

    const addHere = () =>
        setWeeks((prev) => prev.map((w) => (w.id === week.id ? { ...w, days: w.days.map((d, i) => (i === dayIndex ? { ...d, exercises: [...d.exercises, { ...blankExercise(), id: genId(), name }] } : d)) } : w)));

    const rename = () => {
        const next = (draft || '').trim();
        setDraft(null);
        if (!next || next === name) return;
        const taken = weeks.some((w) => w.days[dayIndex]?.exercises.some((e) => norm(e.name) === norm(next) && norm(e.name) !== key));
        if (taken) return;
        setWeeks((prev) => prev.map((w) => ({ ...w, days: w.days.map((d, i) => (i === dayIndex ? { ...d, exercises: d.exercises.map((e) => (norm(e.name) === key ? { ...e, name: next } : e)) } : d)) })));
        setKey(norm(next));
    };

    if (isNuovo()) {
        const derived = (s, field) => {
            const n = (v) => parseFloat(String(v).replace(',', '.'));
            if (oneRm && field === 'load' && s.pct && !s.load) return String(loadFromPct(oneRm, n(s.pct), 0.5));
            if (oneRm && field === 'pct' && s.load && !s.pct) return String(Math.round(pctFromLoad(oneRm, n(s.load))));
            return PH[field];
        };
        return createPortal(
            <div className="t-modal-overlay" style={{ display: 'flex', zIndex: 25000 }} onClick={onClose}>
                <div className="t-modal-card nv-pr nv-ex" onClick={(e) => e.stopPropagation()}>
                    <header className="nv-an-head">
                        <div>
                            <input
                                className="nv-ex-name"
                                list="nv-ex-list"
                                aria-label="Nome dell’esercizio"
                                value={draft ?? name}
                                onChange={(e) => setDraft(e.target.value)}
                                onBlur={rename}
                                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                            />
                            <datalist id="nv-ex-list">{exerciseDB.map((e) => <option key={e.name} value={e.name} />)}</datalist>
                            <p>{(anyDay && anyDay.title) || 'Seduta'}{oneRm ? `, massimale ${String(oneRm).replace('.', ',')} kg` : ''}. Il nome vale per tutte le settimane.</p>
                        </div>
                        <button type="button" className="t-icon-btn" onClick={onClose} aria-label="Chiudi">
                            <i className="ph-bold ph-x"></i>
                        </button>
                    </header>
                    <div className="nv-an-weeks" role="tablist" aria-label="Settimana">
                        {weeks.map((w, i) => (
                            <button key={w.id} type="button" role="tab" aria-selected={w.id === week.id} className={w.id === week.id ? 'on' : ''} onClick={() => setWeekId(w.id)}>
                                Settimana {i + 1}{w.kind === 'deload' ? ' (scarico)' : ''}
                            </button>
                        ))}
                    </div>
                    <div className="nv-tool-body">
                        {ex ? (
                            <table className="nv-an-table nv-ex-table">
                                <thead>
                                    <tr>
                                        <th>Serie <Info label="Tipi di serie" text="Lavoro: conta nell’analisi. Riscaldamento: non conta. Drop: si toglie peso e si continua senza recupero." /></th>
                                        {COLS.map(([f, l]) => <th key={f} className={f}>{l}</th>)}
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {ex.sets.map((s, i) => (
                                        <tr key={s.id}>
                                            <td>
                                                <select value={s.tipo || ''} aria-label={`Tipo della serie ${i + 1}`} onChange={(e) => ops.updateSetFieldValue(week.id, day.id, ex.id, s.id, 'tipo', e.target.value)}>
                                                    <option value="">{i + 1}. Lavoro</option>
                                                    <option value="riscaldamento">{i + 1}. Riscaldamento</option>
                                                    <option value="drop">{i + 1}. Drop</option>
                                                </select>
                                            </td>
                                            {COLS.map(([f, l]) => (
                                                <td key={f}>
                                                    <input value={s[f] ?? ''} placeholder={derived(s, f)} aria-label={`${l}, serie ${i + 1}`} onChange={(e) => ops.updateSetFieldValue(week.id, day.id, ex.id, s.id, f, e.target.value)} />
                                                </td>
                                            ))}
                                            <td>
                                                <button type="button" className="nv-ex-del" onClick={() => ops.removeSet(week.id, day.id, ex.id, s.id)} aria-label={`Elimina la serie ${i + 1}`}>
                                                    <i className="ph ph-trash"></i>
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p className="nv-tool-note">Questo esercizio non c’è in questa settimana.</p>
                        )}
                    </div>
                    <footer className="nv-pr-foot">
                        <span>
                            {ex ? (
                                <button type="button" onClick={() => ops.addSet(week.id, day.id, ex.id)}>
                                    <i className="ph ph-plus"></i> Serie
                                </button>
                            ) : day ? (
                                <button type="button" onClick={addHere}>
                                    <i className="ph ph-plus"></i> Aggiungilo in questa settimana
                                </button>
                            ) : null}
                        </span>
                        <button type="button" className="dark" onClick={onClose}>Fatto</button>
                    </footer>
                </div>
            </div>,
            document.body
        );
    }

    return createPortal(
        <div className="sheet-back" onClick={onClose}>
            <div className="sheet t-cellsheet" onClick={(e) => e.stopPropagation()}>
                <div className="t-cell-head">
                    <div className="min-w-0">
                        <p>{name || 'Esercizio'}</p>
                        <span>{(anyDay && anyDay.title) || 'Seduta'}</span>
                    </div>
                    <button className="dg-ghost" onClick={onClose} aria-label="Chiudi">
                        <i className="ph-bold ph-x"></i>
                    </button>
                </div>

                <div className="t-cell-weeks no-scrollbar" role="tablist" aria-label="Settimana">
                    {weeks.map((w, i) => (
                        <button key={w.id} role="tab" aria-selected={w.id === week.id} className={`dg-chip row ${w.id === week.id ? 'on' : ''}`} onClick={() => setWeekId(w.id)}>
                            {`Sett. ${i + 1}`}
                            {w.kind === 'deload' && <em className="dg-badge">scarico</em>}
                        </button>
                    ))}
                </div>

                <div className="t-root dg-page t-cell-body">
                    {ex ? (
                        <>
                            <div className="t-setc-list">
                                <div className="t-setc-row t-setc-head" aria-hidden="true">
                                    <span>#</span>
                                    <span>Reps</span>
                                    <span>Kg</span>
                                    <span>RPE</span>
                                    <span></span>
                                </div>
                                {ex.sets.map((s, i) => (
                                    <SetRowCompact
                                        key={s.id}
                                        set={s}
                                        index={ex.sets.filter((x, k) => k < i && x.tipo !== 'riscaldamento').length}
                                        cardio={cardio}
                                        oneRm={oneRm}
                                        detail={detail}
                                        onChange={(field, value) => ops.updateSetFieldValue(week.id, day.id, ex.id, s.id, field, value)}
                                        onRemove={() => ops.removeSet(week.id, day.id, ex.id, s.id)}
                                    />
                                ))}
                            </div>
                            <p className="t-hint">Tocca il numero della serie per cambiarne il tipo: lavoro, <b>R</b> riscaldamento, <b>D</b> drop set.</p>
                            <div className="t-cell-actions">
                                <button className="dg-sm" onClick={() => ops.addSet(week.id, day.id, ex.id)}>
                                    <i className="ph ph-plus"></i> Serie
                                </button>
                                <button className="dg-sm" onClick={() => setDetail(!detail)} aria-expanded={detail}>
                                    <i className="ph ph-sliders-horizontal"></i> {detail ? 'Meno' : 'Dettagli'}
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="t-cell-empty">
                            <p>Questo esercizio non c’è in questa settimana.</p>
                            {day && (
                                <button className="dg-sm" onClick={addHere}>
                                    <i className="ph ph-plus"></i> Aggiungilo qui
                                </button>
                            )}
                        </div>
                    )}
                </div>
                <button className="vw-next t-cell-done" onClick={onClose}>Fatto</button>
            </div>
        </div>,
        document.body
    );
};
