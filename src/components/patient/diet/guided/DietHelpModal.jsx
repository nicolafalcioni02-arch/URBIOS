import React, { useMemo, useState } from 'react';
import { AiBox, AiSeg } from '../../../../ai/AiBox';
import { buildPrompt, newRequestId, redactText } from '../../../../ai/promptBuilder';
import { parseAiResponse } from '../../../../ai/responseParser';
import { DietReview } from '../../../../ai/DietReview';
import { ACTIVITY, GOALS, MACRO_PRESETS, MEAL_PRESETS, alignToPlan, computeRmr, computeTdee, planSummary } from './guidedLogic';
import { AiInterview, QuestionMenu } from '../../../../ai/AiInterview';
import { activeQuestions } from '../../../../ai/interview';
import { useLafCalculator } from '../hooks/useLafCalculator';
import { AiTextTools } from '../../../../ai/AiTextTools';

// Aiuto AI — "Dimmi qual è il problema": scegli cosa ti serve, copia il prompt, incollalo nel tuo agente AI.
// Per "costruire un menù" la risposta si incolla qui e il piano viene compilato in automatico.

const PROBLEMS = [
    { id: 'start', icon: 'ph-compass', label: 'Non so da dove iniziare', ask: 'Guidami passo passo nella costruzione del piano alimentare per questo paziente, dalle domande da fare fino alla consegna.' },
    { id: 'menu', icon: 'ph-magic-wand', label: 'Costruisci tu il menù', ask: 'Costruisci il menù.', fillsPlan: true },
    { id: 'kcal', icon: 'ph-scales', label: 'Il menù non arriva alle kcal', ask: 'Il menù attuale non è in linea con le kcal obiettivo. Dimmi quali alimenti e quali quantità cambiare, in modo concreto, mantenendo i macro.' },
    { id: 'macro', icon: 'ph-chart-pie-slice', label: 'Macro sbilanciati', ask: 'I macro del menù attuale non rispettano le percentuali obiettivo. Proponi modifiche precise (alimenti e grammi).' },
    { id: 'swap', icon: 'ph-arrows-left-right', label: 'Devo sostituire un alimento', ask: 'Devo sostituire un alimento mantenendo kcal e macro simili. Proponi alternative equivalenti con i grammi.' },
    { id: 'variety', icon: 'ph-shuffle', label: 'Rendere il piano più vario', ask: 'Il piano è ripetitivo. Suggerisci varianti realistiche per ogni pasto con i grammi.' },
    { id: 'clinical', icon: 'ph-first-aid-kit', label: 'Patologia o intolleranza', ask: 'Il paziente ha una condizione clinica da considerare. Indica le attenzioni alimentari principali e cosa cambiare nel menù.' },
    { id: 'other', icon: 'ph-chat-circle-text', label: 'Altro', ask: '' },
];

const INTERVIEW = ['obiettivo', 'allergie', 'patologie', 'farmaci', 'alimentazione', 'preferenze', 'd_pasti', 'd_cucina', 'd_preferiti', 'd_sgarri', 'd_allenamento', 'd_budget', 'idratazione', 'note'];

