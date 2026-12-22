// Piano alimentare: versioni a sinistra, piano che si scrive. Stessi campi di sempre (visita.dettagli.diet_*).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { addMeal, addSub, computeRmr, duplicateDay, moveMeal, removeMeal, removeSub, renameMeal, suggestSubs, swapSub } from '../../components/patient/diet/guided/guidedLogic';
import { analyzePlan } from '../../components/patient/diet/analysis/drvEngine';
import { foodValues } from '../../ai/foodMatcher';
import { aggiornaDettagli, aggiornaVisita, archivioAlimenti, archivioDrv, dayTotals, genId, giornoVuoto, grammiDi, kcalObiettivo, nomePiano, obiettivoGiorno, percentualiDa, pianiDieta, scala, scriviObiettivi, STATUSES, valori, voceDa } from '../logic/dieta';
import { confrontaDiete } from '../logic/confronto';
import { memoria, kcalEsterno } from '../logic/memoria';
import { visiteMisurate } from '../logic/quadro';
import { etaAl, giornoBreve, it, ms, num, segno, sessoDi } from '../logic/base';
import { abbinaAlimento, cerca } from '../lettori/abbina';
import { dividiAlimenti, leggiAlimento } from '../lettori/quantita';
import { Area, Menu, Num, Ricerca, Sel } from '../ui/parti';
import { Altro, Calcola, Chiudi, Piu, Scambio } from '../ui/icone';

const nomeStato = (s) => STATUSES.find((x) => x.id === s)?.label || 'Attivo';
const MACRO = [['p', 'Proteine'], ['c', 'Carboidrati'], ['f', 'Grassi']];

export const Versioni = ({ voci, scelto, onScegli, onNuovo, testoNuovo, esterni, apriEsterno }) => (
    <nav className="rt-versioni" aria-label="Versioni">
        <button className="rt-b" onClick={onNuovo}><Piu size={16} />{testoNuovo}</button>
        <ol>
            {[...voci.map((v) => ({ ...v, k: `v${v.id}` })), ...esterni.map((e) => ({ ...e, est: true, k: `e${e.id}` }))].sort((a, b) => b.t - a.t).map((v) => (
                <li key={v.k}><button className={v.est ? 'esterno' : ''} aria-current={!v.est && v.id === scelto ? 'true' : undefined} onClick={() => (v.est ? apriEsterno(v.id) : onScegli(v.id))}><b>{v.nome}</b><span>{v.riga}</span></button></li>
            ))}
        </ol>
    </nav>
);

const Aggiungi = React.forwardRef(({ foodDB, onAggiungi, ricette, onRicetta }, ref) => {
    const [avviso, setAvviso] = useState('');
    const ultima = (t) => { const x = dividiAlimenti(t); return /[,;+]\s*$/.test(t) ? '' : x[x.length - 1] || ''; };
    const cercaV = (t) => { const u = ultima(t); if (!u) return []; const a = leggiAlimento(u), q = String(a.nome).toLowerCase(); const cibi = cerca(a.nome, foodDB, 6).map((f) => ({ name: f.name, g: a.grammi, food: f })); return dividiAlimenti(t).length > 1 || a.grammi ? cibi : [...cibi.slice(0, 5), ...ricette.filter((r) => q.length > 2 && r.title?.toLowerCase().includes(q)).slice(0, 2).map((r) => ({ name: r.title, ricetta: r }))]; };
    const scegli = (v, t) => {
        if (v?.ricetta) { onRicetta(v.ricetta); setAvviso(''); return undefined; }
        const pezzi = dividiAlimenti(t), out = [], no = [];
        pezzi.forEach((x, i) => { const a = leggiAlimento(x), ult = i === pezzi.length - 1 && v?.food, m = ult ? null : abbinaAlimento(a.nome, foodDB), f = ult ? v.food : m.scelta; if (f) out.push(voceDa(f, a.grammi ?? 100)); else no.push(x); });
        if (out.length) onAggiungi(out);
        setAvviso(no.length ? `Non trovato in archivio: ${no.join(', ')}` : '');
        return no.join(', ');
    };
    return <div className="rt-aggiungi"><Ricerca ref={ref} nome="Aggiungi alimenti al pasto" segnaposto="Aggiungi, per esempio: riso 80, olio 10" cerca={cercaV} libero dettaglio={(v) => (v.ricetta ? 'ricetta' : `${v.g ? `${it(v.g)} g, ` : ''}${it(foodValues(v.food).kcal)} kcal/100 g`)} onScegli={scegli} />{avviso && <small role="status">{avviso}</small>}</div>;
});
Aggiungi.displayName = 'Aggiungi';

