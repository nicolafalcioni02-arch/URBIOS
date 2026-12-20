import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { foodValues, searchFoods } from '../../../../ai/foodMatcher';
import { ask } from '../../../ui/ask';
import { SUB_MODES, addSub, removeSub, setSubMode, suggestSubs, swapSub } from './guidedLogic';
import './foodPicker.css';

// Sostituti di un alimento: i grammi si calcolano per pareggiare kcal o un nutriente dell'originale.

const of = (x, key) => Math.round(((parseFloat(x[key]) || 0) * (parseFloat(x.weight) || 0)) / 100);
const values = (x) => `${of(x, 'kcal')} kcal, C ${of(x, 'c')} g, P ${of(x, 'p')} g, G ${of(x, 'f')} g`;

// grammi che avrebbe un candidato con il criterio scelto, senza aggiungerlo
const preview = (item, food, mode) => addSub([{ id: 'd', meals: [{ id: 'm', items: [{ ...item, subs: [] }] }] }], 'd', 'm', item.id, food, mode)[0].meals[0].items[0].subs[0];

const ROWS = [['kcal', 'Calorie', 'kcal'], ['c', 'Carboidrati', 'g'], ['p', 'Proteine', 'g'], ['f', 'Grassi', 'g']];

const Bars = ({ item, other }) => (
    <div className="fp-cmp" role="img" aria-label={other ? `${other.name}: ${values(other)}. ${item.name}: ${values(item)}` : item.name}>
        {ROWS.map(([key, label, unit]) => {
            const a = of(item, key);
            const b = other ? of(other, key) : 0;
            const max = Math.max(1, a, b);
            const delta = b - a;
            return (
                <div key={key}>
                    <p>
                        {label} <small>{unit}</small>
                    </p>
                    <span className="fp-bars">
                        <i style={{ height: `${(a / max) * 100}%` }}>
                            <em>{a}</em>
                        </i>
                        <i className="alt" style={{ height: `${(b / max) * 100}%` }}>
                            <em>{other ? b : ''}</em>
                        </i>
                    </span>
                    <b>{!other ? '-' : delta === 0 ? 'uguale' : `${delta > 0 ? '+' : '-'}${Math.abs(delta)} ${unit}`}</b>
                </div>
            );
        })}
    </div>
);

// Confronto: per ogni valore due colonne affiancate (scura = alimento del piano, colorata = sostituto) e la differenza.
const Compare = ({ item, other }) => {
    if (document.documentElement.dataset.look !== 'nuovo') return <Bars item={item} other={other} />;
    return (
    <>
    <table className="nv-grid nv-cmp">
        <thead><tr><th></th><th>Nel piano</th><th>Sostituto</th><th>Differenza</th></tr></thead>
        <tbody>
            {ROWS.map(([key, label, unit]) => {
                const d = other ? of(other, key) - of(item, key) : 0;
                return (
                    <tr key={key}>
                        <th>{label} {unit}</th>
                        <td>{of(item, key)}</td>
                        <td>{other ? of(other, key) : ''}</td>
                        <td>{!other ? '' : d === 0 ? 'uguale' : `${d > 0 ? '+' : '-'}${Math.abs(d)}`}</td>
                    </tr>
                );
            })}
        </tbody>
    </table>
    <Bars item={item} other={other} />
    </>
    );
};

// un alimento da scegliere: il clic sul nome mostra il confronto, il tasto lo aggiunge
const Pick = ({ food, on, onCompare, onAdd }) => (
    <div className={`fp-row ${on ? 'on' : ''}`}>
        <button type="button" className="fp-name" aria-pressed={on} onClick={onCompare} title="Confronta">
            <span>{food.name}</span>
            <small>{Math.round(foodValues(food).kcal)} kcal per 100 g</small>
        </button>
        <button type="button" className="fp-plus" onClick={onAdd} aria-label={`Aggiungi ${food.name} ai sostituti`}>
            <i className="ph ph-plus"></i> Aggiungi
        </button>
    </div>
);

