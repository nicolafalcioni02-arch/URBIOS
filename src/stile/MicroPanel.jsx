// Vitamine e minerali del giorno, sotto i totali del Menù (solo aspetto "Nuovo"). Stesso calcolo di "Analisi nutrienti".
import React, { createContext, useContext, useMemo, useState } from 'react';
import { GROUPS, analyzePlan } from '../components/patient/diet/analysis/drvEngine';
import { situazione, inMenopausa } from '../logic/womenStatus';
import { SupplementSheet } from '../components/patient/diet/guided/MealSheets';
import { patchVisit } from '../components/patient/diet/guided/guidedLogic';
import { ask } from '../components/ui/ask';

export const MicroCtx = createContext(null); // { drvDB, patient }
export const SuppCtx = createContext(null); // { patient, visit, onUpdateDb }

// Gli stessi integratori della Consegna, aggiungibili anche dal Menù
const Supplements = () => {
    const ctx = useContext(SuppCtx);
    const [edit, setEdit] = useState(null); // indice, -1 = nuovo
    if (!ctx?.visit) return null;
    const det = ctx.visit.dettagli || {};
    const list = Array.isArray(det.diet_supplements) ? det.diet_supplements : [];
    const save = (next) => patchVisit(ctx.onUpdateDb, ctx.patient.id, ctx.visit.id, (v) => ({ ...v, dettagli: { ...v.dettagli, diet_supplements: next } }));
    return (
        <>
            <table className="nv-grid nv-supp">
                <thead><tr><th>Integratori</th><th>Dose e momento</th><th aria-label="Azioni"></th></tr></thead>
                <tbody>
                    {list.map((s, i) => (
                        <tr key={s.id || `${s.name}-${i}`}>
                            <td><button className="nv-link" onClick={() => setEdit(i)} title={[s.when, s.why].filter(Boolean).join(', ') || 'Modifica'}>{s.name}</button></td>
                            <td>{[s.dose, s.when].filter(Boolean).join(', ')}</td>
                            <td><button aria-label={`Elimina ${s.name}`} onClick={() => ask(`Togliere ${s.name} dal piano?`).then((ok) => ok && save(list.filter((_, j) => j !== i)))}><i className="ph ph-x"></i></button></td>
                        </tr>
                    ))}
                    <tr><td colSpan={3}><button className="nv-add" onClick={() => setEdit(-1)}>+ Aggiungi integratore</button></td></tr>
                </tbody>
            </table>
            {edit !== null && (
                <SupplementSheet
                    meals
                    initial={edit >= 0 ? list[edit] : null}
                    onSubmit={(val) => save(edit >= 0 ? list.map((x, j) => (j === edit ? { ...x, ...val } : x)) : [...list, { id: 'sup-' + Date.now(), ...val }])}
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
    // gli integratori stanno fuori dall'elenco che scorre: il tasto si vede sempre
    if (!a?.ready) return <div className="nv-suppbox"><Supplements /></div>;
    return (
        <>
        <div className="nv-suppbox"><Supplements /></div>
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
        </>
    );
};
