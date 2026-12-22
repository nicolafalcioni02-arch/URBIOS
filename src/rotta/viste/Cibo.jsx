// Il piano alimentare come giornata di tratti: un pasto, un tratto. Si tocca un pasto e si scrive lì dentro.
// Stessi campi di sempre (visita.dettagli.diet_*): archivio, centro stampa e app paziente non cambiano.
import React, { useEffect, useMemo, useState } from 'react';
import { addMeal, addSub, computeRmr, duplicateDay, moveMeal, removeMeal, removeSub, renameMeal, suggestSubs, swapSub } from '../../components/patient/diet/guided/guidedLogic';
import { analyzePlan } from '../../components/patient/diet/analysis/drvEngine';
import { foodValues } from '../../ai/foodMatcher';
import { aggiornaDettagli, aggiornaVisita, archivioAlimenti, archivioDrv, dayTotals, genId, giornoVuoto, grammiDi, kcalObiettivo, nomePiano, obiettivoGiorno, percentualiDa, pianiDieta, scala, scriviObiettivi, STATUSES, valori, voceDa } from '../logic/dieta';
import { confrontaDiete } from '../logic/confronto';
import { memoria, kcalEsterno } from '../logic/memoria';
import { corpi } from '../logic/visita';
import { etaAl, giornoBreve, it, ms, num, segno, sessoDi } from '../logic/base';
import { abbinaAlimento, cerca } from '../lettori/abbina';
import { dividiAlimenti, leggiAlimento } from '../lettori/quantita';
import { Area, Menu, Num, Ricerca, Sel } from '../ui/parti';
import { Lato, macro, RigaT, Tratto } from '../ui/tratti';
import { Altro, Chiudi, Piu } from '../ui/icone';

export const nomeStato = (s) => STATUSES.find((x) => x.id === (s === 'created' ? 'active' : s))?.label || 'Attivo';
const MACRO = [['p', 'proteine'], ['c', 'carboidrati'], ['f', 'grassi']];
const breve = (n) => String(n).split(',')[0];

const Aggiungi = ({ foodDB, onAggiungi, ricette, onRicetta, primo }) => {
    const [avviso, setAvviso] = useState('');
    const ultima = (t) => { const x = dividiAlimenti(t); return /[,;+]\s*$/.test(t) ? '' : x[x.length - 1] || ''; };
    const cercaV = (t) => { const u = ultima(t); if (!u) return []; const a = leggiAlimento(u), q = String(a.nome).toLowerCase(), cibi = cerca(a.nome, foodDB, 6).map((f) => ({ name: f.name, g: a.grammi, food: f })); return dividiAlimenti(t).length > 1 || a.grammi ? cibi : [...cibi.slice(0, 5), ...ricette.filter((r) => q.length > 2 && r.title?.toLowerCase().includes(q)).slice(0, 2).map((r) => ({ name: r.title, ricetta: r }))]; };
    const scegli = (v, t) => {
        if (v?.ricetta) { onRicetta(v.ricetta); setAvviso(''); return undefined; }
        const pezzi = dividiAlimenti(t), out = [], no = [];
        pezzi.forEach((x, i) => { const a = leggiAlimento(x), ult = i === pezzi.length - 1 && v?.food, f = ult ? v.food : abbinaAlimento(a.nome, foodDB).scelta; if (f) out.push(voceDa(f, a.grammi ?? 100)); else no.push(x); });
        if (out.length) onAggiungi(out);
        setAvviso(no.length ? `Non trovato in archivio: ${no.join(', ')}` : '');
        return no.join(', ');
    };
    return <div className="rt-aggiungi"><Ricerca autoFocus={primo} nome="Aggiungi alimenti al pasto" segnaposto="riso 80, olio 10" cerca={cercaV} libero dettaglio={(v) => (v.ricetta ? 'ricetta' : `${v.g ? `${it(v.g)} g, ` : ''}${it(foodValues(v.food).kcal)} kcal/100 g`)} onScegli={scegli} />{avviso && <small role="status">{avviso}</small>}</div>;
};

