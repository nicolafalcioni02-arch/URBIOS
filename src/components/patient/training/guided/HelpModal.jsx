import React, { useMemo, useState } from 'react';
import { AiBox, AiSeg } from '../../../../ai/AiBox';
import { AiFlow } from '../../../../ai/AiFlow';
import { Note } from '../../../../ai/AiScreen';
import { copyText } from '../../../../ai/aiOpen';
import { buildPrompt, newRequestId, redactText } from '../../../../ai/promptBuilder';
import { parseAiResponse } from '../../../../ai/responseParser';
import { TrainingReview } from '../../../../ai/TrainingReview';
import { trainingContext } from '../../../../ai/trainingSection';
import { analyzeScheda } from '../logic/analysis';
import { goalById } from '../logic/science/guidelines';
import { goalShort, levelShort, schedaText } from './trainingGuidedLogic';

// Aiuto AI per la scheda: scegli il problema, copia il prompt, incollalo nel tuo assistente AI.
// Per "costruisci tu la scheda" la risposta si incolla qui e la scheda viene compilata.

const PROBLEMS = [
    { id: 'start', icon: 'ph-compass', label: 'Non so da dove iniziare', ask: 'Guidami passo passo nella costruzione di questa scheda: struttura settimanale, scelta degli esercizi, serie e ripetizioni, recuperi e progressione.' },
    { id: 'build', icon: 'ph-chat-circle-text', label: 'Costruisci tu la scheda', fillsPlan: true },
    { id: 'volume', icon: 'ph-chart-bar', label: 'Il volume non è adatto', ask: 'Valuta il volume settimanale per gruppo muscolare rispetto a obiettivo e livello e dimmi cosa aggiungere o togliere, in modo concreto (esercizi e serie).' },
    { id: 'swap', icon: 'ph-arrows-left-right', label: 'Devo sostituire un esercizio', ask: 'Devo sostituire un esercizio mantenendo lo stesso stimolo muscolare. Proponi alternative con serie e ripetizioni, tenendo conto di attrezzatura e limitazioni.' },
    { id: 'injury', icon: 'ph-first-aid-kit', label: 'Infortunio o dolore', ask: 'Il cliente ha un dolore o una limitazione. Indica quali esercizi evitare o adattare nella scheda e quali alternative sicure usare.' },
    { id: 'progress', icon: 'ph-trend-up', label: 'Come lo faccio progredire?', ask: 'Proponi come far progredire questa scheda nelle prossime settimane (carico, ripetizioni, RPE, scarico), con numeri concreti.' },
    { id: 'other', icon: 'ph-chat-circle-text', label: 'Altro', ask: '' },
];

