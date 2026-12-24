import { NavSlot, StepBack } from '../../../../stile/PatientNav';
import { getSchede } from '../logic/trainingModel';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { AiPage } from '../../../../ai/aiPage';
import { stepDir, GuidedBar } from '../../shared/GuidedParts';
import { guidedCss } from '../../shared/guidedStyles';
import { statusById } from '../../shared/planCommon';
import { isBlankPlan } from '../logic/trainingModel';
import { SetupStep } from './SetupStep';
import { ProgramStep } from './ProgramStep';
import { DeliverStep } from './DeliverStep';
import { PlanPanel } from './PlanPanel';
import { BookModal } from './BookModal';
import { MeasuresModal } from '../../MeasuresModal';
import { HelpModal } from './HelpModal';
import { useCompact } from '../../../../hooks/useCompact';
import { ActionSheet } from '../../../mobile/MobileChrome';
import { goalShort, levelShort, schedaLabel } from './trainingGuidedLogic';
import { DalPazienteCtx, Lato, Richiamo, useStatoDalPaziente } from '../../shared/DalPaziente';

// Training — un'unica schermata guidata, uguale alla Dieta. Gerarchia (dall'alto):
//  1. testata: la scheda (nome · data · stato) + Libro schede e Aiuto AI
//  2. i 3 passi: Obiettivo → Scheda → Consegna, ognuno con un riepilogo
//  3. il contenuto del passo, con i suoi strumenti

const STEPS = [
    { id: 'setup', n: 1, label: 'Obiettivo' },
    { id: 'program', n: 2, label: 'Scheda' },
    { id: 'deliver', n: 3, label: 'Consegna' },
];
const ORDER = ['setup', 'program', 'deliver'];

