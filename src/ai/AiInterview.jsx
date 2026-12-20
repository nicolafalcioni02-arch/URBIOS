// Nuovo: l'intervista da fare col paziente davanti, una domanda alla volta. Le risposte entrano nella richiesta all'AI.
import React, { useState } from 'react';
import { createPortal } from 'react-dom';

// tasto a tre linee accanto alla ✕ del riquadro: tutte le domande, per andare dritti a una
export const QuestionMenu = ({ questions, answers, current, onPick }) => {
    const [list, setList] = useState(false);
    const [box, setBox] = useState(null);
    return (
        <>
            <span hidden ref={(el) => el && setBox(el.closest('.nv-aipage'))} />
            {box && list && createPortal(<div className="nv-aiveil" onClick={() => setList(false)} />, box)}
            {box && createPortal(
                <button type="button" className="nv-link nv-aiburger" aria-label="Tutte le domande" aria-expanded={list} onClick={() => setList(!list)}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M2 4h12M2 8h12M2 12h12" /></svg>
                </button>,
                box.querySelector('header'),
            )}
            {box && list && createPortal(
                <ol className="nv-aiqlist">
                    {questions.map((x, n) => (
                        <li key={x.id}>
                            <button type="button" className={n === current ? 'on' : ''} onClick={() => { setList(false); onPick(n); }}>
                                <span>{n + 1}. {x.q}</span>
                                {(answers[x.id] || '').trim() && <b aria-label="con risposta">✓</b>}
                            </button>
                        </li>
                    ))}
                </ol>,
                box,
            )}
        </>
    );
};

export const AiInterview = ({ questions, answers, onAnswer, onDone, start = 0 }) => {
    const [i, setI] = useState(start);
    const q = questions[Math.min(i, questions.length - 1)];
    const value = answers[q.id] || '';
    const parts = value.split(', ').filter(Boolean);
    const toggle = (c) => onAnswer(q.id, (parts.includes(c) ? parts.filter((x) => x !== c) : [...parts, c]).join(', '));
    const last = i >= questions.length - 1;
    const [head, setHead] = useState(null);

    return (
        <div className="nv-aiask nv-aiint" ref={(el) => el && setHead(el.closest('.nv-aipage').querySelector('header'))}>
            {head && createPortal(<button type="button" className="nv-link nv-aiback-menu" onClick={onDone}>‹ Indietro al menù</button>, head)}
            <QuestionMenu questions={questions} answers={answers} current={i} onPick={setI} />
            <small>Domanda {i + 1} di {questions.length}</small>
            <h3>{q.q}</h3>
            <div className="nv-aiint-chips">
                {(q.chips || []).map((c) => <button key={c} type="button" className={parts.includes(c) ? 'on' : ''} aria-pressed={parts.includes(c)} onClick={() => toggle(c)}>{c}</button>)}
            </div>
            <textarea key={q.id} rows={3} aria-label={q.q} placeholder={q.placeholder} value={value} onChange={(e) => onAnswer(q.id, e.target.value)} />
            <button type="button" className="nv-aibig" onClick={() => (last ? onDone() : setI(i + 1))}>{last ? 'Fine' : 'Avanti'}</button>
            <p className="nv-aialt">
                {i > 0 && <button type="button" onClick={() => setI(i - 1)}>Indietro</button>}
            </p>
        </div>
    );
};
