import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { genId } from '../logic/trainingModel';
import { Info } from '../tools/ui';

// Aspetto Nuovo: un esercizio, una riga per settimana. Si scrive una volta: le serie sono uguali e le settimane dopo seguono.
const FIELDS = [['reps', 'Ripetizioni'], ['load', 'Kg'], ['rpe', 'Sforzo (RPE)'], ['rec', 'Recupero']];
const SETFIELDS = [...FIELDS, ['pct', '% massimale'], ['tempo', 'Tempo'], ['note', 'Nota']];

const norm = (s) => String(s || '').trim().toLowerCase();
const num = (v) => {
    const n = parseFloat(String(v ?? '').replace(',', '.'));
    return Number.isFinite(n) ? n : null;
};
const txt = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const isWork = (s) => s.tipo !== 'riscaldamento';
const newSet = (from) => ({ reps: '', load: '', rpe: '', ...from, id: genId() });

// numero di serie di lavoro: si copiano o si tolgono le ultime, il riscaldamento resta
const resize = (sets, n) => {
    const work = sets.filter(isWork);
    if (n > work.length) return [...sets, ...Array.from({ length: n - work.length }, () => newSet(work[work.length - 1]))];
    const drop = new Set(work.slice(n).map((s) => s.id));
    return sets.filter((s) => !drop.has(s.id));
};

