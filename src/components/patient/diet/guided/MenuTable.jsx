import { MealSupplements } from '../../../../stile/MicroPanel';
import { NavSlot } from '../../../../stile/PatientNav';
import React, { useContext, useState } from 'react';
import { mealKcal, dayTotals, removeItem, setGrams, removeSub, swapSub } from './guidedLogic';
import { ask } from '../../../ui/ask';
import { SegnoPasto } from '../../shared/Segni';

// Menù a tabella: tutti i pasti insieme, una riga per alimento, con i totali per pasto e del giorno.

const of = (item, key) => ((parseFloat(item[key]) || 0) * (parseFloat(item.weight) || 0)) / 100;
const KEYS = ['c', 'p', 'f'];

// Si scrive quanto se ne vuole di un nutriente e i grammi si ricalcolano (si applica uscendo dalla casella o con Invio)
const Target = ({ item, k, label, onGrams }) => {
    const per100 = parseFloat(item[k]) || 0;
    const value = Math.round(of(item, k));
    if (!per100) return value;
    return (
        <input key={value} inputMode="decimal" defaultValue={value} aria-label={`${label} di ${item.name}`} title="Scrivi il valore che vuoi: ricalcolo i grammi"
            onFocus={(e) => e.target.select()}
            onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') { e.target.value = value; e.target.blur(); } }}
            onBlur={(e) => {
                const n = parseFloat(e.target.value.replace(',', '.'));
                if (n >= 0 && n !== value) onGrams(Math.round((n * 100) / per100));
                else e.target.value = value;
            }} />
    );
};

