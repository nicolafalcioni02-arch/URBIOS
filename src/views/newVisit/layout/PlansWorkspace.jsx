import React, { useContext, useRef, useState } from 'react';
import { PlanHome, StepBack } from '../../../stile/PatientNav';
import { useCompact } from '../../../hooks/useCompact';
import { BarSlot, FootSlot } from '../../../components/patient/shared/GuidedParts';

const NAME = { dieta: 'Dieta', training: 'Allenamento' };

// La schermata di lavoro di un piano: una riga sola (indietro, nome, passi). Si vede solo il piano in cui si è entrati;
// se il percorso ne prevede due (prima visita completa), finito il primo compare il tasto per il secondo.
export const PlansWorkspace = ({ patient, plans = [], active, setActive, onBack, children }) => {
    const [slot, setSlot] = useState(null); // qui Dieta e Allenamento mettono i loro passi
    const [footEl, setFootEl] = useState(null); // telefono: «indietro · Avanti» in basso, dove arriva il pollice
    const compact = useCompact(639);
    const planHome = useContext(PlanHome);
    const stepBack = useRef(null);
    const backLabel = planHome ? `Torna a ${NAME[active]}` : 'Torna a Che visita è';
    const next = plans[plans.indexOf(active) + 1];
    return (
        <div className="flex flex-col" style={{ minHeight: '100%' }}>
            <div className="vw-steps sticky top-0 z-30 px-4 md:px-8 py-3" aria-label={`${NAME[active]} di ${patient.nome} ${patient.cognome}`}>
                <div className="max-w-5xl mx-auto flex items-center gap-3">
                    {!compact && <button onClick={() => (planHome && stepBack.current ? stepBack.current() : (planHome || onBack)())} className="nav-back vw-chip !px-0 w-10 !h-10 justify-center flex-none" aria-label={backLabel} title={backLabel}>
                        <i className="ph ph-caret-left"></i>
                    </button>}
                    <h2 className="flex-none text-[17px] font-semibold text-[color:var(--ink)]">{NAME[active]}</h2>
                    <div ref={setSlot} className="min-w-0 flex-1 flex"></div>
                    {next && !compact && (
                        <button onClick={() => setActive(next)} className="vw-chip flex-none">
                            Poi {NAME[next].toLowerCase()} <i className="ph ph-arrow-right"></i>
                        </button>
                    )}
                </div>
            </div>
            <div className="flex-1">
                <StepBack.Provider value={stepBack}>
                    <BarSlot.Provider value={slot}>
                        <FootSlot.Provider value={{ el: footEl, exit: planHome || onBack, after: next ? { label: NAME[next].toLowerCase(), go: () => setActive(next) } : null }}>{children}</FootSlot.Provider>
                    </BarSlot.Provider>
                </StepBack.Provider>
            </div>
            {compact && <div ref={setFootEl} className="ph-foot"></div>}
        </div>
    );
};
