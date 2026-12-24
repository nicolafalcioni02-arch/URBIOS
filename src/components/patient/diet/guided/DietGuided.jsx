import React, { useContext, useEffect, useRef, useState } from 'react';
import { SuppCtx } from '../../../../stile/MicroPanel';
import { NavSlot, StepBack } from '../../../../stile/PatientNav';
import { GoalsStep } from './GoalsStep';
import { MenuStep } from './MenuStep';
import { DeliverStep } from './DeliverStep';
import { DietHelpModal } from './DietHelpModal';
import { RecipeModal } from './RecipeModal';
import { PlanLinkModal } from './PlanLinkModal';
import { DietBookModal } from './DietBookModal';
import { MeasuresModal } from '../../MeasuresModal';
import { addItems, applyGoals, applyTargets, goalsReady, makeIndependentVisit, planDateInfo, planLabel, planName, planSummaryOf, statusOf, todayIso, patchVisit, visiteConMisure, sumPct, sumDist, MEAL_PRESETS, isIndependent } from './guidedLogic';
import { PlanHome } from '../../../../stile/PatientNav';
import { guidedCss } from './guidedStyles';
import { AiPage } from '../../../../ai/aiPage';
import { stepDir, GuidedBar } from '../../shared/GuidedParts';
import { createPortal } from 'react-dom';
import { useCompact } from '../../../../hooks/useCompact';
import { ActionSheet } from '../../../mobile/MobileChrome';
import { ask } from '../../../ui/ask';
import { DalPazienteCtx, Lato, Richiamo, useStatoDalPaziente } from '../../shared/DalPaziente';

// Dieta — un'unica schermata guidata. Gerarchia (dall'alto):
//  1. testata: il piano (nome, data, stato) + gli strumenti globali (Libro diete, Aiuto AI)
//  2. i 3 passi del lavoro: Obiettivi → Menù → Consegna, ognuno con un'informazione di riepilogo
//  3. il contenuto del passo, con i suoi strumenti (database alimenti e analisi nel Menù; stampa e grafici nella Consegna)

const STEPS = [
    { id: 'goals', n: 1, label: 'Obiettivi' },
    { id: 'menu', n: 2, label: 'Menù' },
    { id: 'deliver', n: 3, label: 'Consegna' },
];
const ORDER = ['goals', 'menu', 'deliver'];

// Riquadro accanto a "Dieta": la stessa visita da cui gli Obiettivi prendono i dati; cliccando si cambia lì.
const VisitBox = ({ patient, visitId, none, onPick }) => {
    const visits = visiteConMisure(patient.visite);
    if (!visits.length) return null;
    const v = visits.find((x) => x.id === visitId);
    return (
        <button className="nv-visit" title="Scegli la visita da cui prendere i dati" onClick={onPick}>
            {v ? `Visita del ${new Date(v.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })}` : none ? 'Senza visita associata' : 'Scegli la visita'}
        </button>
    );
};

