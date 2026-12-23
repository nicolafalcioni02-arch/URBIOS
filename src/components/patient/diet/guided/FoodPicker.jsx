import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { foodValues, searchFoods } from '../../../../ai/foodMatcher';
import './foodPicker.css';

// Finestra "aggiungi alimento": cerchi, scegli, metti i grammi, aggiungi e si chiude.
// Ha una misura fissa: scrivendo non si sposta niente.

const portionOf = (f) => (Number(f.portion) > 0 ? Number(f.portion) : 100);
const words = (t) => String(t).toLowerCase().split(/[^a-zà-ú]+/);

export const FoodPicker = ({ mealTitle, kcal, target, index, onAdd, onClose }) => {
    const [q, setQ] = useState('');
    const [food, setFood] = useState(null);
    const [grams, setGrams] = useState('');
    const [cursor, setCursor] = useState(0);

    // prima gli alimenti che contengono proprio la parola cercata ("pane" prima di "panettone")
    const word = q.trim().toLowerCase();
    const rank = (f) => { const w = words(f.name); return w[0] === word ? 3 : w[0].startsWith(word) ? 2 : w.includes(word) ? 1 : 0; }; // «yog»: prima gli yogurt, poi la soia
    const results = word.length >= 2 ? searchFoods(q, index, 40).sort((a, b) => rank(b) - rank(a)) : [];

    const g = parseFloat(String(grams).replace(',', '.')) || 0;
    const v = food ? foodValues(food) : null;
    const of = (x) => Math.round((x * g) / 100);

    const pick = (f) => {
        setFood(f);
        setGrams(String(portionOf(f)));
    };
    const add = (e) => {
        e.preventDefault();
        if (!food || g <= 0) return;
        onAdd(food, g);
        onClose();
    };
    const onKey = (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setCursor((c) => Math.max(0, Math.min(results.length - 1, c + (e.key === 'ArrowDown' ? 1 : -1))));
        } else if (e.key === 'Enter' && results[cursor]) {
            e.preventDefault();
            pick(results[cursor]);
            setTimeout(() => document.getElementById('fp-g')?.select(), 0);
        }
    };

    return createPortal(
        <div className="gs-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
            <div className="fp" role="dialog" aria-modal="true" aria-label={`Aggiungi a ${mealTitle}`}>
                <div className="fp-head">
                    <p>Aggiungi a {mealTitle}</p>
                    <span>
                        {Math.round(kcal)}
                        {target > 0 && ` di ${target}`} kcal
                    </span>
                    <button type="button" onClick={onClose} aria-label="Chiudi">
                        <i className="ph ph-x"></i>
                    </button>
                </div>
                <input id="fp-q" className="fld" autoFocus placeholder="Cerca un alimento" value={q} onChange={(e) => { setQ(e.target.value); setCursor(0); }} onKeyDown={onKey} aria-label="Cerca un alimento" />

                <div className="fp-cols">
                    <span>Per 100 g</span>
                    <span>kcal</span>
                    <span>Carbo</span>
                    <span>Proteine</span>
                    <span>Grassi</span>
                </div>
                <div className="fp-list">
                    {results.length === 0 && <p className="fp-empty">{word.length >= 2 ? 'Nessun alimento trovato.' : 'Scrivi almeno due lettere.'}</p>}
                    {results.map((f, i) => {
                        const x = foodValues(f);
                        return (
                            <button type="button" key={i} className={food === f ? 'on' : i === cursor ? 'at' : ''} aria-pressed={food === f} onClick={() => pick(f)}>
                                <span title={f.name}>{f.name}</span>
                                <b>{Math.round(x.kcal)}</b>
                                <span>{Math.round(x.c)}</span>
                                <span>{Math.round(x.p)}</span>
                                <span>{Math.round(x.f)}</span>
                            </button>
                        );
                    })}
                </div>

                <form className="fp-foot" onSubmit={add}>
                    {food ? (
                        <>
                            <div>
                                <p title={food.name}>{food.name}</p>
                                <small>
                                    {of(v.kcal)} kcal, C {of(v.c)} g, P {of(v.p)} g, G {of(v.f)} g
                                </small>
                            </div>
                            <label>
                                <input id="fp-g" className="fld" inputMode="decimal" value={grams} onChange={(e) => setGrams(e.target.value)} aria-label="Grammi" />g
                            </label>
                            <button type="submit" className="vw-next" disabled={g <= 0}>
                                Aggiungi
                            </button>
                        </>
                    ) : (
                        <small>Scegli un alimento dalla lista.</small>
                    )}
                </form>
            </div>
        </div>,
        document.body
    );
};
