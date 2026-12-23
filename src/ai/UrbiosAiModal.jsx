import React, { useEffect, useMemo, useState } from 'react';
import { activeQuestions } from './interview';
import { buildPrompt, newRequestId } from './promptBuilder';
import { parseAiResponse } from './responseParser';
import { GROUP_ICON, SECTIONS } from './fieldRegistry';
import { AiTextTools } from './AiTextTools';
import { AiScreen, Avviso, Chiedi, Fatto, Incolla, Note, Presentazione, chiudi, indietro, usePasso } from './AiScreen';
import { DietReview } from './DietReview';
import { dietContext } from './dietSection';
import { TrainingReview } from './TrainingReview';
import { trainingContext } from './trainingSection';
import { mergeAnswers, prefillAnswers } from './prefill';
import { makeIndependentVisit, todayIso } from '../components/patient/diet/guided/guidedLogic';
import { defaultDB as defaultExerciseDB } from '../components/patient/training/data/defaultExerciseDB';
import { defaultFoodDB } from '../components/patient/diet/data/defaultFoodDB';

// URBIOS AI — workflow guidato: intervista → misure → prompt → risposta → anteprima → fatto.
// Il professionista non scrive nei campi: risponde alle domande, misura, copia/incolla.

const MEASURES = [
    { key: 'peso', label: 'Peso', unit: 'kg' },
    { key: 'altezza', label: 'Altezza', unit: 'cm' },
    { key: 'cm_vita_min', label: 'Vita', unit: 'cm' },
    { key: 'cm_fianchi_max', label: 'Fianchi', unit: 'cm' },
    { key: 'cm_collo', label: 'Collo', unit: 'cm' },
    { key: 'cm_torace', label: 'Torace', unit: 'cm' },
    { key: 'pa_max', label: 'Pressione max', unit: 'mmHg' },
    { key: 'pa_min', label: 'Pressione min', unit: 'mmHg' },
    { key: 'hr', label: 'Frequenza cardiaca', unit: 'bpm' },
    { key: 'spo2', label: 'SpO2', unit: '%' },
];

const STYLE = `
.uai-chip { display:inline-flex; align-items:center; min-height:42px; padding:0 16px; border-radius:999px; border:1px solid var(--line); background:var(--surface,#fff); font-size:14px; font-weight:500; cursor:pointer; transition:all .2s; }
.uai-chip.on { background: var(--ink); color:#fff; border-color: var(--ink); }
.uai-bar { height:4px; border-radius:99px; background:var(--soft); overflow:hidden; }
.uai-bar > i { display:block; height:100%; background:var(--ink); border-radius:99px; transition:width .5s var(--ease, ease); }
`;

const conta = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;

const store = (k, v) => {
    try {
        if (v === undefined) sessionStorage.removeItem(k);
        else sessionStorage.setItem(k, JSON.stringify(v));
    } catch {
        /* storage non disponibile: si lavora in memoria */
    }
};
const load = (k, fb) => {
    try {
        const v = sessionStorage.getItem(k);
        return v ? JSON.parse(v) : fb;
    } catch {
        return fb;
    }
};