export const DietGuided = ({
    patient,
    db,
    onUpdateDb,
    listaVisite,
    visitaAttiva,
    selectedVisitaId,
    setSelectedVisitaId,
    calcData,
    setCalcData,
    targets,
    setTargets,
    dietDays,
    setDietDays,
    savedReports,
    foodDB,
    mealLibrary,
    setMealLibrary,
    dietBook,
    setDietBook,
    onFoods,
    onAnalysis,
    onChart,
    onPrint,
    onLaf,
    onActiveDay,
}) => {
    const configured = !!targets?.isConfigured;
    const nuovo = !!useContext(NavSlot);
    // le diete del paziente, elencate nel menu a sinistra (la più recente per prima)
    // elimina la dieta di quella data: un piano a sé sparisce, da una visita con misure si toglie solo la dieta
    const toHome = useContext(PlanHome);
    const deleteDiet = async (v) => {
        const alone = isIndependent(v);
        const giorno = new Date(planDateInfo(v).iso || v.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
        if (!(await ask(alone ? `Eliminare la dieta del ${giorno}? Non si può annullare.` : `Eliminare la dieta del ${giorno}? La visita con le sue misure resta. Non si può annullare.`))) return;
        const clean = (x) => {
            const { diet_calc_data, diet_targets, diet_plan_data, diet_saved_reports, diet_supplements, diet_notes, diet_meta, ...dettagli } = x.dettagli || {};
            const { dietSavedAt, ...visit } = x;
            return { ...visit, dietStatus: 'todo', dettagli };
        };
        onUpdateDb((prev) => ({
            ...prev,
            pazienti: prev.pazienti.map((p) => (p.id !== patient.id ? p : { ...p, visite: alone ? (p.visite || []).filter((x) => x.id !== v.id) : (p.visite || []).map((x) => (x.id === v.id ? clean(x) : x)) })),
        }));
        if (v.id !== selectedVisitaId) return;
        if (toHome) toHome();
        else setSelectedVisitaId(listaVisite.find((x) => x.id !== v.id)?.id ?? null);
    };
    const diete = nuovo && visitaAttiva
        ? [...listaVisite].sort((a, b) => String(planDateInfo(b).iso || b.data).localeCompare(String(planDateInfo(a).iso || a.data))).map((v) => {
              const d = planDateInfo(v);
              return {
                  id: v.id,
                  on: v.id === selectedVisitaId,
                  label: d.none ? 'Senza data' : new Date(d.iso).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }),
                  note: planName(v) || (planSummaryOf(v) === 'Piano vuoto' ? 'vuota' : statusOf(v).label.toLowerCase()),
                  onPick: () => setSelectedVisitaId(v.id),
                  onDelete: isIndependent(v) || v.dietStatus === 'draft' || planSummaryOf(v) !== 'Piano vuoto' ? () => deleteDiet(v) : undefined,
              };
          })
        : undefined;
    const [step, setStep] = useState(configured ? 'menu' : 'goals');
    const [helpOpen, setHelpOpen] = useState(false);
    const ai = useContext(AiPage); // Nuovo: la pagina si apre dalla barra, non da qui
    const [recipeFor, setRecipeFor] = useState(null); // { dayId, mealId }
    const [planOpen, setPlanOpen] = useState(false);
    const [pickVisit, setPickVisit] = useState(false);
    const [bookOpen, setBookOpen] = useState(false);
    const [measuresOpen, setMeasuresOpen] = useState(false);
    const compact = useCompact(639);
    const [menuOpen, setMenuOpen] = useState(false);
    const [newDate, setNewDate] = useState(todayIso());
    const [newNoDate, setNewNoDate] = useState(false);
    const dalPaziente = useStatoDalPaziente({ patient, tipo: 'dieta', nomi: dietDays.flatMap((d) => d.meals.map((m) => m.title)) });

    // cambiando piano si riparte dal passo giusto (obiettivi se il piano non è ancora impostato, altrimenti menù)
    useEffect(() => {
        const t = visitaAttiva?.dettagli?.diet_targets;
        setStep(t && t.isConfigured ? 'menu' : 'goals');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedVisitaId]);

    // un passo non ancora disponibile porta agli obiettivi, senza avvisi
    // Gli obiettivi si salvano da soli passando a un altro passo (solo se cambiati, per non toccare il menù senza motivo)
    const goalsSig = () => JSON.stringify([calcData.age, calcData.weight, calcData.height, calcData.sex, calcData.laf, calcData.kcalAdjustPct, calcData.macroTargets, calcData.distribution, calcData.formula, calcData.weightTarget, calcData.fatPct, calcData.guided, dietDays.map((d) => [d.id, d.laf])]); // anche aggiungere una giornata va applicato
    const entry = useRef({}); // com'erano gli obiettivi quando ci si è entrati, e di quale piano
    const ready = goalsReady(calcData) && (configured || !!calcData.guided?.activity);
    const sig = goalsSig();
    // di un piano già impostato l'obiettivo cambiato vale subito: chi esce dagli Obiettivi senza passare al Menù non lo perde
    useEffect(() => {
        if (step !== 'goals' || !configured || !ready || entry.current.id !== selectedVisitaId || entry.current.sig === sig) return;
        applyTargets({ calcData, setTargets, setDietDays });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sig, step]);
    const go = (id) => {
        if (id === 'goals') {
            if (step !== 'goals') entry.current = { id: selectedVisitaId, sig };
            return setStep(id);
        }
        if (step === 'goals' && ready && (!configured || sig !== entry.current.sig)) {
            applyGoals({ calcData, setCalcData, setTargets, setDietDays });
            return setStep(id);
        }
        setStep(configured ? id : 'goals');
    };

    // la freccia in alto torna al passo prima: Consegna, Menù, Obiettivi (poi alla pagina della Dieta)
    const stepBack = useContext(StepBack);
    useEffect(() => {
        if (!stepBack) return;
        const prev = { deliver: 'menu', menu: 'goals' }[step];
        stepBack.current = prev ? () => go(prev) : null;
        return () => { stepBack.current = null; };
    });

    // nessun piano: se ne crea uno INDIPENDENTE (non legato a una visita), con la data scelta o senza data
    const createPlan = () => {
        const v = makeIndependentVisit({ calcData, dateIso: newDate, noDate: newNoDate, targets, dietDays, savedReports });
        onUpdateDb((prev) => ({ ...prev, pazienti: prev.pazienti.map((p) => (p.id === patient.id ? { ...p, visite: [v, ...(p.visite || [])] } : p)) }));
        setSelectedVisitaId(v.id);
    };

    const applyAiPlan = ({ payload, mode, configured: wasConfigured }) => {
        if (mode === 'replace' || !dietDays.length) setDietDays(payload.diet_plan_data);
        else setDietDays((d) => [...d, ...payload.diet_plan_data]);
        if (!wasConfigured && payload.diet_calc_data) {
            setCalcData({ ...payload.diet_calc_data, guided: {} });
            setTargets(payload.diet_targets);
        }
        if ((payload.diet_supplements?.length || payload.diet_notes?.length) && selectedVisitaId) {
            onUpdateDb((prev) => ({
                ...prev,
                pazienti: prev.pazienti.map((p) =>
                    p.id !== patient.id
                        ? p
                        : {
                              ...p,
                              visite: (p.visite || []).map((v) =>
                                  v.id !== selectedVisitaId
                                      ? v
                                      : {
                                            ...v,
                                            dettagli: {
                                                ...v.dettagli,
                                                ...(payload.diet_supplements?.length && { diet_supplements: payload.diet_supplements }),
                                                ...(payload.diet_notes?.length && { diet_notes: payload.diet_notes }),
                                            },
                                        }
                              ),
                          }
                ),
            }));
        }
        setStep('menu');
    };

    // Nuovo: obiettivo e attività scelti nel riquadro AI diventano gli Obiettivi del piano
    const aiGoals = (goal, activity) => applyGoals({
        calcData: {
            ...calcData,
            laf: activity.laf,
            kcalAdjustPct: goal.adj,
            macroTargets: sumPct(calcData.macroTargets) === 100 ? calcData.macroTargets : { c: 50, p: 20, f: 30 },
            distribution: sumDist(calcData.distribution) === 100 ? calcData.distribution : MEAL_PRESETS[5],
            guided: { ...(calcData.guided || {}), activity: activity.id, goal: goal.id },
        },
        setCalcData,
        setTargets,
        setDietDays,
    });

    // pasti e tipo di dieta scelti nel riquadro: se gli Obiettivi ci sono già si riapplicano
    const aiPlanPatch = (patch) => {
        const next = { ...calcData, ...patch };
        if (targets?.isConfigured) applyGoals({ calcData: next, setCalcData, setTargets, setDietDays });
        else setCalcData(next);
    };

    const st = visitaAttiva ? statusOf(visitaAttiva) : null;
    // transizione laterale tra i passi e avanzamento del lavoro
    const idx = ORDER.indexOf(step);
    const prevIdx = useRef(idx);
    const dir = stepDir(prevIdx.current, idx);
    useEffect(() => {
        prevIdx.current = idx;
    }, [idx]);
    const hasFood = dietDays.some((d) => d.meals.some((m) => m.items.length));
    const progress = ((configured ? 1 : 0) + (hasFood ? 1 : 0) + (st && ['pending', 'delivery', 'active'].includes(st.id) ? 1 : 0)) / 3;
    const sub = {
        goals: configured ? `${Math.round(targets.kcal).toLocaleString('it-IT')} kcal` : 'da impostare',
        menu: !configured ? 'dopo gli obiettivi' : dietDays.length ? `${dietDays.length} ${dietDays.length === 1 ? 'giorno' : 'giorni'}` : 'vuoto',
        deliver: st ? st.label : '',
    };

    return (
        <DalPazienteCtx.Provider value={dalPaziente}>
        <div className="dg-root">
            <style>{guidedCss}</style>

            {/* 1 · Testata: il piano e gli strumenti globali · 2 · I passi del lavoro */}
            <GuidedBar
                current={step}
                onGo={go}
                groups={diete}
                extra={nuovo && visitaAttiva ? <VisitBox patient={patient} visitId={calcData.dataVisitId} none={!!calcData.dataScelta} onPick={() => { go('goals'); setPickVisit(true); }} /> : null}
                onMore={() => setMenuOpen(true)}
                steps={visitaAttiva ? STEPS.map((s) => ({ ...s, locked: s.id !== 'goals' && !configured && !ready })) : []}
            />

            {/* 3 · Il passo */}
            <div className="dg-body" data-step={step}>
                {step !== 'deliver' && <Richiamo />}
                {!visitaAttiva ? (
                    <div className="max-w-xl mx-auto text-center dg-in py-10">
                        <div className="mx-auto w-16 h-16 rounded-full grid place-items-center text-3xl" style={{ background: 'var(--soft)' }}>
                            <i className="ph ph-fork-knife"></i>
                        </div>
                        <h2 className="dg-h mt-5">Piano alimentare per {patient.nome}</h2>
                        <p className="dg-sub">Crea un piano indipendente: non serve una visita. Potrai collegarlo a una visita più avanti, quando vuoi.</p>
                        <div className="flex items-center justify-center gap-3 flex-wrap mt-5">
                            <input type="date" className="fld !w-auto" disabled={newNoDate} value={newDate} onChange={(e) => setNewDate(e.target.value)} aria-label="Data del piano" />
                            <label className="flex items-center gap-2 text-[14px] cursor-pointer">
                                <input type="checkbox" className="w-4 h-4" checked={newNoDate} onChange={(e) => setNewNoDate(e.target.checked)} />
                                Senza data
                            </label>
                        </div>
                        <button className="vw-next mt-5" onClick={createPlan}>
                            Crea il piano <i className="ph ph-arrow-right"></i>
                        </button>
                        <p className="dg-hint mt-6">
                            Oppure parti da una dieta già fatta: <button className="dg-link" onClick={() => setBookOpen(true)}>apri il Libro diete</button>.
                        </p>
                    </div>
                ) : (
                    <div key={step} className={dir}>
                        {step === 'goals' && (
                            <GoalsStep
                                patient={patient}
                                dietDays={dietDays}
                                calcData={calcData}
                                setCalcData={setCalcData}
                                setTargets={setTargets}
                                setDietDays={setDietDays}
                                targets={targets}
                                onLaf={onLaf}
                                pickVisit={pickVisit}
                                onVisitPicker={() => setPickVisit(false)}
                            />
                        )}
                        {step === 'menu' && configured && (
                            <SuppCtx.Provider value={{ patient, visit: visitaAttiva, onUpdateDb }}>
                            <MenuStep
                                calcData={calcData}
                                targets={targets}
                                dietDays={dietDays}
                                setDietDays={setDietDays}
                                foodDB={foodDB}
                                mealLibrary={mealLibrary || []}
                                setMealLibrary={setMealLibrary}
                                onLaf={onLaf}
                                onFoods={onFoods}
                                onAnalysis={onAnalysis}
                                onActiveDay={onActiveDay}
                                onRecipe={(dayId, mealId) => setRecipeFor({ dayId, mealId })}
                                onGoals={() => go('goals')}
                                onNext={() => setStep('deliver')}
                            />
                            </SuppCtx.Provider>
                        )}
                        {step === 'deliver' && configured && (
                            <DeliverStep
                                db={db}
                                patient={patient}
                                targets={targets}
                                dietDays={dietDays}
                                visitaAttiva={visitaAttiva}
                                onUpdateDb={onUpdateDb}
                                onPrint={onPrint}
                                onAnalysis={onAnalysis}
                                onChart={onChart}
                                onMenu={() => setStep('menu')}
                            />
                        )}
                    </div>
                )}
                {step !== 'deliver' && <Lato />}
            </div>

            {menuOpen && createPortal(
                <ActionSheet
                    title="Altro"
                    subtitle={visitaAttiva ? [planLabel(visitaAttiva), st?.label].filter(Boolean).join(' · ') : 'Strumenti e archivio'}
                    onClose={() => setMenuOpen(false)}
                    groups={[
                        [
                            ...(visitaAttiva ? [{ label: 'Nome, data e stato del piano', icon: 'ph-pencil-simple', onClick: () => setPlanOpen(true) }] : []),
                        ],
                        ai ? [] : [{ label: 'Aiuto AI', icon: 'ph-chat-circle-text', note: 'crea o rivedi la dieta', onClick: () => setHelpOpen(true) }],
                        [
                            { label: 'Database alimenti', icon: 'ph-database', onClick: onFoods },
                            { label: 'Analisi nutrienti', icon: 'ph-stethoscope', onClick: onAnalysis },
                        ],
                        [
                            ...(dalPaziente && step !== 'deliver' ? [{ label: 'Dal paziente', icon: 'ph-device-mobile', note: 'pasti e note', onClick: () => dalPaziente.apri() }] : []),
                            { label: 'Libro diete', icon: 'ph-books', note: 'da riusare', onClick: () => setBookOpen(true) },
                            { label: 'Misure del paziente', icon: 'ph-ruler', onClick: () => setMeasuresOpen(true) },
                        ],
                    ]}
                />,
                document.body
            )}
            {recipeFor && (
                <RecipeModal
                    patient={patient}
                    db={db}
                    foodDB={foodDB}
                    mealLibrary={mealLibrary || []}
                    setMealLibrary={setMealLibrary}
                    onAdd={(items) => setDietDays((d) => addItems(d, recipeFor.dayId, recipeFor.mealId, items))}
                    onClose={() => setRecipeFor(null)}
                />
            )}
            {planOpen && visitaAttiva && (
                <PlanLinkModal
                    patient={patient}
                    listaVisite={listaVisite}
                    visitaAttiva={visitaAttiva}
                    selectedVisitaId={selectedVisitaId}
                    setSelectedVisitaId={setSelectedVisitaId}
                    calcData={calcData}
                    targets={targets}
                    dietDays={dietDays}
                    savedReports={savedReports}
                    onUpdateDb={onUpdateDb}
                    onClose={() => setPlanOpen(false)}
                />
            )}
            {measuresOpen && <MeasuresModal patient={patient} onClose={() => setMeasuresOpen(false)} />}
            {bookOpen && (
                <DietBookModal
                    patient={patient}
                    visitaAttiva={visitaAttiva}
                    calcData={calcData}
                    targets={targets}
                    dietDays={dietDays}
                    dietBook={dietBook || []}
                    setDietBook={setDietBook}
                    setDietDays={setDietDays}
                    setSelectedVisitaId={setSelectedVisitaId}
                    onUpdateDb={onUpdateDb}
                    onClose={() => setBookOpen(false)}
                />
            )}
            {helpOpen && <DietHelpModal patient={patient} calcData={calcData} targets={targets} dietDays={dietDays} foodDB={foodDB} db={db} onClose={() => setHelpOpen(false)} onApply={applyAiPlan} />}
            {ai?.[0] && <DietHelpModal page onGoals={aiGoals} onPlan={aiPlanPatch} onData={(patch) => setCalcData((c) => ({ ...c, ...patch }))} patient={patient} calcData={calcData} targets={targets} dietDays={dietDays} foodDB={foodDB} db={db} onClose={() => ai[1](false)} onApply={applyAiPlan} />}
        </div>
        </DalPazienteCtx.Provider>
    );
};
