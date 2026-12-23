import { ask } from '../../../ui/ask';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useCompact } from '../../../../hooks/useCompact';
import { FootSlot } from '../../shared/GuidedParts';
import { createPortal } from 'react-dom';
import { ACTIVITY, GOALS, MACRO_PRESETS, MEAL_PRESETS, typeName, computeRmr, computeTdee, distFor, macroGrams, dayLaf, prefillCalc, sumDist, sumPct, typeTargetKcal, datiDaVisita, visiteConMisure, fmtLong, genId } from './guidedLogic';
import { dietContext } from '../../../../ai/dietSection';

// Passo 1 — Obiettivi: poche domande in parole semplici; il resto (kcal, macro, pasti) si calcola da solo.

const Chip = ({ on, children, onClick, sub }) => (
    <button type="button" onClick={onClick} className={`dg-chip ${on ? 'on' : ''}`}>
        <span>{children}</span>
        {sub && <small>{sub}</small>}
    </button>
);

const Title = ({ children, info }) => {
    const [open, setOpen] = useState(false);
    return (
        <>
            <div className="flex items-start justify-between gap-3">
                <p className="dg-q">{children}</p>
                <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Cosa vuol dire" title="Cosa vuol dire" className="flex-none text-[20px] leading-none" style={{ color: open ? 'var(--ink)' : 'var(--muted)' }}>
                    <i className="ph ph-info"></i>
                </button>
            </div>
            {open && <p className="dg-hint" style={{ marginTop: 0, marginBottom: 12 }}>{info}</p>}
        </>
    );
};

const Field = ({ label, unit, value, onChange, children }) => (
    <div>
        <label className="fld-label">
            {label} {unit && <span className="opacity-60">({unit})</span>}
        </label>
        {children || <input className="fld" inputMode="decimal" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />}
    </div>
);

// formule del metabolismo basale disponibili (adulti)
const FORMULAS = [
    ['mifflin', 'Mifflin-St Jeor (consigliata)'],
    ['harris', 'Harris-Benedict'],
    ['katch', 'Katch-McArdle (serve la % di massa grassa)'],
    ['schofield_18_29', 'Schofield 18-29 anni'],
    ['schofield_30_59', 'Schofield 30-59 anni'],
    ['schofield_60', 'Schofield oltre 60 anni'],
    ['schofield_wh_18_29', 'Schofield con altezza 18-29 anni'],
    ['schofield_wh_30_59', 'Schofield con altezza 30-59 anni'],
];