export const CellNuovo = ({ weeks, setWeeks, dayIndex, exKey, massimali, onClose, exerciseDB, oneRmFor }) => {
    const [snapshot] = useState(weeks);
    const [key, setKey] = useState(exKey);
    const [draft, setDraft] = useState(null);
    const [follow, setFollow] = useState(true);
    const [open, setOpen] = useState(null); // settimana con le serie una per una
    const [plusKg, setPlusKg] = useState('');
    const [plusReps, setPlusReps] = useState('');

    const find = (w) => w.days[dayIndex]?.exercises.find((e) => norm(e.name) === key);
    const day = weeks.map((w) => w.days[dayIndex]).find(Boolean);
    const name = weeks.map(find).find(Boolean)?.name || '';
    const oneRm = oneRmFor(massimali, name);

    // applica "change" all'esercizio nelle settimane per cui "when" è vero
    const update = (when, change) =>
        setWeeks((prev) =>
            prev.map((w, wi) =>
                when(w, wi) ? { ...w, days: w.days.map((d, i) => (i === dayIndex ? { ...d, exercises: d.exercises.map((e) => (norm(e.name) === key ? change(e, w, wi) : e)) } : d)) } : w
            )
        );
    // la settimana toccata e, se "follow", quelle dopo (lo scarico resta com'è)
    const from = (i) => (w, wi) => wi === i || (follow && wi > i && w.kind !== 'deload');

    const setAll = (i, field, value) => update(from(i), (e) => ({ ...e, sets: e.sets.map((s) => (isWork(s) ? { ...s, [field]: value } : s)) }));
    const setCount = (i, n) => n >= 1 && n <= 12 && update(from(i), (e) => ({ ...e, sets: resize(e.sets, n) }));
    const setOne = (i, id, field, value) => update((w, wi) => wi === i, (e) => ({ ...e, sets: e.sets.map((s) => (s.id === id ? { ...s, [field]: value } : s)) }));

    const grow = () => {
        const kg = num(plusKg) || 0;
        const reps = num(plusReps) || 0;
        const first = find(weeks[0])?.sets || [];
        const base = first.filter(isWork);
        let step = 0;
        const steps = weeks.map((w) => (w.kind === 'deload' ? null : step++));
        update((w, wi) => wi > 0 && steps[wi] !== null, (e, w, wi) => {
            let k = 0;
            return {
                ...e,
                sets: e.sets.map((s) => {
                    if (!isWork(s)) return s;
                    const b = base[Math.min(k++, base.length - 1)];
                    if (!b) return s;
                    const out = { ...s };
                    if (kg && num(b.load) !== null) out.load = txt(num(b.load) + kg * steps[wi]);
                    if (reps && /^\d+$/.test(String(b.reps).trim())) out.reps = String(Number(b.reps) + reps * steps[wi]);
                    return out;
                }),
            };
        });
    };

    const addWeek = (i) =>
        setWeeks((prev) =>
            prev.map((w, wi) => {
                if (wi !== i) return w;
                const src = prev.map(find).find(Boolean);
                const copy = { ...src, id: genId(), sets: src.sets.map((s) => newSet(s)) };
                return { ...w, days: w.days.map((d, k) => (k === dayIndex ? { ...d, exercises: [...d.exercises, copy] } : d)) };
            })
        );

    const rename = () => {
        const next = (draft || '').trim();
        setDraft(null);
        if (!next || next === name) return;
        const taken = weeks.some((w) => w.days[dayIndex]?.exercises.some((e) => norm(e.name) === norm(next) && norm(e.name) !== key));
        if (taken) return;
        update(() => true, (e) => ({ ...e, name: next }));
        setKey(norm(next));
    };
    const cancel = () => {
        setWeeks(snapshot);
        onClose();
    };

    const noBase = !(find(weeks[0])?.sets || []).some((s) => isWork(s) && (num(s.load) !== null || /^\d+$/.test(String(s.reps).trim())));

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
                        <p>{day?.title || 'Seduta'}{oneRm ? `, massimale ${txt(oneRm)} kg` : ''}</p>
                    </div>
                    <button type="button" className="t-icon-btn" onClick={onClose} aria-label="Chiudi">
                        <i className="ph-bold ph-x"></i>
                    </button>
                </header>

                <div className="nv-ex-bar">
                    <label>
                        <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} /> Le settimane dopo seguono
                    </label>
                    <Info label="Cos’è" text="Se è attivo, quello che scrivi in una settimana viene copiato in quelle successive. La settimana di scarico non cambia." />
                    <span className="sep"></span>
                    <b>Aumenta ogni settimana</b>
                    <label>
                        <input inputMode="decimal" value={plusKg} onChange={(e) => setPlusKg(e.target.value)} placeholder="0" aria-label="Chili in più ogni settimana" /> kg
                    </label>
                    <label>
                        <input inputMode="numeric" value={plusReps} onChange={(e) => setPlusReps(e.target.value)} placeholder="0" aria-label="Ripetizioni in più ogni settimana" /> ripetizioni
                    </label>
                    <button type="button" disabled={noBase || (!num(plusKg) && !num(plusReps))} onClick={grow}>Applica</button>
                    <Info label="Cos’è" text="Parte da quello che c’è nella prima settimana e aggiunge ogni volta la stessa quantità. Per i chili serve il carico scritto nella prima settimana." />
                </div>

                <div className="nv-tool-body">
                    <table className="nv-an-table nv-ex-table">
                        <thead>
                            <tr>
                                <th>Settimana</th>
                                <th className="count">Serie</th>
                                {FIELDS.map(([f, l]) => <th key={f}>{l}</th>)}
                                <th className="more"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {weeks.map((w, i) => {
                                const ex = find(w);
                                const work = ex ? ex.sets.filter(isWork) : [];
                                const label = `Settimana ${i + 1}${w.kind === 'deload' ? ' (scarico)' : ''}`;
                                if (!ex)
                                    return (
                                        <tr key={w.id}>
                                            <th scope="row">{label}</th>
                                            <td colSpan={FIELDS.length + 2}>
                                                {w.days[dayIndex] && <button type="button" className="nv-ex-link" onClick={() => addWeek(i)}>Aggiungilo in questa settimana</button>}
                                            </td>
                                        </tr>
                                    );
                                return (
                                    <React.Fragment key={w.id}>
                                        <tr>
                                            <th scope="row">{label}</th>
                                            <td>
                                                <span className="nv-step">
                                                    <button type="button" onClick={() => setCount(i, work.length - 1)} aria-label={`Una serie in meno, ${label}`}>−</button>
                                                    <b>{work.length}</b>
                                                    <button type="button" onClick={() => setCount(i, work.length + 1)} aria-label={`Una serie in più, ${label}`}>+</button>
                                                </span>
                                            </td>
                                            {FIELDS.map(([f, l]) => {
                                                const same = work.every((s) => (s[f] || '') === (work[0]?.[f] || ''));
                                                return (
                                                    <td key={f}>
                                                        <input value={same ? work[0]?.[f] ?? '' : ''} placeholder={same ? '' : work.map((s) => s[f] || '-').join(' / ')} aria-label={`${l}, ${label}`} onChange={(e) => setAll(i, f, e.target.value)} />
                                                    </td>
                                                );
                                            })}
                                            <td>
                                                <button type="button" className="nv-ex-link" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                                                    {open === i ? 'Chiudi' : 'Serie diverse'}
                                                </button>
                                            </td>
                                        </tr>
                                        {open === i && (
                                            <tr className="detail">
                                                <td colSpan={FIELDS.length + 3}>
                                                    <table>
                                                        <thead>
                                                            <tr><th>Serie</th>{SETFIELDS.map(([f, l]) => <th key={f}>{l}</th>)}</tr>
                                                        </thead>
                                                        <tbody>
                                                            {ex.sets.map((s, k) => (
                                                                <tr key={s.id}>
                                                                    <td>
                                                                        <select value={s.tipo || ''} aria-label={`Tipo della serie ${k + 1}`} onChange={(e) => setOne(i, s.id, 'tipo', e.target.value)}>
                                                                            <option value="">{k + 1}. Lavoro</option>
                                                                            <option value="riscaldamento">{k + 1}. Riscaldamento</option>
                                                                            <option value="drop">{k + 1}. Drop</option>
                                                                        </select>
                                                                    </td>
                                                                    {SETFIELDS.map(([f, l]) => (
                                                                        <td key={f}><input value={s[f] ?? ''} aria-label={`${l}, serie ${k + 1}`} onChange={(e) => setOne(i, s.id, f, e.target.value)} /></td>
                                                                    ))}
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <footer className="nv-pr-foot">
                    <span></span>
                    <button type="button" onClick={cancel}>Annulla modifiche</button>
                    <button type="button" className="dark" onClick={onClose}>Fatto</button>
                </footer>
            </div>
        </div>,
        document.body
    );
};