export const UrbiosAiModal = ({ patient, visitDraft, db, avvisato, onClose, onApplyPatient, onApplyDraft, onGoVisit, onGoTraining, onGoDiet }) => {
    const key = `urbios-ai:${patient.id}`;
    const saved = useMemo(() => load(key, {}), [key]);

    const ordine = ['intro', ...(avvisato ? [] : ['avviso']), 'scelta', 'intervista', 'misure', 'prompt', 'risposta', 'anteprima', 'fatto'];
    const ripresa = saved.phase || 'scelta';
    const [phase, setPhase, verso, setVerso] = usePasso(ordine);
    // risposte già note (scheda, ultima visita, sessioni AI precedenti): l'intervista parte già compilata, basta confermare
    const prefill = useMemo(() => prefillAnswers(patient), [patient?.id]); // eslint-disable-line react-hooks/exhaustive-deps
    const [answers, setAnswers] = useState({ ...prefill.answers, ...(saved.answers || {}) });
    const [skipFilled, setSkipFilled] = useState(!!saved.skipFilled);
    const [qi, setQi] = useState(saved.qi || 0);
    const [sections, setSections] = useState(saved.sections || ['anagrafica', 'visita']);
    const [measures, setMeasures] = useState(() => Object.fromEntries(MEASURES.map((m) => [m.key, visitDraft[m.key] ?? ''])));
    const [dietOpts, setDietOpts] = useState(saved.dietOpts || { days: 3, supplements: true, includeFoodList: true, target: 'visit', date: todayIso(), noDate: false });
    const [dietPayload, setDietPayload] = useState(null);
    const [trainingOpts, setTrainingOpts] = useState(saved.trainingOpts || { weeks: 4, deload: true, includeExerciseList: true });
    const [trainingPayload, setTrainingPayload] = useState(null);
    const [requestId, setRequestId] = useState(saved.requestId || newRequestId());
    const [copiata, setCopiata] = useState(false);
    const [app, setApp] = useState(null); // l'AI aperta come app, per il link di riserva
    const [extra, setExtra] = useState(''); // richieste libere per l'AI, entrano nel prompt
    const [pasted, setPasted] = useState('');
    const [result, setResult] = useState(null);
    const [selected, setSelected] = useState({});
    const [applied, setApplied] = useState(null);

    const foodDB = useMemo(() => (db?.diet_food_db?.length ? db.diet_food_db : defaultFoodDB), [db?.diet_food_db]);
    const exerciseDB = useMemo(() => (db?.training_exercise_db?.length ? db.training_exercise_db : defaultExerciseDB), [db?.training_exercise_db]);
    const questions = useMemo(() => activeQuestions(answers, patient, sections), [answers, patient, sections]);
    const isPrefilled = (id) => !!prefill.answers[id] && answers[id] === prefill.answers[id];
    const askQs = skipFilled ? questions.filter((x) => !isPrefilled(x.id)) : questions;
    const q = askQs[Math.min(qi, askQs.length - 1)];
    const filledCount = questions.filter((x) => isPrefilled(x.id)).length;

    useEffect(() => {
        if (phase === 'intro' || phase === 'avviso' || phase === 'fatto') return; // non si perde il punto a cui si era
        store(key, { phase: phase === 'anteprima' ? 'risposta' : phase, answers, qi, sections, requestId, dietOpts, trainingOpts, skipFilled });
    }, [key, phase, answers, qi, sections, requestId, dietOpts, trainingOpts, skipFilled]);

    // il prompt tiene conto di quanto misurato, anche se non ancora scritto nella bozza
    const prompt = useMemo(() => {
        if (phase !== 'prompt' && phase !== 'risposta') return '';
        const draft = { ...visitDraft };
        Object.entries(measures).forEach(([k, v]) => {
            if (String(v).trim()) draft[k] = v;
        });
        return buildPrompt({ patient, visitDraft: draft, db, answers, questions, sections, requestId, foodDB, dietOpts, exerciseDB, trainingOpts, extra });
    }, [phase, patient, visitDraft, db, answers, questions, sections, requestId, measures, foodDB, dietOpts, exerciseDB, trainingOpts, extra]);

    const answered = questions.filter((x) => (answers[x.id] || '').trim()).length;

    const setAnswer = (id, text) => setAnswers((a) => ({ ...a, [id]: text }));
    const toggleChip = (id, chip) => {
        const cur = (answers[id] || '').trim();
        const parts = cur ? cur.split(/,\s*/) : [];
        const next = parts.includes(chip) ? parts.filter((p) => p !== chip) : [...parts, chip];
        setAnswer(id, next.join(', '));
    };

    const goMeasures = () => setPhase('misure');
    const saveMeasures = () => {
        const clean = Object.fromEntries(Object.entries(measures).filter(([, v]) => String(v).trim()).map(([k, v]) => [k, String(v).replace(',', '.')]));
        if (Object.keys(clean).length) onApplyDraft(clean);
        setRequestId(newRequestId());
        setPhase('prompt');
    };

    const readResponse = () => {
        const r = parseAiResponse(pasted, { patient, visitDraft, db, requestId, foodDB, exerciseDB });
        setResult(r);
        setSelected(Object.fromEntries(r.changes.map((c) => [c.id, c.selected])));
        setDietPayload(null);
        setTrainingPayload(null);
        if (r.ok) setPhase('anteprima');
    };

    const apply = () => {
        const chosen = (result?.changes || []).filter((c) => selected[c.id]);
        const pat = Object.fromEntries(chosen.filter((c) => c.scope === 'anagrafica').map((c) => [c.key, c.new]));
        const vis = Object.fromEntries(chosen.filter((c) => c.scope === 'visita').map((c) => [c.key, c.new]));
        if (result?.training && trainingPayload) pat.allenamento = trainingPayload.allenamento;
        if (result?.diet && dietPayload && dietOpts.target === 'independent') {
            // piano alimentare indipendente: non entra nella bozza della visita, ma in un proprio contenitore
            const v = makeIndependentVisit({ calcData: dietPayload.payload.diet_calc_data || { weight: visitDraft.peso }, dateIso: dietOpts.date, noDate: dietOpts.noDate, targets: dietPayload.payload.diet_targets, dietDays: dietPayload.payload.diet_plan_data, savedReports: [] });
            v.dettagli = { ...v.dettagli, diet_supplements: dietPayload.payload.diet_supplements, diet_notes: dietPayload.payload.diet_notes };
            pat.visite = [v, ...(patient.visite || [])];
        } else if (result?.diet && dietPayload) Object.assign(vis, dietPayload.payload);
        const mem = mergeAnswers(patient, answers);
        if (mem) pat.ai_answers = mem;
        if (Object.keys(pat).length) onApplyPatient(pat);
        if (Object.keys(vis).length) onApplyDraft(vis);
        store(key, undefined);
        setApplied(chosen);
    };

    const restart = () => {
        store(key, undefined);
        setAnswers({});
        setQi(0);
        setPasted('');
        setResult(null);
        setApplied(null);
        setRequestId(newRequestId());
        setPhase('scelta');
    };

    const dietItems = result?.diet && dietPayload ? dietPayload.payload.diet_plan_data.reduce((n, d) => n + d.meals.reduce((k, ml) => k + ml.items.length, 0), 0) : 0;
    const draftHasData = !!applied?.some((c) => c.scope === 'visita') || (!!(result?.diet && dietPayload) && dietOpts.target !== 'independent');
    const goDest = draftHasData
        ? { go: onGoVisit, label: 'Vai alla visita' }
        : result?.diet && dietPayload
          ? { go: onGoDiet || onGoVisit, label: 'Vai alla dieta' }
          : result?.training && trainingPayload
            ? { go: onGoTraining, label: 'Vai all’allenamento' }
            : { go: onGoVisit, label: 'Vai alla visita' };
    const trainItems = result?.training && trainingPayload ? trainingPayload.exercisesCount : 0;
    const trainCtx = useMemo(() => trainingContext(patient), [patient]);
    const selCount = Object.values(selected).filter(Boolean).length + (dietItems ? 1 : 0) + (trainItems ? 1 : 0);
    const dietCtx = useMemo(() => dietContext(patient, visitDraft), [patient, visitDraft]);
    const groups = result ? [...new Set(result.changes.map((c) => c.group))] : [];

    const byGroup = applied ? [...new Set(applied.map((c) => c.group))] : [];
    const i = ordine.indexOf(phase);
    const avanti = () => setPhase(ordine[i + 1]);
    const domanda = (n) => { setVerso(n < qi ? 'indietro' : 'avanti'); setQi(n); };
    const chiuso = result && !result.ok ? result.fatal : '';
    const asked = (ai, dove) => {
        setCopiata(true);
        setApp(dove === 'app' ? ai : null);
        setPhase('risposta');
    };

    let left = indietro(() => setPhase(ordine[i - 1]));
    if (phase === 'scelta') left = null;
    let main = null;
    if (phase === 'intro') {
        left = chiudi(onClose);
        main = ['Iniziamo', () => setPhase(avvisato ? ripresa : 'avviso')];
    } else if (phase === 'avviso') {
        main = ['Ho capito, continua', () => setPhase(ripresa)];
    } else if (phase === 'scelta') {
        main = ['Inizia', () => { setQi(0); setPhase(askQs.length ? 'intervista' : 'misure'); }, !sections.length];
    } else if (phase === 'intervista') {
        if (qi > 0) left = indietro(() => domanda(qi - 1));
        else left = indietro(() => setPhase('scelta'));
        main = [qi < askQs.length - 1 ? 'Avanti' : 'Alle misure', () => (qi < askQs.length - 1 ? domanda(qi + 1) : goMeasures())];
    } else if (phase === 'misure') {
        main = ['Registra e continua', saveMeasures];
    } else if (phase === 'prompt') {
        main = ['Ho già la risposta', () => setPhase('risposta'), false, 'chiaro'];
    } else if (phase === 'risposta') {
        main = ['Leggi la risposta', readResponse, !pasted.trim()];
    } else if (phase === 'anteprima') {
        main = [`Applica ${conta(selCount, 'campo', 'campi')}`, () => { apply(); setPhase('fatto'); }, !selCount];
    } else if (phase === 'fatto') {
        left = { icona: 'ph-arrow-counter-clockwise', nome: 'Nuova sessione', fn: restart };
        main = [goDest.label, () => { goDest.go(); onClose(); }];
    }

    return (
        <AiScreen nome={`URBIOS AI · ${patient.nome} ${patient.cognome || ''}`} punti={ordine.length - 1} at={Math.min(i, ordine.length - 2)} chiave={phase === 'intervista' ? `q-${q?.id}` : phase} verso={verso} onClose={onClose} left={left} main={main} largo={phase === 'anteprima'}>
            <style>{STYLE}</style>
            {phase === 'intro' && (
                <Presentazione
                    scena={{ da: [['ph-chats-circle', 'Intervista'], ['ph-ruler', 'Misure'], ['ph-clock-counter-clockwise', 'Storia']], a: [['Anagrafica', 'compilata'], ['Visita', 'compilata'], ['Piano e scheda', 'pronti']] }}
                    titolo={`La visita di ${patient.nome}, compilata con l’AI`}
                    sotto="Fai le domande, scrivi le misure e l’AI ordina tutto nei campi giusti. Prima di scrivere nella scheda controlli tu."
                    passi={['Rispondi alle domande e misuri', 'L’AI risponde e tu copi la risposta', 'Controlli campo per campo, poi applichi']} />
            )}
            {phase === 'avviso' && <Avviso />}
                {/* ---------- SCELTA ---------- */}
                {phase === 'scelta' && (
                    <div className="flex flex-col">
                        <h2 >Cosa vuoi che l’AI prepari?</h2>
                        <p className="text-[14.5px] text-[color:var(--muted)] mt-1">In base alla scelta ti farò le domande giuste. Puoi sceglierne più di una.</p>
                        <div className="mt-6 grid gap-2.5">
                            {SECTIONS.map((s) => {
                                const on = sections.includes(s.id);
                                return (
                                    <button
                                        key={s.id}
                                        disabled={!s.ready}
                                        onClick={() => setSections(on ? sections.filter((x) => x !== s.id) : [...sections, s.id])}
                                        className="flex items-center gap-3 p-4 rounded-2xl border text-left disabled:opacity-45 transition-all"
                                        style={{ borderColor: on ? 'var(--ink)' : 'var(--line)', background: '#fff', boxShadow: on ? '0 6px 18px rgba(18,19,23,.08)' : 'none' }}
                                    >
                                        <i className={`ph ${s.icon} text-2xl`}></i>
                                        <span className="flex-1 text-[15px] font-medium">{s.title}</span>
                                        {!s.ready ? <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[color:var(--soft)]">presto</span> : <i className={`ph ${on ? 'ph-check-circle' : 'ph-circle'} text-2xl`}></i>}
                                    </button>
                                );
                            })}
                        </div>
                        {sections.includes('dieta') && (
                            <div className="mt-5 p-4 rounded-2xl border border-[color:var(--line)] bg-white">
                                <p className="text-[13px] font-semibold mb-3">Opzioni del piano alimentare</p>
                                <p className="text-[12.5px] text-[color:var(--muted)] mb-2">Quanti giorni di menù?</p>
                                <div className="flex flex-wrap gap-2">
                                    {[1, 3, 5, 7].map((n) => (
                                        <button key={n} className={`uai-chip ${dietOpts.days === n ? 'on' : ''}`} onClick={() => setDietOpts({ ...dietOpts, days: n })}>
                                            {n === 1 ? '1 giorno tipo' : `${n} giorni`}
                                        </button>
                                    ))}
                                </div>
                                <label className="flex items-center gap-2.5 mt-4 cursor-pointer text-[14px]">
                                    <input type="checkbox" className="w-4 h-4" checked={dietOpts.supplements} onChange={(e) => setDietOpts({ ...dietOpts, supplements: e.target.checked })} />
                                    Chiedi all’AI di consigliare anche gli integratori
                                </label>
                                <p className="text-[12.5px] text-[color:var(--muted)] mt-4 mb-2">Dove salvare il piano alimentare?</p>
                                <div className="flex flex-wrap gap-2">
                                    <button className={`uai-chip ${dietOpts.target !== 'independent' ? 'on' : ''}`} onClick={() => setDietOpts({ ...dietOpts, target: 'visit' })}>
                                        Nella visita in corso
                                    </button>
                                    <button className={`uai-chip ${dietOpts.target === 'independent' ? 'on' : ''}`} onClick={() => setDietOpts({ ...dietOpts, target: 'independent' })}>
                                        Piano indipendente
                                    </button>
                                </div>
                                {dietOpts.target === 'independent' && (
                                    <div className="flex items-center gap-3 flex-wrap mt-3">
                                        <input type="date" className="fld !w-auto" disabled={dietOpts.noDate} value={dietOpts.date || ''} onChange={(e) => setDietOpts({ ...dietOpts, date: e.target.value })} aria-label="Data del piano" />
                                        <label className="flex items-center gap-2 text-[14px] cursor-pointer">
                                            <input type="checkbox" className="w-4 h-4" checked={!!dietOpts.noDate} onChange={(e) => setDietOpts({ ...dietOpts, noDate: e.target.checked })} />
                                            Senza data
                                        </label>
                                    </div>
                                )}
                            </div>
                        )}
                        {sections.includes('training') && (
                            <div className="mt-5 p-4 rounded-2xl border border-[color:var(--line)] bg-white">
                                <p className="text-[13px] font-semibold mb-3">Opzioni della scheda di allenamento</p>
                                <p className="text-[12.5px] text-[color:var(--muted)] mb-2">Quante settimane?</p>
                                <div className="flex flex-wrap gap-2">
                                    {[1, 4, 6, 8].map((n) => (
                                        <button key={n} className={`uai-chip ${trainingOpts.weeks === n ? 'on' : ''}`} onClick={() => setTrainingOpts({ ...trainingOpts, weeks: n })}>
                                            {n === 1 ? '1 settimana' : `${n} settimane`}
                                        </button>
                                    ))}
                                </div>
                                {trainingOpts.weeks >= 4 && (
                                    <label className="flex items-center gap-2.5 mt-4 cursor-pointer text-[14px]">
                                        <input type="checkbox" className="w-4 h-4" checked={trainingOpts.deload} onChange={(e) => setTrainingOpts({ ...trainingOpts, deload: e.target.checked })} />
                                        Ultima settimana di scarico
                                    </label>
                                )}
                                <p className="text-[12px] text-[color:var(--muted)] mt-3">L’AI scrive una settimana tipo che URBIOS ripete. La progressione dei carichi la imposti poi dal generatore di progressioni.</p>
                            </div>
                        )}
                        {filledCount > 0 && (
                            <label className="flex items-start gap-2.5 mt-5 p-4 rounded-2xl border border-[color:var(--line)] bg-white cursor-pointer">
                                <input type="checkbox" className="mt-1 w-4 h-4" checked={skipFilled} onChange={(e) => { setSkipFilled(e.target.checked); setQi(0); }} />
                                <span className="text-[14px]">
                                    <b>Salta le {filledCount} domande già compilate</b>
                                    <span className="block text-[12.5px] text-[color:var(--muted)]">Ho già le risposte dalla scheda, dall’ultima visita e dalle sessioni precedenti. Se non spunti, te le mostro già compilate da confermare.</span>
                                </span>
                            </label>
                        )}
                    </div>
                )}

                {/* ---------- INTERVISTA ---------- */}
                {phase === 'intervista' && q && (
                    <div>
                        <div className="uai-bar mb-4">
                            <i style={{ width: `${((qi + 1) / askQs.length) * 100}%` }}></i>
                        </div>
                        <p className="text-[12px] font-semibold tracking-wider uppercase text-[color:var(--muted)]">
                            {q.group} · {qi + 1}/{askQs.length}
                        </p>
                        <p className="inline-flex items-center gap-1.5 mt-3 text-[12px] font-semibold px-2.5 py-1 rounded-full" style={{ background: 'var(--soft)' }}>
                            <i className={`ph ${q.forDoctor ? 'ph-pencil-simple' : 'ph-speaker-high'}`}></i>
                            {q.forDoctor ? 'Per te' : 'Leggi al paziente'}
                        </p>
                        {isPrefilled(q.id) && (
                            <p className="inline-flex items-center gap-1.5 mt-3 ml-2 text-[12px] font-semibold px-2.5 py-1 rounded-full" style={{ background: '#DCE9E1', color: '#1F6B49' }}>
                                <i className="ph ph-check-circle"></i> Già compilata {prefill.source[q.id]}: conferma o correggi
                            </p>
                        )}
                        <h2 className="mt-2">{q.q}</h2>
                        {q.chips.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-5">
                                {q.chips.map((c) => (
                                    <button key={c} className={`uai-chip ${(answers[q.id] || '').split(/,\s*/).includes(c) ? 'on' : ''}`} onClick={() => toggleChip(q.id, c)}>
                                        {c}
                                    </button>
                                ))}
                            </div>
                        )}
                        <AiTextTools value={answers[q.id] || ''} onChange={(v) => setAnswer(q.id, v)} getEl={() => document.getElementById('uai-answer')} />
                        <textarea
                            id="uai-answer"
                            autoFocus={!window.matchMedia('(pointer: coarse)').matches}
                            className="fld"
                            rows={q.long ? 8 : 3}
                            style={{ height: 'auto', padding: 14, resize: 'vertical' }}
                            placeholder={q.placeholder}
                            value={answers[q.id] || ''}
                            onChange={(e) => setAnswer(q.id, e.target.value)}
                            onKeyDown={(e) => {
                                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') qi < askQs.length - 1 ? setQi(qi + 1) : goMeasures();
                            }}
                        />
                        <p className="text-[12px] text-[color:var(--muted)] mt-2">Niente nome o contatti: solo dati clinici. “Avanti” senza rispondere salta la domanda.</p>
                    </div>
                )}

                {/* ---------- MISURE ---------- */}
                {phase === 'misure' && (
                    <div className="flex flex-col">
                        <h2 className="text-[24px] font-semibold">Ora le misure</h2>
                        <p className="text-[14.5px] text-[color:var(--muted)] mt-1 mb-6">
                            Questi valori vanno <b>direttamente</b> nella visita, senza passare dall’AI: i numeri misurati non si toccano. Pliche e bioimpedenza le inserisci poi nella visita.
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                            {MEASURES.map((m) => (
                                <div key={m.key}>
                                    <label className="fld-label">
                                        {m.label} <span className="opacity-60">({m.unit})</span>
                                    </label>
                                    <input className="fld" inputMode="decimal" value={measures[m.key]} onChange={(e) => setMeasures({ ...measures, [m.key]: e.target.value })} />
                                </div>
                            ))}
                        </div>
                    </div>
                )}

            {phase === 'prompt' && (
                <Chiedi testo={prompt} sotto={`${conta(answered, 'risposta raccolta', 'risposte raccolte')}, senza nome né contatti. Va bene qualsiasi AI: incollala nella chat e invia.`} onAsk={asked} auto={verso === 'avanti'} torna>
                    <label className="block">
                        <span className="fld-label">Vuoi dire qualcosa all’AI? (facoltativo)</span>
                        <textarea className="fld" rows={2} style={{ height: 'auto', paddingTop: 10 }} placeholder="Es. niente pesce, cena veloce" value={extra} onChange={(e) => setExtra(e.target.value)} />
                    </label>
                    {sections.includes('dieta') && (
                        <label className="iv-casella">
                            <input type="checkbox" checked={dietOpts.includeFoodList} onChange={(e) => setDietOpts({ ...dietOpts, includeFoodList: e.target.checked })} />
                            <span>Manda l’elenco dei tuoi alimenti ({foodDB.length.toLocaleString('it-IT')})<small>Se la chat ha limiti di lunghezza, toglilo.</small></span>
                        </label>
                    )}
                    {sections.includes('training') && (
                        <label className="iv-casella">
                            <input type="checkbox" checked={trainingOpts.includeExerciseList} onChange={(e) => setTrainingOpts({ ...trainingOpts, includeExerciseList: e.target.checked })} />
                            <span>Manda l’elenco dei tuoi esercizi ({exerciseDB.length.toLocaleString('it-IT')})<small>L’AI usa i nomi esatti.</small></span>
                        </label>
                    )}
                </Chiedi>
            )}

            {phase === 'risposta' && <Incolla value={pasted} onChange={(v) => { setPasted(v); setResult(null); }} copiata={copiata} testo={prompt} errore={chiuso} app={app} />}

                {/* ---------- ANTEPRIMA ---------- */}
                {phase === 'anteprima' && result?.ok && (
                    <div className="flex flex-col">
                        <div >
                            <h2 className="text-[24px] font-semibold">Ecco cosa scrivo nel paziente</h2>
                            <p className="text-[14.5px] text-[color:var(--muted)] mt-1">
                                {result.changes.length === 0 && !result.diet ? 'Nessuna modifica da applicare.' : result.changes.length === 0 ? 'Controlla il piano alimentare qui sotto.' : `${Object.values(selected).filter(Boolean).length} di ${result.changes.length} campi selezionati. Togli la spunta a ciò che non vuoi.`}
                            </p>
                        </div>
                        {result.notes.length > 0 && (
                            <div className="mt-4 p-4 rounded-2xl text-[13.5px] space-y-1" style={{ background: '#FFFBD1' }}>
                                {result.notes.map((n, i) => (
                                    <p key={i}>
                                        <i className="ph ph-warning mr-1"></i>
                                        {n}
                                    </p>
                                ))}
                            </div>
                        )}
                        {result.aiNotes.length > 0 && (
                            <div className="mt-3 p-4 rounded-2xl text-[13.5px] space-y-1" style={{ background: '#EAF1FB' }}>
                                <p className="font-semibold">L’AI ti segnala:</p>
                                {result.aiNotes.map((n, i) => (
                                    <p key={i}>• {n}</p>
                                ))}
                            </div>
                        )}
                        {groups.map((g, gi) => (
                            <div key={g} className="mt-5" style={{ animationDelay: `${gi * 0.08}s` }}>
                                <p className="flex items-center gap-2 text-[12px] font-semibold tracking-wider uppercase text-[color:var(--muted)] mb-2">
                                    <i className={`ph ${GROUP_ICON[g] || 'ph-dot'} text-base`}></i>
                                    {g}
                                </p>
                                <div className="rounded-2xl border border-[color:var(--line)] bg-white overflow-hidden">
                                    {result.changes
                                        .filter((c) => c.group === g)
                                        .map((c) => (
                                            <label key={c.id} className="flex items-start gap-3 p-3.5 border-b last:border-b-0 border-[color:var(--line)] cursor-pointer">
                                                <input type="checkbox" className="mt-1 w-4 h-4" checked={!!selected[c.id]} onChange={(e) => setSelected({ ...selected, [c.id]: e.target.checked })} />
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-[13px] text-[color:var(--muted)] flex items-center gap-2">
                                                        {c.label}
                                                        {c.kind === 'update' && <span className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full" style={{ background: '#FFFBD1' }}>sostituisce</span>}
                                                    </p>
                                                    {c.old && <p className="text-[13px] line-through text-[color:var(--muted)] break-words">{c.old}</p>}
                                                    <p className="text-[15px] font-medium break-words">
                                                        {c.new}
                                                        {c.unit ? ` ${c.unit}` : ''}
                                                    </p>
                                                    {c.warn && (
                                                        <p className="text-[12.5px] mt-0.5" style={{ color: '#111820' }}>
                                                            <i className="ph ph-warning"></i> {c.warn}
                                                        </p>
                                                    )}
                                                </div>
                                            </label>
                                        ))}
                                </div>
                            </div>
                        ))}
                        {result.training && <TrainingReview parsed={result.training} patient={patient} exerciseDB={exerciseDB} opts={trainingOpts} ctx={trainCtx} onPayload={setTrainingPayload} />}
                        {result.diet && <DietReview parsed={result.diet} foodDB={foodDB} ctx={dietCtx} onPayload={setDietPayload} />}
                        {result.ignored.length > 0 && <p className="text-[12px] text-[color:var(--muted)] mt-4">Chiavi non riconosciute e ignorate: {result.ignored.join(', ')}</p>}
                    </div>
                )}

            {phase === 'fatto' && applied && (
                <Fatto titolo="Tutto compilato" sotto={`${conta(applied.length, 'campo scritto', 'campi scritti')} in ${conta(byGroup.length, 'sezione', 'sezioni')}${dietItems ? `, un piano alimentare${dietOpts.target === 'independent' ? ' indipendente' : ''} di ${dietPayload.payload.diet_plan_data.length} giorni` : ''}${trainItems ? ` e una scheda di allenamento (${trainItems} esercizi)` : ''}. ${applied.some((c) => c.scope === 'visita') || (dietItems && dietOpts.target !== 'independent') ? 'La visita è in bozza: controllala e salvala quando vuoi.' : ''}`}>
                    <ul className="iv-visite w-full text-left">
                        {byGroup.map((gr) => <li key={gr}><div className="iv-voce"><span><i className={`ph ${GROUP_ICON[gr] || 'ph-check'} mr-2`}></i>{gr}</span><b>{conta(applied.filter((c) => c.group === gr).length, 'campo', 'campi')}</b></div></li>)}
                    </ul>
                    {result?.aiNotes?.length > 0 && <Note notes={result.aiNotes} />}
                    <button type="button" className="iv-link" onClick={onClose}>Chiudi</button>
                </Fatto>
            )}
        </AiScreen>
    );
};
