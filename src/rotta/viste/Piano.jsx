// Il piano alimentare: a sinistra i pasti, ogni grammo si cambia dove si legge; nel verde energia, macro e ciò che si può fare.
// Stessi campi di sempre (visita.dettagli.diet_*): archivio, centro stampa e app paziente non cambiano.
import React, { useEffect, useMemo, useState } from 'react';
import { addMeal, addSub, computeRmr, duplicateDay, moveMeal, removeMeal, removeSub, renameMeal, suggestSubs, swapSub } from '../../components/patient/diet/guided/guidedLogic';
import { analyzePlan } from '../../components/patient/diet/analysis/drvEngine';
import { foodValues } from '../../ai/foodMatcher';
import { aggiornaDettagli, aggiornaVisita, archivioAlimenti, archivioDrv, conGrammi, dayTotals, genId, giornoVuoto, grammiDi, kcalObiettivo, nomePiano, obiettivoGiorno, percentualiDa, pianiDieta, scala, scriviObiettivi, STATUSES, valori, voceDa } from '../logic/dieta';
import { confrontaDiete } from '../logic/confronto';
import { Cartella } from './Percorso';
import { corpi } from '../logic/visita';
import { etaAl, giornoBreve, it, num, segno, sessoDi } from '../logic/base';
import { abbinaAlimento, cerca } from '../lettori/abbina';
import { dividiAlimenti, leggiAlimento } from '../lettori/quantita';
import { Area, Menu, Num, Ricerca, Sel } from '../ui/parti';
import { Barretta, macro } from '../ui/linea';
import { Tappe } from '../ui/Tappe';
import { Altro, Avanti, Chiudi, Indietro } from '../ui/icone';

export const nomeStato = (s) => STATUSES.find((x) => x.id === (s === 'created' ? 'active' : s))?.label || 'Attivo';
const MACRO = [['p', 'Proteine'], ['c', 'Carboidrati'], ['f', 'Grassi']];
const breve = (n) => String(n).split(',')[0];

const Aggiungi = ({ foodDB, onAggiungi, ricette, onRicetta, pasto }) => {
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
    return <><Ricerca nome={`Aggiungi alimenti a ${pasto}`} segnaposto="aggiungi: riso 80, olio 10" cerca={cercaV} libero dettaglio={(v) => (v.ricetta ? 'ricetta' : `${v.g ? `${it(v.g)} g, ` : ''}${it(foodValues(v.food).kcal)} kcal/100 g`)} onScegli={scegli} />{avviso && <small role="status">{avviso}</small>}</>;
};

