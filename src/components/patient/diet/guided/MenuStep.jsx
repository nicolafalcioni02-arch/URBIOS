import { useContext } from 'react';
import { MicroPanel } from '../../../../stile/MicroPanel';
import { NavSlot } from '../../../../stile/PatientNav';
import { ask } from '../../../ui/ask';
import React, { useEffect, useMemo, useState } from 'react';
import { buildIndex, foodValues, searchFoods } from '../../../../ai/foodMatcher';
import { CountUp } from '../../shared/fx';
import { createPortal } from 'react-dom';
import { useCompact } from '../../../../hooks/useCompact';
import { ActionSheet } from '../../../mobile/MobileChrome';
import { MenuTable } from './MenuTable';
import { FoodPicker } from './FoodPicker';
import { SubsModal } from './SubsModal';
import { DayCharts } from './DayCharts';
import { SaveMealModal } from './SaveMealModal';
import { dayTarget, dayTypeOf, distFor, addFood, addItems, removeMeal, swapSub, dayStatus, dayTotals, duplicateDay, macroGrams, mealKcal, newDay, removeItem, scaleDayTo, setGrams } from './guidedLogic';

// Passo 2 — Menù: giorni, pasti e alimenti si modificano sul posto. In alto, sempre visibile, l'andamento rispetto all'obiettivo.

const Bar = ({ label, value, target, unit, color }) => {
    const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
    const over = target > 0 && value > target * 1.08;
    return (
        <div className="flex-1 min-w-[110px]">
            <div className="flex justify-between text-[12px] mb-1">
                <span className="text-[color:var(--muted)]">{label}</span>
                <span className="font-semibold">
                    {Math.round(value)}
                    {target > 0 && <span className="text-[color:var(--muted)] font-normal"> / {Math.round(target)}</span>} {unit}
                </span>
            </div>
            <div className="dg-bar">
                <i style={{ width: `${pct}%`, background: over ? '#C2413A' : color }}></i>
            </div>
        </div>
    );
};