const Voce = ({ i, chiuso, foodDB, max, su, setSu, scrivi, togli, sub, scambia, togliSub }) => {
    const v = valori(i);
    return (
        <>
            <RigaT className="voce" sinistra={chiuso ? i.name : <button className="rt-n" aria-expanded={su} title="Alternative e altro" onClick={() => setSu(!su)}>{i.name}</button>}
                destra={<>{chiuso ? <b>{it(num(i.weight))} g</b> : <Num nome={`Grammi di ${i.name}`} u="g" value={i.weight} onChange={(x) => scrivi(x ?? 0)} />}<small>{num(i.kcal) === null ? 'non calcolato' : `${it(v.kcal)} kcal`}</small></>}><Tratto parti={macro(v)} max={max} fino /></RigaT>
            {(i.subs || []).length > 0 && !su && <p className="rt-oppure">oppure {i.subs.map((s) => `${breve(s.name).toLowerCase()} ${it(s.weight)} g`).join(', ')}</p>}
            {su && !chiuso && (
                <div className="rt-dentro">
                    {(i.subs || []).map((s) => <p key={s.id}><span>oppure {s.name}, {it(s.weight)} g</span><button className="rt-p" onClick={() => scambia(s.id)}>Metti al posto</button><button className="rt-p" onClick={() => togliSub(s.id)}>Togli</button></p>)}
                    <p className="rt-g">Alternative con la stessa energia, {it(v.kcal)} kcal</p>
                    <div className="rt-parole">{suggestSubs(i, foodDB, 9).filter((f, n, l) => l.findIndex((y) => breve(y.name) === breve(f.name)) === n).slice(0, 4).map((f) => <button key={f.name} className="rt-p" onClick={() => sub(f)}>{breve(f.name)} <small>{it((v.kcal / (foodValues(f).kcal || 1)) * 100)} g</small></button>)}</div>
                    <div className="rt-parole"><Ricerca nome="Cerca un’alternativa" segnaposto="un altro alimento" cerca={(q) => cerca(q, foodDB, 6)} dettaglio={(f) => (foodValues(f).kcal > 0 ? `${it((v.kcal / foodValues(f).kcal) * 100)} g` : '')} onScegli={sub} /><button className="rt-p" onClick={togli}>Togli {breve(i.name).toLowerCase()}</button></div>
                </div>
            )}
        </>
    );
};

const Nutrienti = ({ x, p, db }) => {
    const r = useMemo(() => { try { return analyzePlan({ days: x.giorni, foodDB: archivioAlimenti(db), drvDB: archivioDrv(db), profile: { sex: sessoDi(p), age: etaAl(p) ?? 30, weight: num(x.calc?.weight) || 70 } }); } catch { return null; } }, [x.giorni, x.calc, db, p]);
    const l = (r?.nutrients || []).filter((n) => Number.isFinite(n.value) && n.value > 0);
    if (!l.length) return <p className="rt-g">Nessun valore: i nutrienti si leggono dagli alimenti dell’archivio.</p>;
    return (
        <>
            {l.map((n) => { const parz = n.status === 'partial' || n.status === 'nodata', u = !parz && Number.isFinite(n.target) && n.target ? n.target : 0; return <RigaT key={n.def.key || n.def.id || n.def.label} className="voce" sinistra={n.def.label} destra={<><b>{it(n.value, n.value < 10 ? 1 : 0)} {n.def.unit}</b>{parz && <small>valore noto per il {it((n.knownShare || 0) * 100)}% del peso</small>}{u > 0 && <small>riferimento {it(u, u < 10 ? 1 : 0)}{n.basis ? `, ${n.basis}` : ''}</small>}</>}>{!parz && <Tratto v={n.value} max={Math.max(n.value, u)} meta={u} fino />}</RigaT>; })}
            <p className="rt-g">Media dei giorni scritti. Le tacche sono riferimenti di popolazione per sesso ed età, dalla tabella dell’app (EFSA, LARN).</p>
        </>
    );
};