const Voce = ({ i, chiuso, foodDB, su, setSu, scrivi, togli, sub, scambia, togliSub }) => {
    const v = valori(i), no = num(i.kcal) === null;
    return (
        <>
            <tr className={su ? 'su' : ''}>
                <th scope="row">{chiuso ? i.name : <button className="rt-n" aria-expanded={su} title="Alternative e altro" onClick={() => setSu(!su)}>{i.name}</button>}{(i.subs || []).length > 0 && !su && <small>oppure {i.subs.map((s) => `${breve(s.name).toLowerCase()} ${it(s.weight)} g`).join(', ')}</small>}</th>
                <td className="g">{chiuso ? `${it(num(i.weight))} g` : <Num nome={`Grammi di ${i.name}`} u="g" value={i.weight} onChange={(x) => scrivi(x ?? 0)} />}</td>
                {no ? <td colSpan={4} className="mn">non calcolato</td> : <><td>{it(v.kcal)}</td><td className="mn">{it(v.p, 1)}</td><td className="mn">{it(v.c, 1)}</td><td className="mn">{it(v.f, 1)}</td></>}
            </tr>
            {su && !chiuso && (
                <tr className="dentro"><td colSpan={6}>
                    {(i.subs || []).map((s) => <p key={s.id}><span>oppure {s.name}, {it(s.weight)} g</span><button className="rt-p" onClick={() => scambia(s.id)}>Metti al posto</button><button className="rt-p" onClick={() => togliSub(s.id)}>Togli</button></p>)}
                    <p className="rt-g">Alternative con la stessa energia, {it(v.kcal)} kcal</p>
                    <div className="rt-parole">{suggestSubs(i, foodDB, 9).filter((f, n, l) => l.findIndex((y) => breve(y.name) === breve(f.name)) === n).slice(0, 4).map((f) => <button key={f.name} className="rt-p" onClick={() => sub(f)}>{breve(f.name)} <small>{it((v.kcal / (foodValues(f).kcal || 1)) * 100)} g</small></button>)}<Ricerca nome="Cerca un’alternativa" segnaposto="un altro alimento" cerca={(q) => cerca(q, foodDB, 6)} dettaglio={(f) => (foodValues(f).kcal > 0 ? `${it((v.kcal / foodValues(f).kcal) * 100)} g` : '')} onScegli={sub} /><button className="rt-p" onClick={togli}>Togli {breve(i.name).toLowerCase()}</button></div>
                </td></tr>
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
            <table className="rt-tab largo"><thead><tr><th>Nutriente</th><th>nel piano</th><th>riferimento</th><th /></tr></thead><tbody>{l.map((n) => { const parz = n.status === 'partial' || n.status === 'nodata', t = !parz && Number.isFinite(n.target) && n.target ? n.target : 0; return <tr key={n.def.key || n.def.id || n.def.label}><th scope="row">{n.def.label}</th><td>{it(n.value, n.value < 10 ? 1 : 0)} {n.def.unit}</td><td>{t > 0 ? <>{it(t, t < 10 ? 1 : 0)} {n.def.unit}{n.basis ? <small> {n.basis}</small> : null}</> : parz ? <small>valore noto per il {it((n.knownShare || 0) * 100)}% del peso</small> : ''}</td><td>{!parz && <Barretta v={n.value} max={Math.max(n.value, t) * 1.05} rif={t} />}</td></tr>; })}</tbody></table>
            <p className="rt-g">Media dei giorni scritti. Le tacche sono riferimenti di popolazione per sesso ed età, dalla tabella dell’app (EFSA, LARN).</p>
        </>
    );
};

const Accanto = ({ a, b }) => {
    const c = confrontaDiete(a, b), r0 = (v, x) => (v === null ? '–' : `${it(v, x.dec)} ${x.u || ''}`);
    return (
        <table className="rt-tab largo"><thead><tr><th /><th>{nomePiano(a)}<small>{giornoBreve(a.t)}</small></th><th>{nomePiano(b)}<small>{giornoBreve(b.t)}</small></th><th>differenza</th></tr></thead>
            <tbody>{c.righe.map((r) => <tr key={r.k}><th scope="row">{r.nome}</th><td>{r0(r.a, r)}</td><td><b>{r0(r.b, r)}</b></td><td>{r.a !== null && r.b !== null && Math.abs(r.b - r.a) >= 0.5 ? segno(r.b - r.a, r.dec) : ''}</td></tr>)}</tbody>
            <tbody>{c.cibi.map((x) => <tr key={x.pasto + x.nome}><th scope="row">{x.nome}<small>{x.pasto}</small></th><td>{x.a === null ? '–' : `${it(x.a)} g`}</td><td>{x.b === null ? '–' : <b>{it(x.b)} g</b>}</td><td>{x.a === null ? 'aggiunto' : x.b === null ? 'tolto' : segno(x.b - x.a, 0)}</td></tr>)}{c.uguali > 0 && <tr><th scope="row" colSpan={4} className="mn">Altri {c.uguali} alimenti uguali</th></tr>}</tbody>
        </table>
    );
};

export const Piano = ({ p, db, scelto, scegli, accanto, modifica, nuovo, versione, apri, elimina, cartella }) => {
    const piani = useMemo(() => pianiDieta(p), [p]), foodDB = archivioAlimenti(db);
    const x = piani.find((y) => y.id === scelto) || piani[piani.length - 1] || null;
    const [gid, setGid] = useState(null), [su, setSu] = useState(null), [sotto, setSotto] = useState(null), [conf, setConf] = useState(accanto || null), [corr, setCorr] = useState(null), [chiedi, setChiedi] = useState(false), [macroSu, setMacroSu] = useState(false);
    useEffect(() => { setConf(accanto || null); setSu(null); setChiedi(false); setSotto(null); }, [x?.id, accanto]);
    if (!x) return <div className="sx rt-vuoto"><h2>Qui non c’è ancora un piano</h2><button className="rt-b" onClick={nuovo}>Inizia da una giornata</button></div>;

    const d = x.visita.dettagli, chiuso = !x.bozza && corr !== x.id, giorno = x.giorni.find((g) => g.id === gid) || x.giorni[0] || null;
    const det = (patch, testo, k) => modifica((q) => aggiornaDettagli(q, x.id, patch), testo, k && `${x.id}-${k}`);
    const giorni = (fn, testo, k) => det((dd) => ({ diet_plan_data: fn(dd.diet_plan_data || []) }), testo, k);
    const inGiorno = (fn, testo, k) => giorni((l) => l.map((y) => (y.id === giorno.id ? fn(y) : y)), testo, k);
    const inPasto = (m, fn, testo, k) => inGiorno((y) => ({ ...y, meals: y.meals.map((z) => (z.id === m.id ? { ...z, items: fn(z.items) } : z)) }), testo, k);
    const tot = giorno ? dayTotals(giorno) : { kcal: 0, c: 0, p: 0, f: 0 }, ob = giorno ? kcalObiettivo(giorno, d) : x.kcal, g = ob && x.macro ? grammiDi(ob, x.macro) : null;
    const kg = num(d.diet_calc_data?.weight) || corpi(p).slice(-1)[0]?.peso || null, somma = x.macro ? x.macro.c + x.macro.p + x.macro.f : 100;
    const macroG = (k) => (v) => { if (v === null) return; const n = percentualiDa({ ...grammiDi(x.kcal, x.macro), [k]: v }); det((dd) => scriviObiettivi(dd, { kcal: n.kcal, macro: n.macro }), 'Macro modificati', `g${k}`); };
    const ricette = (db.diet_meal_library || []).filter((r) => (r.items || []).length), altri = piani.filter((y) => y.id !== x.id), vs = altri.find((y) => String(y.id) === conf), max = Math.max(tot.kcal, ob || 0, 1);
    const pasti = giorno ? giorno.meals.filter((m) => !chiuso || m.items.length) : [];

    const stampa = () => apri('stampa'), usa = () => modifica((q) => aggiornaVisita(q, x.id, (y) => ({ ...y, dietStatus: 'active' })), `«${nomePiano(x)}» è in uso`);
    return (
        <>
            <Tappe nome="Versioni del piano" voci={piani.map((y) => ({ id: y.id, t: y.t, bozza: y.bozza, nota: y.bozza ? 'bozza' : y.kcal ? `${it(y.kcal)} kcal` : nomePiano(y) }))} scelta={x.id} scegli={scegli} nuovo={{ nome: 'Nuovo', sotto: 'copia di questo', fai: () => versione(x) }} />
            <div className={`sx rt-piano ${macroSu ? 'con-macro' : ''}`}>
                <header className="rt-testa">
                    <input className="rt-nome" aria-label="Nome del piano" value={x.nome} placeholder={x.bozza ? 'Dai un nome al piano' : 'Piano alimentare'} readOnly={chiuso} onChange={(e) => det((dd) => ({ diet_meta: { ...(dd.diet_meta || {}), name: e.target.value } }), 'Nome modificato', 'nome')} />
                    <p className="rt-g">{vs ? `accanto a «${nomePiano(vs)}»` : sotto === 'nutrienti' ? 'nutrienti' : sotto === 'testi' ? 'indicazioni e integratori' : x.bozza ? 'Bozza: non è ancora in uso.' : `${nomeStato(x.stato)}, dal ${giornoBreve(x.t)}`}</p>
                </header>
                {vs || sotto ? <button className="rt-p rt-ritorno" onClick={() => { setConf(null); setSotto(null); }}><Indietro size={16} />Torna ai pasti</button> : null}
                {chiedi && <p className="rt-chiedi" role="alert">Eliminare «{nomePiano(x)}»? <button className="rt-b" onClick={() => elimina(x)}>Elimina</button><button className="rt-p" onClick={() => setChiedi(false)}>No, tienilo</button></p>}
                    {vs ? <>{altri.length > 1 && <p className="rt-inriga">Accanto a <Sel nome="Confronta con" value={conf} onChange={setConf} voci={altri.map((y) => [String(y.id), `${giornoBreve(y.t)}, ${nomePiano(y)}`])} /></p>}<Accanto a={vs.t <= x.t ? vs : x} b={vs.t <= x.t ? x : vs} /></>
                        : sotto === 'nutrienti' ? <Nutrienti x={x} p={p} db={db} />
                            : sotto === 'testi' ? (
                                <div className="rt-testi">
                                    <h2>Indicazioni per il paziente</h2>
                                    {chiuso ? <ul>{x.indicazioni.map((n, i) => <li key={i}>{n}</li>)}</ul> : <Area aria-label="Indicazioni, una per riga" placeholder="Una per riga: finiscono nella stampa così come sono scritte" righe={3} value={x.indicazioni.join('\n')} onChange={(t) => det({ diet_notes: t ? t.split('\n') : [] }, 'Indicazioni modificate', 'note')} onBlur={() => x.indicazioni.some((n) => !n.trim()) && det({ diet_notes: x.indicazioni.filter((n) => n.trim()) }, 'Indicazioni modificate', 'note')} />}
                                    <h2>Integratori</h2>
                                    {x.integratori.map((s) => chiuso ? <p key={s.id}>{[s.name, s.dose, s.when].filter(Boolean).join(', ')}</p> : <div className="rt-integ" key={s.id}>{[['name', 'Nome'], ['dose', 'Dose'], ['when', 'Quando']].map(([k, n]) => <input key={k} aria-label={n} placeholder={n} value={s[k] || ''} onChange={(e) => det((dd) => ({ diet_supplements: (dd.diet_supplements || []).map((y) => (y.id === s.id ? { ...y, [k]: e.target.value } : y)) }), 'Integratore modificato', `i${s.id}`)} />)}<button className="rt-ic" aria-label={`Togli ${s.name || 'integratore'}`} onClick={() => det((dd) => ({ diet_supplements: dd.diet_supplements.filter((y) => y.id !== s.id) }), 'Integratore tolto')}><Chiudi size={16} /></button></div>)}
                                    {!chiuso && <button className="rt-p" onClick={() => det((dd) => ({ diet_supplements: [...(dd.diet_supplements || []), { id: genId(), name: '', dose: '', when: '' }] }), 'Riga aggiunta')}>Aggiungi un integratore</button>}
                                </div>
                            ) : (
                                <>
                                    {x.giorni.length > 1 && <nav className="rt-giorni" aria-label="Giornate">{x.giorni.map((y) => <button key={y.id} aria-current={y.id === giorno.id ? 'true' : undefined} onClick={() => setGid(y.id)}>{y.title || 'Giorno'}<small>{it(dayTotals(y).kcal)}</small></button>)}</nav>}
                                    {pasti.length > 0 && (
                                        <table className="rt-pasti"><thead><tr><th><button className="rt-p" aria-pressed={macroSu} onClick={() => setMacroSu(!macroSu)}>{macroSu ? 'Nascondi i macro' : 'Mostra i macro'}</button></th><th>quantità</th><th>kcal</th><th className="mn">prot.</th><th className="mn">carb.</th><th className="mn">grassi</th></tr></thead>
                                            {pasti.map((m, mi) => { const t = dayTotals({ meals: [m] }); return (
                                                <tbody key={m.id}>
                                                    <tr className="pasto"><th scope="rowgroup">{chiuso ? m.title : <><input aria-label="Nome del pasto" value={m.title} onChange={(e) => giorni((l) => renameMeal(l, giorno.id, m.id, e.target.value), 'Pasto rinominato', `n${m.id}`)} /><Menu classe="rt-ic" titolo={`Azioni su ${m.title}`} voci={[mi > 0 && { nome: 'Sposta su', fai: () => giorni((l) => moveMeal(l, giorno.id, m.id, -1), 'Pasto spostato') }, mi < pasti.length - 1 && { nome: 'Sposta giù', fai: () => giorni((l) => moveMeal(l, giorno.id, m.id, 1), 'Pasto spostato') }, { nome: 'Elimina il pasto', grave: true, fai: () => giorni((l) => removeMeal(l, giorno.id, m.id), `${m.title} eliminato`) }]}><Altro size={17} /></Menu></>}</th><td /><td>{t.kcal > 0 ? it(t.kcal) : ''}</td><td className="mn">{t.kcal > 0 ? it(t.p) : ''}</td><td className="mn">{t.kcal > 0 ? it(t.c) : ''}</td><td className="mn">{t.kcal > 0 ? it(t.f) : ''}</td></tr>
                                                    {m.items.map((i) => <Voce key={i.id} i={i} chiuso={chiuso} foodDB={foodDB} su={su === i.id} setSu={(v) => setSu(v ? i.id : null)} scrivi={(w) => inPasto(m, (l) => l.map((y) => (y.id === i.id ? conGrammi(y, w) : y)), 'Quantità modificata', `w${i.id}`)} togli={() => inPasto(m, (l) => l.filter((y) => y.id !== i.id), `${i.name} tolto`)} sub={(f) => giorni((l) => addSub(l, giorno.id, m.id, i.id, f), 'Alternativa aggiunta')} scambia={(s) => giorni((l) => swapSub(l, giorno.id, m.id, i.id, s), 'Alimento scambiato')} togliSub={(s) => giorni((l) => removeSub(l, giorno.id, m.id, i.id, s), 'Alternativa tolta')} />)}
                                                    {!chiuso && <tr className="nuova"><td colSpan={6}><Aggiungi pasto={m.title} foodDB={foodDB} ricette={ricette} onRicetta={(r) => inPasto(m, (l) => [...l, ...r.items.map((i) => ({ ...i, id: genId(), weight: num(i.weight) || 0 }))], `${r.title} aggiunto`)} onAggiungi={(v) => inPasto(m, (l) => [...l, ...v], v.length === 1 ? `${v[0].name} aggiunto` : `${v.length} alimenti aggiunti`)} /></td></tr>}
                                                </tbody>
                                            ); })}
                                        </table>
                                    )}
                                    {!chiuso && giorno && <button className="rt-p" onClick={() => giorni((l) => addMeal(l, giorno.id, 'Pasto'), 'Pasto aggiunto')}>Aggiungi un pasto</button>}
                                    {chiuso && !pasti.length && <p className="rt-g">Solo l’obiettivo di energia, nessun menù scritto.</p>}
                                </>
                            )}
            </div>
            <aside className="dx rt-lato">
                <section>
                    {chiuso ? <button className="rt-b largo" onClick={() => versione(x)}>Cambia il piano</button> : x.bozza ? <button className="rt-b largo" onClick={usa}>Metti in uso</button> : <button className="rt-b largo" onClick={() => setCorr(null)}>Fine della correzione</button>}
                    {chiuso && <p className="piccolo">Ne nasce una copia da modificare. Questo resta com’è.</p>}
                </section>
                <section>
                    <h2>{x.giorni.length > 1 && giorno ? giorno.title : 'Ogni giorno'}</h2>
                    <p className="grande">{chiuso ? it(x.kcal ?? tot.kcal) : <Num largo nome="Energia del piano" value={x.kcal} placeholder={tot.kcal ? it(tot.kcal) : '0'} onChange={(v) => det((dd) => scriviObiettivi(dd, { kcal: v || 0 }), 'Energia modificata', 'kcal')} />}<span>kcal</span></p>
                    {tot.kcal > 0 && <><Barretta parti={macro(tot)} max={max} rif={ob} /><p>Nel menù ci sono {it(tot.kcal)} kcal{ob && Math.round(tot.kcal - ob) ? `, ${segno(tot.kcal - ob, 0)}` : ''}</p></>}
                    {(x.kcal > 0 || tot.kcal > 0) && <table className="rt-macro"><thead><tr><th /><th>piano</th><th>menù</th><th>{kg ? 'g/kg' : ''}</th></tr></thead><tbody>{MACRO.map(([k, n]) => { const gr = x.kcal ? grammiDi(x.kcal, x.macro)[k] : null; return <tr key={k}><th scope="row"><i className={`tono ${k}`} />{n}</th><td>{gr === null ? '–' : chiuso ? `${it(gr)} g` : <Num nome={`${n} in grammi`} u="g" value={Math.round(gr)} onChange={macroG(k)} />}</td><td>{tot.kcal > 0 ? it(tot[k]) : ''}</td><td>{kg ? it((g ? g[k] : tot[k]) / kg, 1) : ''}</td></tr>; })}</tbody></table>}
                    {somma !== 100 && <p className="rt-errore">I macro sommano {somma}%, non 100.</p>}
                    {!chiuso && x.giorni.length > 1 && giorno && <label className="rt-inriga">Solo questa giornata <Num nome="Obiettivo della giornata" u="kcal" value={giorno.type ? giorno.targets?.kcal : null} placeholder={x.kcal ? it(x.kcal) : ''} onChange={(v) => det((dd) => ({ diet_plan_data: dd.diet_plan_data.map((y) => (y.id === giorno.id ? obiettivoGiorno(y, v, dd) : y)) }), 'Obiettivo modificato', `o${giorno.id}`)} /></label>}
                    {!chiuso && giorno && x.giorni.length > 1 && <label className="rt-inriga">Nome <input aria-label="Nome della giornata" value={giorno.title} onChange={(e) => inGiorno((y) => ({ ...y, title: e.target.value }), 'Nome modificato', `t${giorno.id}`)} /></label>}
                    {computeRmr(d.diet_calc_data || {}) > 0 && x.kcal > 0 && <p className="piccolo">Da un metabolismo a riposo di {it(computeRmr(d.diet_calc_data))} kcal, livello di attività {it(num(d.diet_calc_data.laf), 2)}, variazione {segno(num(d.diet_calc_data.kcalAdjustPct) || 0, 1)}%.</p>}
                </section>
                <Cartella p={p} quali={['allergie', 'patologie']} apri={cartella} titolo="Da tenere presente" />
                <section className="rt-dafare">
                    {!chiuso && <button className="voce" onClick={() => apri('calcoli', { quale: x.kcal ? 'macro' : 'energia' })}><Avanti size={18} /><span>{x.kcal ? 'Ricalcola energia e macro' : 'Calcola il fabbisogno'}</span></button>}
                    <button className="voce" onClick={stampa}><Avanti size={18} /><span>Stampa</span></button>
                    <button className="voce" onClick={() => { setConf(null); setSotto('testi'); }}><Avanti size={18} /><span>Indicazioni e integratori{x.indicazioni.length + x.integratori.length > 0 && <small>{x.indicazioni.length + x.integratori.length}</small>}</span></button>
                    <Menu classe="voce" titolo="Altro sul piano" voci={[
                        { nome: 'Nutrienti', sotto: 'vitamine, minerali, fibra', fai: () => { setConf(null); setSotto('nutrienti'); } },
                        altri.length > 0 && { nome: 'Metti accanto a un altro piano', fai: () => { setSotto(null); setConf(String((altri.filter((y) => y.t <= x.t).pop() || altri[0]).id)); } },
                        !chiuso && { nome: 'Aggiungi una giornata', fai: () => { const n = giornoVuoto(d.diet_calc_data || {}, `Giorno ${x.giorni.length + 1}`); giorni((l) => [...l, { ...n, ...(x.kcal ? { targets: { kcal: x.kcal, ...x.macro } } : {}) }], 'Giornata aggiunta'); setGid(n.id); } },
                        !chiuso && giorno && { nome: `Copia «${giorno.title}»`, fai: () => { const n = duplicateDay(giorno); giorni((l) => [...l, n], 'Giornata copiata'); setGid(n.id); } },
                        !chiuso && ob && tot.kcal > 0 && { nome: `Porta i grammi a ${it(ob)} kcal`, sotto: 'in proporzione, a passi di 5 g', fai: () => inGiorno((y) => scala(y, ob), `Grammi portati a ${it(ob)} kcal`) },
                        !chiuso && x.giorni.length > 1 && { nome: 'Elimina la giornata', fai: () => { giorni((l) => l.filter((y) => y.id !== giorno.id), 'Giornata eliminata'); setGid(null); } },
                        { nome: 'Piano nuovo da zero', fai: nuovo }, chiuso && { nome: 'Correggi questo', sotto: 'senza farne una copia', fai: () => setCorr(x.id) }, { nome: 'Elimina il piano', fai: () => setChiedi(true) },
                    ]}><Avanti size={18} /><span>Altro</span></Menu>
                    {!chiuso && <div className="rt-stato"><label>In uso dal <input type="date" aria-label="In uso dal" value={x.iso || ''} onChange={(e) => e.target.value && det((dd) => ({ diet_meta: { ...(dd.diet_meta || {}), date: e.target.value, noDate: undefined } }), 'Data modificata', 'data')} /></label><label>Stato <Sel nome="Stato del piano" value={x.stato} onChange={(v) => { modifica((q) => aggiornaVisita(q, x.id, (y) => ({ ...y, dietStatus: v })), `Piano: ${nomeStato(v).toLowerCase()}`); setCorr(null); }} voci={STATUSES.filter((s) => s.id !== 'todo' || x.stato === 'todo').map((s) => [s.id, s.label])} /></label></div>}
                </section>
            </aside>
        </>
    );
};