const copyText = async (text) => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.cssText = 'position:fixed;opacity:0';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand('copy');
            document.body.removeChild(ta);
            return ok;
        } catch {
            return false;
        }
    }
};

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
    };

    const apply = () => {
        if (!built) return;
        onApply({ payload: built.payload, mode, configured: configured && free === null });
        onClose();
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
                onBack={() => setStep('problema')} canApply={!!built} onApply={apply} applyLabel={mode === 'append' && dietDays.length ? 'Aggiungi al piano' : 'Applica il piano'} onClose={onClose} />
        );
    }

    return (
        <div className="dg-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div className="dg-modal">
                <div className="flex items-center gap-3 px-5 sm:px-7 pt-5 pb-4 border-b border-[color:var(--line)] flex-none">
                    <div className="w-9 h-9 rounded-full grid place-items-center text-white" style={{ background: 'var(--ink)' }}>
                        <i className="ph ph-sparkle text-lg"></i>
                    </div>
                    <div className="flex-1">
                        <h2 className="text-[18px] font-semibold leading-tight">Aiuto AI</h2>
                        <p className="text-[12.5px] text-[color:var(--muted)]">
                            {step === 'problema' && 'Dimmi qual è il problema'}
                            {step === 'prompt' && 'Copia e incolla nel tuo agente AI'}
                            {step === 'risposta' && 'Incolla la risposta'}
                            {step === 'verifica' && 'Controlla prima di applicare'}
                        </p>
                    </div>
                    <button className="dg-ghost" onClick={onClose} aria-label="Chiudi">
                        <i className="ph ph-x"></i>
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 sm:p-7">
                    {step === 'problema' && (
                        <div className="dg-in">
                            <h3 className="text-[22px] font-semibold">Cosa ti serve?</h3>
                            <div className="grid sm:grid-cols-2 gap-2.5 mt-4">
                                {PROBLEMS.map((p) => (
                                    <button key={p.id} className={`dg-action ${kind === p.id ? 'primary' : ''}`} onClick={() => setKind(p.id)}>
                                        <i className={`ph ${p.icon}`}></i>
                                        <span className="flex-1 text-left">
                                            <b>{p.label}</b>
                                        </span>
                                    </button>
                                ))}
                            </div>
                            {kind && (
                                <div className="mt-5 dg-in">
                                    <label className="fld-label">{problem.fillsPlan ? 'Indicazioni per il menù (facoltative)' : 'Descrivi meglio il problema (facoltativo)'}</label>
                                    <AiTextTools value={detail} onChange={setDetail} getEl={() => document.getElementById('ai-detail')} />
                                    <textarea
                                        id="ai-detail"
                                        className="fld"
                                        rows={3}
                                        style={{ height: 'auto', padding: 14 }}
                                        placeholder={problem.fillsPlan ? 'Es. non mangia pesce, pranza in ufficio, vuole 3 pasti, allenamento la sera…' : 'Es. il giorno 2 è a 1500 kcal invece di 2000…'}
                                        value={detail}
                                        onChange={(e) => setDetail(e.target.value)}
                                    />
                                    <p className="dg-hint" style={{ color: '#111820' }}><i className="ph ph-shield-warning"></i> Non scrivere nome, residenza, contatti o altri dati che identificano il paziente (GDPR e AI Act): solo dati clinici.</p>
                                    {problem.fillsPlan && (
                                        <div className="mt-4">
                                            <p className="fld-label">Quanti giorni di menù?</p>
                                            <div className="flex gap-2 flex-wrap">
                                                {[1, 3, 5, 7].map((n) => (
                                                    <button key={n} className={`dg-chip ${days === n ? 'on' : ''}`} onClick={() => setDays(n)}>
                                                        {n === 1 ? '1 giorno tipo' : `${n} giorni`}
                                                    </button>
                                                ))}
                                            </div>
                                            {!configured && <p className="dg-hint mt-3">Non hai ancora impostato gli obiettivi: l’AI sceglierà anche kcal, macro e pasti, e li applico io.</p>}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {step === 'prompt' && (
                        <div className="dg-in">
                            <h3 className="text-[22px] font-semibold">Copia il prompt</h3>
                            <p className="dg-sub">Incollalo nel tuo agente AI preferito (ChatGPT, Claude, Gemini…) e aspetta la risposta.{problem?.fillsPlan ? ' Poi copiala esattamente com’è e torna qui.' : ''}</p>
                            <p className="dg-hint" style={{ color: '#111820' }}><i className="ph ph-shield-warning"></i> Non scrivere nome, residenza, contatti o altri dati che identificano il paziente (GDPR e AI Act): solo dati clinici.</p>
                            <details className="mt-4">
                                <summary className="cursor-pointer text-[13px] text-[color:var(--muted)]">Mostra il testo ({prompt.length.toLocaleString('it-IT')} caratteri)</summary>
                                <AiTextTools value={prompt} getEl={() => document.getElementById('ai-prompt')} />
                                <pre id="ai-prompt" className="mt-2 p-4 rounded-2xl bg-[color:var(--soft)] max-h-64 overflow-auto text-[12px] whitespace-pre-wrap">{prompt}</pre>
                            </details>
                            <button className="vw-next w-full mt-5 !h-14 text-[16px]" onClick={doCopy}>
                                <i className={`ph ${copied ? 'ph-check' : 'ph-copy'}`}></i> {copied ? 'Copiato!' : 'Clicca per copiare il prompt'}
                            </button>
                        </div>
                    )}

                    {step === 'risposta' && (
                        <div className="dg-in">
                            <h3 className="text-[22px] font-semibold">Incolla la risposta dell’AI</h3>
                            <p className="dg-sub">Anche con testo prima o dopo: ripulisco io.</p>
                            <AiTextTools value={pasted} onChange={(v) => { setPasted(v); setResult(null); }} getEl={() => document.getElementById('ai-pasted')} />
                            <textarea
                                id="ai-pasted"
                                autoFocus
                                className="fld"
                                rows={12}
                                style={{ height: 'auto', padding: 14, fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 12.5 }}
                                placeholder={'```json\n{ "format": "URBIOS-AI", ... }\n```'}
                                value={pasted}
                                onChange={(e) => {
                                    setPasted(e.target.value);
                                    setResult(null);
                                }}
                            />
                            {dietDays.length > 0 && (
                                <div className="flex gap-2 mt-4 flex-wrap">
                                    <button className={`dg-chip ${mode === 'append' ? 'on' : ''}`} onClick={() => setMode('append')}>
                                        Aggiungi ai giorni esistenti
                                    </button>
                                    <button className={`dg-chip ${mode === 'replace' ? 'on' : ''}`} onClick={() => setMode('replace')}>
                                        Sostituisci i giorni
                                    </button>
                                </div>
                            )}
                            {result && !result.ok && <div className="mt-4 p-4 rounded-2xl text-[14px]" style={{ background: '#FDECEA', color: '#8A1F11' }}>{result.fatal}</div>}
                        </div>
                    )}

                    {step === 'verifica' && result?.ok && aligned && (
                        <div className="dg-in">
                            {result.notes.length > 0 && (
                                <div className="p-4 rounded-2xl text-[13.5px] space-y-1" style={{ background: '#FFFBD1' }}>
                                    {result.notes.map((n, i) => (
                                        <p key={i}>
                                            <i className="ph ph-warning mr-1"></i>
                                            {n}
                                        </p>
                                    ))}
                                </div>
                            )}
                            <DietReview parsed={aligned} foodDB={foodDB} ctx={ctx} onPayload={setBuilt} />
                        </div>
                    )}
                </div>

                <div className="flex-none flex items-center justify-between gap-3 px-5 sm:px-7 py-4 border-t border-[color:var(--line)]">
                    {step === 'problema' && (
                        <>
                            <span></span>
                            <button className="vw-next" disabled={!kind} style={!kind ? { opacity: 0.4, pointerEvents: 'none' } : undefined} onClick={() => setStep('prompt')}>
                                Genera il prompt <i className="ph ph-arrow-right"></i>
                            </button>
                        </>
                    )}
                    {step === 'prompt' && (
                        <>
                            <button className="vw-back" onClick={() => setStep('problema')}>
                                <i className="ph ph-arrow-left"></i> Indietro
                            </button>
                            {problem?.fillsPlan ? (
                                <button
                                    className="vw-next"
                                    onClick={async () => {
                                        if (!copied) await doCopy();
                                        setStep('risposta');
                                    }}
                                >
                                    Ho la risposta <i className="ph ph-arrow-right"></i>
                                </button>
                            ) : (
                                <button className="vw-next" onClick={onClose}>
                                    Fatto
                                </button>
                            )}
                        </>
                    )}
                    {step === 'risposta' && (
                        <>
                            <button className="vw-back" onClick={() => setStep('prompt')}>
                                <i className="ph ph-arrow-left"></i> Indietro
                            </button>
                            <button className="vw-next" disabled={!pasted.trim()} style={!pasted.trim() ? { opacity: 0.4, pointerEvents: 'none' } : undefined} onClick={read}>
                                <i className="ph ph-magic-wand"></i> Leggi la risposta
                            </button>
                        </>
                    )}
                    {step === 'verifica' && (
                        <>
                            <button className="vw-back" onClick={() => setStep('risposta')}>
                                <i className="ph ph-arrow-left"></i> Indietro
                            </button>
                            <button className="vw-next vw-save" disabled={!built} onClick={apply}>
                                <i className="ph ph-sparkle"></i> {mode === 'append' && dietDays.length ? 'Aggiungi al piano' : 'Applica il piano'}
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};