const Voce = ({ i, chiuso, foodDB, su, setSu, scrivi, togli, sub, scambia, togliSub }) => {
    const v = valori(i);
    return (
        <>
            <tr>
                <td className="nome">{i.name}{(i.subs || []).length > 0 && <small>oppure {i.subs.map((s) => `${s.name} ${it(s.weight)} g`).join(', ')}</small>}{num(i.kcal) === null && <small>valori mancanti, non calcolato</small>}</td>
                <td className="n">{chiuso ? `${it(num(i.weight))} g` : <Num nome={`Grammi di ${i.name}`} u="g" value={i.weight} onChange={(x) => scrivi(x ?? 0)} />}</td>
                <td className="n k">{it(v.kcal)}</td><td className="n m">{it(v.p)}</td><td className="n m">{it(v.c)}</td><td className="n m">{it(v.f)}</td>
                <td className="az">{!chiuso && <><button className="rt-ic" aria-expanded={su} title="Equivalenti" aria-label={`Equivalenti di ${i.name}`} onClick={() => setSu(!su)}><Scambio size={16} /></button><button className="rt-ic" title="Togli" aria-label={`Togli ${i.name}`} onClick={togli}><Chiudi size={16} /></button></>}</td>
            </tr>
            {su && !chiuso && (
                <tr className="rt-equi"><td colSpan={7}>
                    {(i.subs || []).length > 0 && <ul>{i.subs.map((s) => <li key={s.id}><span>{s.name}, {it(s.weight)} g</span><button className="rt-t" onClick={() => scambia(s.id)}>Metti al posto</button><button className="rt-t" onClick={() => togliSub(s.id)}>Togli</button></li>)}</ul>}
                    <p>Stessa energia, {it(v.kcal)} kcal. Un tocco lo aggiunge come alternativa.</p>
                    <div className="rt-pastiglie">{suggestSubs(i, foodDB, 6).map((f) => <button key={f.name} onClick={() => sub(f)}>{f.name} <small>{it((v.kcal / (foodValues(f).kcal || 1)) * 100)} g</small></button>)}</div>
                    <Ricerca nome="Cerca un’alternativa" segnaposto="Cerca un altro alimento" cerca={(q) => cerca(q, foodDB, 6)} dettaglio={(f) => (foodValues(f).kcal > 0 ? `${it((v.kcal / foodValues(f).kcal) * 100)} g` : '')} onScegli={sub} />
                </td></tr>
            )}
        </>
    );
};

const Nutrienti = ({ x, p, db }) => {
    const r = useMemo(() => { try { return analyzePlan({ days: x.giorni, foodDB: archivioAlimenti(db), drvDB: archivioDrv(db), profile: { sex: sessoDi(p), age: etaAl(p) ?? 30, weight: num(x.calc?.weight) || 70 } }); } catch { return null; } }, [x.giorni, x.calc, db, p]);
    const l = (r?.nutrients || []).filter((n) => Number.isFinite(n.value) && n.value > 0);
    if (!l.length) return <p className="rt-fonte">Nessun valore: i nutrienti si leggono dagli alimenti dell’archivio.</p>;
    return (
        <>
            <table className="rt-formule"><thead><tr><th>Nutriente</th><th className="n">Nel piano</th><th className="n">Riferimento</th></tr></thead><tbody>{l.map((n) => <tr key={n.def.key || n.def.id || n.def.label}><td>{n.def.label}</td><td className="n"><b>{it(n.value, n.value < 10 ? 1 : 0)}</b> {n.def.unit}</td><td className="n">{Number.isFinite(n.target) && n.target ? `${it(n.target, n.target < 10 ? 1 : 0)} ${n.def.unit}${n.basis ? ` (${n.basis})` : ''}` : ''}</td></tr>)}</tbody></table>
            <p className="rt-fonte">Media dei giorni scritti. Riferimenti per sesso ed età dalla tabella dell’app (EFSA, LARN): valori di popolazione.</p>
        </>
    );
};