export const FoodSearch = ({ index, onPick, onClose }) => {
    const [q, setQ] = useState('');
    const results = q.trim().length >= 2 ? searchFoods(q, index, 8) : [];
    return (
        <div className="dg-search">
            <div className="flex gap-2">
                <input autoFocus className="fld" placeholder="Cerca un alimento (es. pollo, riso, mela)…" value={q} onChange={(e) => setQ(e.target.value)} />
                <button className="dg-ghost" onClick={onClose} aria-label="Chiudi ricerca">
                    <i className="ph ph-x"></i>
                </button>
            </div>
            {q.trim().length >= 2 && results.length === 0 && <p className="text-[13px] text-[color:var(--muted)] mt-2">Nessun risultato. Aggiungi l’alimento dal pulsante “Alimenti” in alto.</p>}
            {results.length > 0 && (
                <div className="mt-2 rounded-xl border border-[color:var(--line)] bg-white overflow-hidden">
                    {results.map((f, i) => (
                        <button key={i} className="w-full text-left px-3.5 py-2.5 border-b last:border-b-0 border-[color:var(--line)] hover:bg-[color:var(--soft)] flex justify-between gap-3" onClick={() => onPick(f)}>
                            <span className="text-[14.5px]">{f.name}</span>
                            <span className="text-[12.5px] text-[color:var(--muted)] flex-none">{Math.round(foodValues(f).kcal)} kcal/100 g</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};


export const MenuStep = ({ calcData, targets, dietDays, setDietDays, foodDB, mealLibrary, setMealLibrary, onLaf, onFoods, onAnalysis, onActiveDay, onRecipe, onGoals, onNext }) => {
    const index = useMemo(() => buildIndex(foodDB), [foodDB]);
    const [dayIdx, setDayIdx] = useState(0);
    const [searching, setSearching] = useState(null); // id del pasto con la ricerca aperta
    const [openSubs, setOpenSubs] = useState(null); // id dell'alimento con le alternative aperte
    const [dragId, setDragId] = useState(null); // giorno trascinato
    const [overId, setOverId] = useState(null);
    const [savedMeal, setSavedMeal] = useState(null);
    const [saving, setSaving] = useState(null); // pasto di cui si sta scegliendo il nome per salvarlo
    const compact = useCompact(639);
    const nuovo = !!useContext(NavSlot);
    // giornate e pasti si decidono negli Obiettivi: qui si mettono solo gli alimenti. Con un solo giorno i sostituti sono in evidenza
    const single = dietDays.length <= 1;
    const [copying, setCopying] = useState(false);
    const [sheet, setSheet] = useState(null); // 'day' | 'delDay' (telefono)
    const [mealSheet, setMealSheet] = useState(null); // { id, kind: 'menu' | 'del' | 'rename' } per un pasto
    const [pasto, setPasto] = useState(null); // telefono: il pasto aperto, uno alla volta per non scorrere
    const [voce, setVoce] = useState(null); // telefono: l'alimento di cui si stanno cambiando i grammi
    // su computer il menù si apre accanto al tasto toccato (sul telefono resta il pannello dal basso)
    const anchor = (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const css = document.documentElement.style;
        css.setProperty('--menu-top', `${Math.max(12, Math.min(r.bottom + 6, window.innerHeight - 280))}px`);
        css.setProperty('--menu-left', `${Math.max(12, Math.min(r.left, window.innerWidth - 336))}px`);
        css.setProperty('--menu-right', 'auto');
    };
    const free = () => ['--menu-top', '--menu-left', '--menu-right'].forEach((k) => document.documentElement.style.removeProperty(k));
    useEffect(() => {
        if (mealSheet || copying) return undefined;
        const t = setTimeout(free, 500); // non subito: un sotto-menù si riapre nello stesso punto
        return () => clearTimeout(t);
    }, [mealSheet, copying]);
    useEffect(() => free, []);
    const [view, setView] = useState(() => localStorage.getItem('urbios_menu_view') || 'tabella');
    const chooseView = (v) => {
        setView(v);
        localStorage.setItem('urbios_menu_view', v);
    };
    const table = (nuovo || view === 'tabella') && !compact; // in Nuovo c'è solo la tabella // sul telefono la tabella non ci sta

    const day = dietDays[Math.min(dayIdx, dietDays.length - 1)];
    // ogni giorno ha il suo obiettivo se gli è stato dato un tipo (riposo, lavoro...), altrimenti vale quello del piano
    const targetOf = (d) => dayTarget(d, targets);
    const tdeeOf = (d) => (targetOf(d)?.isConfigured ? targetOf(d).kcal : 0);
    const tdee = tdeeOf(day);
    const tg = targetOf(day) || {};
    const gT = tdee ? macroGrams(tdee, { c: tg.c, p: tg.p, f: tg.f }) : { c: 0, p: 0, f: 0 };
    const dType = dayTypeOf(day) && day.targets ? dayTypeOf(day) : null;

    // il grafico "Smart" lavora sul giorno aperto
    useEffect(() => {
        if (day && onActiveDay) onActiveDay(day.id);
    }, [day?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    // sposta un giorno (trascinando o con le frecce): il giorno resta quello selezionato
    const moveDay = (from, to) => {
        if (from === to || to < 0 || to >= dietDays.length) return;
        setDietDays((days) => {
            const next = [...days];
            const [d] = next.splice(from, 1);
            next.splice(to, 0, d);
            return next;
        });
        setDayIdx(to);
    };

    const saveMeal = (meal, title, note) => {
        if (!meal.items.length) return;
        const t = dayTotals({ meals: [meal] });
        setMealLibrary((prev) => [{ id: 'lib-' + Date.now(), title, items: JSON.parse(JSON.stringify(meal.items)), totals: t, savedAt: new Date().toLocaleDateString('it-IT'), note }, ...prev]);
        setSavedMeal(meal.id);
        setTimeout(() => setSavedMeal(null), 2500);
    };

    const addDay = () => {
        setDietDays((d) => [...d, newDay(calcData, d.length + 1)]);
        setDayIdx(dietDays.length);
    };

    if (!dietDays.length) {
        return (
            <div className="max-w-xl mx-auto text-center dg-in py-10">
                <div className="mx-auto w-16 h-16 rounded-full grid place-items-center text-3xl" style={{ background: 'var(--soft)' }}>
                    <i className="ph ph-fork-knife"></i>
                </div>
                <h2 className="dg-h mt-5">Costruiamo il menù</h2>
                <p className="dg-sub">Crea il primo giorno: avrà già i pasti che hai scelto. Poi aggiungi gli alimenti con la ricerca.</p>
                <button className="vw-next mt-6" onClick={addDay}>
                    <i className="ph ph-plus"></i> Crea il primo giorno
                </button>
            </div>
        );
    }

    const tot = dayTotals(day);
    const st = dayStatus(day, targetOf(day));
    const budgetFor = (meal) => {
        const d = distFor(calcData, day.type && day.targets ? day.type : undefined).find((x) => String(x.name).toLowerCase() === String(meal.title).toLowerCase());
        return d && tdee ? Math.round((tdee * (Number(d.value) || 0)) / 100) : 0;
    };
    const update = (fn) => setDietDays((days) => fn(days));

    return (
        <div className={`max-w-3xl mx-auto dg-in dg-menu ${table ? 'is-table' : ''}`}>

            {/* Giorni (si riordinano trascinando o con le frecce) */}
            {/* sul telefono, con una giornata sola, la riga dei giorni non serve */}
            <div className={compact && single ? 'hidden' : 'flex items-center gap-2 mt-4'}>
                <div className={compact ? 'flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 flex-1 min-w-0 t-fade' : 'mt-view gd-tabs'}>
                    {dietDays.map((d, i) => {
                        const sd = dayStatus(d, targetOf(d));
                        return (
                            <button
                                key={d.id}
                                draggable
                                onDragStart={() => setDragId(d.id)}
                                onDragEnd={() => {
                                    setDragId(null);
                                    setOverId(null);
                                }}
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setOverId(d.id);
                                }}
                                onDrop={() => {
                                    const from = dietDays.findIndex((x) => x.id === dragId);
                                    if (from >= 0) moveDay(from, i);
                                    setDragId(null);
                                    setOverId(null);
                                }}
                                className={compact ? `dg-chip row ${i === dayIdx ? 'on' : ''}` : i === dayIdx ? 'on' : ''}
                                title={`${d.title}, ${Math.round(tdeeOf(d))} kcal`}
                                style={{ opacity: dragId === d.id ? 0.4 : 1, outline: overId === d.id && dragId && dragId !== d.id ? '2px dashed var(--ink)' : 'none', outlineOffset: 2 }}
                                onClick={() => setDayIdx(i)}
                            >
                                <span className={`inline-block flex-none w-2 h-2 rounded-full ${compact ? 'mr-2' : ''}`} style={{ background: i === dayIdx ? '#fff' : sd.color }}></span>
                                {compact ? d.title : <span className="truncate">{d.title}</span>}
                                {compact && dayTypeOf(d) && d.targets && <em className="dg-badge-type">{dayTypeOf(d).short || dayTypeOf(d).label}</em>}
                            </button>
                        );
                    })}
                </div>
                {!compact && !nuovo && (
                    <div className="mt-view" role="group" aria-label="Visualizzazione">
                        {[['tabella', 'ph-table', 'Tabella'], ['schede', 'ph-cards', 'Schede']].map(([id, icon, label]) => (
                            <button key={id} aria-pressed={view === id} className={view === id ? 'on' : ''} onClick={() => chooseView(id)}>
                                <i className={`ph ${icon}`}></i> {label}
                            </button>
                        ))}
                    </div>
                )}
                {compact && (
                    !single && <button className="dg-ghost dg-more" aria-label="Opzioni del giorno" onClick={() => setSheet('day')}>
                        <i className="ph-bold ph-dots-three"></i>
                    </button>
                )}
            </div>

            {nuovo && !single && (
                <div className="mn-copy"><button onClick={(e) => { anchor(e); setCopying(true); }}>Copia in {day.title} da un altro giorno</button></div>
            )}

            {/* Riepilogo sticky */}
            {!compact && (
                <div className="dg-sticky">
                    <DayCharts tot={tot} tdee={Math.round(tdee)} gT={gT} meals={day.meals.map((m) => ({ id: m.id, title: m.title, kcal: mealKcal(m), target: budgetFor(m) }))}>
                        {st.id === 'off' && !st.macro && tot.kcal > 0 && tdee / tot.kcal >= 0.5 && tdee / tot.kcal <= 1.8 ? (
                            <button className="dg-link" onClick={() => update((days) => days.map((d) => (d.id === day.id ? scaleDayTo(d, tdee) : d)))}>
                                <i className="ph ph-magic-wand"></i> Adatta le quantità a {Math.round(tdee)} kcal
                            </button>
                        ) : null}
                    </DayCharts>
                    {nuovo && <MicroPanel day={day} calcData={calcData} targets={targets} foodDB={foodDB} />}
                </div>
            )}
            {compact && <div className="dg-sticky">
                <div className="flex items-baseline justify-between gap-3 flex-wrap">
                    <p className="text-[26px] font-semibold leading-none">
                        <CountUp value={tot.kcal} duration={450} /> <span className="text-[14px] font-medium text-[color:var(--muted)]">{tdee ? `/ ${Math.round(tdee)} kcal` : 'kcal'}</span>
                    </p>
                    {dType && (
                        <button className="text-[12.5px] font-semibold px-2.5 py-1 rounded-full" style={{ background: 'var(--ink)', color: '#fff' }} onClick={onGoals} aria-label="Cambia negli Obiettivi">
                            <i className={`ph ${dType.icon}`}></i> {dType.label}
                        </button>
                    )}
                    {st.label && (
                        <span className="text-[12.5px] font-semibold px-2.5 py-1 rounded-full" style={{ background: st.id === 'ok' ? '#DCE9E1' : st.id === 'off' ? '#FDECEA' : 'var(--soft)', color: st.color }}>
                            {st.label}
                        </span>
                    )}
                </div>
                <div className="flex gap-4 flex-wrap mt-3">
                    <Bar label="Carboidrati" value={tot.c} target={gT.c} unit="g" color="#121317" />
                    <Bar label="Proteine" value={tot.p} target={gT.p} unit="g" color="#1F8A5B" />
                    <Bar label="Grassi" value={tot.f} target={gT.f} unit="g" color="#8A8780" />
                </div>
                {st.id === 'off' && !st.macro && tot.kcal > 0 && tdee / tot.kcal >= 0.5 && tdee / tot.kcal <= 1.8 && (
                    <button className="dg-link mt-3" onClick={() => update((days) => days.map((d) => (d.id === day.id ? scaleDayTo(d, tdee) : d)))}>
                        <i className="ph ph-magic-wand"></i> Adatta le quantità a {tdee} kcal
                    </button>
                )}
            </div>}

            {/* Pasti */}
            {table && <MenuTable day={day} index={index} update={update} budgetFor={budgetFor} onMealMenu={(id, e) => { anchor(e); setMealSheet({ id, kind: 'menu' }); }} onRecipe={onRecipe} onSearch={setSearching} openSubs={openSubs} setOpenSubs={setOpenSubs} single={single} />}
            {/* telefono: i pasti in griglia, sotto solo quello scelto */}
            {compact && day.meals.length > 1 && (
                <div className="ph-meals" role="tablist" aria-label="Pasti">
                    {day.meals.map((m) => {
                        const on = m.id === (day.meals.find((x) => x.id === pasto) || day.meals[0]).id;
                        return (
                            <button key={m.id} type="button" role="tab" aria-selected={on} className={`${on ? 'on' : ''} ${m.items.length ? 'pieno' : ''}`} onClick={() => setPasto(m.id)}>
                                <b>{m.title || 'Pasto'}</b>
                                <small>{Math.round(mealKcal(m))}{budgetFor(m) ? ` / ${budgetFor(m)}` : ''} kcal</small>
                            </button>
                        );
                    })}
                </div>
            )}
            {!table && (compact ? day.meals.filter((m) => m.id === (day.meals.find((x) => x.id === pasto) || day.meals[0]).id) : day.meals).map((meal) => {
                const mk = mealKcal(meal);
                const budget = budgetFor(meal);
                return (
                    <section key={meal.id} className="dg-card">
                        <div className="flex items-baseline justify-between gap-3">
                            <h3 className="text-[17px] font-semibold flex-1 min-w-0">{meal.title}</h3>
                            <span className="text-[13px] text-[color:var(--muted)]">
                                {Math.round(mk)} kcal{budget ? ` · obiettivo ${budget}` : ''}
                            </span>
                            {savedMeal === meal.id && <span className="text-[12px] font-semibold" style={{ color: 'var(--ok)' }}>Salvato</span>}
                            <button className="dg-ghost" aria-label={`Opzioni di ${meal.title}`} onClick={(e) => { anchor(e); setMealSheet({ id: meal.id, kind: 'menu' }); }}>
                                <i className="ph-bold ph-dots-three"></i>
                            </button>
                        </div>
                        {budget > 0 && (
                            <div className="dg-bar mt-2">
                                <i style={{ width: `${Math.min(100, (mk / budget) * 100)}%`, background: mk > budget * 1.15 ? '#C2413A' : '#121317' }}></i>
                            </div>
                        )}

                        <div className="mt-3">
                            {meal.items.length === 0 && <p className="text-[13.5px] text-[color:var(--muted)] py-2">Ancora vuoto.</p>}
                            {meal.items.map((it) => {
                                const k = ((parseFloat(it.kcal) || 0) * (parseFloat(it.weight) || 0)) / 100;
                                // telefono: una riga per alimento, il resto si apre toccandola
                                if (compact) return (
                                    <button key={it.id} type="button" className="ph-food" onClick={() => setVoce(it.id)}>
                                        <span>
                                            <b>{it.name || 'Alimento senza nome'}</b>
                                            <small>{Math.round(k)} kcal{(it.subs || []).length ? ` · ${it.subs.length} ${it.subs.length === 1 ? 'alternativa' : 'alternative'}` : ''}</small>
                                        </span>
                                        <em>{it.weight || 0} g</em>
                                        <i className="ph ph-caret-right" aria-hidden="true"></i>
                                    </button>
                                );
                                return (
                                    <div key={it.id}>
                                    <div className="dg-row">
                                        <div className="flex-1 min-w-0">
                                            <p className="text-[14.5px] font-medium break-words">{it.name || 'Alimento senza nome'}</p>
                                            <p className="text-[12px] text-[color:var(--muted)]">
                                                {Math.round(k)} kcal, P {Math.round(((parseFloat(it.p) || 0) * (parseFloat(it.weight) || 0)) / 100)}, C {Math.round(((parseFloat(it.c) || 0) * (parseFloat(it.weight) || 0)) / 100)}, G {Math.round(((parseFloat(it.f) || 0) * (parseFloat(it.weight) || 0)) / 100)}
                                            </p>
                                        </div>
                                        <div className="dg-stepper">
                                            <button aria-label="Meno" onClick={() => update((d) => setGrams(d, day.id, meal.id, it.id, Math.max(0, (parseFloat(it.weight) || 0) - 10)))}>
                                                <i className="ph ph-minus"></i>
                                            </button>
                                            <input inputMode="decimal" value={it.weight} onChange={(e) => update((d) => setGrams(d, day.id, meal.id, it.id, e.target.value))} aria-label="Grammi" />
                                            <span>g</span>
                                            <button aria-label="Più" onClick={() => update((d) => setGrams(d, day.id, meal.id, it.id, (parseFloat(it.weight) || 0) + 10))}>
                                                <i className="ph ph-plus"></i>
                                            </button>
                                        </div>
                                        <button className={`dg-ghost ${(it.subs || []).length ? 'has' : ''}`} title="Alternative" aria-label="Alternative" onClick={() => setOpenSubs(it.id)}>
                                            <i className="ph ph-arrows-left-right"></i>
                                            {single && !compact && <span className="ml-1 text-[12.5px]">Sostituti</span>}
                                            {(it.subs || []).length > 0 && <em>{it.subs.length}</em>}
                                        </button>
                                        <button className="dg-ghost" aria-label="Rimuovi" onClick={() => ask(`Eliminare ${it.name || 'questo alimento'}?`).then((ok) => ok && update((d) => removeItem(d, day.id, meal.id, it.id)))}>
                                            <i className="ph ph-trash"></i>
                                        </button>
                                    </div>
                                    {(it.subs || []).map((alt) => (
                                        <div key={alt.id} className="dg-alt">
                                            <span>
                                                oppure {alt.name}, {alt.weight} g
                                                <small>{Math.round(((parseFloat(alt.kcal) || 0) * (parseFloat(alt.weight) || 0)) / 100)} kcal</small>
                                            </span>
                                                <button onClick={() => update((d) => swapSub(d, day.id, meal.id, it.id, alt.id))} aria-label={`Scambia ${alt.name} con ${it.name}`}>
                                                    <i className="ph ph-arrows-down-up"></i>
                                                </button>
                                        </div>
                                    ))}
                                    
                                    </div>
                                );
                            })}
                        </div>

                        <div className="flex gap-2">
                            <button className="dg-add" onClick={() => setSearching(meal.id)}>
                                <i className="ph ph-plus-circle"></i> {compact ? 'Alimento' : 'Aggiungi alimento'}
                            </button>
                            <button className="dg-add" onClick={() => onRecipe(day.id, meal.id)}>
                                <i className="ph ph-cooking-pot"></i> Ricetta
                            </button>
                        </div>
                    </section>
                );
            })}

            {!single && (
                <button className="dg-add" style={{ marginTop: 14 }} onClick={(e) => { anchor(e); setCopying(true); }}>
                    <i className="ph ph-copy"></i> Copia il menù da un altro giorno
                </button>
            )}
            {copying && createPortal(
                <ActionSheet
                    title={`Copia in ${day.title}`}
                    subtitle="Da quale giorno?"
                    onClose={() => setCopying(false)}
                    groups={[dietDays.filter((x) => x.id !== day.id).map((x) => ({
                        label: x.title,
                        icon: 'ph-copy',
                        note: `${Math.round(dayTotals(x).kcal)} kcal`,
                        disabled: !dayTotals(x).kcal,
                        onClick: async () => {
                            if (dayTotals(day).kcal && !(await ask(`Sostituire gli alimenti di ${day.title} con quelli di ${x.title}?`, 'Sostituisci'))) return;
                            const copy = duplicateDay(x);
                            update((d) => d.map((y) => (y.id === day.id ? { ...y, meals: copy.meals } : y)));
                        },
                    }))]}
                />,
                document.body
            )}

            {(() => {
                const m = mealSheet && day.meals.find((x) => x.id === mealSheet.id);
                if (!m) return null;
                // i pasti si cambiano negli Obiettivi; qui si può eliminare solo un pasto rimasto fuori dalla ripartizione
                const extra = !budgetFor(m);
                // lo stesso pasto del giorno prima o del giorno dopo
                const here = dietDays.indexOf(day);
                const near = [['prima', dietDays[here - 1]], ['dopo', dietDays[here + 1]]]
                    .filter(([, d]) => d)
                    .map(([when, d]) => {
                        const src = d.meals.find((x) => String(x.title).toLowerCase() === String(m.title).toLowerCase());
                        const empty = !src?.items.length;
                        return {
                            label: `Copia da ${d.title} (giorno ${when})`,
                            icon: 'ph-copy',
                            disabled: empty,
                            onClick: async () => {
                                if (m.items.length && !(await ask(`Sostituire gli alimenti di ${m.title} con quelli di ${d.title}?`, 'Sostituisci'))) return;
                                const items = duplicateDay({ ...d, meals: [src] }).meals[0].items;
                                update((days) => days.map((x) => (x.id !== day.id ? x : { ...x, meals: x.meals.map((y) => (y.id === m.id ? { ...y, items } : y)) })));
                            },
                        };
                    });
                const cfg = {
                    menu: {
                        title: m.title || 'Pasto',
                        subtitle: `${m.items.length} ${m.items.length === 1 ? 'alimento' : 'alimenti'}, ${Math.round(mealKcal(m))} kcal`,
                        groups: [
                            ...(near.length ? [near] : []),
                            [
                                { label: 'Salva nei pasti salvati', icon: 'ph-bookmark-simple', disabled: !m.items.length, onClick: () => setSaving(m) },
                                { label: 'Inserisci un pasto salvato', icon: 'ph-download-simple', disabled: !mealLibrary.length, onClick: () => setTimeout(() => setMealSheet({ id: m.id, kind: 'lib' }), 280) },
                            ],
                            ...(extra ? [[{ label: 'Elimina il pasto', icon: 'ph-trash', tone: 'danger', onClick: () => setTimeout(() => setMealSheet({ id: m.id, kind: 'del' }), 280) }]] : []),
                        ],
                    },
                    lib: {
                        title: `Inserisci in ${m.title}`,
                        subtitle: 'Pasti salvati',
                        groups: [mealLibrary.map((l) => ({ label: l.title, icon: 'ph-bookmark-simple', note: `${Math.round(l.totals?.kcal || 0)} kcal`, onClick: () => update((d) => addItems(d, day.id, m.id, l.items.map((it, i) => ({ ...it, id: `${Date.now()}-${i}` })))) }))],
                    },
                    del: {
                        title: `Eliminare ${m.title || 'il pasto'}?`,
                        subtitle: m.items.length ? 'Gli alimenti del pasto andranno persi.' : 'Il pasto è vuoto.',
                        groups: [
                            [{ label: 'Elimina il pasto', icon: 'ph-trash', tone: 'danger', onClick: () => update((d) => removeMeal(d, day.id, m.id)) }],
                            [{ label: 'Annulla', icon: 'ph-x', onClick: () => {} }],
                        ],
                    },
                }[mealSheet.kind];
                return createPortal(<ActionSheet key={mealSheet.kind} {...cfg} onClose={() => setMealSheet(null)} />, document.body);
            })()}
            {(() => {
                const meal = voce && day.meals.find((m) => m.items.some((x) => x.id === voce));
                if (!meal) return null;
                const it = meal.items.find((x) => x.id === voce);
                const g = parseFloat(it.weight) || 0;
                const per = (v) => Math.round(((parseFloat(v) || 0) * g) / 100);
                const grams = (v) => update((d) => setGrams(d, day.id, meal.id, it.id, v));
                return createPortal(
                    <div className="sheet-back" onClick={() => setVoce(null)}>
                        <div className="sheet t-cellsheet ph-foodsheet" role="dialog" aria-label={it.name || 'Alimento'} onClick={(e) => e.stopPropagation()}>
                            <div className="t-cell-head">
                                <div className="min-w-0">
                                    <p>{it.name || 'Alimento senza nome'}</p>
                                    <span>{per(it.kcal)} kcal · proteine {per(it.p)} · carbo {per(it.c)} · grassi {per(it.f)}</span>
                                </div>
                                <button className="dg-ghost" onClick={() => setVoce(null)} aria-label="Chiudi">
                                    <i className="ph-bold ph-x"></i>
                                </button>
                            </div>
                            <div className="ph-grams">
                                <button type="button" aria-label="10 grammi in meno" onClick={() => grams(Math.max(0, g - 10))}><i className="ph ph-minus"></i></button>
                                <label><input inputMode="decimal" value={it.weight} onChange={(e) => grams(e.target.value)} aria-label="Grammi" aria-invalid={g > 1500 || undefined} /> g</label>
                                <button type="button" aria-label="10 grammi in più" onClick={() => grams(g + 10)}><i className="ph ph-plus"></i></button>
                            </div>
                            {g > 1500 && <p className="fld-warn" role="status">{g} g sono tanti per un solo alimento: controlla la quantità.</p>}
                            {(it.subs || []).map((alt) => (
                                <div key={alt.id} className="dg-alt">
                                    <span>oppure {alt.name}, {alt.weight} g</span>
                                    <button onClick={() => { update((d) => swapSub(d, day.id, meal.id, it.id, alt.id)); setVoce(null); }} aria-label={`Scambia ${alt.name} con ${it.name}`}>
                                        <i className="ph ph-arrows-down-up"></i>
                                    </button>
                                </div>
                            ))}
                            <div className="ph-two">
                                <button type="button" className="dg-add" onClick={() => { setVoce(null); setOpenSubs(it.id); }}><i className="ph ph-arrows-left-right"></i> Alternative</button>
                                <button type="button" className="dg-add" style={{ color: 'var(--bad)' }} onClick={() => ask(`Eliminare ${it.name || 'questo alimento'}?`).then((ok) => { if (ok) { setVoce(null); update((d) => removeItem(d, day.id, meal.id, it.id)); } })}><i className="ph ph-trash"></i> Rimuovi</button>
                            </div>
                            <button type="button" className="vw-next t-cell-done" onClick={() => setVoce(null)}>Fine</button>
                        </div>
                    </div>,
                    document.body
                );
            })()}
            {(() => {
                const m = searching && day.meals.find((x) => x.id === searching);
                return m ? <FoodPicker mealTitle={m.title} kcal={mealKcal(m)} target={budgetFor(m)} index={index} onAdd={(f, grams) => update((d) => addFood(d, day.id, m.id, f, grams))} onClose={() => setSearching(null)} /> : null;
            })()}
            {(() => {
                const meal = openSubs && day.meals.find((m) => m.items.some((x) => x.id === openSubs));
                return meal ? <SubsModal item={meal.items.find((x) => x.id === openSubs)} day={day} meal={meal} foodDB={foodDB} index={index} update={update} onClose={() => setOpenSubs(null)} /> : null;
            })()}
            {saving && <SaveMealModal meal={saving} kcal={mealKcal(saving)} library={mealLibrary} onSave={(title, note) => saveMeal(saving, title, note)} onClose={() => setSaving(null)} />}

            {sheet && createPortal(
                <ActionSheet
                    key={sheet}
                    onClose={() => setSheet(null)}
                    {...({
                        day: {
                            title: day.title || 'Giorno',
                            subtitle: `${day.meals.length} pasti, ${Math.round(tot.kcal)} kcal`,
                            groups: [
                                [
                                    { label: 'Sposta prima', icon: 'ph-arrow-left', disabled: dayIdx <= 0, onClick: () => moveDay(dayIdx, dayIdx - 1) },
                                    { label: 'Sposta dopo', icon: 'ph-arrow-right', disabled: dayIdx >= dietDays.length - 1, onClick: () => moveDay(dayIdx, dayIdx + 1) },
                                ],
                                [{ label: 'Cambia le giornate negli Obiettivi', icon: 'ph-sliders', onClick: onGoals }],
                            ],
                        },
                    }[sheet])}
                />,
                document.body
            )}
        </div>
    );
};