export const MenuTable = ({ day, update, budgetFor, onMealMenu, onRecipe, onSearch, setOpenSubs, single }) => {
    const [toDelete, setToDelete] = useState(null);
    const [openAlt, setOpenAlt] = useState(null); // nella vista Nuovo le alternative compaiono solo al clic
    const tot = dayTotals(day);
    const nuovo = !!useContext(NavSlot);
    const num = (n) => Math.round(n);

    if (nuovo) return (
        <div className="nv-box">
            <table className="nv-table">
                <thead>
                    <tr><th>Alimento</th><th>Grammi</th><th>Prot. g</th><th>Carbo g</th><th>Grassi g</th><th>kcal</th><th aria-label="Azioni"></th></tr>
                </thead>
                {day.meals.map((meal) => {
                    const budget = budgetFor(meal);
                    const sub = dayTotals({ meals: [meal] });
                    const kcal = mealKcal(meal);
                    return (
                        <tbody key={meal.id}>
                            <tr className="nv-meal">
                                <th scope="rowgroup" colSpan={2}>{meal.title}<SegnoPasto nome={meal.title} /></th>
                                <td>{num(sub.p)}</td><td>{num(sub.c)}</td><td>{num(sub.f)}</td>
                                <td style={budget > 0 && kcal > budget * 1.15 ? { color: 'var(--bad)' } : undefined}>{num(kcal)}{budget > 0 && <small> / {budget}</small>}</td>
                                <td>
                                    <button className="mt-btn" onClick={() => onRecipe(day.id, meal.id)} aria-label={`Ricetta per ${meal.title}`} title="Ricetta"><i className="ph ph-cooking-pot"></i></button>
                                    <button className="mt-btn" onClick={(e) => onMealMenu(meal.id, e)} aria-label={`Opzioni di ${meal.title}`} title="Opzioni del pasto"><i className="ph-bold ph-dots-three"></i></button>
                                </td>
                            </tr>
                            {meal.items.map((it) => (
                                <React.Fragment key={it.id}>
                                    <tr>
                                        <td>
                                            <button className="nv-food" onClick={() => ((it.subs || []).length ? setOpenAlt(openAlt === it.id ? null : it.id) : setOpenSubs(it.id))} aria-expanded={openAlt === it.id} title="Alternative">
                                                {it.name || 'Alimento senza nome'}{(it.subs || []).length > 0 && <em> ({it.subs.length})</em>}
                                            </button>
                                        </td>
                                        <td><input inputMode="decimal" value={it.weight} onChange={(e) => update((d) => setGrams(d, day.id, meal.id, it.id, e.target.value))} aria-label={`Grammi di ${it.name}`} /></td>
                                        {[['p', 'Proteine'], ['c', 'Carboidrati'], ['f', 'Grassi'], ['kcal', 'Calorie']].map(([k, label]) => (
                                            <td key={k}><Target item={it} k={k} label={label} onGrams={(g) => update((d) => setGrams(d, day.id, meal.id, it.id, g))} /></td>
                                        ))}
                                        <td>
                                            {toDelete === it.id ? (
                                                <button className="mt-yes" autoFocus onBlur={() => setToDelete(null)} onClick={() => update((d) => removeItem(d, day.id, meal.id, it.id))}>Elimina?</button>
                                            ) : (
                                                <button className="mt-btn" onClick={() => setToDelete(it.id)} aria-label={`Elimina ${it.name}`}><i className="ph ph-x"></i></button>
                                            )}
                                        </td>
                                    </tr>
                                    {openAlt === it.id && (it.subs || []).map((alt) => (
                                        <tr key={alt.id} className="nv-alt">
                                            <td><button className="nv-food" onClick={() => setOpenSubs(it.id)} title="Cambia le alternative">oppure {alt.name}</button></td><td>{alt.weight} g</td>
                                            <td>{num(of(alt, 'p'))}</td><td>{num(of(alt, 'c'))}</td><td>{num(of(alt, 'f'))}</td><td>{num(of(alt, 'kcal'))}</td>
                                            <td>
                                                <button className="mt-btn" onClick={() => update((d) => swapSub(d, day.id, meal.id, it.id, alt.id))} aria-label={`Scambia ${alt.name} con ${it.name}`}><i className="ph ph-arrows-down-up"></i></button>
                                                <button className="mt-btn" onClick={() => ask(`Togliere ${alt.name} dai sostituti?`).then((ok) => ok && update((d) => removeSub(d, day.id, meal.id, it.id, alt.id)))} aria-label={`Togli ${alt.name}`}><i className="ph ph-x"></i></button>
                                            </td>
                                        </tr>
                                    ))}
                                </React.Fragment>
                            ))}
                            <tr><td colSpan={7}><button className="nv-add" onClick={() => onSearch(meal.id)}>+ Aggiungi alimento</button></td></tr>
                            <MealSupplements meal={meal.title} />
                        </tbody>
                    );
                })}
                <tbody><MealSupplements others={day.meals.map((m) => m.title)} /></tbody>
            </table>
        </div>
    );

    return (
        <div className="mt-box">
            <table className="mt">
                <thead>
                    <tr>
                        <th>Pasto</th>
                        <th>Alimento</th>
                        <th>Grammi</th>
                        <th>kcal</th>
                        <th>Carbo</th>
                        <th>Proteine</th>
                        <th>Grassi</th>
                        <th aria-label="Azioni"></th>
                    </tr>
                </thead>
                {day.meals.map((meal) => {
                    const budget = budgetFor(meal);
                    const sub = dayTotals({ meals: [meal] });
                    const kcal = mealKcal(meal);
                    const rows = meal.items.length + 1 + meal.items.reduce((n, x) => n + (x.subs || []).length, 0);
                    // il nome del pasto occupa tutta l'altezza del suo blocco, nella prima riga
                    const side = (
                        <th scope="rowgroup" rowSpan={rows} className="mt-side">
                            <b>{meal.title}</b>
                            {budget > 0 && <small style={kcal > budget * 1.15 ? { color: 'var(--bad)' } : undefined}>{Math.round(kcal)} di {budget} kcal</small>}
                            <SegnoPasto nome={meal.title} />
                            <span>
                                <button className="mt-btn" onClick={() => onSearch(meal.id)} aria-label={`Aggiungi un alimento a ${meal.title}`} title="Aggiungi alimento">
                                    <i className="ph ph-plus"></i>
                                </button>
                                <button className="mt-btn" onClick={() => onRecipe(day.id, meal.id)} aria-label={`Ricetta per ${meal.title}`} title="Ricetta">
                                    <i className="ph ph-cooking-pot"></i>
                                </button>
                                <button className="mt-btn" onClick={(e) => onMealMenu(meal.id, e)} aria-label={`Opzioni di ${meal.title}`} title="Opzioni del pasto">
                                    <i className="ph-bold ph-dots-three"></i>
                                </button>
                            </span>
                        </th>
                    );
                    return (
                        <tbody key={meal.id}>
                            {meal.items.map((it, i) => (
                                <React.Fragment key={it.id}>
                                <tr>
                                    {i === 0 && side}
                                    <td className="mt-name">{it.name || 'Alimento senza nome'}</td>
                                    <td>
                                        <input inputMode="decimal" value={it.weight} onChange={(e) => update((d) => setGrams(d, day.id, meal.id, it.id, e.target.value))} aria-label={`Grammi di ${it.name}`} />
                                    </td>
                                    <td>{Math.round(of(it, 'kcal'))}</td>
                                    {KEYS.map((k) => (
                                        <td key={k}>{Math.round(of(it, k))}</td>
                                    ))}
                                    <td>
                                        <button className={`mt-btn mt-sub ${(it.subs || []).length ? 'has' : ''}`} onClick={() => setOpenSubs(it.id)} aria-label={`Sostituti di ${it.name}`} title="Sostituti">
                                            <i className="ph ph-arrows-left-right"></i>
                                            {single && <span>Sostituti</span>}
                                            {(it.subs || []).length > 0 && <em>{it.subs.length}</em>}
                                        </button>
                                        {toDelete === it.id ? (
                                            <button className="mt-yes" autoFocus onBlur={() => setToDelete(null)} onClick={() => update((d) => removeItem(d, day.id, meal.id, it.id))}>
                                                Elimina?
                                            </button>
                                        ) : (
                                            <button className="mt-btn" onClick={() => setToDelete(it.id)} aria-label={`Elimina ${it.name}`}>
                                                <i className="ph ph-x"></i>
                                            </button>
                                        )}
                                    </td>
                                </tr>
                                {/* sostituti: sotto l'alimento principale, non contano nei totali finché non si scambiano */}
                                {(it.subs || []).map((alt) => (
                                    <tr key={alt.id} className="mt-alt">
                                        <td className="mt-name">oppure {alt.name}</td>
                                        <td>{alt.weight} g</td>
                                        <td>{Math.round(of(alt, 'kcal'))}</td>
                                        {KEYS.map((k) => (
                                            <td key={k}>{Math.round(of(alt, k))}</td>
                                        ))}
                                        <td>
                                            <button className="mt-btn mt-sub" onClick={() => update((d) => swapSub(d, day.id, meal.id, it.id, alt.id))} aria-label={`Scambia ${alt.name} con ${it.name}`} title={`Metti ${alt.name} nel piano al posto di ${it.name}`}>
                                                <i className="ph ph-arrows-down-up"></i>
                                            </button>
                                            <button className="mt-btn" onClick={() => ask(`Togliere ${alt.name} dai sostituti?`).then((ok) => ok && update((d) => removeSub(d, day.id, meal.id, it.id, alt.id)))} aria-label={`Togli ${alt.name}`}>
                                                <i className="ph ph-x"></i>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                </React.Fragment>
                            ))}
                            <tr className="mt-sum">
                                {meal.items.length === 0 && side}
                                <td className="mt-name">
                                    <button onClick={() => onSearch(meal.id)}>
                                        <i className="ph ph-plus"></i> Aggiungi alimento
                                    </button>
                                </td>
                                <td></td>
                                <td>{Math.round(kcal)}</td>
                                {KEYS.map((k) => (
                                    <td key={k}>{Math.round(sub[k])}</td>
                                ))}
                                <td></td>
                            </tr>
                        </tbody>
                    );
                })}
                <tfoot>
                    <tr>
                        <th colSpan={3}>Totale del giorno</th>
                        <td>{Math.round(tot.kcal)}</td>
                        {KEYS.map((k) => (
                            <td key={k}>{Math.round(tot[k])}</td>
                        ))}
                        <td></td>
                    </tr>
                </tfoot>
            </table>
        </div>
    );
};