const Confronto = ({ a, b }) => {
    const c = confrontaDiete(a, b), D = (x, y, dec = 0, u = '') => (x === null || y === null ? '' : Math.round((y - x) * 10 ** dec) === 0 ? 'uguale' : `${segno(y - x, dec)} ${u}`);
    return (
        <div className="rt-confronto">
            <table><thead><tr><th /><th>{nomePiano(a)}<small>{giornoBreve(a.t)}</small></th><th>{nomePiano(b)}<small>{giornoBreve(b.t)}</small></th><th className="n">Differenza</th></tr></thead>
                <tbody>{c.righe.map((r) => <tr key={r.k}><td>{r.nome}</td><td>{r.a === null ? '' : `${it(r.a, r.dec)} ${r.u}`}</td><td>{r.b === null ? '' : `${it(r.b, r.dec)} ${r.u}`}</td><td className="n">{D(r.a, r.b, r.dec, r.u)}</td></tr>)}</tbody>
                {c.cibi.length > 0 && <tbody><tr className="cap"><th colSpan={4}>Alimenti diversi{c.uguali ? ` (altri ${c.uguali} uguali)` : ''}</th></tr>{c.cibi.map((x) => <tr key={x.pasto + x.nome}><td>{x.nome}<small>{x.pasto}</small></td><td>{x.a === null ? '' : `${it(x.a)} g`}</td><td>{x.b === null ? '' : `${it(x.b)} g`}</td><td className="n">{x.a === null ? 'aggiunto' : x.b === null ? 'tolto' : D(x.a, x.b, 0, 'g')}</td></tr>)}</tbody>}
            </table>
        </div>
    );
};