const Confronto = ({ a, b }) => {
    const c = confrontaDiete(a, b), r0 = (v, x) => (v === null ? 'nessuno' : `${it(v, x.dec)} ${x.u || ''}`);
    return (
        <div className="rt-confronto">
            <p className="rt-g">Da {nomePiano(a)} ({giornoBreve(a.t)}) a {nomePiano(b)} ({giornoBreve(b.t)})</p>
            {c.righe.map((r) => <RigaT key={r.k} className="voce" sinistra={r.nome} destra={<><b>{r0(r.b, r)}</b>{r.a !== null && r.b !== null && Math.abs(r.b - r.a) >= 0.5 && <em>{segno(r.b - r.a, r.dec)}</em>}</>}><Tratto v={r.b || 0} rif={r.a || 0} max={Math.max(r.a || 0, r.b || 0)} /></RigaT>)}
            {c.cibi.map((x) => <RigaT key={x.pasto + x.nome} className="voce" sinistra={<>{x.nome}<small>{x.pasto}</small></>} destra={x.b === null ? <em>tolto</em> : <><b>{it(x.b)} g</b><em>{x.a === null ? 'aggiunto' : segno(x.b - x.a, 0)}</em></>}><Tratto v={x.b || 0} rif={x.a || 0} max={Math.max(x.a || 0, x.b || 0, 200)} fino /></RigaT>)}
            {c.uguali > 0 && <p className="rt-g">Altri {c.uguali} alimenti uguali.</p>}
        </div>
    );
};