export const GoalsStep = ({ patient, calcData, setCalcData, setTargets, dietDays = [], setDietDays, targets, onLaf, pickVisit, onVisitPicker }) => {
    // precompila i campi vuoti con ciò che URBIOS già sa (anagrafica e ultima visita)
    useEffect(() => {
        const known = dietContext(patient, {}).calc;
        let next = prefillCalc(calcData, known);
        // piano non ancora impostato: segue l'ultima visita, salvo che ne sia stata scelta un'altra
        const ultimi = datiDaVisita(patient?.visite);
        if (ultimi && !targets?.isConfigured && !calcData.dataScelta && calcData.dataVisitId !== ultimi.dataVisitId) next = { ...next, ...ultimi };
        // piano nuovo: parto da una ripartizione equilibrata invece di un valore "personalizzato" non scelto da nessuno
        if (!targets?.isConfigured && !(calcData.guided || {}).macro) {
            next = { ...next, macroTargets: { c: 50, p: 20, f: 30 }, guided: { ...(next.guided || {}), macro: 'eq' } };
        }
        // piano con kcal già impostate ma attività mai scelta qui: ricavo il LAF che dà proprio quelle kcal, per non perderle
        if (targets?.isConfigured && targets.kcal > 0 && !next.guided?.activity && Math.abs(computeTdee(next) - targets.kcal) > 5) {
            const per1 = computeTdee({ ...next, laf: 1 });
            if (per1 > 0) {
                next = { ...next, laf: Math.round((targets.kcal / per1) * 10000) / 10000, macroTargets: { c: targets.c, p: targets.p, f: targets.f }, guided: { ...(next.guided || {}), activity: 'custom', macro: undefined } };
            }
        }
        if (JSON.stringify(next) !== JSON.stringify(calcData)) setCalcData(next);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [patient?.id]);

    const g = calcData.guided || {};
    // l'attività va scelta esplicitamente (il valore di partenza 1.2 non è una scelta); se il piano è già impostato la ricavo dal LAF
    const activityId = g.activity === 'custom' ? 'custom' : g.activity || (targets?.isConfigured ? (ACTIVITY.find((a) => Math.abs(a.laf - Number(calcData.laf)) < 0.01) || {}).id : '') || '';
    const goalId = g.goal || (GOALS.find((x) => x.adj === (Number(calcData.kcalAdjustPct) || 0)) || {}).id || 'man';
    const macroId = g.macro || (MACRO_PRESETS.find((m) => m.c === calcData.macroTargets?.c && m.p === calcData.macroTargets?.p && m.f === calcData.macroTargets?.f) || {}).id || 'custom';
    const mealsN = calcData.distribution?.length || 0;
    const [customMacro, setCustomMacro] = useState(macroId === 'custom');
    const [editP, setEditP] = useState(false);
    const [showCalc, setShowCalc] = useState(false);
    // sesso non indicato in anagrafica: il valore di partenza è Uomo, ma va segnalato finché non lo si conferma
    const sexMissing = !['M', 'F'].includes(String(patient?.sesso || '').toUpperCase()) && !(calcData.guided || {}).sexChecked;
    // l'elenco delle giornate è uno solo: il Menù mostra esattamente queste
    const emptyDay = () => ({ id: genId(), title: 'Giorno tipo', meals: [] });
    const dayList = dietDays.length ? dietDays : [{ title: 'Giorno tipo' }];
    const editDays = (fn) => setDietDays((days) => fn(days.length ? days : [emptyDay()]));
    const patchDay = (i, patch) => editDays((days) => days.map((d, j) => (j === i ? { ...d, ...patch } : d)));
    const cols = [null];
    const diff = g.dayMode ? g.dayMode === 'diff' : dietDays.some((d) => dayLaf(d) > 0);
    // se il LAF cambia per altra via (calcolatore 24 ore), l'attività diventa "personalizzata"
    useEffect(() => {
        const sel = ACTIVITY.find((a) => a.id === g.activity);
        if (sel && Math.abs(sel.laf - Number(calcData.laf)) > 0.004) setCalcData((c) => ({ ...c, guided: { ...(c.guided || {}), activity: 'custom' } }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [calcData.laf]);

    const set = (patch) => setCalcData((c) => ({ ...c, ...patch }));
    const setG = (patch, extra = {}) => setCalcData((c) => ({ ...c, ...extra, guided: { ...(c.guided || {}), ...patch } }));
    // aggiunta, rinomina ed eliminazione di un pasto valgono per tutti i tipi di giornata
    const editMeals = (fn) =>
        setCalcData((c) => {
            const distribution = fn(c.distribution || []);
            const byType = c.guided?.distByType;
            const distByType = byType && Object.fromEntries(Object.entries(byType).map(([k, list]) => [k, fn(list)]));
            return { ...c, distribution, guided: { ...(c.guided || {}), meals: distribution.length, distByType } };
        });
    const [toDelete, setToDelete] = useState(null); // la X chiede sempre conferma
    const addMeal = () => {
        const meal = { id: 'm' + Date.now(), name: `Pasto ${mealsN + 1}`, value: 0 };
        editMeals((list) => [...list, { ...meal }]);
    };
    const renameMeal = (i, name) => editMeals((list) => list.map((x, j) => (j === i ? { ...x, name } : x)));

    const tdee = computeTdee(calcData);
    const rmr = computeRmr(calcData);
    const base = activityId ? computeTdee({ ...calcData, kcalAdjustPct: 0 }) : 0; // mantenimento, prima di togliere o aggiungere
    const adj = Number(calcData.kcalAdjustPct) || 0;
    const sign = goalId === 'dim' ? -1 : 1;
    const missing = [];
    const n = (v) => parseFloat(String(v).replace(',', '.'));
    if (!(n(calcData.age) > 0)) missing.push('età');
    if (!(n(calcData.weight) > 0)) missing.push('peso');
    if (!(n(calcData.height) > 0)) missing.push('altezza');
    const macroOk = sumPct(calcData.macroTargets) === 100;
    // con LAF differenziato l'obiettivo si vede giornata per giornata, non solo per la giornata media
    const perDay = diff && dayList.length > 1 && base > 0;
    const distOk = cols.every((c) => sumDist(c ? distFor(calcData, c) : calcData.distribution) === 100);

    const grams = useMemo(() => (tdee ? macroGrams(tdee, calcData.macroTargets) : null), [tdee, calcData.macroTargets]);
    const bmi = n(calcData.weight) > 0 && n(calcData.height) > 0 ? n(calcData.weight) / Math.pow(n(calcData.height) / 100, 2) : null;


    // da quale visita arrivano le misure
    const visite = visiteConMisure(patient?.visite);
    const agganciata = visite.find((v) => v.id === calcData.dataVisitId);
    const [scegli, setScegli] = useState(false);
    // sul telefono una sezione alla volta, con le linguette in basso: niente scorrimento e si arriva col pollice
    const compact = useCompact(639);
    const foot = useContext(FootSlot);
    const [parte, setParte] = useState('days');
    // aperto dal riquadro in alto
    useEffect(() => {
        if (!pickVisit) return;
        setScegli(true);
        onVisitPicker();
    }, [pickVisit]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <div className="max-w-3xl mx-auto dg-in gs-grid" data-parte={compact && foot?.el ? parte : undefined}>
            {compact && foot?.el && createPortal(
                <div className="ph-parti" role="tablist" aria-label="Sezioni degli obiettivi">
                    {[['paz', 'Paziente'], ['days', 'Giornate'], ['goal', 'Obiettivo'], ['nut', 'Nutrienti'], ['meals', 'Pasti']].map(([id, label], i) => (
                        <button key={id} type="button" role="tab" aria-selected={parte === id} className={parte === id ? 'on' : ''} onClick={() => setParte(id)}>
                            <b>{i + 1}</b>
                            {label}
                        </button>
                    ))}
                </div>,
                foot.el
            )}
            <section className="dg-card gs-paz">
                <p className="dg-q">Paziente</p>
                {visite.length > 0 && (
                    <div className="gp-visit flex flex-wrap items-center justify-between gap-3 mb-4">
                        <span className="text-[14px] text-[color:var(--muted)]">
                            {agganciata ? `Dati dalla visita del ${fmtLong(agganciata.data)}` : calcData.dataScelta && document.documentElement.dataset.look === 'nuovo' ? 'Senza visita associata' : 'Nessuna visita agganciata'}
                        </span>
                        <button type="button" className="vw-chip !h-9 text-[13px]" onClick={() => setScegli(true)}>
                            <i className="ph ph-link"></i> {agganciata ? 'Cambia' : 'Scegli'}
                        </button>
                    </div>
                )}
                {scegli &&
                    createPortal(
                        <div className="dg-overlay" onMouseDown={(e) => e.target === e.currentTarget && setScegli(false)}>
                            <div className="dg-modal" role="dialog" aria-modal="true" aria-label="Da quale visita prendere i dati" style={{ maxWidth: 480, height: 'auto', maxHeight: '90vh' }}>
                                <div className="flex items-center gap-3 px-5 sm:px-7 pt-5 pb-4 border-b border-[color:var(--line)] flex-none">
                                    <h2 className="flex-1 text-[18px] font-semibold leading-tight">Da quale visita prendere i dati</h2>
                                    <button type="button" className="dg-ghost" onClick={() => setScegli(false)} aria-label="Chiudi">
                                        <i className="ph ph-x"></i>
                                    </button>
                                </div>
                                <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-2">
                                    {document.documentElement.dataset.look === 'nuovo' && (
                                        // le misure restano quelle già scritte, cambia solo il collegamento
                                        <button
                                            type="button"
                                            aria-pressed={!agganciata && !!calcData.dataScelta}
                                            className="w-full flex items-center gap-3 text-left rounded-2xl border p-4"
                                            style={{ borderColor: !agganciata && calcData.dataScelta ? 'var(--ink)' : 'var(--line)', background: 'var(--surface)' }}
                                            onClick={() => {
                                                set({ dataVisitId: null, dataScelta: true });
                                                setScegli(false);
                                            }}
                                        >
                                            <span className="flex-1 text-[15px] font-semibold text-[color:var(--ink)]">Senza visita associata</span>
                                            {!agganciata && calcData.dataScelta && <i className="ph-bold ph-check flex-none"></i>}
                                        </button>
                                    )}
                                    {visite.map((v, idx) => {
                                        const d = datiDaVisita(patient.visite, v.id);
                                        const on = v.id === calcData.dataVisitId;
                                        return (
                                            <button
                                                key={v.id}
                                                type="button"
                                                aria-pressed={on}
                                                className="w-full flex items-center gap-3 text-left rounded-2xl border p-4"
                                                style={{ borderColor: on ? 'var(--ink)' : 'var(--line)', background: on ? 'var(--soft)' : 'var(--surface)' }}
                                                onClick={() => {
                                                    set({ ...d, dataScelta: true });
                                                    setScegli(false);
                                                }}
                                            >
                                                <span className="flex-1 min-w-0">
                                                    <span className="block text-[15px] font-semibold text-[color:var(--ink)]">
                                                        {fmtLong(v.data)}
                                                        {idx === 0 && <span className="ml-2 text-[12px] font-medium text-[color:var(--muted)]">ultima</span>}
                                                    </span>
                                                    <span className="block text-[13.5px] text-[color:var(--muted)] mt-0.5">
                                                        {[d.weight && `${d.weight} kg`, d.height && `${d.height} cm`, d.waist && `vita ${d.waist}`, d.hip && `fianchi ${d.hip}`].filter(Boolean).join(document.documentElement.dataset.look === 'nuovo' ? ', ' : ' · ')}
                                                    </span>
                                                </span>
                                                {on && <i className="ph-bold ph-check flex-none"></i>}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>,
                        document.body
                    )}
                {sexMissing && (
                    <div className="dg-warn" style={{ marginTop: 0, marginBottom: 12 }} role="alert">
                        <b>Sesso biologico mancante</b>
                        <div className="flex gap-2 mt-2">
                            {['M', 'F'].map((sx) => (
                                <button key={sx} type="button" className={`dg-chip row ${calcData.sex === sx ? 'on' : ''}`} onClick={() => setG({ sexChecked: true }, { sex: sx })}>
                                    {sx === 'M' ? 'Uomo' : 'Donna'}{calcData.sex === sx ? ' · confermo' : ''}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
                {!editP && missing.length === 0 && compact ? (
                    // telefono: un riquadro per dato, si legge a colpo d'occhio
                    <div className="gp-tiles">
                        {[
                            ['Sesso', calcData.sex === 'F' ? 'Donna' : 'Uomo'],
                            ['Età', calcData.age, 'anni'],
                            ['BMI', bmi ? bmi.toFixed(1).replace('.', ',') : '-'],
                            ['Peso', String(calcData.weight).replace('.', ','), 'kg'],
                            ['Altezza', calcData.height, 'cm'],
                        ].map(([l, v, u]) => (
                            <div key={l}>
                                <small>{l}</small>
                                <b>{v}{u && <span> {u}</span>}</b>
                            </div>
                        ))}
                        <button type="button" onClick={() => setEditP(true)}>
                            <i className="ph ph-pencil-simple"></i> Modifica
                        </button>
                    </div>
                ) : !editP && missing.length === 0 ? (
                    <div className="gm-sum">
                        <span>
                            {[calcData.sex === 'F' ? 'Donna' : 'Uomo', `${calcData.age} anni`, `${calcData.weight} kg`, `${calcData.height} cm`, bmi && `BMI ${bmi.toFixed(1)}`].filter(Boolean).join(document.documentElement.dataset.look === 'nuovo' ? ', ' : ' · ')}
                        </span>
                        <button className="text-[18px]" onClick={() => setEditP(true)} aria-label="Modifica i dati del paziente" title="Modifica"><i className="ph ph-pencil-simple"></i></button>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <Field label="Sesso">
                                <div className="flex gap-2">
                                    {['M', 'F'].map((sx) => (
                                        <Chip key={sx} on={calcData.sex === sx} onClick={() => setG({ sexChecked: true }, { sex: sx })}>
                                            {sx === 'M' ? 'Uomo' : 'Donna'}
                                        </Chip>
                                    ))}
                                </div>
                            </Field>
                            <Field label="Età" unit="anni" value={calcData.age} onChange={(v) => set({ age: v })} />
                            <Field label="Peso" unit="kg" value={calcData.weight} onChange={(v) => set({ weight: v })} />
                            <Field label="Altezza" unit="cm" value={calcData.height} onChange={(v) => set({ height: v })} />
                        </div>
                        {missing.length > 0 ? <p className="dg-warn">Mancano: {missing.join(', ')}. Li trovi in anagrafica e nelle visite, oppure scrivili qui.</p> : <button className="dg-link mt-3" onClick={() => setEditP(false)}>Fatto</button>}
                    </>
                )}
            </section>

            <div className="gs-col">
            <section className="dg-card gs-days">
                <Title
                    info={
                        <>
                            <span className="block">Qui decidi <b>quante giornate</b> ha la dieta: nel Menù trovi esattamente queste.</span>
                            <span className="block"><b>Una sola</b>: un giorno tipo, da completare con le sostituzioni.</span>
                            <span className="block mb-2"><b>LAF differenziato</b>: scrivi il LAF delle giornate diverse dalla media (riposo, allenamento…), che avranno le loro kcal.</span>
                            {ACTIVITY.map((a) => (
                                <span key={a.id} className="block">
                                    <b>{a.label}</b>: {a.hint.toLowerCase()} (LAF = {String(a.laf).replace('.', ',')})
                                </span>
                            ))}
                            <span className="block mt-2"><b>LAF = livello di attività fisica</b>, il numero che moltiplica il metabolismo basale per ottenere il fabbisogno.</span>
                        </>
                    }
                >
                    Quali giornate ha la dieta?
                </Title>
                <div className="dg-seg" role="tablist" aria-label="LAF delle giornate">
                    <button role="tab" aria-selected={!diff} className={!diff ? 'on' : ''} onClick={() => setG({ dayMode: 'same' })}>Stesso LAF</button>
                    <button role="tab" aria-selected={diff} className={diff ? 'on' : ''} onClick={() => setG({ dayMode: 'diff' })}>LAF differenziato</button>
                </div>
                <p className="fld-label" style={{ marginTop: 12 }}>{diff ? 'Com’è una giornata media?' : 'Quanto è attivo nella giornata?'}</p>
                <div className="flex flex-wrap gap-2 gs-act">
                    {ACTIVITY.map((a) => (
                        <Chip key={a.id} on={activityId === a.id} onClick={() => setG({ activity: a.id }, { laf: a.laf })}>
                            {a.label}
                        </Chip>
                    ))}
                    {onLaf && (
                        <button type="button" className={`dg-chip row ${activityId === 'custom' ? 'on' : ''}`} aria-pressed={activityId === 'custom'} onClick={() => { setG({ activity: 'custom' }); onLaf(); }} title="Scegli tu il LAF, calcolandolo sulle 24 ore">
                            <i className="ph ph-pencil-simple"></i> {activityId === 'custom' ? `LAF ${Number(calcData.laf).toFixed(2).replace('.', ',')}` : 'LAF'}
                        </button>
                    )}
                </div>
                <div className="gm-line gd-line">
                    {dayList.map((d, i) => {
                        const own = diff ? dayLaf(d) : 0;
                        const kcal = own > 0 ? computeTdee({ ...calcData, laf: own }) : d.type === 'custom' && d.laf === undefined ? d.targets?.kcal : activityId ? tdee : 0;
                        return (
                            <div className="gm-meal" key={i}>
                                <button type="button" className="gm-x gm-pen" onClick={(e) => e.currentTarget.parentElement.querySelector('textarea').select()} aria-label={`Rinomina ${d.title}`} title="Rinomina">
                                    <i className="ph ph-pencil-simple"></i>
                                </button>
                                {dayList.length > 1 && (
                                    <button type="button" className="gm-x" onClick={() => ask(`Eliminare «${d.title}» con i suoi alimenti?`).then((ok) => ok && editDays((days) => days.filter((_, j) => j !== i)))} aria-label={`Elimina ${d.title}`}>
                                        <i className="ph ph-x"></i>
                                    </button>
                                )}
                                <textarea
                                    className="gm-name"
                                    rows={dayList.length > 3 ? 2 : 1}
                                    value={d.title}
                                    aria-label="Nome della giornata"
                                    title="Tocca per cambiare nome"
                                    onChange={(e) => patchDay(i, { title: e.target.value.replace(/\n/g, '') })}
                                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), e.target.blur())}
                                    onBlur={(e) => !e.target.value.trim() && patchDay(i, { title: `Giorno ${i + 1}` })}
                                />
                                {diff && (
                                    <label className="gm-val">
                                        <span>
                                            <input
                                                inputMode="decimal"
                                                value={d.laf ?? (dayLaf(d) ? String(dayLaf(d)).replace('.', ',') : '')}
                                                placeholder={activityId ? Number(calcData.laf).toFixed(2).replace('.', ',') : '-'}
                                                onChange={(e) => patchDay(i, { laf: e.target.value })}
                                                aria-label={`LAF ${d.title}`}
                                            />
                                            {onLaf && (
                                                <button type="button" className="gd-clock" onClick={() => onLaf((v) => patchDay(i, { laf: String(v) }))} aria-label={`Calcola il LAF: ${d.title}`} title="Calcola il LAF sulle 24 ore">
                                                    <i className="ph ph-clock"></i>
                                                </button>
                                            )}
                                        </span>
                                    </label>
                                )}
                                {!perDay && <em className="gd-k">{Math.round(kcal) || '-'} kcal</em>}
                            </div>
                        );
                    })}
                    {dayList.length < 7 && (
                        <button type="button" className="gd-add" onClick={() => editDays((days) => [...days, { id: genId(), title: `Giorno ${days.length + 1}`, meals: [] }])} aria-label="Aggiungi giornata" title="Aggiungi giornata">
                            <i className="ph ph-plus"></i>
                        </button>
                    )}
                </div>
            </section>

            <section className="dg-card gs-goal">
                <Title info="Si parte dal fabbisogno di mantenimento (metabolismo basale × attività). Dimagrire toglie una percentuale, mettere massa la aggiunge.">Obiettivo</Title>
                {!base && <p className="dg-warn" style={{ marginTop: 0, marginBottom: 12 }}>{missing.length ? `Completa ${missing.join(', ')} per calcolare il fabbisogno.` : 'Scegli quanto è attivo (punto 2) per calcolare il fabbisogno.'}</p>}
                {base > 0 && (
                    <div className="flex items-center gap-2 mb-3">
                        <p className="text-[14px]">
                        {perDay ? <>Basale <b>{rmr} kcal</b> × LAF di ogni giornata</> : <>Mantenimento = basale {rmr} × LAF {Number(calcData.laf).toFixed(2).replace('.', ',')} = <b>{base} kcal</b></>}
                    </p>
                        <button type="button" onClick={() => setShowCalc(!showCalc)} aria-expanded={showCalc} aria-label="Opzioni di calcolo" title="Opzioni di calcolo" className="flex-none text-[19px] leading-none" style={{ color: showCalc ? 'var(--ink)' : 'var(--muted)' }}>
                            <i className="ph ph-gear"></i>
                        </button>
                    </div>
                )}
                {showCalc &&
                    createPortal(
                        <div className="gs-back" onClick={() => setShowCalc(false)} onKeyDown={(e) => e.key === 'Escape' && setShowCalc(false)}>
                            <div className="gs-panel" role="dialog" aria-modal="true" aria-label="Metabolismo basale" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center justify-between mb-4">
                                    <p className="text-[18px] font-medium">Metabolismo basale</p>
                                    <button type="button" autoFocus onClick={() => setShowCalc(false)} aria-label="Chiudi" className="text-[20px]">
                                        <i className="ph ph-x"></i>
                                    </button>
                                </div>
                <label className="fld-label">Formula del metabolismo basale</label>
                <select className="fld" value={calcData.formula || 'mifflin'} onChange={(e) => set({ formula: e.target.value })}>
                    {FORMULAS.map(([v, l]) => (
                        <option key={v} value={v}>
                            {l}
                        </option>
                    ))}
                </select>
                <label className="fld-label mt-4" title="In sovrappeso o obesità si usa spesso il peso ideale o aggiustato per non sovrastimare il fabbisogno.">
                    Peso di riferimento <i className="ph ph-info"></i>
                </label>
                <div className="flex flex-wrap gap-2">
                    {[
                        ['actual', 'Attuale'],
                        ['ideal', 'Ideale'],
                        ['adjusted', 'Aggiustato'],
                    ].map(([v, l]) => (
                        <Chip key={v} on={(calcData.weightTarget || 'actual') === v} onClick={() => set({ weightTarget: v })}>
                            {l}
                        </Chip>
                    ))}
                </div>
                {(calcData.formula || 'mifflin') === 'katch' && (
                    <div className="mt-3" style={{ maxWidth: 220 }}>
                        <Field label="Massa grassa" unit="%" value={calcData.fatPct} onChange={(v) => set({ fatPct: v })} />
                    </div>
                )}
                                            <p className="mt-4 text-[15px]">
                                    Basale <b>{rmr} kcal</b>, mantenimento <b>{base} kcal</b>
                                </p>
                                <button type="button" className="vw-next w-full mt-4" onClick={() => setShowCalc(false)}>
                                    Fatto
                                </button>
                            </div>
                        </div>,
                        document.body
                    )}
                <div className="flex flex-wrap gap-2">
                    {GOALS.map((x) => (
                        <Chip key={x.id} on={goalId === x.id} onClick={() => setG({ goal: x.id }, { kcalAdjustPct: x.adj })}>
                            <i className={`ph ${x.icon}`}></i> {x.label}
                        </Chip>
                    ))}
                </div>
                {goalId !== 'man' && (
                    <div className="mt-4">
                        <p className="fld-label">{goalId === 'dim' ? 'Di quanto abbassare?' : 'Di quanto aumentare?'}</p>
                        <div className="flex flex-wrap items-center gap-2">
                            {(goalId === 'dim' ? [10, 15, 20, 25] : [5, 10, 15, 20]).map((p) => (
                                <Chip key={p} on={Math.abs(adj) === p} sub={base && !perDay ? `${Math.round((base * p) / 100)} kcal` : null} onClick={() => set({ kcalAdjustPct: sign * p })}>
                                    {sign < 0 ? '-' : '+'}{p}%
                                </Chip>
                            ))}
                            <label className="flex items-center gap-1 text-[14px]">
                                <input className="fld !w-20" inputMode="numeric" value={Math.abs(adj) || ''} onChange={(e) => set({ kcalAdjustPct: sign * Math.min(50, Number(e.target.value.replace(/\D/g, '')) || 0) })} aria-label="Percentuale" />
                                %
                            </label>
                        </div>
                        {base > 0 && activityId && !perDay && (
                            <p className="mt-3 text-[15px]">
                                {base} {sign < 0 ? '-' : '+'} {Math.abs(tdee - base)} = <b>{tdee} kcal al giorno</b>
                            </p>
                        )}
                    </div>
                )}
                {perDay && (
                    <div className="gd-goals">
                        {dayList.map((d, i) => {
                            const laf = dayLaf(d) || Number(calcData.laf);
                            const kcal = computeTdee({ ...calcData, laf });
                            const gr = macroOk ? macroGrams(kcal, calcData.macroTargets) : null;
                            return (
                                <div key={i}>
                                    <span title={d.title}>{d.title}</span>
                                    <b>{kcal} kcal</b>
                                    {adj !== 0 && <small>mant. {computeTdee({ ...calcData, laf, kcalAdjustPct: 0 })}</small>}
                                    {gr && <small>C {gr.c}, P {gr.p}, G {gr.f} g</small>}
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            </div>
            <div className="gs-col">
            <section className="dg-card gs-nut">
                <Title info="Come dividere le kcal tra carboidrati, proteine e grassi, in percentuale.">Nutrienti</Title>
                <div className="flex gap-2 overflow-x-auto no-scrollbar dg-oneline">
                    {MACRO_PRESETS.map((m) => (
                        <Chip
                            key={m.id}
                            on={macroId === m.id && !customMacro}
                            sub={<span className="flex gap-3"><span>C {m.c}%</span><span>P {m.p}%</span><span>G {m.f}%</span></span>}
                            onClick={() => {
                                setCustomMacro(false);
                                setG({ macro: m.id }, { macroTargets: { c: m.c, p: m.p, f: m.f } });
                            }}
                        >
                            {m.label}
                        </Chip>
                    ))}
                    <button type="button" className={`dg-chip row flex-none ${customMacro ? 'on' : ''}`} onClick={() => setCustomMacro(true)} aria-label="Personalizza le percentuali" title="Personalizza le percentuali">
                        <i className="ph ph-pencil-simple text-[18px]"></i>
                    </button>
                </div>
                {customMacro && (
                    <div className="grid grid-cols-3 gap-3 mt-4">
                        {[
                            ['c', 'Carboidrati'],
                            ['p', 'Proteine'],
                            ['f', 'Grassi'],
                        ].map(([k, l]) => (
                            <Field key={k} label={l} unit="%" value={calcData.macroTargets?.[k]} onChange={(v) => setG({ macro: 'custom' }, { macroTargets: { ...calcData.macroTargets, [k]: Number(v) || 0 } })} />
                        ))}
                    </div>
                )}
                {macroOk && grams && activityId && !perDay && (
                    <p className="mt-3 text-[14px]">
                        Su {tdee} kcal: carboidrati <b>{grams.c} g</b>, proteine <b>{grams.p} g</b>, grassi <b>{grams.f} g</b>
                    </p>
                )}
                {!macroOk && <p className="dg-warn">Le percentuali sommano {sumPct(calcData.macroTargets)}: devono fare 100.</p>}
            </section>

            <section className="dg-card gs-meals">
                <Title info="Quanti pasti al giorno e quale parte delle kcal va in ciascuno. Valgono per tutte le giornate. La somma deve fare 100%.">Pasti</Title>
                <div className="flex flex-wrap gap-2">
                    {[3, 4, 5, 6].map((k) => (
                        <Chip key={k} on={mealsN === k} onClick={() => setG({ meals: k, distByType: undefined }, { distribution: MEAL_PRESETS[k].map((m) => ({ ...m })) })}>
                            {k} pasti
                        </Chip>
                    ))}
                    {mealsN > 6 && <Chip on>{mealsN} pasti</Chip>}
                    {mealsN > 0 && mealsN < 10 && (
                        <button type="button" className="dg-chip row" onClick={addMeal} aria-label="Aggiungi un pasto" title="Aggiungi un pasto">
                            <i className="ph ph-plus"></i>
                        </button>
                    )}
                </div>
                {calcData.distribution?.length > 0 && (
                    <div className="gm-line">
                        {calcData.distribution.map((m, i) => (
                            <div className="gm-meal" key={i}>
                                <button type="button" className="gm-x gm-pen" onClick={(e) => e.currentTarget.parentElement.querySelector('textarea').select()} aria-label={`Rinomina ${m.name}`} title="Rinomina">
                                    <i className="ph ph-pencil-simple"></i>
                                </button>
                                {mealsN > 1 && (
                                    <button type="button" className="gm-x" onClick={() => setToDelete(i)} aria-label={`Elimina ${m.name}`}>
                                        <i className="ph ph-x"></i>
                                    </button>
                                )}
                                {toDelete === i && (
                                    <div className="gm-confirm" role="alertdialog" aria-label={`Eliminare ${m.name}?`}>
                                        <b>Eliminare?</b>
                                        <button
                                            type="button"
                                            className="yes"
                                            onClick={() => {
                                                editMeals((list) => list.filter((_, j) => j !== i));
                                                setToDelete(null);
                                            }}
                                        >
                                            Elimina
                                        </button>
                                        <button type="button" onClick={() => setToDelete(null)}>Annulla</button>
                                    </div>
                                )}
                                <textarea
                                    className="gm-name"
                                    rows={2}
                                    value={m.name}
                                    aria-label="Nome del pasto"
                                    title="Tocca per cambiare nome"
                                    onChange={(e) => renameMeal(i, e.target.value.replace(/\n/g, ''))}
                                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), e.target.blur())}
                                    onBlur={(e) => !e.target.value.trim() && renameMeal(i, `Pasto ${i + 1}`)}
                                />
                                {cols.map((c) => {
                                    const list = c ? distFor(calcData, c) : calcData.distribution;
                                    const v = list[i] ? list[i].value : 0;
                                    const kc = c ? typeTargetKcal(calcData, c) : perDay ? 0 : tdee; // giornate diverse: le kcal cambiano, si vedono nel Menù
                                    return (
                                        <label className="gm-val" key={c || 'all'}>
                                            {c && <small>{typeName(calcData, c)}</small>}
                                            <span>
                                                <input
                                                    inputMode="numeric"
                                                    value={v}
                                                    aria-label={`${m.name}${c ? ` · ${typeName(calcData, c)}` : ''}`}
                                                    onChange={(e) => {
                                                        const nv = Number(e.target.value.replace(/[^\d]/g, '')) || 0;
                                                        if (!c) set({ distribution: calcData.distribution.map((x, j) => (j === i ? { ...x, value: nv } : x)) });
                                                        else setG({ distByType: { ...g.distByType, [c]: list.map((x, j) => (j === i ? { ...x, value: nv } : x)) } });
                                                    }}
                                                />
                                                %
                                            </span>
                                            {kc > 0 && <em>{Math.round((kc * v) / 100)} kcal</em>}
                                        </label>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                )}
                {calcData.distribution?.length > 0 && (
                    <p className="mt-3 text-[14px]">
                        Totale{' '}
                        {cols.map((c) => {
                            const t = sumDist(c ? distFor(calcData, c) : calcData.distribution);
                            return (
                                <b key={c || 'all'} className="mr-3" style={{ color: t === 100 ? 'var(--ok)' : 'var(--bad)' }}>
                                    {c ? `${typeName(calcData, c)} ` : ''}{t}%
                                </b>
                            );
                        })}
                    </p>
                )}
                {!distOk && calcData.distribution?.length > 0 && <p className="dg-warn">Ogni colonna deve sommare 100%.</p>}
            </section>
            </div>
        </div>
    );
};