export const SubsModal = ({ item, day, meal, foodDB, index, update, onClose }) => {
    const [q, setQ] = useState('');
    const [mode, setMode] = useState('kcal');
    const [focus, setFocus] = useState(null); // sostituto scelto: { id } - candidato: { food }
    const suggestions = useMemo(() => suggestSubs(item, foodDB), [item, foodDB]);
    const subs = item.subs || [];
    const results = q.trim().length >= 2 ? searchFoods(q, index, 30) : null;
    const add = (f) => {
        update((d) => addSub(d, day.id, meal.id, item.id, f, mode));
        setFocus(null);
        setQ('');
    };
    // nel grafico: quello su cui sei sopra, altrimenti l'ultimo scelto
    const chosen = focus?.food ? null : subs.find((s) => s.id === focus?.id) || subs[subs.length - 1];
    const other = focus?.food ? preview(item, focus.food, mode) : chosen;
    const current = chosen ? chosen.mode || 'kcal' : mode;
    const choose = (val) => {
        setMode(val);
        if (chosen) update((d) => setSubMode(d, day.id, meal.id, item.id, chosen.id, val));
    };
    // le proposte già scelte non si ripetono
    const taken = new Set(subs.map((s) => s.name));

    return createPortal(
        <div className="gs-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
            <div className="fp fp-subs" role="dialog" aria-modal="true" aria-label={`Sostituti di ${item.name}`}>
                <div className="fp-head">
                    <p>Sostituti</p>
                    <span>
                        di {item.name}
                    </span>
                    <button type="button" onClick={onClose} aria-label="Chiudi">
                        <i className="ph ph-x"></i>
                    </button>
                </div>
                <div className="fp-two">
                <div className="fp-side">
                <input className="fld" autoFocus placeholder="Cerca un alimento da usare al suo posto" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cerca un sostituto" />

                <div className="fp-list">
                    {results ? (
                        <>
                            {results.length === 0 && <p className="fp-empty">Nessun alimento trovato.</p>}
                            {results.map((f, i) => (
                                <Pick key={i} food={f} on={focus?.food === f} onCompare={() => setFocus({ food: f })} onAdd={() => add(f)} />
                            ))}
                        </>
                    ) : (
                        <>
                            <p className="fp-title">Sostituti scelti</p>
                            {subs.length === 0 && <p className="fp-empty">Ancora nessuno: premi “Aggiungi” accanto a un alimento.</p>}
                            {subs.map((s) => (
                                <div key={s.id} className={`fp-sub ${chosen?.id === s.id ? 'on' : ''}`} onClick={() => setFocus({ id: s.id })}>
                                    <div>
                                        <p title={s.name}>
                                            {s.name} <b>{s.weight} g</b>
                                        </p>
                                        <small>{SUB_MODES.find((m) => m.val === (s.mode || 'kcal'))?.label}</small>
                                    </div>
                                    <button type="button" className="fp-use" title="Metti questo nel piano al posto dell'originale" onClick={() => update((d) => swapSub(d, day.id, meal.id, item.id, s.id))}>
                                        {document.documentElement.dataset.look === 'nuovo' ? 'Rendi principale' : 'Usa nel piano'}
                                    </button>
                                    <button type="button" className="fp-x" aria-label={`Togli ${s.name}`} onClick={() => ask(`Togliere ${s.name} dai sostituti?`).then((ok) => ok && update((d) => removeSub(d, day.id, meal.id, item.id, s.id)))}>
                                        <i className="ph ph-x"></i>
                                    </button>
                                </div>
                            ))}
                            {suggestions.some((f) => !taken.has(f.name)) && (
                                <>
                                    <p className="fp-title">Proposte da aggiungere</p>
                                    {suggestions
                                        .filter((f) => !taken.has(f.name))
                                        .map((f) => (
                                            <Pick key={f.name} food={f} on={focus?.food === f} onCompare={() => setFocus({ food: f })} onAdd={() => add(f)} />
                                        ))}
                                </>
                            )}
                        </>
                    )}
                </div>
                </div>
                    <div className="fp-compare">
                        <p className="fp-label">Calcola i grammi per avere</p>
                        <div className="fp-modes" role="group" aria-label="Calcola i grammi per avere">
                            {SUB_MODES.map((m) => (
                                <button type="button" key={m.val} aria-pressed={m.val === current} className={m.val === current ? 'on' : ''} onClick={() => choose(m.val)}>
                                    {m.label}
                                </button>
                            ))}
                        </div>
                        <div className="fp-legend">
                            <p>
                                <i></i>
                                <span>{item.name}</span>
                                <b>{item.weight} g</b>
                            </p>
                            <p>
                                <i className="alt"></i>
                                <span>{other ? other.name : 'Clicca un alimento per confrontarlo'}</span>
                                <b>{other ? `${other.weight} g` : ''}</b>
                            </p>
                        </div>
                        <Compare item={item} other={other} />
                    </div>
                </div>
                <div className="fp-foot">
                    <small className="flex-1">
                        {subs.length} {subs.length === 1 ? 'sostituto' : 'sostituti'}
                    </small>
                    <button type="button" className="vw-next" onClick={onClose}>
                        Fatto
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};
