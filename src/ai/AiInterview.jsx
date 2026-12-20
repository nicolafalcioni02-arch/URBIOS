// Nuovo: l'intervista da fare col paziente davanti, una domanda alla volta. Le risposte entrano nella richiesta all'AI.
import React, { useState } from 'react';

export const AiInterview = ({ questions, answers, onAnswer, onDone }) => {
    const [i, setI] = useState(0);
    const q = questions[Math.min(i, questions.length - 1)];
    const value = answers[q.id] || '';
    const parts = value.split(', ').filter(Boolean);
    const toggle = (c) => onAnswer(q.id, (parts.includes(c) ? parts.filter((x) => x !== c) : [...parts, c]).join(', '));
    const last = i >= questions.length - 1;

    return (
        <div className="nv-aiask nv-aiint">
            <small>Domanda {i + 1} di {questions.length}</small>
            <h3>{q.q}</h3>
            <div className="nv-aiint-chips">
                {(q.chips || []).map((c) => <button key={c} type="button" className={parts.includes(c) ? 'on' : ''} aria-pressed={parts.includes(c)} onClick={() => toggle(c)}>{c}</button>)}
            </div>
            <textarea key={q.id} rows={3} aria-label={q.q} placeholder={q.placeholder} value={value} onChange={(e) => onAnswer(q.id, e.target.value)} />
            <button type="button" className="nv-aibig" onClick={() => (last ? onDone() : setI(i + 1))}>{last ? 'Fine' : 'Avanti'}</button>
            <p className="nv-aialt">
                {i > 0 && <button type="button" onClick={() => setI(i - 1)}>Indietro</button>}
                {!last && <button type="button" onClick={onDone}>Termina intervista</button>}
            </p>
        </div>
    );
};