export const Alimentazione = ({ p, db, scelto, setScelto, modifica, nuovo, versione, apri, elimina }) => {
    const piani = useMemo(() => pianiDieta(p), [p]), foodDB = archivioAlimenti(db);
    const x = piani.find((y) => y.id === scelto) || piani[piani.length - 1] || null;
    const [gid, setGid] = useState(null), [equi, setEqui] = useState(null), [conf, setConf] = useState(null), [corr, setCorr] = useState(null), [chiedi, setChiedi] = useState(false);
    const caselle = useRef({});
    useEffect(() => { setConf(null); setEqui(null); setChiedi(false); }, [x?.id]);
    const est = memoria(p).esterni.filter((e) => e.ambito === 'dieta').map((e) => ({ id: e.id, t: ms(e.da), nome: e.regime || 'Alimentazione esterna', riga: [`dal ${giornoBreve(e.da)}`, kcalEsterno(e).kcal && `${it(kcalEsterno(e).kcal)} kcal`, 'dato esterno'].filter(Boolean).join(', ') }));
    const rail = <Versioni voci={piani.map((y) => ({ id: y.id, t: y.t, nome: nomePiano(y), riga: [giornoBreve(y.t), y.kcal && `${it(y.kcal)} kcal`, nomeStato(y.stato).toLowerCase()].filter(Boolean).join(', ') }))} scelto={x?.id} onScegli={setScelto} onNuovo={nuovo} testoNuovo="Nuovo piano" esterni={est} apriEsterno={(id) => apri('esterno', { id })} />;
    if (!x) return <div className="rt-lavoro">{rail}<div className="rt-foglio"><h1 className="rt-frase">Nessun piano costruito qui.</h1><p className="rt-fonte">{est.length ? 'C’è un dato inserito da te, da professionista esterno: aprilo per costruirci sopra un piano.' : 'Si parte da un giorno tipo con cinque pasti, tutti modificabili.'}</p><button className="rt-b pieno" onClick={nuovo}>Nuovo piano</button></div></div>;

    const d = x.visita.dettagli, chiuso = !x.bozza && corr !== x.id;
    const giorno = x.giorni.find((g) => g.id === gid) || x.giorni[0] || null;
    const det = (patch, testo, k) => modifica((q) => aggiornaDettagli(q, x.id, patch), testo, k && `${x.id}-${k}`);
    const giorni = (fn, testo, k) => det((dd) => ({ diet_plan_data: fn(dd.diet_plan_data || []) }), testo, k);
    const tot = giorno ? dayTotals(giorno) : null, ob = giorno ? kcalObiettivo(giorno, d) : x.kcal;
    const kg = num(d.diet_calc_data?.weight) || visiteMisurate(p).slice(-1).map(({ v }) => num(v.peso))[0] || null;
    const g = ob && x.macro ? grammiDi(ob, x.macro) : null;
    const somma = x.macro ? x.macro.c + x.macro.p + x.macro.f : 100;
    const macroPct = (k) => (v) => det((dd) => scriviObiettivi(dd, { macro: { ...x.macro, [k]: Math.round(v ?? 0) } }), 'Macro modificati', `m${k}`);
    const macroG = (k) => (v) => { if (v === null) return; const n = percentualiDa({ ...grammiDi(x.kcal, x.macro), [k]: v }); det((dd) => scriviObiettivi(dd, { kcal: n.kcal, macro: n.macro }), 'Macro modificati', `g${k}`); };
    const ricette = (db.diet_meal_library || []).filter((r) => (r.items || []).length);
    const conRicetta = (m) => (r) => giorni((l) => l.map((y) => (y.id !== giorno.id ? y : { ...y, meals: y.meals.map((z) => (z.id !== m.id ? z : { ...z, items: [...z.items, ...r.items.map((i) => ({ ...i, id: genId(), weight: num(i.weight) || 0 }))] })) })), `${r.title} aggiunto`);
    const inPasto = (m, fn, testo, k) => giorni((l) => l.map((y) => (y.id !== giorno.id ? y : { ...y, meals: y.meals.map((z) => (z.id !== m.id ? z : { ...z, items: fn(z.items) })) })), testo, k);
    const altri = piani.filter((y) => y.id !== x.id), vs = altri.find((y) => String(y.id) === conf);

    return (
        <div className="rt-lavoro">
            {rail}
            <div className="rt-foglio">
                <header className="rt-titolo">
                    <div>
                        <input className="rt-nomepiano" aria-label="Nome del piano" value={x.nome} placeholder={nomePiano(x)} readOnly={chiuso} onChange={(e) => det((dd) => ({ diet_meta: { ...(dd.diet_meta || {}), name: e.target.value } }), 'Nome modificato', 'nome')} />
                        <p>
                            <span>Dal</span> <input type="date" aria-label="In uso dal" value={x.iso || ''} readOnly={chiuso} onChange={(e) => e.target.value && det((dd) => ({ diet_meta: { ...(dd.diet_meta || {}), date: e.target.value, noDate: undefined } }), 'Data modificata', 'data')} />
                            <Sel nome="Stato del piano" className="lieve" value={x.stato} onChange={(v) => { modifica((q) => aggiornaVisita(q, x.id, (y) => ({ ...y, dietStatus: v })), `Piano: ${nomeStato(v).toLowerCase()}`); setCorr(null); }} voci={STATUSES.filter((s) => s.id !== 'todo' || x.stato === 'todo').map((s) => [s.id, s.label])} />
                        </p>
                    </div>
                    <div className="rt-azioni">
                        {chiuso && <button className="rt-b pieno" onClick={() => versione(x)}>Nuova versione</button>}
                        <Menu destra classe="rt-ic" titolo="Altre azioni sul piano" voci={[!chiuso && { nome: 'Nuova versione', fai: () => versione(x) }, chiuso && { nome: 'Correggi questo piano', sotto: 'senza creare una versione', fai: () => setCorr(x.id) }, !altri.length ? null : { nome: 'Confronta con un altro', fai: () => setConf(String(altri[altri.length - 1].id)) }, { nome: 'Elimina', grave: true, fai: () => setChiedi(true) }]}><Altro /></Menu>
                    </div>
                </header>
                {chiedi && <p className="rt-chiedi" role="alert">Eliminare «{nomePiano(x)}»? <button className="rt-b grave" onClick={() => elimina(x)}>Sì, elimina</button><button className="rt-b" onClick={() => setChiedi(false)}>No</button></p>}
                {chiuso && <p className="rt-fonte">Questo piano è {nomeStato(x.stato).toLowerCase()}: si legge. Per cambiarlo si parte da una nuova versione, così la precedente resta nello storico.</p>}
                {conf && vs && <section><div className="rt-riga-conf"><Sel nome="Confronta con" value={conf} onChange={setConf} voci={altri.map((y) => [String(y.id), `${nomePiano(y)}, ${giornoBreve(y.t)}`])} /><button className="rt-b" onClick={() => setConf(null)}>Chiudi il confronto</button></div><Confronto a={vs.t <= x.t ? vs : x} b={vs.t <= x.t ? x : vs} /></section>}

                <section className="rt-meta" aria-label="Obiettivo del piano">
                    <div className="e"><span>Energia</span>{chiuso ? <b>{it(x.kcal)} <small>kcal</small></b> : <Num largo nome="Energia del piano" u="kcal" value={x.kcal} onChange={(v) => det((dd) => scriviObiettivi(dd, { kcal: v || 0 }), 'Energia modificata', 'kcal')} />}</div>
                    {x.kcal > 0 && MACRO.map(([k, n]) => (
                        <div key={k}><span>{n}</span>{chiuso ? <b>{x.macro[k]}<small> %</small></b> : <Num nome={`${n} in percentuale`} u="%" value={x.macro[k]} onChange={macroPct(k)} />}
                            <span className="g">{chiuso ? `${it(grammiDi(x.kcal, x.macro)[k])} g` : <Num nome={`${n} in grammi`} u="g" value={Math.round(grammiDi(x.kcal, x.macro)[k])} onChange={macroG(k)} />}{kg ? <small>{it(grammiDi(x.kcal, x.macro)[k] / kg, 1)} g/kg</small> : null}</span>
                        </div>
                    ))}
                    {!chiuso && <button className="rt-b" onClick={() => apri('calcoli', { quale: x.kcal ? 'macro' : 'energia' })}><Calcola size={16} />Calcola</button>}
                </section>
                {somma !== 100 && <p className="rt-errore">I macro sommano {somma}%, non 100.</p>}

                <div className="rt-giorni" role="tablist" aria-label="Giornate">
                    {x.giorni.map((y) => <button key={y.id} role="tab" aria-selected={y.id === giorno?.id} onClick={() => setGid(y.id)}>{y.title || 'Giorno'}</button>)}
                    {!chiuso && <Menu etichetta={<><Piu size={15} />Giornata</>} classe="rt-t" voci={[{ nome: 'Giornata vuota', fai: () => { const n = giornoVuoto(d.diet_calc_data || {}, `Giorno ${x.giorni.length + 1}`); giorni((l) => [...l, { ...n, ...(x.kcal ? { targets: { kcal: x.kcal, ...x.macro } } : {}) }], 'Giornata aggiunta'); setGid(n.id); } }, giorno && { nome: `Copia di «${giorno.title}»`, fai: () => { const n = duplicateDay(giorno); giorni((l) => [...l, n], 'Giornata copiata'); setGid(n.id); } }]} />}
                </div>

                {giorno && (
                    <>
                        <div className="rt-testagiorno">
                            {!chiuso && <><input aria-label="Nome della giornata" value={giorno.title} onChange={(e) => giorni((l) => l.map((y) => (y.id === giorno.id ? { ...y, title: e.target.value } : y)), 'Nome modificato', `t${giorno.id}`)} />{x.giorni.length > 1 && <label>obiettivo di questa giornata <Num nome="Obiettivo della giornata" u="kcal" value={giorno.type ? giorno.targets?.kcal : null} placeholder={x.kcal ? it(x.kcal) : ''} onChange={(v) => det((dd) => ({ diet_plan_data: dd.diet_plan_data.map((y) => (y.id === giorno.id ? obiettivoGiorno(y, v, dd) : y)) }), 'Obiettivo modificato', `o${giorno.id}`)} /></label>}</>}
                            <p className="rt-totale"><b>{it(tot.kcal)}</b>{ob ? <> di {it(ob)} kcal, <span>{Math.round(tot.kcal - ob) === 0 ? 'pari' : segno(tot.kcal - ob, 0)}</span></> : ' kcal'}{MACRO.map(([k, n]) => <span key={k}>{n.toLowerCase()} {it(tot[k])}{g ? ` di ${it(g[k])}` : ''} g</span>)}</p>
                            {!chiuso && <Menu destra classe="rt-ic" titolo="Azioni sulla giornata" voci={[ob && tot.kcal > 0 && { nome: `Porta i grammi a ${it(ob)} kcal`, sotto: 'in proporzione, a passi di 5 g', fai: () => giorni((l) => l.map((y) => (y.id === giorno.id ? scala(y, ob) : y)), `Grammi portati a ${it(ob)} kcal`) }, { nome: 'Aggiungi un pasto', fai: () => giorni((l) => addMeal(l, giorno.id, 'Pasto'), 'Pasto aggiunto') }, x.giorni.length > 1 && { nome: 'Elimina la giornata', grave: true, fai: () => { giorni((l) => l.filter((y) => y.id !== giorno.id), 'Giornata eliminata'); setGid(null); } }]}><Altro /></Menu>}
                        </div>
                        <table className="rt-menu-giorno">
                            <thead><tr><th>Alimento</th><th className="n">Quantità</th><th className="n k">kcal</th><th className="n m">Prot.</th><th className="n m">Carb.</th><th className="n m">Grassi</th><th className="az" /></tr></thead>
                            {giorno.meals.filter((m) => !chiuso || m.items.length).map((m, mi) => { const t = dayTotals({ meals: [m] }); return (
                                <tbody key={m.id}>
                                    <tr className="pasto"><th scope="rowgroup">{chiuso ? m.title : <input aria-label="Nome del pasto" value={m.title} onChange={(e) => giorni((l) => renameMeal(l, giorno.id, m.id, e.target.value), 'Pasto rinominato', `n${m.id}`)} />}</th><td /><td className="n k">{t.kcal > 0 ? it(t.kcal) : ''}</td><td className="n m">{t.kcal > 0 ? it(t.p) : ''}</td><td className="n m">{t.kcal > 0 ? it(t.c) : ''}</td><td className="n m">{t.kcal > 0 ? it(t.f) : ''}</td>
                                        <td className="az">{!chiuso && <Menu destra classe="rt-ic" titolo={`Azioni su ${m.title}`} voci={[mi > 0 && { nome: 'Sposta su', fai: () => giorni((l) => moveMeal(l, giorno.id, m.id, -1), 'Pasto spostato') }, mi < giorno.meals.length - 1 && { nome: 'Sposta giù', fai: () => giorni((l) => moveMeal(l, giorno.id, m.id, 1), 'Pasto spostato') }, { nome: 'Elimina il pasto', grave: true, fai: () => giorni((l) => removeMeal(l, giorno.id, m.id), `${m.title} eliminato`) }]}><Altro size={16} /></Menu>}</td></tr>
                                    {m.items.map((i) => <Voce key={i.id} i={i} chiuso={chiuso} foodDB={foodDB} su={equi === i.id} setSu={(v) => setEqui(v ? i.id : null)} scrivi={(w) => inPasto(m, (l) => l.map((y) => (y.id === i.id ? { ...y, weight: w } : y)), 'Quantità modificata', `w${i.id}`)} togli={() => inPasto(m, (l) => l.filter((y) => y.id !== i.id), `${i.name} tolto`)} sub={(f) => giorni((l) => addSub(l, giorno.id, m.id, i.id, f), 'Alternativa aggiunta')} scambia={(s) => giorni((l) => swapSub(l, giorno.id, m.id, i.id, s), 'Alimento scambiato')} togliSub={(s) => giorni((l) => removeSub(l, giorno.id, m.id, i.id, s), 'Alternativa tolta')} />)}
                                    {!chiuso && <tr className="nuova"><td colSpan={7}><Aggiungi ref={(el) => { caselle.current[m.id] = el; }} foodDB={foodDB} ricette={ricette} onRicetta={conRicetta(m)} onAggiungi={(v) => inPasto(m, (l) => [...l, ...v], v.length === 1 ? `${v[0].name} aggiunto` : `${v.length} alimenti aggiunti`)} /></td></tr>}
                                </tbody>
                            ); })}
                        </table>
                    </>
                )}

                <div className="rt-coda">
                    {(!chiuso || x.integratori.length > 0) && <section><h2>Integratori</h2>
                        {x.integratori.map((s) => chiuso ? <p key={s.id}>{[s.name, s.dose, s.when].filter(Boolean).join(', ')}</p> : <div className="rt-integ" key={s.id}>{[['name', 'Nome'], ['dose', 'Dose'], ['when', 'Quando']].map(([k, n]) => <input key={k} aria-label={n} placeholder={n} value={s[k] || ''} onChange={(e) => det((dd) => ({ diet_supplements: (dd.diet_supplements || []).map((y) => (y.id === s.id ? { ...y, [k]: e.target.value } : y)) }), 'Integratore modificato', `i${s.id}`)} />)}<button className="rt-ic" aria-label={`Togli ${s.name || 'integratore'}`} onClick={() => det((dd) => ({ diet_supplements: dd.diet_supplements.filter((y) => y.id !== s.id) }), 'Integratore tolto')}><Chiudi size={15} /></button></div>)}
                        {!chiuso && <button className="rt-t" onClick={() => det((dd) => ({ diet_supplements: [...(dd.diet_supplements || []), { id: genId(), name: '', dose: '', when: '' }] }), 'Riga aggiunta')}><Piu size={14} />Integratore</button>}
                    </section>}
                    {(!chiuso || x.indicazioni.length > 0) && <section><h2>Indicazioni per il paziente</h2>
                        {chiuso ? <ul>{x.indicazioni.map((n, i) => <li key={i}>{n}</li>)}</ul> : <Area aria-label="Indicazioni, una per riga" placeholder="Una per riga: finiscono nella stampa così come sono scritte" righe={3} value={x.indicazioni.join('\n')} onChange={(t) => det({ diet_notes: t ? t.split('\n') : [] }, 'Indicazioni modificate', 'note')} onBlur={() => x.indicazioni.some((n) => !n.trim()) && det({ diet_notes: x.indicazioni.filter((n) => n.trim()) }, 'Indicazioni modificate', 'note')} />}
                    </section>}
                    <details className="rt-dett"><summary>Nutrienti del piano</summary><Nutrienti x={x} p={p} db={db} /></details>
                    {computeRmr(d.diet_calc_data || {}) > 0 && x.kcal > 0 && <p className="rt-fonte">Metabolismo a riposo nel piano: {it(computeRmr(d.diet_calc_data))} kcal, livello di attività {it(num(d.diet_calc_data.laf), 2)}, variazione {segno(num(d.diet_calc_data.kcalAdjustPct) || 0, 1)}%.</p>}
                </div>
            </div>
        </div>
    );
};
