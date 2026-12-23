import React, { useMemo, useState } from 'react';
import { AiBox, AiSeg } from '../../../../ai/AiBox';
import { AiFlow } from '../../../../ai/AiFlow';
import { Note } from '../../../../ai/AiScreen';
import { copyText } from '../../../../ai/aiOpen';
import { buildPrompt, newRequestId, redactText } from '../../../../ai/promptBuilder';
import { parseAiResponse } from '../../../../ai/responseParser';
import { DietReview } from '../../../../ai/DietReview';
import { ACTIVITY, GOALS, MACRO_PRESETS, MEAL_PRESETS, alignToPlan, computeRmr, computeTdee, planSummary } from './guidedLogic';
import { AiInterview, QuestionMenu } from '../../../../ai/AiInterview';
import { activeQuestions } from '../../../../ai/interview';
import { useLafCalculator } from '../hooks/useLafCalculator';

// Aiuto AI — "Dimmi qual è il problema": scegli cosa ti serve, copia il prompt, incollalo nel tuo assistente AI.
// Per "costruire un menù" la risposta si incolla qui e il piano viene compilato in automatico.

const PROBLEMS = [
    { id: 'start', icon: 'ph-compass', label: 'Non so da dove iniziare', ask: 'Guidami passo passo nella costruzione del piano alimentare per questo paziente, dalle domande da fare fino alla consegna.' },
    { id: 'menu', icon: 'ph-chat-circle-text', label: 'Costruisci tu il menù', ask: 'Costruisci il menù.', fillsPlan: true },
    { id: 'kcal', icon: 'ph-scales', label: 'Il menù non arriva alle kcal', ask: 'Il menù attuale non è in linea con le kcal obiettivo. Dimmi quali alimenti e quali quantità cambiare, in modo concreto, mantenendo i macro.' },
    { id: 'macro', icon: 'ph-chart-pie-slice', label: 'Macro sbilanciati', ask: 'I macro del menù attuale non rispettano le percentuali obiettivo. Proponi modifiche precise (alimenti e grammi).' },
    { id: 'swap', icon: 'ph-arrows-left-right', label: 'Devo sostituire un alimento', ask: 'Devo sostituire un alimento mantenendo kcal e macro simili. Proponi alternative equivalenti con i grammi.' },
    { id: 'variety', icon: 'ph-shuffle', label: 'Rendere il piano più vario', ask: 'Il piano è ripetitivo. Suggerisci varianti realistiche per ogni pasto con i grammi.' },
    { id: 'clinical', icon: 'ph-first-aid-kit', label: 'Patologia o intolleranza', ask: 'Il paziente ha una condizione clinica da considerare. Indica le attenzioni alimentari principali e cosa cambiare nel menù.' },
    { id: 'other', icon: 'ph-chat-circle-text', label: 'Altro', ask: '' },
];

const INTERVIEW = ['obiettivo', 'allergie', 'patologie', 'farmaci', 'alimentazione', 'preferenze', 'd_pasti', 'd_cucina', 'd_preferiti', 'd_sgarri', 'd_allenamento', 'd_budget', 'idratazione', 'note'];

