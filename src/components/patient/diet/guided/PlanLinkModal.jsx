import React, { useState } from 'react';
import { STATUSES, patchVisit, planDateInfo, planLabel, planName, planSummaryOf, setPlanName, setPlanStatus, statusOf, todayIso } from './guidedLogic';

// Dati del piano: nome, stato e data. Sotto, a richiesta, si riapre un piano già fatto.
// (Un piano nuovo parte da «Piano alimentare».)

export const PlanLinkModal = ({ patient, listaVisite, visitaAttiva, selectedVisitaId, setSelectedVisitaId, onUpdateDb, onClose }) => {
    const [name, setName] = useState(planName(visitaAttiva));
    const [showOthers, setShowOthers] = useState(false);
    const others = listaVisite.filter((v) => v.id !== selectedVisitaId && planSummaryOf(v) !== 'Piano vuoto').sort((a, b) => String(b.data).localeCompare(String(a.data)));
    const di = planDateInfo(visitaAttiva);

    const setDate = (patch) => patchVisit(onUpdateDb, patient.id, visitaAttiva.id, (v) => ({ ...v, dettagli: { ...v.dettagli, diet_meta: { ...(v.dettagli.diet_meta || {}), ...patch } } }));

    return (
        <div className="dg-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div className="dg-modal" style={{ maxWidth: 480, height: 'auto', maxHeight: '90vh' }}>
                <div className="flex items-center gap-3 px-5 sm:px-7 pt-5 pb-4 border-b border-[color:var(--line)] flex-none">
                    <div className="w-9 h-9 rounded-full grid place-items-center" style={{ background: 'var(--soft)' }}>
                        <i className="ph ph-pencil-simple text-lg"></i>
                    </div>
                    <h2 className="flex-1 text-[18px] font-semibold leading-tight">Dati del piano</h2>
                    <button className="dg-ghost" onClick={onClose} aria-label="Chiudi">
                        <i className="ph ph-x"></i>
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 sm:p-7">
                    {visitaAttiva && (
                        <section>
                            <label className="fld-label">Nome del piano</label>
                            <div className="flex gap-2">
                                <input
                                    className="fld"
                                    placeholder="Facoltativo, es. Definizione estate"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    onBlur={(e) => e.target.value.trim() !== planName(visitaAttiva) && setPlanName(onUpdateDb, patient.id, visitaAttiva.id, e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                                />
                            </div>

                            <label className="fld-label mt-4">Stato</label>
                            <div className="flex gap-1.5 flex-wrap">
                                {STATUSES.filter((x) => x.id !== 'active' || statusOf(visitaAttiva).id === 'active').map((x) => {
                                    const on = statusOf(visitaAttiva).id === x.id;
                                    return (
                                        <button key={x.id} className="dg-mini" style={on ? { background: x.color, color: '#fff', borderColor: x.color } : undefined} onClick={() => setPlanStatus(onUpdateDb, patient.id, visitaAttiva.id, x.id)}>
                                            <i className={`ph ${x.icon}`}></i> {x.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <label className="fld-label mt-4">Data sul foglio stampato</label>
                            <div className="flex items-center gap-3 flex-wrap">
                                <input type="date" className="fld !w-auto" disabled={di.none} value={di.iso || ''} onChange={(e) => setDate({ noDate: false, date: e.target.value })} />
                                <label className="flex items-center gap-2 text-[14px] cursor-pointer">
                                    <input type="checkbox" className="w-4 h-4" checked={di.none} onChange={(e) => setDate(e.target.checked ? { noDate: true } : { noDate: false, date: di.iso || todayIso() })} />
                                    Senza data
                                </label>
                            </div>
                        </section>
                    )}

                    {others.length > 0 && (
                        <section className="mt-5 pt-4" style={{ borderTop: '1px solid var(--line)' }}>
                            <button className="w-full flex items-center justify-between text-[15px] font-medium" aria-expanded={showOthers} onClick={() => setShowOthers(!showOthers)}>
                                Apri un altro piano <i className={`ph ph-caret-${showOthers ? 'up' : 'down'}`}></i>
                            </button>
                            {showOthers &&
                                others.map((v) => (
                                    <button
                                        key={v.id}
                                        className="dg-action !p-3 !mt-2 w-full"
                                        onClick={() => {
                                            setSelectedVisitaId(v.id);
                                            onClose();
                                        }}
                                    >
                                        <span className="flex-1 text-left">
                                            <b>{planLabel(v)}</b>
                                            <small>
                                                {planSummaryOf(v)}, {statusOf(v).label.toLowerCase()}
                                            </small>
                                        </span>
                                        <i className="ph ph-caret-right opacity-50"></i>
                                    </button>
                                ))}
                        </section>
                    )}
                </div>
            </div>
        </div>
    );
};
