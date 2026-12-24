import React, { useEffect, useState } from 'react';
import { Icon, Sheet, Step, useHold } from './bits.jsx';
import { Ruler } from './Ruler.jsx';
import { WeightTrend } from './Progress.jsx';
import { arr, mealKey, ymd, macrosOf, toolsOf, addProd, fmtDay, fmtKg } from './logic.js';
import { Scan } from './Tools.jsx';
import { useRetro } from '../aspetto.js';
import { lookupEan } from '../foodlookup.js';
import { findFoods, loadFoods, GENERIC, prodFoods } from './foods.js';
import { NotaPiano } from './NotaPiano.jsx';

// Registra un pasto: grammatura corretta, alimento sostituito o aggiunto. Si salva sul telefono; parte solo con «Aggiorna».
const kc = (e) => (e.b ? Math.round(e.kcal * e.g / e.b) : 0);
// Scelta dell'alimento: cerca nel prontuario. Con `instant` toccare un risultato lo sceglie subito (i grammi si correggono nella riga);
// senza, dopo la scelta resta il passo grammi e «Salva». Le kcal le calcola l'app.
const FoodForm = ({ title, onDone, onCancel, target, instant, prods, onProd, alts }) => {
    const [q, setQ] = useState(''), [f, setF] = useState(null), [g, setG] = useState(100);
    const [all, setAll] = useState(null), [scan, setScan] = useState(''), [miss, setMiss] = useState(false);
    useEffect(() => { let on = true; loadFoods().then((l) => on && setAll([...prodFoods(prods), ...l])); return () => { on = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
    const hits = f ? [] : findFoods(all, q);
    // Sostituzione: i grammi di partenza danno le stesse kcal dell'alimento tolto; altrimenti 100 g
    const grams = (h) => (target && h.k ? Math.max(10, Math.min(1000, Math.round(target / h.k * 100 / 10) * 10)) : 100);
    const pick = (h) => { if (instant) { const gg = grams(h); onDone({ n: h.n, g: gg, kcal: Math.round(h.k * gg / 100), mm: h.mm }); return; } setF(h); setQ(''); setG(grams(h)); };
    // Codice a barre: il prodotto diventa un alimento (kcal e macro per 100 g) e si sceglie come gli altri
    const code = async (c) => {
        setScan('load'); const p = await lookupEan(c);
        if (!p || p.kcal == null) { setMiss(true); setScan(''); return; }
        const i = p.info || {}, prod = { ean: c, n: p.name, br: p.brand || '', kcal: p.kcal, p: i.pro || 0, c: i.carb || 0, f: i.fat || 0 };
        if (onProd) onProd(prod);
        const h = { n: prod.br ? prod.n + ' · ' + prod.br : prod.n, k: prod.kcal, f: true, mm: { p: prod.p, c: prod.c, f: prod.f }, prod: true };
        setScan(''); setMiss(false); pick(h);
    };
    if (scan === 'load') return <p className="pt-muted pt-sc2-l" role="status">Cerco il prodotto…</p>;
    if (scan) return <div className="pt-food-f"><button type="button" className="pt-round" aria-label="Indietro" onClick={() => setScan('')}><Icon name="back" /></button><Scan onCode={code} /></div>;
    return (
        <div className="pt-food-f">
            {f ? <div className="pt-food-sel"><span>{f.n}</span><button type="button" onClick={() => setF(null)}>Cambia</button></div>
                : <div className="pt-food-q"><input className="pt-input" placeholder="Cerca alimento" aria-label={title} value={q} maxLength={40} autoFocus onChange={(e) => setQ(e.target.value)} /><button type="button" aria-label="Leggi il codice a barre" onClick={() => { setMiss(false); setScan('on'); }}><Icon name="barcode" size={18} /></button>{onCancel && <button type="button" aria-label="Annulla" onClick={onCancel}><Icon name="close" size={18} /></button>}</div>}
            {miss && !f && <span className="pt-food-no">Prodotto non trovato</span>}
            {!f && !q.trim() && !(alts && alts.length) && <span className="pt-food-no pt-food-come">Scrivi il nome, oppure inquadra il codice a barre</span>}
            {!f && !q.trim() && alts && alts.length > 0 && <><span className="pt-food-no">Indicate dal professionista</span>{alts.map((a, i) => <button key={i} type="button" className="pt-food-h" onClick={() => onDone(a)}>{a.n} · {a.g} g</button>)}</>}
            {!f && hits.map((h) => <button key={h.n} type="button" className="pt-food-h" onClick={() => pick(h)}>{h.n}</button>)}
            {!f && q.trim() && all && !hits.length && <><span className="pt-food-no">Non lo trovo: scegli il più simile</span>{GENERIC.map((h) => <button key={h.n} type="button" className="pt-food-h" onClick={() => pick(h)}>{h.n}</button>)}</>}
            {f && <><Step dark value={g} onChange={setG} step={10} min={10} max={2000} unit="g" label="Grammi" /><button type="button" className="pt-cta" onClick={() => onDone({ n: f.n, g, kcal: Math.round(f.k * g / 100), mm: f.mm })}>Salva</button></>}
        </div>
    );
};

// Le voci di un pasto come le dà il piano. Se per un alimento hai collegato un prodotto (dalla Spesa), parte già quello.
export const vociBase = (meal, tl) => arr(meal && meal.voci).map((v) => { const pr = tl.prods[tl.links[v.n]]; return pr ? { n: pr.br ? pr.n + ' · ' + pr.br : pr.n, kcal: Math.round((pr.kcal || 0) * v.g / 100), b: v.g, g: v.g, p: v.g, was: v.n, mm: { p: pr.p || 0, c: pr.c || 0, f: pr.f || 0 } } : { n: v.n, kcal: v.kcal, b: v.g, g: v.g, p: v.g, ...(v.mm ? { mm: v.mm, piano: true } : {}) }; });
// Salva il pasto nel diario del telefono
export const salvaPasto = (rt, key, lista) => rt.log.update((r) => { r.meals[key] = { items: lista.map((e) => e.g), list: lista, kcal: lista.reduce((s, e) => s + kc(e), 0), at: Date.now() }; });

export const MealSheet = ({ rt, docId, d, m, date, onSalvato, onClose }) => {
    const retro = useRetro();
    const doc = rt.docs.get(docId), meal = doc && arr(doc.body.giorni)[d] && arr(doc.body.giorni[d].pasti)[m];
    const key = mealKey(docId, d, m, date || ymd()), prev = rt.log.get().meals[key];
    const tl = toolsOf(rt.log.get()), prods = tl.prods;
    const [list, setList] = useState(() => (prev && prev.list ? prev.list : vociBase(meal, tl).map((e, i) => (prev ? { ...e, g: prev.items[i] } : e))));
    const [form, setForm] = useState(null);
    if (!meal) return null;
    // Alternative scritte dal professionista per la voce `i`; dopo un cambio si può anche tornare all'alimento del piano.
    // Il confronto sul nome scarta un registro salvato prima che il piano cambiasse.
    const altsOf = (i) => {
        const e = list[i], v = arr(meal.voci)[i];
        if (!e || !v || (e.was || e.n) !== v.n) return [];
        return [...(e.was ? [{ n: v.n, g: v.g, kcal: v.kcal, mm: v.mm, orig: true }] : []), ...arr(meal.alternative).filter((a) => a.i === i && a.n !== e.n)];
    };
    const set = (i, x) => setList((a) => a.map((y, j) => (j === i ? { ...y, g: Math.max(0, Math.min(2000, x)) } : y)));
    const save = async (l) => { await salvaPasto(rt, key, l); onClose(); if (onSalvato) onSalvato(); };
    const apply = (x) => {
        if (x.orig) { setList((a) => a.map((y, j) => (j === form ? { n: x.n, kcal: x.kcal, b: x.g, g: x.g, p: x.g, ...(x.mm ? { mm: x.mm, piano: true } : {}) } : y))); setForm(null); return; }
        const e = { n: x.n, g: x.g, b: x.g, kcal: x.kcal, p: null, mm: x.mm, ...('i' in x ? { piano: true } : {}) };
        setList((a) => (form === 'add' ? [...a, e] : a.map((y, j) => (j === form ? { ...e, p: y.p, was: y.was || y.n } : y))));
        setForm(null);
    };
    const FORM = <FoodForm instant prods={prods} onProd={(pr) => rt.log.update((l) => { addProd(l, pr); })} target={typeof form === 'number' && list[form] ? kc(list[form]) : 0} title={form === 'add' ? 'Aggiungi un alimento' : 'Sostituisci con'} alts={typeof form === 'number' ? altsOf(form) : null} onDone={apply} onCancel={() => setForm(null)} />;
    return (
        <Sheet full={form !== null || !retro} title={form === null ? meal.nome : form === 'add' ? 'Aggiungi' : 'Sostituisci'} extra={retro && form === null ? <em className="pt-sh-k">{list.reduce((t, e) => t + kc(e), 0)} kcal</em> : null} onClose={onClose} onBack={form === null ? undefined : () => setForm(null)}>
            {form !== null ? FORM : <div className={retro ? undefined : 'pt-ms'}>
                {list.map((v, i) => (
                    <div className="pt-food" key={i}>
                        {v.p === null && !v.was
                            ? <button type="button" className="pt-food-x" aria-label="Togli" onClick={() => setList((a) => a.filter((_, j) => j !== i))}><Icon name="close" size={18} />{!retro && 'Togli'}</button>
                            : <button type="button" className="pt-food-x" aria-label="Sostituisci" onClick={() => setForm(i)}><Icon name="swap" size={18} />{!retro && 'Sostituisci'}</button>}
                        <div className="pt-food-n"><b>{v.n}</b>{v.was ? <s>{v.was}</s> : null}{v.p && v.g !== v.p ? <s>{v.p} g</s> : null}{!v.was && altsOf(i).length > 0 && <small>{altsOf(i).map((a) => `o ${a.n} ${a.g} g`).join(', ')}</small>}</div>
                        <Step dark hot={!!v.p && v.g !== v.p} value={v.g} onChange={(x) => set(i, x)} step={5} min={0} max={2000} unit="g" label="Grammi" />
                        {!retro && v.mm && (() => { const m = macrosOf([v]); return <div className="pt-food-m">{[['Proteine', m.p], ['Carboidrati', m.c], ['Grassi', m.f]].map(([n, x]) => <span key={n}>{n} <b>{Math.round(x)} g</b></span>)}</div>; })()}
                    </div>
                ))}
                <button type="button" className="pt-add" aria-label="Aggiungi un alimento" onClick={() => setForm('add')}><Icon name="plus" size={20} />{!retro && 'Aggiungi un alimento'}</button>
                {retro && (() => { const m = macrosOf(list); return m.n > 0 && <div className="pt-mm" aria-label="Macro dei prodotti"><span><b>{Math.round(m.p)}</b> g proteine</span><span><b>{Math.round(m.c)}</b> g carboidrati</span><span><b>{Math.round(m.f)}</b> g grassi</span></div>; })()}
                <NotaPiano key={meal.nome} rt={rt} tipo="pasto" su={meal.nome} />
                <button type="button" className="pt-cta" onClick={() => save(list)}>{retro ? 'Salva' : <><Icon name="check" size={20} />Conferma</>}</button>
            </div>}
        </Sheet>
    );
};

export const ExtraSheet = ({ rt, names, date, onClose }) => {
    const opts = [...arr(names).length ? names : ['Colazione', 'Pranzo', 'Cena'], 'Spuntino'].filter((x, i, a) => a.indexOf(x) === i).concat('Fuori pasto');
    const h = new Date().getHours(), re = h < 11 ? /colaz/i : h < 15 ? /pranz/i : h < 18 ? /spunt|merend/i : /cena/i;
    const [when, setWhen] = useState(opts.find((x) => re.test(x)) || 'Fuori pasto');
    const save = async (x) => { const dt = date || ymd(); await rt.log.update((l) => { (l.extras[dt] = l.extras[dt] || []).push({ n: x.n, g: x.g, kcal: Math.min(5000, x.kcal), when, at: Date.now(), ...(x.mm ? { mm: x.mm } : {}) }); }); onClose(); };
    return (
        <Sheet full title="Fuori piano" onClose={onClose}>
                <div className="pt-when" role="group" aria-label="Quando l'hai mangiato">{opts.map((o) => <button key={o} type="button" className={o === when ? 'is-on' : ''} onClick={() => setWhen(o)}>{o}</button>)}</div>
                <FoodForm title="Che cosa hai mangiato" prods={toolsOf(rt.log.get()).prods} onProd={(pr) => rt.log.update((l) => { addProd(l, pr); })} onDone={save} onCancel={onClose} />
        </Sheet>
    );
};

export const WeightSheet = ({ rt, leggi, onClose }) => {
    const w = rt.log.get().weights, last = w.length ? w[w.length - 1] : null;
    const [kg, setKg] = useState(last ? last.kg : 70);
    const hm = useHold((k) => setKg((x) => Math.max(20, +(x - 0.1 * k).toFixed(1)))), hp = useHold((k) => setKg((x) => Math.min(300, +(x + 0.1 * k).toFixed(1))));
    const save = async () => { const date = ymd(); await rt.log.update((l) => { const i = l.weights.findIndex((x) => x.date === date); const r = { date, kg, at: Date.now() }; if (i >= 0) l.weights[i] = r; else l.weights.push(r); l.weights = l.weights.slice(-400); }); onClose(); };
    // con le bollicine il peso si segna solo dalla sua schermata: qui si guarda e basta
    if (leggi) return (
        <Sheet title="Andamento" label="Andamento del peso" onClose={onClose}>
            {w.length ? <>
                <div className="pg pt-wt-g"><WeightTrend weights={w} /></div>
                <div className="pt-wl">{w.slice(-10).reverse().map((x) => <div key={x.date}><span>{fmtDay(x.date)}</span><b>{fmtKg(x.kg)} kg</b></div>)}</div>
            </> : <p className="pt-muted">Ancora nessun peso segnato.</p>}
        </Sheet>
    );
    return (
        <Sheet title="Registra il peso" label="Peso" onClose={onClose}>
                <div className="pg pt-wt-g"><WeightTrend weights={w} bare /></div>
                <div className="pt-wt">
                    <button type="button" className="pt-round" aria-label="Meno" {...hm}><Icon name="minus" /></button>
                    <b>{String(kg.toFixed(1)).replace('.', ',')} <small>kg</small></b>
                    <button type="button" className="pt-round" aria-label="Più" {...hp}><Icon name="plus" /></button>
                </div>
                <Ruler value={kg} onChange={setKg} min={20} max={300} />
                <button type="button" className="pt-cta" onClick={save}>Salva</button>
        </Sheet>
    );
};
