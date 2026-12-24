import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ExercisePicker } from './ExercisePicker';
import { genId, isWorkSet as isWork } from '../logic/trainingModel';
import { Info } from '../tools/ui';
import { SegnoEsercizio } from '../../shared/Segni';

// Aspetto Nuovo: la scheda una settimana alla volta. Ogni riga è un esercizio; si può cambiare anche in una sola settimana.
const FIELDS = [['reps', 'Ripetizioni'], ['load', 'Kg'], ['rpe', 'Sforzo (RPE)'], ['rec', 'Recupero']];
const norm = (s) => String(s || '').trim().toLowerCase();
const EXTRA = [['riscaldamento', 'Riscaldamento'], ['defaticamento', 'Defaticamento']];
const freshSets = (sets) => sets.map((s) => ({ ...s, id: genId() }));

export const WeekView = ({ weeks, setWeeks, d, week, onWeekId, onAddWeek, onDetail, onEdit, onAll, onProgression, exerciseDB, dayTitle, sigs }) => {
    const [swap, setSwap] = useState(null); // esercizio da sostituire
    const [choice, setChoice] = useState(null); // { text, run(scope) }: solo questa settimana o anche le dopo
    const [sure, setSure] = useState(false);
    const [warmFor, setWarmFor] = useState(null); // riga di riscaldamento o defaticamento di cui si sceglie l'esercizio
    const wi = weeks.indexOf(week);
    const list = (week.days[d]?.exercises || []).filter((e) => e.name);
    const last = wi === weeks.length - 1;

    // applica "change" agli esercizi della seduta nelle settimane scelte
    const update = (scope, change) =>
        setWeeks((prev) =>
            prev.map((w, i) => (i === wi || (scope === 'after' && i > wi) ? { ...w, days: w.days.map((x, k) => (k === d ? { ...x, exercises: change(x.exercises) } : x)) } : w))
        );
    const patch = (name, change) => update('one', (l) => l.map((e) => (norm(e.name) === norm(name) ? change(e) : e)));
    const setAll = (name, field, value) => patch(name, (e) => ({ ...e, sets: e.sets.map((s) => (isWork(s) ? { ...s, [field]: value } : s)) }));
    const setCount = (name, n) =>
        n >= 1 &&
        n <= 12 &&
        patch(name, (e) => {
            const work = e.sets.filter(isWork);
            if (n > work.length) {
                const at = e.sets.findIndex((s) => s.tipo === 'defaticamento');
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
    const setOne = (name, id, field, value) => patch(name, (e) => ({ ...e, sets: e.sets.map((s) => (s.id === id ? { ...s, [field]: value } : s)) }));
    const removeOne = (name, id) => patch(name, (e) => ({ ...e, sets: e.sets.filter((s) => s.id !== id) }));
    const extraRows = (e, tipo, label) =>
        e.sets.filter((s) => s.tipo === tipo).map((s) => (
            <tr key={s.id} className="extra">
                <td className="ex">
                    <small>{label}</small>
                    <button type="button" onClick={() => setWarmFor({ name: e.name, id: s.id, label })} title="Scegli con quale esercizio">{s.ex || e.name}</button>
                </td>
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
            {/* due righe fisse in tutte le settimane, così la tabella non si sposta passando da una all'altra */}
            <div className="nv-week-help">
                <div>
                    <span>{wi === 0 ? 'Con la matita modifichi l’esercizio, cliccando il nome lo sostituisci.' : 'Quello che cambi qui vale solo per questa settimana.'}</span>
                    {week.days[d]?.note && (
                        <span className="nv-weekwarn">Avvertenze <Info label="Avvertenze di questa seduta" text={week.days[d].note} /></span>
                    )}
                </div>
                <div>
                    {wi > 0 && (
                        <>
                            <button type="button" onClick={copyPrevious} onBlur={() => setSure(false)}>{sure ? 'Sovrascrivo?' : 'Copia la settimana prima'}</button>
                            <button type="button" onClick={onProgression}>Aumenta in automatico</button>
                        </>
                    )}
                    <button type="button" className="link" onClick={onAll}>Tutte le settimane</button>
                    <button type="button" className="link" onClick={() => onDetail(week.id)}>Opzioni settimana</button>
                </div>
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
                        {list.map((e, k) => {
                            const work = e.sets.filter(isWork);
                            return (
                                <React.Fragment key={e.id}>
                                {extraRows(e, 'riscaldamento', 'Riscaldamento')}
                                <tr>
                                    <td className="ex">
                                        <button type="button" onClick={() => setSwap(e.name)} title="Cambia esercizio">
                                            {sigs[norm(e.name)] && <b>{sigs[norm(e.name)]} </b>}{e.name}
                                        </button>
                                        <SegnoEsercizio nome={e.name} serie={e.sets} bersaglio={{ weekId: week.id, dayIndex: d, nome: e.name }} />
                                        <span className="adds">
                                            {EXTRA.map(([t, l]) => <button key={t} type="button" onClick={() => addExtra(e.name, t)}>+ serie di {l.toLowerCase()}</button>)}
                                        </span>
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
                                        <button type="button" className="del" onClick={() => onEdit(week.id, e.name)} aria-label={`Modifica ${e.name}`} title="Modifica l’esercizio">
                                            <i className="ph ph-pencil-simple"></i>
                                        </button>
                                        <button type="button" className="del" onClick={() => remove(e.name)} aria-label={`Togli ${e.name}`}>
                                            <i className="ph ph-trash"></i>
                                        </button>
                                    </td>
                                </tr>
                                {extraRows(e, 'defaticamento', 'Defaticamento')}
                                </React.Fragment>
                            );
                        })}
                        {!list.length && <tr><td colSpan={FIELDS.length + 3} className="empty">Nessun esercizio: aggiungilo con “Esercizio” qui sotto.</td></tr>}
                    </tbody>
                </table>
            </div>
            {swap && <ExercisePicker replacing={swap} exerciseDB={exerciseDB} dayTitle={dayTitle} present={list.map((e) => e.name)} onAdd={(n) => replace(swap, n)} onClose={() => setSwap(null)} />}
            {warmFor && (
                <ExercisePicker
                    exerciseDB={exerciseDB} dayTitle={dayTitle} present={[]} onClose={() => setWarmFor(null)}
                    onAdd={(n) => { setOne(warmFor.name, warmFor.id, 'ex', norm(n) === norm(warmFor.name) ? '' : n); setWarmFor(null); }}
                    title={`${warmFor.label}: quale esercizio?`} subtitle={`Prima o dopo “${warmFor.name}”, in questa settimana`}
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