export const HelpModal = ({ patient, db, header, weeks, massimali, profile, exerciseDB, onApply, onClose, page = false }) => {
    const [step, setStep] = useState('problema');
    const [kind, setKind] = useState(page ? 'build' : null);
    const [detail, setDetail] = useState('');
    const [nWeeks, setNWeeks] = useState(4);
    const [copied, setCopied] = useState(false);
    const [pasted, setPasted] = useState('');
    const [result, setResult] = useState(null);
    const [built, setBuilt] = useState(null);
    const [mode, setMode] = useState('new');
    const [requestId] = useState(newRequestId);

    const problem = PROBLEMS.find((p) => p.id === kind);
    const opts = { weeks: nWeeks, deload: nWeeks >= 4, includeExerciseList: true };
    const ctx = useMemo(() => trainingContext(patient), [patient]);

    const prompt = useMemo(() => {
        if (!problem) return '';
        if (problem.fillsPlan) {
            return buildPrompt({
                patient,
                visitDraft: {},
                db,
                answers: { help: detail },
                questions: [{ id: 'help', q: 'Indicazioni del professionista per la scheda (obiettivo, giorni disponibili, attrezzatura, limitazioni, preferenze):' }],
                sections: ['training'],
                requestId,
                foodDB: [],
                dietOpts: {},
                exerciseDB,
                trainingOpts: opts,
            });
        }
        const A = analyzeScheda({ weeks, header, massimali, profile });
        const warn = A.warnings.slice(0, 6).map((w) => `- ${w.text}`).join('\n');
        const sex = patient.sesso === 'F' ? 'donna' : 'uomo';
        const goal = goalById(header.tipo);
        return `Sei un assistente per preparatori atletici e chinesiologi che usano il software URBIOS. La schermata "Training" ha 3 passi: 1) Obiettivo (tipo di obiettivo, livello, struttura), 2) Scheda (settimane, sedute, esercizi con serie, ripetizioni, carico, %1RM, RPE, tempo, recupero), 3) Consegna (controllo, stato, stampa).
Rispondi in italiano semplice, con passi numerati brevi e concreti, con numeri (serie, ripetizioni, RPE). Se non sei sicuro di una funzione del software, dillo invece di inventarla.

CLIENTE (anonimo): ${sex}${profile?.age ? `, ${profile.age} anni` : ''}${profile?.weightKg ? `, ${profile.weightKg} kg` : ''}.
${patient.patologie ? `Patologie: ${redactText(Array.isArray(patient.patologie) ? patient.patologie.join(', ') : patient.patologie, patient)}.\n` : ''}${page && patient.farmaci ? `Farmaci: ${redactText(patient.farmaci, patient)}.\n` : ''}${patient.obiettivo ? `Obiettivo del cliente: ${redactText(patient.obiettivo, patient)}.\n` : ''}
SCHEDA: ${header.titolo || '(senza nome)'} · obiettivo ${goal ? goal.label : 'non impostato'}${header.livello ? ` · livello ${levelShort(header.livello).toLowerCase()}` : ''}.

CONTENUTO ATTUALE:
${schedaText(weeks)}
${warn ? `\nAVVISI DEL SOFTWARE:\n${warn}\n` : ''}
PROBLEMA: ${problem.label}${problem.ask ? `\n${problem.ask}` : ''}${detail.trim() ? `\nDettagli del professionista: ${redactText(detail.trim(), patient)}` : ''}
`;
    }, [problem, detail, nWeeks, patient, weeks, header, massimali, profile, db, exerciseDB, requestId, page]); // eslint-disable-line react-hooks/exhaustive-deps

    const doCopy = async () => {
        const ok = await copyText(prompt);
        setCopied(ok);
        if (ok) setTimeout(() => setCopied(false), 4000);
    };

    const read = (t) => {
        const r = parseAiResponse(typeof t === 'string' ? t : pasted, { patient, visitDraft: {}, db, requestId, foodDB: [], exerciseDB });
        if (r.ok && !r.training) {
            r.ok = false;
            r.fatal = 'La risposta non contiene la sezione "allenamento". Rigenera con il prompt di URBIOS.';
        }
        setResult(r);
        if (r.ok) setStep('verifica');
        return r;
    };

    const apply = () => {
        if (!built) return;
        onApply({ scheda: built.scheda, mode });
    };

    // Nuovo: lo stesso riquadro della Dieta
    if (page) {
        const checking = step === 'verifica' && result?.ok && result.training;
        return (
            <AiBox area="Allenamento" question={`Scheda di ${patient.nome}`} placeholder="Note, se vuoi: solo manubri"
                chips={[['build', 'Crea la scheda'], ['volume', 'Aggiusta il volume'], ['progress', 'Falla progredire'], ['other', 'Altro']]}
                kind={kind} onKind={(id) => { setKind(id); setResult(null); }} detail={detail} onDetail={(v) => { setDetail(v); setResult(null); }}
                fillsPlan={problem.fillsPlan} optionsKey={nWeeks} options={<>
                    <AiSeg label="Settimane" items={[1, 4, 6, 8].map((n) => [n, n])} value={nWeeks} onPick={setNWeeks} />
                    <AiSeg items={[['new', 'Nuova scheda'], ['replace', 'Sostituisci']]} value={mode} onPick={setMode} />
                </>}
                prompt={prompt} copy={doCopy} pasted={pasted} onPasted={(v) => { setPasted(v); setResult(null); }} result={result} onRead={read}
                review={checking ? <TrainingReview parsed={result.training} patient={patient} exerciseDB={exerciseDB} opts={opts} ctx={ctx} onPayload={setBuilt} /> : null}
                onBack={() => setStep('problema')} canApply={!!built} onApply={() => { apply(); onClose(); }} applyLabel={mode === 'replace' ? 'Sostituisci la scheda' : 'Crea la scheda'} onClose={onClose} />
        );
    }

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
                    <textarea className="fld" rows={4} aria-label="Indicazioni" style={{ height: 'auto', paddingTop: 12 }} placeholder={fills ? 'Es. 3 giorni a settimana, solo manubri, dolore alla spalla destra' : 'Es. la panca è troppo ripetuta, la spalla fa male'} value={detail} onChange={(e) => { setDetail(e.target.value); setResult(null); }} />
                    {fills && (
                        <div className="iv-gruppo">
                            <b>Quante settimane?</b>
                            <div className="iv-chips">{[1, 4, 6, 8].map((n) => <button key={n} type="button" className={nWeeks === n ? 'on' : ''} aria-pressed={nWeeks === n} onClick={() => setNWeeks(n)}>{n}</button>)}</div>
                            <p className="iv-sotto">L’AI scrive una settimana tipo e URBIOS la ripete (l’ultima di scarico se sono 4 o più). Usa {goalShort(header.tipo) || 'l’obiettivo'}{header.livello ? ` e il livello ${levelShort(header.livello).toLowerCase()}` : ''} se li hai impostati.</p>
                        </div>
                    )}
                </>
            ),
        },
    ];
    const review = result?.ok && result.training && (
        <>
            <h2>Controlla la scheda</h2>
            <Note notes={result.notes} />
            <div className="iv-chips">
                {[['new', 'Nuova scheda'], ['replace', 'Sostituisci quella in uso']].map(([id, label]) => <button key={id} type="button" className={mode === id ? 'on' : ''} aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</button>)}
            </div>
            <div><TrainingReview parsed={result.training} patient={patient} exerciseDB={exerciseDB} opts={opts} ctx={ctx} onPayload={setBuilt} /></div>
        </>
    );

    return (
        <AiFlow nome="Scheda con l’AI" onClose={onClose}
            intro={{
                scena: { da: [['ph-target', 'Obiettivo'], ['ph-first-aid-kit', 'Limiti'], ['ph-barbell', 'Esercizi']], a: [['Giorno A', 'serie e rip'], ['Giorno B', 'serie e rip'], ['Giorno C', 'serie e rip']] },
                titolo: `La scheda di ${patient.nome}, preparata con l’AI`,
                sotto: 'Obiettivo, limitazioni e i tuoi esercizi partono già nella richiesta. Tu controlli la proposta prima di usarla.',
                passi: ['Dici cosa ti serve', 'L’AI risponde e tu copi la risposta', 'Controlli seduta per seduta, poi crei'],
            }}
            setup={setup} testo={prompt} rispondi={!kind || fills}
            onRead={read} errore={result && !result.ok ? result.fatal : ''} onForget={() => setResult(null)} review={review}
            apply={{ label: mode === 'replace' ? 'Sostituisci la scheda' : 'Crea la scheda', disabled: !built, fn: apply }}
            fatto={!kind || fills
                ? { titolo: 'Scheda pronta', sotto: 'La trovi nel passo Scheda: controlla carichi e recuperi.', cta: 'Vai alla scheda', fn: onClose }
                : { titolo: 'Ora leggi nell’AI', sotto: 'Incolla la richiesta nella chat: i consigli li trovi lì.', cta: 'Chiudi', fn: onClose }} />
    );
};