export const TrainingGuided = ({
    patient,
    db,
    onUpdateDb,
    schedaId,
    header,
    setHeader,
    weeks,
    setWeeks,
    openScheda,
    newScheda,
    duplicateScheda,
    deleteScheda,
    loadScheda,
    ops,
    exerciseDB,
    suggestions,
    massimali,
    analysisCtx,
    profile,
    book,
    setBook,
    onExercises,
    onTools,
    onProgression,
    onAnalysis,
    onPrint,
}) => {
    const blank = isBlankPlan(weeks);
    const [step, setStep] = useState(blank ? 'setup' : 'program');
    const [planOpen, setPlanOpen] = useState(false);
    const [bookOpen, setBookOpen] = useState(false);
    const [measuresOpen, setMeasuresOpen] = useState(false);
    const [helpOpen, setHelpOpen] = useState(false);
    const ai = useContext(AiPage); // Nuovo: il riquadro si apre dalla barra
    const compact = useCompact(639);
    const [menuOpen, setMenuOpen] = useState(false);
    const dalPaziente = useStatoDalPaziente({ patient, tipo: 'allenamento', nomi: weeks.flatMap((w) => w.days.flatMap((d) => d.exercises.map((e) => e.name))), weeks, setWeeks });

    // Nuovo: le schede del paziente nel menu a sinistra, e la freccia in alto torna al passo prima
    const nuovo = !!useContext(NavSlot);
    const schede = nuovo && !blank
        ? [...getSchede(patient)].sort((a, b) => String(b.data).localeCompare(String(a.data))).map((x) => ({
              id: x.id,
              on: x.id === schedaId,
              label: x.data ? new Date(x.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Senza data',
              note: x.titolo || statusById(x.stato).label.toLowerCase(),
              onPick: () => openScheda(x.id),
          }))
        : undefined;
    const stepBack = useContext(StepBack);
    useEffect(() => {
        if (!stepBack) return;
        const prev = { deliver: 'program', program: 'setup' }[step];
        stepBack.current = prev ? () => setStep(prev) : null;
        return () => { stepBack.current = null; };
    });

    // cambiando scheda si riparte dal passo giusto
    useEffect(() => {
        setStep(isBlankPlan(weeks) ? 'setup' : 'program');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [schedaId]);

    const st = statusById(header.stato);
    const idx = ORDER.indexOf(step);
    const prevIdx = useRef(idx);
    const dir = stepDir(prevIdx.current, idx);
    useEffect(() => {
        prevIdx.current = idx;
    }, [idx]);
    const nDays = weeks.reduce((n, w) => n + w.days.length, 0);
    const setupDone = !!header.tipo && !!header.livello;
    const sub = {
        setup: setupDone ? [goalShort(header.tipo), levelShort(header.livello)].filter(Boolean).join(' · ') || 'impostato' : 'da impostare',
        program: blank ? 'vuota' : `${weeks.length} ${weeks.length === 1 ? 'sett.' : 'sett.'} · ${nDays} sedute`,
        deliver: st.label,
    };

    const progress = (((!!header.tipo && !!header.livello) ? 1 : 0) + (blank ? 0 : 1) + (['pending', 'delivery', 'active'].includes(st.id) ? 1 : 0)) / 3;

    const applyAi = ({ scheda, mode }) => {
        if (mode === 'replace') {
            setWeeks(scheda.weeks);
            setHeader({ ...header, titolo: scheda.titolo || header.titolo, obiettivo: scheda.obiettivo || header.obiettivo, tipo: scheda.tipo || header.tipo, livello: scheda.livello || header.livello });
        } else loadScheda(scheda);
        setStep('program');
    };

    return (
        <DalPazienteCtx.Provider value={dalPaziente}>
        <div className="dg-root">
            <style>{guidedCss}</style>

            <GuidedBar current={step} onGo={setStep} steps={STEPS} groups={schede?.some((g) => g.on) ? schede : undefined} onMore={() => setMenuOpen(true)} />

            <div className="dg-body" data-step={step}>
                {step !== 'deliver' && <Richiamo />}
                <div key={step} className={dir}>
                {step === 'setup' && <SetupStep header={header} setHeader={setHeader} weeks={weeks} setWeeks={setWeeks} onDone={() => setStep('program')} />}
                {step === 'program' && (
                    <ProgramStep onBook={() => setBookOpen(true)}
                        planName={header.titolo || ''}
                        onPlanName={(titolo) => setHeader({ ...header, titolo })}
                        weeks={weeks}
                        setWeeks={setWeeks}
                        ops={ops}
                        exerciseDB={exerciseDB}
                        suggestions={suggestions}
                        massimali={massimali}
                        analysisCtx={analysisCtx}
                        onExercises={onExercises}
                        onTools={onTools}
                        onProgression={onProgression}
                        onAnalysis={onAnalysis}
                        onSetup={() => setStep('setup')}
                        onNext={() => setStep('deliver')}
                    />
                )}
                {step === 'deliver' && (
                    <DeliverStep db={db} patient={patient} schedaId={schedaId} onUpdateDb={onUpdateDb} weeks={weeks} header={header} setHeader={setHeader} massimali={massimali} profile={profile} onPrint={onPrint} onAnalysis={onAnalysis} onProgression={onProgression} onTools={onTools} onProgram={() => setStep('program')} />
                )}
                </div>
                {step !== 'deliver' && <Lato />}
            </div>

            {menuOpen && (
                <ActionSheet
                    title="Altro"
                    subtitle={[schedaLabel(header), st?.label].filter(Boolean).join(' · ')}
                    onClose={() => setMenuOpen(false)}
                    groups={[
                        [{ label: 'Nome, data, stato e altre schede', icon: 'ph-pencil-simple', onClick: () => setPlanOpen(true) }],
                        ai ? [] : [{ label: 'Aiuto AI', icon: 'ph-chat-circle-text', note: 'crea o rivedi la scheda', onClick: () => setHelpOpen(true) }],
                        [
                            { label: 'Database esercizi', icon: 'ph-list-magnifying-glass', onClick: onExercises },
                            { label: 'Massimali e calcolatori', icon: 'ph-calculator', onClick: onTools },
                            { label: 'Genera progressione', icon: 'ph-trend-up', onClick: onProgression },
                            { label: 'Analisi della scheda', icon: 'ph-chart-bar', onClick: onAnalysis },
                        ],
                        [
                            ...(dalPaziente && step !== 'deliver' ? [{ label: 'Dal paziente', icon: 'ph-device-mobile', note: 'carichi e note', onClick: () => dalPaziente.apri() }] : []),
                            { label: 'Libro schede', icon: 'ph-books', note: 'da riusare', onClick: () => setBookOpen(true) },
                            { label: 'Misure del paziente', icon: 'ph-ruler', onClick: () => setMeasuresOpen(true) },
                        ],
                    ]}
                />
            )}
            {planOpen && (
                <PlanPanel patient={patient} schedaId={schedaId} header={header} setHeader={setHeader} weeks={weeks} onOpen={openScheda} onNew={newScheda} onDuplicate={duplicateScheda} onDelete={deleteScheda} onClose={() => setPlanOpen(false)} />
            )}
            {measuresOpen && <MeasuresModal patient={patient} onClose={() => setMeasuresOpen(false)} />}
            {bookOpen && <BookModal patient={patient} header={header} weeks={weeks} book={book} setBook={setBook} setWeeks={setWeeks} loadScheda={loadScheda} onClose={() => setBookOpen(false)} />}
            {helpOpen && <HelpModal patient={patient} db={db} header={header} weeks={weeks} massimali={massimali} profile={profile} exerciseDB={exerciseDB} onApply={applyAi} onClose={() => setHelpOpen(false)} />}
            {ai?.[0] && <HelpModal page patient={patient} db={db} header={header} weeks={weeks} massimali={massimali} profile={profile} exerciseDB={exerciseDB} onApply={applyAi} onClose={() => ai[1](false)} />}
        </div>
        </DalPazienteCtx.Provider>
    );
};
