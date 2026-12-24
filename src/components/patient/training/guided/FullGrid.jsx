import React from 'react';
import { ask } from '../../../ui/ask';
import { TempoHint } from '../views/dayEditor/SetRow';
import { SegnoEsercizio } from '../../shared/Segni';

// Aspetto Nuovo: la scheda tutta in una tabella. Righe = serie di ogni esercizio, colonne = per ogni settimana i valori della serie.
const FIELDS = [['reps', 'Rip.'], ['load', 'Kg'], ['pct', '%1RM'], ['rpe', 'RPE'], ['tempo', 'Tempo'], ['rec', 'Rec.']];
const norm = (s) => String(s || '').trim().toLowerCase();
let n = 0;
const newId = () => `s${Date.now()}-${n++}`;

export const FullGrid = ({ weeks, d, rows, sigs, setWeeks, onWeek, onAddWeek, onName, ssMode, sel, onPick, onOne }) => {
    const exOf = (w, k) => w.days[d] && w.days[d].exercises.find((e) => norm(e.name) === k);
    // modifica l'esercizio `k` della seduta aperta: in una settimana (weekId) o in tutte
    const patch = (k, weekId, fn) =>
        setWeeks((prev) =>
            prev.map((w) => {
                if (weekId && w.id !== weekId) return w;
                const target = exOf(w, k);
                if (!target) return w;
                return { ...w, days: w.days.map((day, i) => (i !== d ? day : { ...day, exercises: day.exercises.map((e) => (e === target ? fn(e) : e)) })) };
            })
        );
    const setValue = (k, weekId, i, field, value) => patch(k, weekId, (e) => ({ ...e, sets: e.sets.map((s, j) => (j === i ? { ...s, [field]: value } : s)) }));
    const addSet = (k) => patch(k, null, (e) => ({ ...e, sets: [...e.sets, { reps: '', load: '', pct: '', rpe: '', tempo: '', rec: '', note: '', tipo: '', ...e.sets[e.sets.length - 1], id: newId() }] }));
    const removeSet = (k) => patch(k, null, (e) => (e.sets.length > 1 ? { ...e, sets: e.sets.slice(0, -1) } : e));

    return (
        <>
        <div className="nv-full">
            {/* ogni settimana ha la sua larghezza: oltre quattro si scorre di lato, coi nomi fermi */}
            <table style={{ minWidth: 170 + weeks.length * 250 }}>
                <colgroup>
                    <col className="c-ex" />
                    <col className="c-set" />
                    {weeks.map((w) => FIELDS.map(([f]) => <col key={w.id + f} className={`c-${f}`} />))}
                </colgroup>
                <thead>
                    <tr>
                        <th rowSpan={2}>Esercizio</th>
                        <th rowSpan={2}>Serie</th>
                        {weeks.map((w, wi) => (
                            <th key={w.id} colSpan={FIELDS.length} className="wk">
                                <button type="button" onClick={() => onWeek(w.id)}>
                                    {w.title || `Settimana ${wi + 1}`}
                                    {w.kind === 'deload' ? ', scarico' : ''} <i className="ph ph-caret-down"></i>
                                </button>
                            </th>
                        ))}
                    </tr>
                    <tr>{weeks.map((w) => FIELDS.map(([f, label]) => <th key={w.id + f} className={f === 'reps' ? 'first' : ''}>{label}</th>))}</tr>
                </thead>
                {rows.map((r, k) => {
                    const count = Math.max(1, ...weeks.map((w) => exOf(w, r.k)?.sets.length || 0));
                    return (
                        <tbody key={r.k} className={sigs[k] ? (sigs[k - 1]?.[0] === sigs[k][0] ? 'ss cont' : 'ss') : ''}>
                            {Array.from({ length: count }, (_, i) => (
                                <tr key={i}>
                                    {i === 0 && (
                                        <th rowSpan={count + 1} scope="rowgroup" className={ssMode && sel.includes(r.k) ? 'on' : ''}>
                                            <button type="button" className="name" aria-pressed={ssMode ? sel.includes(r.k) : undefined} onClick={() => (ssMode ? onPick(r.k) : onName(r.k))}>
                                                {ssMode && <i className={`nv-check ${sel.includes(r.k) ? 'on' : ''}`} aria-hidden="true"></i>}
                                                {sigs[k] && <b>{sigs[k]} </b>}
                                                {r.name}
                                            </button>
                                            <SegnoEsercizio nome={r.name} serie={weeks.flatMap((w) => exOf(w, r.k)?.sets || [])} />
                                            <span className="count">
                                                <button type="button" onClick={() => addSet(r.k)}>+ serie</button>
                                                <button type="button" aria-label={`Modifica ${r.name}`} title="Modifica l’esercizio" onClick={() => onName(r.k)}>
                                                    <i className="ph ph-pencil-simple"></i>
                                                </button>
                                                {count > 1 && (
                                                    <button type="button" aria-label={`Togli l’ultima serie di ${r.name}`} title="Togli l’ultima serie" onClick={() => ask(`Togliere la serie ${count} di ${r.name} da tutte le settimane?`).then((ok) => ok && removeSet(r.k))}>
                                                        <i className="ph ph-trash"></i>
                                                    </button>
                                                )}
                                            </span>
                                        </th>
                                    )}
                                    <td className="num">{i + 1}</td>
                                    {weeks.map((w) => {
                                        const set = exOf(w, r.k)?.sets[i];
                                        return FIELDS.map(([f, label]) => (
                                            <td key={w.id + f} className={f === 'reps' ? 'first' : ''}>
                                                {set && <input aria-label={`${r.name}, ${w.title}, serie ${i + 1}, ${label}`} value={set[f] ?? ''} onChange={(e) => setValue(r.k, w.id, i, f, e.target.value)} />}
                                            </td>
                                        ));
                                    })}
                                </tr>
                            ))}
                            <tr className="note">
                                <td className="num">Note</td>
                                {weeks.map((w) => {
                                    const ex = exOf(w, r.k);
                                    return (
                                        <td key={w.id} colSpan={FIELDS.length} className="first">
                                            {ex && <input aria-label={`Note di ${r.name}, ${w.title}`} value={ex.note || ''} onChange={(e) => patch(r.k, w.id, (x) => ({ ...x, note: e.target.value }))} />}
                                        </td>
                                    );
                                })}
                            </tr>
                        </tbody>
                    );
                })}
            </table>
        </div>
        <TempoHint sets={weeks.flatMap((w) => rows.flatMap((r) => exOf(w, r.k)?.sets || []))} className="nv-tool-note" />
        {/* fuori dall’area che scorre: resta sempre in vista */}
        <button type="button" className="nv-addweek" onClick={onAddWeek}>+ Settimana</button>
        {onOne && <button type="button" className="nv-addweek" onClick={onOne}>Una settimana alla volta</button>}
        </>
    );
};
