// Vitamine e minerali del giorno, sotto i totali del Menù (solo aspetto "Nuovo"). Stesso calcolo di "Analisi nutrienti".
import React, { createContext, useContext, useMemo } from 'react';
import { GROUPS, analyzePlan } from '../components/patient/diet/analysis/drvEngine';
import { situazione, inMenopausa } from '../logic/womenStatus';

export const MicroCtx = createContext(null); // { drvDB, patient }

const num = (x) => x.toLocaleString('it-IT', { maximumFractionDigits: x < 10 ? 1 : 0 });

export const MicroPanel = ({ day, calcData, targets, foodDB }) => {
    const ctx = useContext(MicroCtx);
    const a = useMemo(() => ctx && analyzePlan({
        days: [day], foodDB, drvDB: ctx.drvDB, targets,
        profile: { sex: calcData?.sex, age: calcData?.age, weight: calcData?.weight, menopause: inMenopausa(ctx.patient) },
        mode: { gravidanza: 'pregnant', allattamento: 'lactating' }[situazione(ctx.patient)] || 'standard',
    }), [ctx, day, calcData, targets, foodDB]);
    if (!a?.ready) return null;
    return (
        <div className="nv-micro">
            {GROUPS.map((g) => (
                <table key={g} className="nv-grid">
                    <thead><tr><th>{g}</th><th>Giorno</th><th>Riferim.</th></tr></thead>
                    <tbody>
                        {a.nutrients.filter((n) => n.def.group === g).map((n) => {
                            const rif = n.def.limitOnly ? n.limit : n.target;
                            return (
                                <tr key={n.def.label} className={['low', 'high'].includes(n.status) ? 'is-bad' : ''}>
                                    <td>{n.def.label}</td>
                                    <td>{n.status === 'nodata' ? '' : `${n.status === 'partial' ? '≥ ' : ''}${num(n.value)}`}</td>
                                    <td>{rif ? `${num(rif)} ${n.def.unit}` : ''}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            ))}
        </div>
    );
};
