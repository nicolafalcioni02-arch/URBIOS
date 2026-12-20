// Vitamine e minerali del giorno, sotto i totali del Menù (solo aspetto "Nuovo"). Stesso calcolo di "Analisi nutrienti".
import React, { createContext, useContext, useMemo, useState } from 'react';
import { GROUPS, analyzePlan } from '../components/patient/diet/analysis/drvEngine';
import { situazione, inMenopausa } from '../logic/womenStatus';
import { SupplementSheet } from '../components/patient/diet/guided/MealSheets';
import { patchVisit } from '../components/patient/diet/guided/guidedLogic';
import { ask } from '../components/ui/ask';

export const MicroCtx = createContext(null); // { drvDB, patient }
export const SuppCtx = createContext(null); // { patient, visit, onUpdateDb }

// Integratori dentro il pasto (righe della tabella del Menù): stessa lista della Consegna, con "prima" o "dopo" mangiato
// Senza `meal`: quelli senza pasto (dalla Consegna, importati, o di un pasto rinominato), fuori da `others`
export const MealSupplements = ({ meal, others = [] }) => {
    const ctx = useContext(SuppCtx);
    const [edit, setEdit] = useState(null); // indice nella lista, -1 = nuovo
    if (!ctx?.visit) return null;
    const det = ctx.visit.dettagli || {};
    const list = Array.isArray(det.diet_supplements) ? det.diet_supplements : [];
    const save = (next) => patchVisit(ctx.onUpdateDb, ctx.patient.id, ctx.visit.id, (v) => ({ ...v, dettagli: { ...v.dettagli, diet_supplements: next } }));
    const here = (s) => (meal ? s.meal === meal : !others.includes(s.meal));
    if (!meal && !list.some(here)) return null;
    return (
        <>
            {!meal && <tr className="nv-nomeal"><td colSpan={7}><b>Senza pasto</b></td></tr>}
            {list.map((s, i) => (!here(s) ? null : (
                <tr key={s.id || i} className="nv-supp">
                    <td colSpan={6}>
                        <button className="nv-food" onClick={() => setEdit(i)} title={s.why || 'Modifica'}>{s.name}</button>
                        <small>{['integratore', s.dose, String(s.when || '')].filter((x) => x && x !== meal?.toLowerCase()).join(', ')}</small>
                    </td>
                    <td><button className="mt-btn" aria-label={`Elimina ${s.name}`} onClick={() => ask(`Togliere ${s.name} dal piano?`).then((ok) => ok && save(list.filter((_, j) => j !== i)))}><i className="ph ph-x"></i></button></td>
                </tr>
            )))}
            {meal && <tr><td colSpan={7}><button className="nv-add" onClick={() => setEdit(-1)}>+ Aggiungi integratore</button></td></tr>}
            {edit !== null && (
                <SupplementSheet
                    meal={meal}
                    initial={edit >= 0 ? list[edit] : null}
                    onSubmit={(val) => {
                        const x = meal ? { ...val, meal, when: val.when || meal } : val;
                        save(edit >= 0 ? list.map((y, j) => (j === edit ? { ...y, ...x } : y)) : [...list, { id: 'sup-' + Date.now(), ...x }]);
                    }}
                    onClose={() => setEdit(null)}
                />
            )}
        </>
    );
};

const num = (x) => x.toLocaleString('it-IT', { maximumFractionDigits: x < 10 ? 1 : 0 });

export const MicroPanel = ({ day, calcData, targets, foodDB }) => {
    const ctx = useContext(MicroCtx);
    const [info, setInfo] = useState(false);
    const a = useMemo(() => ctx && analyzePlan({
        days: [day], foodDB, drvDB: ctx.drvDB, targets,
        profile: { sex: calcData?.sex, age: calcData?.age, weight: calcData?.weight, menopause: inMenopausa(ctx.patient) },
        mode: { gravidanza: 'pregnant', allattamento: 'lactating' }[situazione(ctx.patient)] || 'standard',
    }), [ctx, day, calcData, targets, foodDB]);
    if (!a?.ready) return null;
    return (
        <div className="nv-micro">
            {info && (
                <p className="nv-micro-info">
                    Riferimento per {a.reference.replace(' · ', ', valori ')}.<br />
                    PRI: assunzione che copre quasi tutta la popolazione. AI: assunzione adeguata, quando il PRI non è stabilito. Max: limite da non superare.
                </p>
            )}
            {GROUPS.map((g) => (
                <table key={g} className="nv-grid">
                    <thead>
                        <tr>
                            <th>{g}</th>
                            <th>Giorno</th>
                            <th>
                                Riferim.
                                <button className="nv-i" aria-expanded={info} aria-label="Rispetto a cosa sono i riferimenti" onClick={() => setInfo(!info)}>i</button>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {a.nutrients.filter((n) => n.def.group === g).map((n) => {
                            const rif = n.def.limitOnly ? n.limit : n.target;
                            return (
                                <tr key={n.def.label} className={['low', 'high'].includes(n.status) ? 'is-bad' : ''}>
                                    <td>{n.def.label}</td>
                                    <td>{n.status === 'nodata' ? '' : `${n.status === 'partial' ? '≥ ' : ''}${num(n.value)}`}</td>
                                    <td>
                                        {rif ? `${num(rif)} ${n.def.unit}` : ''}
                                        {info && rif ? <small> {n.def.limitOnly ? 'Max' : n.basis}</small> : null}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            ))}
        </div>
    );
};
