import React, { useMemo, useState } from 'react';
import { AiBox } from '../ai/AiBox';
import { RecipeAiFlow } from '../ai/RecipeAiFlow';
import { copyText as copy } from '../ai/aiOpen';
import { buildIndex, foodValues } from '../ai/foodMatcher';
import { newRequestId } from '../ai/promptBuilder';
import { parseAiResponse } from '../ai/responseParser';
import { buildRecipePrompt } from '../ai/recipeSection';
import { defaultChoice } from '../ai/dietSection';
import { genId } from '../components/patient/diet/guided/guidedLogic';
import { emptyForm } from './chefLogic';

// URBIOS AI per Chef: stesso flusso della Dieta (prompt → risposta incollata → verifica), ma senza paziente.
// La ricetta letta arriva nell'editor con ingredienti e valori presi dal database alimenti.
export const AiRecipe = ({ db, foods, onForm, onClose }) => {
    const index = useMemo(() => buildIndex(foods), [foods]);
    const [requestId] = useState(newRequestId);
    const [a, setA] = useState({ title: '', servings: 4, notes: '', includeFoodList: true });
    const [pasted, setPasted] = useState('');
    const [err, setErr] = useState('');
    const patient = { id: 'chef', nome: '', cognome: '' };
    const prompt = useMemo(() => buildRecipePrompt({ patient, foodDB: foods, requestId, title: a.title, servings: a.servings, notes: a.notes, includeFoodList: a.includeFoodList }), [foods, requestId, a]);

    // -> { ok, fatal, notes, form }
    const leggi = (text) => {
        const r = parseAiResponse(text, { patient, visitDraft: {}, db, requestId, foodDB: foods, exerciseDB: [] });
        if (!r.ok) return { ok: false, fatal: r.fatal };
        if (!r.recipe) return { ok: false, fatal: 'La risposta non contiene la sezione "ricetta". Rigenera con il prompt di URBIOS.' };
        const rc = r.recipe;
        const ingredients = rc.ingredients.map((it) => {
            const c = defaultChoice(it);
            const base = { id: genId(), weight: it.grams };
            if (c.type === 'db') return { ...base, name: c.food.name, ...foodValues(c.food) };
            if (c.type === 'ai') return { ...base, name: it.aiName, ...c.values, aiEstimated: true };
            return { ...base, name: it.aiName, kcal: 0, p: 0, c: 0, f: 0 };
        });
        return { ok: true, notes: r.notes, form: { ...emptyForm(), title: rc.title, servings: rc.servings, finalWeight: rc.finalWeight || '', ingredients, steps: rc.steps.length ? rc.steps : [''], note: rc.note } };
    };
    const read = (text = pasted) => {
        const r = leggi(text);
        if (!r.ok) return setErr(r.fatal);
        onForm(r.form);
    };

    // nel look Nuovo: lo stesso riquadro di Dieta e Allenamento
    if (document.documentElement.dataset.look === 'nuovo')
        return (
            <AiBox area="Chef" question="Nuova ricetta" chips={[]} prompt={prompt} copy={() => copy(prompt)} fillsPlan
                placeholder="Richieste, se vuoi: senza glutine" detail={a.notes} onDetail={(notes) => setA({ ...a, notes })}
                pasted={pasted} onPasted={(t) => { setPasted(t); setErr(''); }} onRead={read} result={err ? { ok: false, fatal: err } : null} onClose={onClose}
                form={
                    <div className="nv-aiform">
                        <b>Che ricetta?</b>
                        <input className="nv-aiother" autoFocus aria-label="Che ricetta vuoi?" placeholder="Es. torta di mele senza burro" value={a.title} onChange={(e) => setA({ ...a, title: e.target.value })} />
                        <b>Porzioni</b>
                        <div className="nv-aikind">
                            {[1, 2, 4, 6, 8, 12].map((n) => <button key={n} type="button" className={Number(a.servings) === n ? 'on' : ''} aria-pressed={Number(a.servings) === n} onClick={() => setA({ ...a, servings: n })}>{n}</button>)}
                        </div>
                    </div>
                }
            />
        );

    const flowRead = (text) => {
        const r = leggi(text);
        if (!r.ok) return r;
        const f = r.form;
        return { ok: true, notes: r.notes, titolo: f.title, porzioni: f.servings, voci: f.ingredients.map((x) => ({ id: x.id, nome: x.name, grammi: x.weight })), dati: f };
    };
    return <RecipeAiFlow valore={a} onChange={setA} testo={prompt} leggi={flowRead} onDone={onForm} onClose={onClose} />;
};