export const DietHelpModal = ({ patient, calcData, targets, dietDays, foodDB, db, onClose, onApply, onGoals, onData, onPlan, page = false }) => {
    const [step, setStep] = useState('problema');
    const [kind, setKind] = useState(page ? 'menu' : null);
    const [detail, setDetail] = useState('');
    const [days, setDays] = useState(3);
    const [copied, setCopied] = useState(false);
    const [pasted, setPasted] = useState('');
    const [result, setResult] = useState(null);
    const [aligned, setAligned] = useState(null);
    const [mode, setMode] = useState(dietDays.some((d) => d.meals.some((m) => m.items.length)) ? 'append' : 'replace');
    const [built, setBuilt] = useState(null);
    const [requestId] = useState(newRequestId);

    // Nuovo: senza Obiettivi, le due cose che servono si scelgono qui e le kcal le calcola URBIOS
    const [openedEmpty] = useState(!targets?.isConfigured);
    const asking = openedEmpty || !dietDays.some((d) => d.meals.some((m) => m.items.length));
    // LAF calcolato sulle 24 ore, come negli Obiettivi
    const [hours, setHours] = useState(false);
    const [free, setFree] = useState(null); // attività scritta a parole: il LAF lo stima l'AI
    const { lafActivities, setLafActivities, totalLafHours, calculatedLAF, applyLafTemplate } = useLafCalculator();
    const [goal, setGoal] = useState(calcData.guided?.goal || 'man');
    const [act, setAct] = useState(calcData.guided?.activity || '');
    const choose = (g, a) => {
        setGoal(g);
        setAct(a);
        setResult(null);
        const activity = a === 'custom' ? { id: 'custom', laf: Number(calcData.laf) } : ACTIVITY.find((x) => x.id === a);
        if (activity) onGoals(GOALS.find((x) => x.id === g), activity);
    };
    const [needData] = useState(!computeRmr(calcData)); // peso, altezza o età assenti in scheda: si scrivono qui
    const [talking, setTalking] = useState(null); // intervista col paziente davanti: da quale domanda
    const [replies, setReplies] = useState({});
    const [other, setOther] = useState(null); // tipo di dieta scritto a mano ("Altro")
    // quello che c'è già in scheda, da tenere sott'occhio mentre si sceglie (e che l'AI riceve)
    const onFile = [['patologie', 'Patologie'], ['allergie', 'Allergie']]
        .map(([k, label]) => [label, [].concat(patient[k] || []).join(', ').trim()]).filter(([, v]) => v && !/^nessun/i.test(v));
    const asked = useMemo(() => (page ? activeQuestions(replies, patient, ['dieta']).filter((q) => INTERVIEW.includes(q.id)) : []), [page, replies, patient]);
    const answered = asked.filter((q) => (replies[q.id] || '').trim()).length;
    const problem = PROBLEMS.find((p) => p.id === kind);
    const configured = !!targets?.isConfigured;
    const tdee = computeTdee(calcData);
    const ctx = useMemo(() => ({ calc: calcData, rmr: computeRmr(calcData) }), [calcData]);
    const sex = calcData.sex === 'F' ? 'donna' : 'uomo';

    const prompt = useMemo(() => {
        if (!problem) return '';
        const profile = `${sex}, ${calcData.age || '?'} anni, ${calcData.weight || '?'} kg, ${calcData.height || '?'} cm`;
        if (problem.fillsPlan) {
            const fixed = configured && free === null ? { kcal: tdee, laf: Number(calcData.laf), macro: calcData.macroTargets, meals: calcData.distribution } : null;
            const pat = { ...patient, sesso: calcData.sex };
            // Nuovo: la richiesta porta con sé anche i dati di salute in scheda (buildPrompt toglie nome e contatti)
            const health = page ? [['allergie', 'Allergie e intolleranze'], ['patologie', 'Patologie'], ['farmaci', 'Farmaci'], ['obiettivo', 'Obiettivo']]
                .map(([k, label]) => [label, [].concat(patient[k] || []).join(', ').trim()]).filter(([, v]) => v).map(([label, v]) => `${label}: ${v}`).join('. ') : '';
            const words = free === null ? '' : free.trim();
            const picks = words ? `Obiettivo: ${GOALS.find((g) => g.id === goal)?.label}. Pasti al giorno: ${calcData.distribution?.length}. Nutrienti: carboidrati ${calcData.macroTargets?.c}%, proteine ${calcData.macroTargets?.p}%, grassi ${calcData.macroTargets?.f}%.` : '';
            return buildPrompt({
                patient: pat,
                visitDraft: { peso: calcData.weight, altezza: calcData.height },
                db,
                answers: { help: detail, health, ...replies, tipo: other || '', giornata: words, scelte: picks },
                questions: [...asked, { id: 'giornata', q: 'Attività del paziente, scritta a parole (scegli il LAF in base a questa):' }, { id: 'scelte', q: 'Scelte del professionista da rispettare:' }, { id: 'tipo', q: 'Tipo di dieta richiesto (adatta la scelta degli alimenti, stesse kcal):' }, { id: 'health', q: 'Dati di salute in scheda:' }, { id: 'help', q: 'Indicazioni del professionista per il menù (preferenze, vincoli, obiettivo, intolleranze):' }],
                sections: ['dieta'],
                requestId,
                foodDB,
                dietOpts: { days, supplements: false, includeFoodList: true, ctx, fixed },
            });
        }
        const plan = dietDays.length ? planSummary(dietDays) : '(nessun menù ancora inserito)';
        return `Sei un assistente per dietisti e nutrizionisti che usano il software URBIOS. La schermata "Dieta" ha 3 passi: 1) Obiettivi (fabbisogno, macro, pasti), 2) Menù (giorni, pasti, alimenti e grammi), 3) Consegna (controllo, stampa, analisi).
Rispondi in italiano semplice, con passi numerati brevi e concreti. Se non sei sicuro di una funzione del software, dillo invece di inventarla.

PAZIENTE (anonimo): ${profile}.
${patient.patologie ? `Patologie: ${redactText(Array.isArray(patient.patologie) ? patient.patologie.join(', ') : patient.patologie, patient)}.\n` : ''}${patient.allergie ? `Allergie/intolleranze: ${redactText(Array.isArray(patient.allergie) ? patient.allergie.join(', ') : patient.allergie, patient)}.\n` : ''}${patient.farmaci ? `Farmaci: ${redactText(patient.farmaci, patient)}.\n` : ''}${patient.obiettivo ? `Obiettivo: ${redactText(patient.obiettivo, patient)}.\n` : ''}
OBIETTIVO IMPOSTATO: ${configured ? `${tdee} kcal/die, carboidrati ${calcData.macroTargets.c}% / proteine ${calcData.macroTargets.p}% / grassi ${calcData.macroTargets.f}%.` : 'non ancora impostato.'}

MENÙ ATTUALE:
${plan}

PROBLEMA: ${problem.label}${problem.ask ? `\n${problem.ask}` : ''}${detail.trim() ? `\nDettagli del professionista: ${redactText(detail.trim(), patient)}` : ''}
`;
    }, [problem, detail, days, patient, calcData, configured, tdee, dietDays, foodDB, db, ctx, requestId, sex, page, replies, asked, other, free, goal]);

    const doCopy = async () => {
        const ok = await copyText(prompt);
        setCopied(ok);
        if (ok) setTimeout(() => setCopied(false), 4000);
    };

    const read = (t) => {
        const r = parseAiResponse(typeof t === 'string' ? t : pasted, { patient, visitDraft: {}, db, requestId, foodDB, exerciseDB: [] });
        if (r.ok && r.diet) {
            // con un piano già impostato, pasti/LAF/macro del piano sono la fonte di verità
            if (configured && free === null) {
                const b = alignToPlan(r.diet, calcData);
                setAligned(b.parsed);
                r.notes.push(...b.warnings);
            } else setAligned({ ...r.diet, adjustPct: Number(calcData.kcalAdjustPct) || 0 });
        } else if (r.ok && !r.diet) {
            r.ok = false;
            r.fatal = 'La risposta non contiene la sezione "dieta".';
        }
        setResult(r);
        if (r.ok) setStep('verifica');
        return r;
    };

    const apply = () => {
        if (!built) return;
        onApply({ payload: built.payload, mode, configured: configured && free === null });
    };

    // Nuovo: il riquadro condiviso sopra la schermata
    if (page) {
        const checking = step === 'verifica' && result?.ok && aligned;
        const kcal = targets?.isConfigured ? Math.round(targets.kcal) : 0;
        const noData = !computeRmr(calcData);
        const pills = (items, value, onPick) => <div>{items.map((x) => <button key={x.id} type="button" className={value === x.id ? 'on' : ''} aria-pressed={value === x.id} onClick={() => onPick(x.id)}>{x.label}</button>)}</div>;
        const form = !problem.fillsPlan ? null : (
            <div className="nv-aiform">
                <QuestionMenu questions={asked} answers={replies} onPick={setTalking} />
                {asking && needData && (
                    <>
                        <b>Sesso</b>
                        {pills([{ id: 'F', label: 'Donna' }, { id: 'M', label: 'Uomo' }], calcData.sex, (sex) => onData({ sex }))}
                        <span className="nv-aifields">
                            {[['age', 'Età'], ['weight', 'Peso kg'], ['height', 'Altezza cm']].map(([k, label]) => (
                                <label key={k}>{label}<input inputMode="decimal" value={calcData[k] ?? ''} onChange={(e) => onData({ [k]: e.target.value.replace(',', '.') })} /></label>
                            ))}
                        </span>
                    </>
                )}
                {asking && !noData && (
                    <>
                        <b>Cosa vuole fare?</b>
                        {pills(GOALS, goal, (g) => choose(g, act))}
                        <b>Quanto si muove?</b>
                        <div className="nv-aikind">
                            {[...ACTIVITY, { id: 'custom', label: 'LAF per ore' }, { id: 'altro', label: 'Altro' }].map((x) => {
                                const on = x.id === 'altro' ? free !== null : free !== null ? false : x.id === 'custom' ? hours || act === 'custom' : !hours && act === x.id;
                                return <button key={x.id} type="button" className={on ? 'on' : ''} aria-pressed={on} onClick={() => {
                                    setResult(null);
                                    if (x.id === 'altro') { setHours(false); return setFree(free ?? ''); }
                                    setFree(null);
                                    if (x.id !== 'custom') { setHours(false); return choose(goal, x.id); }
                                    if (!hours) applyLafTemplate('leggero');
                                    setHours(!hours);
                                }}>{x.label}</button>;
                            })}
                        </div>
                        {free !== null && <input className="nv-aiother" autoFocus aria-label="Come si muove" placeholder="Es. cameriere 6 ore al giorno, corre 2 volte a settimana" value={free} onChange={(e) => { setFree(e.target.value); setResult(null); }} />}
                        {hours && (
                            <div className="nv-ailaf">
                                {lafActivities.map((r) => (
                                    <label key={r.id}>{r.name}
                                        <input inputMode="decimal" value={r.hours} onChange={(e) => setLafActivities((l) => l.map((y) => (y.id === r.id ? { ...y, hours: e.target.value.replace(',', '.') } : y)))} />
                                    </label>
                                ))}
                                <button type="button" disabled={totalLafHours !== 24} onClick={() => {
                                    setHours(false);
                                    setAct('custom');
                                    setResult(null);
                                    onGoals(GOALS.find((g) => g.id === goal), { id: 'custom', laf: Number(calculatedLAF) });
                                }}>{totalLafHours === 24 ? `Usa LAF ${calculatedLAF.replace('.', ',')}` : `Ore: ${totalLafHours} su 24`}</button>
                            </div>
                        )}
                    </>
                )}
                <button type="button" className="nv-aitalk" onClick={() => setTalking(0)}>{answered ? `Intervista: ${answered} risposte` : 'Intervista'}</button>
                {!dietDays.some((d) => d.meals.some((m) => m.items.length)) && !noData && (
                    <>
                        <b>Quanti pasti?</b>
                        {pills([3, 4, 5, 6].map((n) => ({ id: n, label: `${n} pasti` })), calcData.distribution?.length, (n) => { setResult(null); onPlan({ distribution: MEAL_PRESETS[n] }); })}
                        <b>Che tipo di dieta?</b>
                        <div className="nv-aikind">
                            {[...MACRO_PRESETS, { id: 'altro', label: 'Altro' }].map((x) => {
                                const same = ['c', 'p', 'f'].every((k) => Number(calcData.macroTargets?.[k]) === x[k]);
                                const on = x.id === 'altro' ? other !== null : other === null && same;
                                return <button key={x.id} type="button" className={on ? 'on' : ''} aria-pressed={on} onClick={() => {
                                    setResult(null);
                                    if (x.id === 'altro') return setOther(other ?? '');
                                    setOther(null);
                                    onPlan({ macroTargets: { c: x.c, p: x.p, f: x.f } });
                                }}>{x.label}</button>;
                            })}
                        </div>
                        {other !== null && <input className="nv-aiother" autoFocus aria-label="Che dieta" placeholder="Es. per diabete, per colon irritabile, vegetariana" value={other} onChange={(e) => { setOther(e.target.value); setResult(null); }} />}
                    </>
                )}
                {onFile.length > 0 && <p className="nv-aifile">{onFile.map(([label, v]) => <span key={label}><em>{label} in scheda:</em> {v}</span>)}</p>}
                {free !== null && <p>Le kcal le stima l'AI da quello che scrivi.</p>}
                {free === null && kcal > 0 && <p><strong>{kcal.toLocaleString('it-IT')}</strong> kcal al giorno, {calcData.distribution.length} pasti</p>}
            </div>
        );
        const blocked = problem.fillsPlan && free !== null ? (free.trim() && !noData ? '' : 'Scrivi come si muove.') : problem.fillsPlan && !kcal ? (noData ? 'Scrivi età, peso e altezza.' : 'Scegli quanto si muove.') : '';
        return (
            <AiBox area="Dieta" form={form} blocked={blocked}
                cover={talking !== null ? <AiInterview start={talking} questions={asked} answers={replies} onAnswer={(id, v) => setReplies((r) => ({ ...r, [id]: v }))} onDone={() => setTalking(null)} /> : null} question={`Menù di ${patient.nome}`} placeholder="Note, se vuoi: senza pesce"
                chips={dietDays.some((d) => d.meals.some((m) => m.items.length)) ? [['menu', 'Crea il menù'], ['kcal', 'Aggiusta le kcal'], ['variety', 'Più varietà'], ['other', 'Altro']] : [['menu', 'Crea il menù']]}
                kind={kind} onKind={(id) => { setKind(id); setResult(null); }} detail={detail} onDetail={(v) => { setDetail(v); setResult(null); }}
                fillsPlan={problem.fillsPlan} optionsKey={days} options={<>
                    <AiSeg label="Giorni" items={[1, 3, 5, 7].map((n) => [n, n])} value={days} onPick={setDays} />
                    {dietDays.some((d) => d.meals.some((m) => m.items.length)) && <AiSeg items={[['append', 'Aggiungi giorni'], ['replace', 'Sostituisci']]} value={mode} onPick={setMode} />}
                </>}
                prompt={prompt} copy={doCopy} pasted={pasted} onPasted={(v) => { setPasted(v); setResult(null); }} result={result} onRead={read}
                review={checking ? <DietReview parsed={aligned} foodDB={foodDB} ctx={ctx} onPayload={setBuilt} /> : null}
                onBack={() => setStep('problema')} canApply={!!built} onApply={() => { apply(); onClose(); }} applyLabel={mode === 'append' && dietDays.length ? 'Aggiungi al piano' : 'Applica il piano'} onClose={onClose} />
        );
    }

    const hasMenu = dietDays.some((d) => d.meals.some((m) => m.items.length));
    const fills = !!problem?.fillsPlan;
    const setup = [
        {
            id: 'cosa',
            blocked: !kind,
            node: (
                <>
                    <h2>Cosa ti serve?</h2>
                    <div className="iv-scelte">
                        {PROBLEMS.map((p) => <button key={p.id} type="button" className={kind === p.id ? 'on' : ''} aria-pressed={kind === p.id} onClick={() => { setKind(p.id); setResult(null); }}><i className={`ph ${p.icon}`}></i>{p.label}</button>)}
                    </div>
                </>
            ),
        },
        {
            id: 'dettagli',
            node: (
                <>
                    <h2>{fills ? 'Due indicazioni' : 'Racconta il problema'}</h2>
                    <p className="iv-sotto">Puoi lasciare vuoto. Niente nome, residenza o contatti del paziente: solo dati clinici.</p>
                    <textarea className="fld" rows={4} aria-label="Indicazioni" style={{ height: 'auto', paddingTop: 12 }} placeholder={fills ? 'Es. non mangia pesce, pranza in ufficio, allenamento la sera' : 'Es. il giorno 2 è a 1500 kcal invece di 2000'} value={detail} onChange={(e) => { setDetail(e.target.value); setResult(null); }} />
                    {fills && (
                        <div className="iv-gruppo">
                            <b>Quanti giorni di menù?</b>
                            <div className="iv-chips">{[1, 3, 5, 7].map((n) => <button key={n} type="button" className={days === n ? 'on' : ''} aria-pressed={days === n} onClick={() => setDays(n)}>{n}</button>)}</div>
                            {!configured && <p className="iv-sotto">Non hai impostato gli obiettivi: l’AI sceglierà anche kcal, nutrienti e pasti.</p>}
                        </div>
                    )}
                </>
            ),
        },
    ];
    const review = result?.ok && aligned && (
        <>
            <h2>Controlla il menù</h2>
            <Note notes={result.notes} />
            {hasMenu && (
                <div className="iv-chips">
                    {[['append', 'Aggiungi ai giorni'], ['replace', 'Sostituisci i giorni']].map(([id, label]) => <button key={id} type="button" className={mode === id ? 'on' : ''} aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</button>)}
                </div>
            )}
            <div><DietReview parsed={aligned} foodDB={foodDB} ctx={ctx} onPayload={setBuilt} /></div>
        </>
    );

    return (
        <AiFlow nome="Menù con l’AI" onClose={onClose}
            intro={{
                scena: { da: [['ph-target', 'Obiettivi'], ['ph-heartbeat', 'Salute'], ['ph-database', 'Alimenti']], a: [['Colazione', 'in grammi'], ['Pranzo', 'in grammi'], ['Cena', 'in grammi']] },
                titolo: `Il menù di ${patient.nome}, preparato con l’AI`,
                sotto: 'Kcal, nutrienti e i tuoi alimenti partono già nella richiesta. Tu controlli la proposta prima che entri nel piano.',
                passi: ['Dici cosa ti serve', 'L’AI risponde e tu copi la risposta', 'Controlli pasto per pasto, poi applichi'],
            }}
            setup={setup} testo={prompt} rispondi={!kind || fills}
            onRead={read} errore={result && !result.ok ? result.fatal : ''} onForget={() => setResult(null)} review={review}
            apply={{ label: mode === 'append' && dietDays.length ? 'Aggiungi al piano' : 'Applica il piano', disabled: !built, fn: apply }}
            fatto={!kind || fills
                ? { titolo: 'Menù nel piano', sotto: 'Lo trovi nel passo Menù: controllalo e ritocca le quantità.', cta: 'Vai al menù', fn: onClose }
                : { titolo: 'Ora leggi nell’AI', sotto: 'Incolla la richiesta nella chat: i consigli li trovi lì.', cta: 'Chiudi', fn: onClose }} />
    );
};
