import React, { useEffect, useState } from 'react';
import { ClinicalFolder } from '../../../components/patient/ClinicalFolder';
import { HistoryView } from '../../../components/patient/history/HistoryView';
import { NewVisitView } from '../../newVisit/NewVisitView';
import { TrainingPlan } from '../../../components/patient/training/TrainingPlan';
import { DietPlan } from '../../../components/patient/diet/DietPlan';
import { professionalFor } from '../../../storage/example/example';
import { DallApp } from '../../../components/patient/dallApp/DallApp';

export const PatientTabContent = ({
    configA,
    configB,
    db,
    dietViewMode,
    onAi, onImport, onNewVisit,
    handleFinalizeVisit,
    onDone,
    updateDraftMany,
    visitStart,
    visitStartId = null,
    visitKey = 0,
    onUpdateDb,
    onOpenDiet,
    onOpenTraining,
    onOpenChef,
    patient,
    setConfigA,
    setConfigB,
    setDietViewMode,
    updateDraft,
    updatePatientInfo,
    onElimina,
    view,
    visitDraft,
    widgetsPad = false,
    readOnly = false,
    onUsaPeso,
    onOpenUpdates,
}) => {
    // Nuova visita, una volta aperta, resta montata (solo nascosta): cambiare scheda per guardare lo storico non fa perdere il lavoro
    const [visitOpened, setVisitOpened] = useState(view === 'visit');
    useEffect(() => {
        if (view === 'visit') setVisitOpened(true);
    }, [view]);

    return (
        <div className={`flex-1 overflow-y-auto relative ${['visit', 'diet', 'Allenamento'].includes(view) ? '' : 'p-4 md:p-8'} ${widgetsPad ? 'wd-padded' : ''} ${view === 'history' ? 'hs-tab' : ''} ${view === 'history' || view === 'info' || view === 'app' ? 'm-sotto' : ''}`}>
            {view === 'info' && <ClinicalFolder patient={patient} updatePatientInfo={updatePatientInfo} professionalData={professionalFor(patient, db)} onElimina={onElimina} />}

            {view === 'app' && <DallApp db={db} patient={patient} onUpdateDb={onUpdateDb} readOnly={readOnly} onUsaPeso={onUsaPeso} onApriAggiornamenti={onOpenUpdates} />}

            {view === 'history' && <HistoryView onNewVisit={onNewVisit} patient={patient} events={(db?.chef_menus || []).filter((m) => m.patientId === patient.id)} recipes={Object.fromEntries((db?.diet_meal_library || []).filter((r) => r.kind === 'ricetta').map((r) => [r.id, r.title]))} onOpenChef={onOpenChef} onUpdateDb={onUpdateDb} onOpenDiet={onOpenDiet} onOpenTraining={onOpenTraining} prof={professionalFor(patient, db)} onImport={onImport} />}

            {(visitOpened || view === 'visit') && (
                <div hidden={view !== 'visit'} className="h-full">
                <NewVisitView
                    key={visitKey}
                    onAi={onAi}
                    initialMode={visitStart}
                    initialVisitId={visitStartId}
                    updateDraftMany={updateDraftMany}
                    patient={patient}
                    visitDraft={visitDraft}
                    updateDraft={updateDraft}
                    updatePatientInfo={updatePatientInfo}
                    handleFinalizeVisit={handleFinalizeVisit}
                    configA={configA}
                    setConfigA={setConfigA}
                    configB={configB}
                    setConfigB={setConfigB}
                    db={db}
                    onUpdateDb={onUpdateDb}
                    onDone={onDone}
                />
                </div>
            )}

            {/* --- ECCO IL BLOCCO ALLENAMENTO REINSERITO --- */}
            {view === 'Allenamento' && (
                <TrainingPlan patient={patient} onUpdateDb={onUpdateDb} db={db} />
            )}

            {view === 'diet' && <DietPlan patient={patient} onUpdateDb={onUpdateDb} db={db} />}
        </div>
    );
};
