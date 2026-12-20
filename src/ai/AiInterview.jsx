// Nuovo: l'intervista da fare col paziente davanti, una domanda alla volta. Le risposte entrano nella richiesta all'AI.
import React, { useState } from 'react';
import { createPortal } from 'react-dom';

export const AiInterview = ({ questions, answers, onAnswer, onDone }) => {
    const [i, setI] = useState(0);
    const [list, setList] = useState(false); // tendina con tutte le domande
    const [bar, setBar] = useState(null); // la testata del riquadro: il tasto sta accanto alla ✕
    const q = questions[Math.min(i, questions.length - 1)];
    const value = answers[q.id] || '';
    const parts = value.split(', ').filter(Boolean);
    const toggle = (c) => onAnswer(q.id, (parts.includes(c) ? parts.filter((x) => x !== c) : [...parts, c]).join(', '));
    const last = i >= questions.length - 1;

    return (
        <div className="nv-aiask nv-aiint" ref={(el) => el && setBar(el.parentElement.querySelector('header'))}>
            {bar && createPortal(
                <button type="button" className="nv-link nv-aiburger" aria-label="Tutte le domande" aria-expanded={list} onClick={() => setList(!list)}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M2 4h12M2 8h12M2 12h12" /></svg>
                </button>,
                bar,
            )}
            {list && (
                <ol className="nv-aiqlist">
                    {questions.map((x, n) => (
                        <li key={x.id}>
                            <button type="button" className={n === i ? 'on' : ''} onClick={() => { setI(n); setList(false); }}>
                                <span>{n + 1}. {x.q}</span>
                                {(answers[x.id] || '').trim() && <b aria-label="con risposta">✓</b>}
                            </button>
                        </li>
                    ))}
                </ol>
            )}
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
