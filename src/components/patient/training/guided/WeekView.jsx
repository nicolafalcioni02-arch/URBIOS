import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ExercisePicker } from './ExercisePicker';
import { genId, isWorkSet as isWork } from '../logic/trainingModel';
import { Info } from '../tools/ui';

// Aspetto Nuovo: la scheda una settimana alla volta. Ogni riga è un esercizio; si può cambiare anche in una sola settimana.
const FIELDS = [['reps', 'Ripetizioni'], ['load', 'Kg'], ['rpe', 'Sforzo (RPE)'], ['rec', 'Recupero']];
const norm = (s) => String(s || '').trim().toLowerCase();
const EXTRA = [['riscaldamento', 'Riscaldamento'], ['defaticamento', 'Defaticamento']];
// un esercizio con sole serie di riscaldamento (o defaticamento) sta nel suo blocco, all’inizio o alla fine
const phaseOf = (e) => EXTRA.map(([t]) => t).find((t) => e.sets.length && e.sets.every((s) => s.tipo === t)) || '';
// le serie che la riga mostra e modifica
const rowSet = (e) => (phaseOf(e) ? () => true : isWork);
const freshSets = (sets) => sets.map((s) => ({ ...s, id: genId() }));

export const WeekView = ({ weeks, setWeeks, d, week, onWeekId, onAddWeek, onDetail, onEdit, onProgression, exerciseDB, dayTitle, sigs }) => {
    const [swap, setSwap] = useState(null); // esercizio da sostituire
    const [choice, setChoice] = useState(null); // { text, run(scope) }: solo questa settimana o anche le dopo
    const [sure, setSure] = useState(false);
    const [adding, setAdding] = useState(''); // blocco in cui si sta scegliendo un esercizio
    const wi = weeks.indexOf(week);
    const list = (week.days[d]?.exercises || []).filter((e) => e.name);
    const last = wi === weeks.length - 1;

    // applica "change" agli esercizi della seduta nelle settimane scelte
    const update = (scope, change) =>
        setWeeks((prev) =>
            prev.map((w, i) => (i === wi || (scope === 'after' && i > wi) ? { ...w, days: w.days.map((x, k) => (k === d ? { ...x, exercises: change(x.exercises) } : x)) } : w))
        );
    const patch = (name, change) => update('one', (l) => l.map((e) => (norm(e.name) === norm(name) ? change(e) : e)));
    const setAll = (name, field, value) => patch(name, (e) => ({ ...e, sets: e.sets.map((s) => (rowSet(e)(s) ? { ...s, [field]: value } : s)) }));
    const setCount = (name, n) =>
        n >= 1 &&
        n <= 12 &&
        patch(name, (e) => {
            const work = e.sets.filter(rowSet(e));
            if (n > work.length) {
                const at = phaseOf(e) ? -1 : e.sets.findIndex((s) => s.tipo === 'defaticamento');
                const more = Array.from({ length: n - work.length }, () => ({ reps: '', load: '', ...work[work.length - 1], id: genId() }));
                return { ...e, sets: at < 0 ? [...e.sets, ...more] : [...e.sets.slice(0, at), ...more, ...e.sets.slice(at)] };
            }
            const drop = new Set(work.slice(n).map((s) => s.id));
            return { ...e, sets: e.sets.filter((s) => !drop.has(s.id)) };
        });
    // riscaldamento in testa, defaticamento in coda
    const addExtra = (name, tipo) =>
        patch(name, (e) => {
            const set = { id: genId(), reps: '', load: '', pct: '', rpe: '', tempo: '', rec: '', note: '', tipo };
            if (tipo === 'defaticamento') return { ...e, sets: [...e.sets, set] };
            const at = e.sets.findIndex((s) => s.tipo !== 'riscaldamento');
            return { ...e, sets: at < 0 ? [...e.sets, set] : [...e.sets.slice(0, at), set, ...e.sets.slice(at)] };
        });
    // esercizio di riscaldamento o defaticamento, in tutte le settimane
    const addPhase = (name, tipo) => {
        setAdding('');
        setWeeks((prev) =>
            prev.map((w) => {
                if (!w.days[d]) return w;
                const ex = { id: genId(), name, group: '', ss: '', note: '', sets: [{ id: genId(), reps: '', load: '', pct: '', rpe: '', tempo: '', rec: '', note: '', tipo }] };
                const old = w.days[d].exercises;
                let at = old.length;
                if (tipo === 'riscaldamento') {
                    at = old.findIndex((e) => phaseOf(e) !== 'riscaldamento');
                    if (at < 0) at = old.length;
                }
                return { ...w, days: w.days.map((x, k) => (k === d ? { ...x, exercises: [...old.slice(0, at), ex, ...old.slice(at)] } : x)) };
            })
        );
    };
    const setOne = (name, id, field, value) => patch(name, (e) => ({ ...e, sets: e.sets.map((s) => (s.id === id ? { ...s, [field]: value } : s)) }));
    const removeOne = (name, id) => patch(name, (e) => ({ ...e, sets: e.sets.filter((s) => s.id !== id) }));
    const extraRows = (e, tipo, label) =>
        e.sets.filter((s) => s.tipo === tipo).map((s) => (
            <tr key={s.id} className="extra">
                <td className="ex">{label}</td>
                <td>1</td>
                {FIELDS.map(([f, l]) => (
                    <td key={f}><input value={s[f] ?? ''} aria-label={`${l}, ${label.toLowerCase()}, ${e.name}`} onChange={(ev) => setOne(e.name, s.id, f, ev.target.value)} /></td>
                ))}
                <td>
                    <button type="button" className="del" onClick={() => removeOne(e.name, s.id)} aria-label={`Togli ${label.toLowerCase()} di ${e.name}`}>
                        <i className="ph ph-x"></i>
                    </button>
                </td>
            </tr>
        ));
    // con una sola settimana (o sull'ultima) non c'è niente da chiedere
    const ask = (text, run) => (last ? run('one') : setChoice({ text, run }));

    const replace = (old, next) => {
        setSwap(null);
        if (norm(next) === norm(old)) return;
        ask(`Mettere “${next}” al posto di “${old}”`, (scope) => update(scope, (l) => l.map((e) => (norm(e.name) === norm(old) ? { ...e, name: next } : e))));
    };
    const remove = (name) => ask(`Togliere “${name}”`, (scope) => update(scope, (l) => l.filter((e) => norm(e.name) !== norm(name))));

    const copyPrevious = () => {
        const has = list.some((e) => e.sets.some((s) => s.reps || s.load));
        if (has && !sure) return setSure(true);
        setSure(false);
        const prevList = weeks[wi - 1].days[d]?.exercises || [];
        update('one', () => prevList.map((e) => ({ ...e, id: genId(), sets: freshSets(e.sets) })));
    };

    const row = (e) => {
                            const work = e.sets.filter(rowSet(e));
                            const phase = phaseOf(e);
                            return (
                                <React.Fragment key={e.id}>
                                {!phase && extraRows(e, 'riscaldamento', 'Riscaldamento')}
                                <tr>
                                    <td className="ex">
                                        <button type="button" onClick={() => setSwap(e.name)} title="Cambia esercizio">
                                            {sigs[norm(e.name)] && <b>{sigs[norm(e.name)]} </b>}{e.name}
                                        </button>
                                        {!phase && (
                                            <span className="adds">
                                                <button type="button" onClick={() => addExtra(e.name, 'riscaldamento')}>+ serie di riscaldamento</button>
                                            </span>
                                        )}
                                    </td>
                                    <td>
                                        <span className="nv-step">
                                            <button type="button" onClick={() => setCount(e.name, work.length - 1)} aria-label={`Una serie in meno, ${e.name}`}>−</button>
                                            <b>{work.length}</b>
                                            <button type="button" onClick={() => setCount(e.name, work.length + 1)} aria-label={`Una serie in più, ${e.name}`}>+</button>
                                        </span>
                                    </td>
                                    {FIELDS.map(([f, l]) => {
                                        const same = work.every((s) => (s[f] || '') === (work[0]?.[f] || ''));
                                        return (
                                            <td key={f}>
                                                <input value={same ? work[0]?.[f] ?? '' : ''} placeholder={same ? '' : work.map((s) => s[f] || '-').join(' / ')} aria-label={`${l}, ${e.name}`} onChange={(ev) => setAll(e.name, f, ev.target.value)} />
                                            </td>
                                        );
                                    })}
                                    <td>
                                        {!phase && <button type="button" className="del" onClick={() => onEdit(week.id, e.name)} aria-label={`Modifica ${e.name}`} title="Modifica l’esercizio">
                                            <i className="ph ph-pencil-simple"></i>
                                        </button>}
                                        <button type="button" className="del" onClick={() => remove(e.name)} aria-label={`Togli ${e.name}`}>
                                            <i className="ph ph-trash"></i>
                                        </button>
                                    </td>
                                </tr>
                                {!phase && extraRows(e, 'defaticamento', 'Defaticamento')}
                                </React.Fragment>
                            );
    };

    return (
        <div className="nv-week">
            <div className="nv-week-bar">
                <div role="tablist" aria-label="Settimana">
                    {weeks.map((w, i) => (
                        <button key={w.id} type="button" role="tab" aria-selected={w.id === week.id} className={w.id === week.id ? 'on' : ''} onClick={() => { setSure(false); onWeekId(w.id); }}>
                            {w.title && !/^settimana \d+( \(scarico\))?$/i.test(w.title) ? w.title : w.kind === 'deload' ? 'Scarico' : `Settimana ${i + 1}`}
                        </button>
                    ))}
                    <button type="button" onClick={onAddWeek}>+ Settimana</button>
                </div>
            </div>
            <div className="nv-week-help">
                {wi === 0 ? (
                    <span>Scrivi serie, ripetizioni e kg. Con la matita modifichi l’esercizio, cliccando il nome lo sostituisci.</span>
                ) : (
                    <>
                        <span>Quello che cambi qui vale solo per questa settimana.</span>
                        <button type="button" onClick={copyPrevious} onBlur={() => setSure(false)}>{sure ? 'Sovrascrivo?' : 'Copia la settimana prima'}</button>
                        <button type="button" onClick={onProgression}>Aumenta in automatico</button>
                    </>
                )}
                {week.days[d]?.note && (
                    <span className="nv-warn">Avvertenze <Info label="Avvertenze di questa seduta" text={week.days[d].note} /></span>
                )}
                <button type="button" className="link" onClick={() => onDetail(week.id)}>Opzioni settimana</button>
            </div>
            <div className="nv-full nv-week-table">
                <table className="nv-an-table">
                    <thead>
                        <tr>
                            <th className="ex">Esercizio</th>
                            <th className="count">Serie</th>
                            {FIELDS.map(([f, l]) => <th key={f}>{l}</th>)}
                            <th className="del"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {[['riscaldamento', 'Riscaldamento'], ['', 'Allenamento'], ['defaticamento', 'Defaticamento']].map(([phase, title]) => {
                            const rows = list.filter((e) => phaseOf(e) === phase);
                            return (
                                <React.Fragment key={title}>
                                    <tr className="block">
                                        <th colSpan={FIELDS.length + 3} scope="colgroup">
                                            {title}
                                            {phase && <button type="button" onClick={() => setAdding(phase)}>+ Scegli esercizio</button>}
                                        </th>
                                    </tr>
                                    {rows.map(row)}
                                </React.Fragment>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            {swap && <ExercisePicker replacing={swap} exerciseDB={exerciseDB} dayTitle={dayTitle} present={list.map((e) => e.name)} onAdd={(n) => replace(swap, n)} onClose={() => setSwap(null)} />}
            {adding && (
                <ExercisePicker
                    exerciseDB={exerciseDB} dayTitle={dayTitle} present={list.map((e) => e.name)} onAdd={(n) => addPhase(n, adding)} onClose={() => setAdding('')}
                    title={`Esercizio di ${adding}`} subtitle={`Va ${adding === 'riscaldamento' ? 'all’inizio' : 'alla fine'} di ${dayTitle}, in tutte le settimane`}
                />
            )}
            {choice &&
                createPortal(
                    <div className="t-modal-overlay" style={{ display: 'flex', zIndex: 26000 }} onClick={() => setChoice(null)}>
                        <div className="t-modal-card nv-pr nv-choice" onClick={(e) => e.stopPropagation()}>
                            <h2>{choice.text}</h2>
                            <div>
                                <button type="button" onClick={() => { choice.run('one'); setChoice(null); }}>Solo settimana {wi + 1}</button>
                                <button type="button" className="dark" onClick={() => { choice.run('after'); setChoice(null); }}>Da qui in poi</button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
};
