import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { genId, isWorkSet as isWork } from '../logic/trainingModel';
import { Info } from '../tools/ui';
import { TempoHint } from '../views/dayEditor/SetRow';
import { SegnoEsercizio } from '../../shared/Segni';

// Aspetto Nuovo: un esercizio in due passi. 1) si compila la prima settimana; 2) si sceglie come si compilano le altre.
const FIELDS = [['reps', 'Ripetizioni'], ['load', 'Kg'], ['rpe', 'Sforzo (RPE)'], ['rec', 'Recupero']];
const SETFIELDS = [...FIELDS, ['pct', '% massimale'], ['tempo', 'Tempo'], ['note', 'Nota']];

const norm = (s) => String(s || '').trim().toLowerCase();
const num = (v) => {
    const n = parseFloat(String(v ?? '').replace(',', '.'));
    return Number.isFinite(n) ? n : null;
};
const txt = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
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
    const [open, setOpen] = useState(null); // settimana con le serie una per una
    const [mode, setMode] = useState(null); // come si compilano le settimane dopo la prima
    const [plusKg, setPlusKg] = useState('2,5');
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

    // le settimane dopo la prima, ricavate dalla prima (lo scarico resta com'è)
    const sameSets = (a, b) => JSON.stringify(a.map(({ id, ...x }) => x)) === JSON.stringify(b.map(({ id, ...x }) => x));
    const firstSets = find(weeks[0])?.sets || [];
    const others = weeks.filter((w, i) => i > 0 && w.kind !== 'deload');
    // all'apertura: se sono già diverse dalla prima non si toccano
    const current = mode || (others.every((w) => !find(w) || sameSets(find(w).sets, firstSets)) ? 'uguali' : 'mano');

    const derive = (base, m, kg, reps, step) =>
        base.map((s) => {
            const out = { ...s, id: genId() };
            if (m !== 'aumentano' || !isWork(s)) return out;
            if (num(kg) && num(s.load) !== null) out.load = txt(num(s.load) + num(kg) * step);
            if (num(reps) && /^\d+$/.test(String(s.reps).trim())) out.reps = String(Number(s.reps) + num(reps) * step);
            return out;
        });
    // scrive la prima settimana (con "change") e, se non si compila a mano, rifà le altre
    const write = (change, m = current, kg = plusKg, reps = plusReps) =>
        setWeeks((prev) => {
            const first = prev[0].days[dayIndex]?.exercises.find((e) => norm(e.name) === key);
            const base = change(first ? first.sets : []);
            let step = 0;
            return prev.map((w, wi) => {
                if (w.kind === 'deload' && wi > 0) return w;
                const k = step++;
                if (wi > 0 && m === 'mano') return w;
                return { ...w, days: w.days.map((d, i) => (i === dayIndex ? { ...d, exercises: d.exercises.map((e) => (norm(e.name) === key ? { ...e, sets: wi === 0 ? base : derive(base, m, kg, reps, k) } : e)) } : d)) };
            });
        });

    const setFirst = (field, value) => write((sets) => sets.map((s) => (isWork(s) ? { ...s, [field]: value } : s)));
    const setFirstCount = (n) => n >= 1 && n <= 12 && write((sets) => resize(sets, n));
    const chooseMode = (m, kg = plusKg, reps = plusReps) => {
        setMode(m);
        setPlusKg(kg);
        setPlusReps(reps);
        write((sets) => sets, m, kg, reps);
    };

    // correzioni a una sola settimana (tabella sotto)
    const only = (i, change) => {
        if (i > 0) setMode('mano');
        update((w, wi) => wi === i, change);
    };
    const setAll = (i, field, value) => (i === 0 ? setFirst(field, value) : only(i, (e) => ({ ...e, sets: e.sets.map((s) => (isWork(s) ? { ...s, [field]: value } : s)) })));
    const setCount = (i, n) => (i === 0 ? setFirstCount(n) : n >= 1 && n <= 12 && only(i, (e) => ({ ...e, sets: resize(e.sets, n) })));
    const setOne = (i, id, field, value) => {
        const change = (sets) => sets.map((s) => (s.id === id ? { ...s, [field]: value } : s));
        if (i === 0) write(change);
        else only(i, (e) => ({ ...e, sets: change(e.sets) }));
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

    const noLoad = current === 'aumentano' && num(plusKg) && !firstSets.some((s) => isWork(s) && num(s.load) !== null);
    const firstWork = firstSets.filter(isWork);
    const sameField = (work, f) => work.every((s) => (s[f] || '') === (work[0]?.[f] || ''));
    const counter = (n, onSet, label) => (
        <span className="nv-step">
            <button type="button" onClick={() => onSet(n - 1)} aria-label={`Una serie in meno, ${label}`}>−</button>
            <b>{n}</b>
            <button type="button" onClick={() => onSet(n + 1)} aria-label={`Una serie in più, ${label}`}>+</button>
        </span>
    );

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
                        <SegnoEsercizio nome={name} serie={firstSets} onUsa={firstWork.length ? (kg) => write((sets) => sets.map((s) => (isWork(s) && s.tipo !== 'drop' ? { ...s, load: txt(kg) } : s))) : undefined} inline />
                    </div>
                    <button type="button" className="t-icon-btn" onClick={onClose} aria-label="Chiudi">
                        <i className="ph-bold ph-x"></i>
                    </button>
                </header>

                <div className="nv-pr-row">
                    <b>1. Prima settimana</b>
                    <div>
                        <span className="nv-ex-f">Serie {counter(firstWork.length, setFirstCount, 'prima settimana')}</span>
                        {FIELDS.map(([f, l]) => (
                            <label key={f} className="nv-ex-f">
                                {l}
                                <input value={sameField(firstWork, f) ? firstWork[0]?.[f] ?? '' : ''} placeholder={sameField(firstWork, f) ? '' : 'diverse'} aria-label={`${l}, prima settimana`} onChange={(e) => setFirst(f, e.target.value)} />
                            </label>
                        ))}
                    </div>
                </div>
                <div className="nv-pr-row">
                    <b>2. Le altre</b>
                    <div>
                        {[['uguali', 'Uguali alla prima'], ['aumentano', 'Aumentano ogni settimana'], ['mano', 'Le scrivo io']].map(([id, l]) => (
                            <button key={id} type="button" className={current === id ? 'on' : ''} aria-pressed={current === id} onClick={() => chooseMode(id)}>{l}</button>
                        ))}
                        {current === 'aumentano' && (
                            <>
                                <label>di <input inputMode="decimal" value={plusKg} onChange={(e) => chooseMode('aumentano', e.target.value, plusReps)} placeholder="0" aria-label="Chili in più ogni settimana" /> kg</label>
                                <label>e <input inputMode="numeric" value={plusReps} onChange={(e) => chooseMode('aumentano', plusKg, e.target.value)} placeholder="0" aria-label="Ripetizioni in più ogni settimana" /> ripetizioni</label>
                            </>
                        )}
                        {noLoad ? <span className="nv-pr-note">Scrivi i kg della prima settimana.</span> : null}
                    </div>
                </div>
                <p className="nv-tool-note">Ecco tutte le settimane: si compilano da sole, ma puoi correggere una casella.</p>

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
                                                {counter(work.length, (n) => setCount(i, n), label)}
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
                                                                            <option value="defaticamento">{k + 1}. Defaticamento</option>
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
                                                    <TempoHint sets={ex.sets} className="nv-tool-note" />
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