export const Cibo = ({ p, db, scelto, setScelto, modifica, nuovo, versione, apri, elimina }) => {
    const piani = useMemo(() => pianiDieta(p), [p]), foodDB = archivioAlimenti(db);
    const x = piani.find((y) => y.id === scelto) || piani[piani.length - 1] || null;
    const [gid, setGid] = useState(null), [pasto, setPasto] = useState(null), [equi, setEqui] = useState(null), [sotto, setSotto] = useState(null), [conf, setConf] = useState(null), [corr, setCorr] = useState(null), [chiedi, setChiedi] = useState(false), [dati, setDati] = useState(false);
    useEffect(() => { setConf(null); setEqui(null); setChiedi(false); setSotto(null); setPasto(null); }, [x?.id]);
    const est = memoria(p).esterni.filter((e) => e.ambito === 'dieta');
    const quando = [...piani.map((y) => ({ id: y.id, t: y.t, nome: giornoBreve(y.t), sotto: y.nome || nomeStato(y.stato).toLowerCase(), v: y.kcal })), ...est.map((e) => ({ id: `e${e.id}`, est: e.id, t: ms(e.da), nome: giornoBreve(e.da), sotto: e.regime || 'dato esterno', v: kcalEsterno(e).kcal, tipo: 'tratt' }))].sort((a, b) => a.t - b.t);
    const sx = <Lato nome="Versioni" voci={quando} scelto={x?.id} onScegli={(id, y) => (y.est ? apri('esterno', { id: y.est }) : setScelto(id))}><button className="rt-p" onClick={nuovo}>Nuovo piano</button></Lato>;
    if (!x) return <div className="rt-tre"><div className="sx">{sx}</div><div className="centro"><p className="rt-invito">Nessun piano costruito qui.</p><p className="rt-centra"><button className="rt-b" onClick={nuovo}>Inizia da una giornata</button></p></div><div className="dx" /></div>;

    const d = x.visita.dettagli, chiuso = !x.bozza && corr !== x.id, giorno = x.giorni.find((g) => g.id === gid) || x.giorni[0] || null;
    const det = (patch, testo, k) => modifica((q) => aggiornaDettagli(q, x.id, patch), testo, k && `${x.id}-${k}`);
    const giorni = (fn, testo, k) => det((dd) => ({ diet_plan_data: fn(dd.diet_plan_data || []) }), testo, k);
    const inGiorno = (fn, testo, k) => giorni((l) => l.map((y) => (y.id === giorno.id ? fn(y) : y)), testo, k);
    const inPasto = (m, fn, testo, k) => inGiorno((y) => ({ ...y, meals: y.meals.map((z) => (z.id === m.id ? { ...z, items: fn(z.items) } : z)) }), testo, k);
    const tot = giorno ? dayTotals(giorno) : { kcal: 0, c: 0, p: 0, f: 0 }, ob = giorno ? kcalObiettivo(giorno, d) : x.kcal, g = ob && x.macro ? grammiDi(ob, x.macro) : null;
    const kg = num(d.diet_calc_data?.weight) || corpi(p).slice(-1)[0]?.peso || null, somma = x.macro ? x.macro.c + x.macro.p + x.macro.f : 100;
    const macroG = (k) => (v) => { if (v === null) return; const n = percentualiDa({ ...grammiDi(x.kcal, x.macro), [k]: v }); det((dd) => scriviObiettivi(dd, { kcal: n.kcal, macro: n.macro }), 'Macro modificati', `g${k}`); };
    const ricette = (db.diet_meal_library || []).filter((r) => (r.items || []).length), altri = piani.filter((y) => y.id !== x.id), vs = altri.find((y) => String(y.id) === conf);
    const pasti = giorno ? giorno.meals.filter((m) => !chiuso || m.items.length).map((m) => ({ m, t: dayTotals({ meals: [m] }) })) : [], max = Math.max(...pasti.map(({ t }) => t.kcal), 1), fatto = Math.max(ob || 0, tot.kcal, 1);
    const apriPasto = (id) => { setPasto(pasto === id ? null : id); setEqui(null); };

    return (
        <div className="rt-tre">
            <div className="sx">{sx}</div>
            <div className="centro">
                <header className="rt-capo">
                    <input className="rt-nome" aria-label="Nome del piano" value={x.nome} placeholder="Piano alimentare" readOnly={chiuso} onChange={(e) => det((dd) => ({ diet_meta: { ...(dd.diet_meta || {}), name: e.target.value } }), 'Nome modificato', 'nome')} />
                    <div className="rt-grande">{chiuso ? it(x.kcal ?? tot.kcal) : <Num largo nome="Energia del piano" value={x.kcal} placeholder={tot.kcal ? it(tot.kcal) : '0'} onChange={(v) => det((dd) => scriviObiettivi(dd, { kcal: v || 0 }), 'Energia modificata', 'kcal')} />}<small>kcal</small></div>
                    <Tratto parti={tot.kcal ? macro(tot) : null} v={0} meta={ob} max={fatto} />
                    {x.kcal > 0 && <div className="rt-macro">{MACRO.map(([k, n]) => { const gr = grammiDi(x.kcal, x.macro)[k]; return <div key={k} className={k}><span>{n}</span>{chiuso ? <b>{it(gr)} g</b> : <Num nome={`${n} in grammi`} u="g" value={Math.round(gr)} onChange={macroG(k)} />}<small>{!chiuso && tot.kcal > 0 ? `scritti ${it(tot[k])}` : `${x.macro[k]}%${kg ? `, ${it(gr / kg, 1)} g/kg` : ''}`}</small></div>; })}</div>}
                    {somma !== 100 && <p className="rt-errore">I macro sommano {somma}%, non 100.</p>}
                    {giorno && tot.kcal > 0 && ob > 0 && <p className="rt-g">{x.giorni.length > 1 ? `${giorno.title}: ` : ''}scritte {it(tot.kcal)} kcal{Math.round(tot.kcal - ob) ? <em> {segno(tot.kcal - ob, 0)}</em> : ''}</p>}
                </header>

                {chiedi && <p className="rt-chiedi" role="alert">Eliminare «{nomePiano(x)}»? <button className="rt-p" onClick={() => elimina(x)}>Sì, elimina</button><button className="rt-p" onClick={() => setChiedi(false)}>No</button></p>}
                {vs ? <Confronto a={vs.t <= x.t ? vs : x} b={vs.t <= x.t ? x : vs} />
                    : sotto === 'nutrienti' ? <Nutrienti x={x} p={p} db={db} />
                        : sotto === 'testi' ? (
                            <div className="rt-testi">
                                <h2>Indicazioni per il paziente</h2>
                                {chiuso ? <ul>{x.indicazioni.map((n, i) => <li key={i}>{n}</li>)}</ul> : <Area aria-label="Indicazioni, una per riga" placeholder="Una per riga: finiscono nella stampa così come sono scritte" righe={3} value={x.indicazioni.join('\n')} onChange={(t) => det({ diet_notes: t ? t.split('\n') : [] }, 'Indicazioni modificate', 'note')} onBlur={() => x.indicazioni.some((n) => !n.trim()) && det({ diet_notes: x.indicazioni.filter((n) => n.trim()) }, 'Indicazioni modificate', 'note')} />}
                                <h2>Integratori</h2>
                                {x.integratori.map((s) => chiuso ? <p key={s.id}>{[s.name, s.dose, s.when].filter(Boolean).join(', ')}</p> : <div className="rt-integ" key={s.id}>{[['name', 'Nome'], ['dose', 'Dose'], ['when', 'Quando']].map(([k, n]) => <input key={k} aria-label={n} placeholder={n} value={s[k] || ''} onChange={(e) => det((dd) => ({ diet_supplements: (dd.diet_supplements || []).map((y) => (y.id === s.id ? { ...y, [k]: e.target.value } : y)) }), 'Integratore modificato', `i${s.id}`)} />)}<button className="rt-ic" aria-label={`Togli ${s.name || 'integratore'}`} onClick={() => det((dd) => ({ diet_supplements: dd.diet_supplements.filter((y) => y.id !== s.id) }), 'Integratore tolto')}><Chiudi size={16} /></button></div>)}
                                {!chiuso && <button className="rt-p" onClick={() => det((dd) => ({ diet_supplements: [...(dd.diet_supplements || []), { id: genId(), name: '', dose: '', when: '' }] }), 'Riga aggiunta')}>Aggiungi un integratore</button>}
                                {computeRmr(d.diet_calc_data || {}) > 0 && x.kcal > 0 && <p className="rt-g">Nel piano: metabolismo a riposo {it(computeRmr(d.diet_calc_data))} kcal, livello di attività {it(num(d.diet_calc_data.laf), 2)}, variazione {segno(num(d.diet_calc_data.kcalAdjustPct) || 0, 1)}%.</p>}
                            </div>
                        ) : (
                            <div className="rt-pasti">
                                {pasti.map(({ m, t }, mi) => { const su = pasto === m.id; return (
                                    <section key={m.id} className={su ? 'su' : ''}>
                                        {su && !chiuso ? <RigaT className="testa" sinistra={<input aria-label="Nome del pasto" value={m.title} onChange={(e) => giorni((l) => renameMeal(l, giorno.id, m.id, e.target.value), 'Pasto rinominato', `n${m.id}`)} />} destra={<><b>{t.kcal > 0 ? `${it(t.kcal)} kcal` : ''}</b><Menu destra classe="rt-ic" titolo={`Azioni su ${m.title}`} voci={[mi > 0 && { nome: 'Sposta su', fai: () => giorni((l) => moveMeal(l, giorno.id, m.id, -1), 'Pasto spostato') }, mi < pasti.length - 1 && { nome: 'Sposta giù', fai: () => giorni((l) => moveMeal(l, giorno.id, m.id, 1), 'Pasto spostato') }, { nome: 'Elimina il pasto', grave: true, fai: () => giorni((l) => removeMeal(l, giorno.id, m.id), `${m.title} eliminato`) }]}><Altro /></Menu><button className="rt-p" onClick={() => apriPasto(m.id)}>Chiudi</button></>}><Tratto parti={macro(t)} max={max} /></RigaT>
                                            : <RigaT className="testa" onClick={() => apriPasto(m.id)} aperta={su} sinistra={m.title} destra={<><b>{t.kcal > 0 ? `${it(t.kcal)} kcal` : ''}</b>{!su && <small>{m.items.length ? m.items.map((i) => `${breve(i.name).toLowerCase()} ${it(num(i.weight))}`).join(', ') : 'scrivi cosa c’è'}</small>}</>}><Tratto parti={macro(t)} max={max} /></RigaT>}
                                        {su && m.items.map((i) => <Voce key={i.id} i={i} chiuso={chiuso} foodDB={foodDB} max={max} su={equi === i.id} setSu={(v) => setEqui(v ? i.id : null)} scrivi={(w) => inPasto(m, (l) => l.map((y) => (y.id === i.id ? { ...y, weight: w } : y)), 'Quantità modificata', `w${i.id}`)} togli={() => inPasto(m, (l) => l.filter((y) => y.id !== i.id), `${i.name} tolto`)} sub={(f) => giorni((l) => addSub(l, giorno.id, m.id, i.id, f), 'Alternativa aggiunta')} scambia={(s) => giorni((l) => swapSub(l, giorno.id, m.id, i.id, s), 'Alimento scambiato')} togliSub={(s) => giorni((l) => removeSub(l, giorno.id, m.id, i.id, s), 'Alternativa tolta')} />)}
                                        {su && !chiuso && <Aggiungi primo foodDB={foodDB} ricette={ricette} onRicetta={(r) => inPasto(m, (l) => [...l, ...r.items.map((i) => ({ ...i, id: genId(), weight: num(i.weight) || 0 }))], `${r.title} aggiunto`)} onAggiungi={(v) => inPasto(m, (l) => [...l, ...v], v.length === 1 ? `${v[0].name} aggiunto` : `${v.length} alimenti aggiunti`)} />}
                                    </section>
                                ); })}
                                {!chiuso && giorno && <p className="rt-centra"><button className="rt-ic" aria-label="Aggiungi un pasto" title="Aggiungi un pasto" onClick={() => giorni((l) => addMeal(l, giorno.id, 'Pasto'), 'Pasto aggiunto')}><Piu /></button></p>}
                                {chiuso && !pasti.length && <p className="rt-invito">Solo l’obiettivo di energia, nessun menù scritto.</p>}
                            </div>
                        )}
            </div>
            <div className="dx">
                <Lato destra nome="Giornate" voci={x.giorni.length > 1 ? x.giorni.map((y) => ({ id: y.id, nome: y.title || 'Giorno', sotto: `${it(dayTotals(y).kcal)} kcal`, v: dayTotals(y).kcal })) : []} scelto={giorno?.id} onScegli={(id) => { setGid(id); setPasto(null); }}>
                    {vs || sotto ? <button className="rt-p" onClick={() => { setConf(null); setSotto(null); }}>Torna ai pasti</button> : chiuso ? <button className="rt-b" onClick={() => versione(x)}>Nuova versione</button> : <button className="rt-p" onClick={() => apri('calcoli', { quale: x.kcal ? 'macro' : 'energia' })}>Calcola l’energia</button>}
                    {!vs && !sotto && !chiuso && <button className="rt-voce-dati" aria-expanded={dati} title="Stato, data e obiettivo della giornata" onClick={() => setDati(!dati)}>{nomeStato(x.stato)}, dal {giornoBreve(x.t, false)}</button>}
                    {!vs && !sotto && !chiuso && dati && <><Sel nome="Stato del piano" value={x.stato} onChange={(v) => { modifica((q) => aggiornaVisita(q, x.id, (y) => ({ ...y, dietStatus: v })), `Piano: ${nomeStato(v).toLowerCase()}`); setCorr(null); }} voci={STATUSES.filter((s) => s.id !== 'todo' || x.stato === 'todo').map((s) => [s.id, s.label])} /><input type="date" aria-label="In uso dal" title="In uso dal" value={x.iso || ''} onChange={(e) => e.target.value && det((dd) => ({ diet_meta: { ...(dd.diet_meta || {}), date: e.target.value, noDate: undefined } }), 'Data modificata', 'data')} /></>}
                    {!vs && !sotto && !chiuso && dati && x.giorni.length > 1 && giorno && <label className="rt-inriga"><span>solo questa giornata</span><Num nome="Obiettivo della giornata" u="kcal" value={giorno.type ? giorno.targets?.kcal : null} placeholder={x.kcal ? it(x.kcal) : ''} onChange={(v) => det((dd) => ({ diet_plan_data: dd.diet_plan_data.map((y) => (y.id === giorno.id ? obiettivoGiorno(y, v, dd) : y)) }), 'Obiettivo modificato', `o${giorno.id}`)} /></label>}
                    <Menu classe="rt-ic" titolo="Altro sul piano" voci={[
                        { nome: 'Indicazioni e integratori', fai: () => { setConf(null); setSotto('testi'); } }, { nome: 'Nutrienti', fai: () => { setConf(null); setSotto('nutrienti'); } }, altri.length > 0 && { nome: 'Confronta con un altro', fai: () => setConf(String((altri.filter((y) => y.t <= x.t).pop() || altri[0]).id)) },
                        !chiuso && { nome: 'Aggiungi una giornata', fai: () => { const n = giornoVuoto(d.diet_calc_data || {}, `Giorno ${x.giorni.length + 1}`); giorni((l) => [...l, { ...n, ...(x.kcal ? { targets: { kcal: x.kcal, ...x.macro } } : {}) }], 'Giornata aggiunta'); setGid(n.id); } },
                        !chiuso && giorno && { nome: `Copia «${giorno.title}»`, fai: () => { const n = duplicateDay(giorno); giorni((l) => [...l, n], 'Giornata copiata'); setGid(n.id); } },
                        !chiuso && giorno && { nome: 'Cambia nome alla giornata', fai: () => setSotto('giorno') },
                        !chiuso && ob && tot.kcal > 0 && { nome: `Porta i grammi a ${it(ob)} kcal`, sotto: 'in proporzione, a passi di 5 g', fai: () => inGiorno((y) => scala(y, ob), `Grammi portati a ${it(ob)} kcal`) },
                        !chiuso && x.giorni.length > 1 && { nome: 'Elimina la giornata', grave: true, fai: () => { giorni((l) => l.filter((y) => y.id !== giorno.id), 'Giornata eliminata'); setGid(null); } },
                        !chiuso && { nome: 'Nuova versione', fai: () => versione(x) }, chiuso && { nome: 'Correggi questo piano', sotto: 'senza creare una versione', fai: () => setCorr(x.id) }, { nome: 'Elimina il piano', grave: true, fai: () => setChiedi(true) },
                    ]}><Altro /></Menu>
                    {vs && altri.length > 1 && <Sel nome="Confronta con" value={conf} onChange={setConf} voci={altri.map((y) => [String(y.id), `${giornoBreve(y.t)}, ${nomePiano(y)}`])} />}
                    {sotto === 'giorno' && giorno && <input autoFocus className="rt-nome" aria-label="Nome della giornata" value={giorno.title} onChange={(e) => inGiorno((y) => ({ ...y, title: e.target.value }), 'Nome modificato', `t${giorno.id}`)} />}
                </Lato>
            </div>
        </div>
    );
};
