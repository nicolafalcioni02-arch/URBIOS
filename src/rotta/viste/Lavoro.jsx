// La scheda come sedute di tratti: ogni serie è un tratto lungo quanto il carico. Un esercizio si scrive e si corregge in una riga di testo.
// Stesso formato di sempre (paziente.allenamento): archivio, centro stampa e app paziente non cambiano.
import React, { useEffect, useMemo, useState } from 'react';
import { GOALS, LEVELS } from '../../components/patient/training/logic/science/guidelines';
import { loadFromPct } from '../../components/patient/training/logic/science/oneRm';
import { aggiornaScheda, analisi, archivioEsercizi, blankDay, blankSet, cercaEsercizi, conRiscaldamento, duplicaSettimana, esercizioDa, genId, getMassimali, isWorkSet, leggiSerie, nomeScheda, normName, progressione, salvaMassimale, schedaScelta, schedeDi, testoSerie } from '../logic/scheda';
import { STATUSES } from '../logic/dieta';
import { confrontaSchede } from '../logic/confronto';
import { memoria } from '../logic/memoria';
import { giornoBreve, it, ms, num, plurale, segno } from '../logic/base';
import { leggiEsercizio } from '../lettori/esercizi';
import { Area, Campo, Menu, Num, Ricerca, Scelta, Sel } from '../ui/parti';
import { Lato, RigaT, Tratto } from '../ui/tratti';
import { Altro, Chiudi, Piu } from '../ui/icone';
import { nomeStato } from './Cibo';

const copia = (x) => JSON.parse(JSON.stringify(x));
const riId = (d) => ({ ...copia(d), id: genId(), exercises: copia(d.exercises).map((e) => ({ ...e, id: genId(), sets: e.sets.map((s) => ({ ...s, id: genId() })) })) });
const COL = [['reps', 'rip.'], ['load', 'kg'], ['pct', '% RM'], ['rpe', 'RPE'], ['rec', 'rec.'], ['tempo', 'tempo']];
const TIPI = [['', 'lavoro'], ['riscaldamento', 'riscaldamento'], ['drop', 'drop'], ['defaticamento', 'defaticamento']];
const chili = (s, rm) => num(s.load) || (rm && num(s.pct) ? loadFromPct(rm, num(s.pct)) : 0) || 0;

const SerieT = ({ e, max, rm }) => <span className="rt-serie">{e.sets.filter(isWorkSet).slice(0, 10).map((s, i) => { const k = chili(s, rm); return <Tratto key={i} v={k || max * 0.14} max={max} fino={!k} />; })}</span>;

// «4 × 8  60 kg  rec 90»: si legge, ci si scrive sopra, Invio
const Testo = ({ e, onScrivi }) => {
    const t = testoSerie(e), [x, setX] = useState(t ?? ''), [no, setNo] = useState(false);
    useEffect(() => { setX(t ?? ''); setNo(false); }, [t]);
    const fatto = () => { if (x.trim() === (t ?? '').trim()) { setNo(false); return; } const n = leggiSerie(e, x); if (n) onScrivi(n); else setNo(true); };
    return <span className="rt-testo-serie"><input aria-label={`Serie di ${e.name}: serie per ripetizioni, chili, recupero`} aria-invalid={no || undefined} placeholder={t === null ? 'varia da serie a serie' : '4 × 8  60 kg  rec 90'} value={x} onChange={(y) => { setX(y.target.value); setNo(false); }} onBlur={fatto} onKeyDown={(y) => { if (y.key === 'Enter') y.currentTarget.blur(); if (y.key === 'Escape') { y.stopPropagation(); setX(t ?? ''); } }} />{no && <small role="alert">Non letto. Per esempio: 4x8 60 rec 90</small>}</span>;
};

const Esercizio = ({ e, chiuso, max, su, setSu, scrivi, azioni, massimali, primo, ultimo, exDB }) => {
    const rm = massimali[normName(e.name)]?.kg, risc = e.sets.filter((s) => s.tipo === 'riscaldamento').length, [fine, setFine] = useState(false), t = testoSerie(e);
    const uno = (id, k, x) => scrivi({ ...e, sets: e.sets.map((y) => (y.id === id ? { ...y, [k]: k === 'load' || k === 'pct' ? x.replace(',', '.') : x } : y)) });
    return (
        <>
            <RigaT className="voce es" sinistra={<><button className="rt-n" aria-expanded={su} onClick={() => setSu(!su)}>{e.name || 'Esercizio'}</button>{(risc > 0 || e.note || e.ss) && <small>{[e.ss && `superserie ${e.ss}`, risc && `${risc} di riscaldamento`, e.note].filter(Boolean).join(', ')}</small>}</>}
                destra={chiuso ? <b>{t ?? e.sets.filter(isWorkSet).map((s) => `${s.reps || '–'}${num(s.load) ? ` a ${it(num(s.load), 1)}` : ''}`).join(', ')}</b> : <Testo e={e} onScrivi={scrivi} />}><SerieT e={e} max={max} rm={rm} /></RigaT>
            {su && (
                <div className="rt-dentro">
                    {!chiuso && (
                        <>
                            <div className="rt-parole"><Ricerca nome="Cambia esercizio" segnaposto="cambia esercizio" libero cerca={(q) => cercaEsercizi(q, exDB, 6)} onScegli={(v, x) => scrivi({ ...e, name: v?.name || x, group: v?.group || e.group })} /><button className="rt-p" onClick={() => scrivi(conRiscaldamento(e))}>{risc ? 'Togli il riscaldamento' : 'Riscaldamento'}</button>{!ultimo && <button className="rt-p" onClick={azioni.ss}>{e.ss ? 'Sciogli la superserie' : 'Superserie con il successivo'}</button>}{!primo && <button className="rt-p" onClick={() => azioni.sposta(-1)}>Su</button>}{!ultimo && <button className="rt-p" onClick={() => azioni.sposta(1)}>Giù</button>}<button className="rt-p" onClick={azioni.togli}>Togli</button></div>
                            <Area aria-label={`Note su ${e.name}`} placeholder="Note sull’esercizio, finiscono nella stampa" value={e.note} onChange={(x) => scrivi({ ...e, note: x })} />
                        </>
                    )}
                    {fine || t === null || chiuso ? (
                        <div className="rt-scorri"><table className="rt-tab"><thead><tr><th>Serie</th>{COL.map(([k, n]) => <th key={k}>{n}</th>)}<th>Tipo</th><th /></tr></thead>
                            <tbody>{e.sets.map((s, i) => <tr key={s.id}><td>{i + 1}</td>{COL.map(([k, n]) => <td key={k}>{chiuso ? String(s[k] || '').replace('.', ',') : <input aria-label={`${n}, serie ${i + 1}`} value={s[k] ?? ''} onChange={(x) => uno(s.id, k, x.target.value)} />}</td>)}<td>{chiuso ? s.tipo || 'lavoro' : <Sel nome={`Tipo della serie ${i + 1}`} value={s.tipo || ''} voci={TIPI} onChange={(v) => uno(s.id, 'tipo', v)} />}</td><td>{!chiuso && e.sets.length > 1 && <button className="rt-ic" aria-label={`Togli la serie ${i + 1}`} onClick={() => scrivi({ ...e, sets: e.sets.filter((y) => y.id !== s.id) })}><Chiudi size={16} /></button>}</td></tr>)}</tbody>
                        </table>{!chiuso && <button className="rt-p" onClick={() => scrivi({ ...e, sets: [...e.sets, { ...(e.sets[e.sets.length - 1] || blankSet()), id: genId() }] })}>Aggiungi una serie</button>}</div>
                    ) : <button className="rt-p" onClick={() => setFine(true)}>Serie per serie</button>}
                </div>
            )}
        </>
    );
};

const MODELLI = [['lineare', 'Lineare'], ['doppia', 'Doppia'], ['onda531', '5/3/1'], ['rpe', 'RPE']];
const COSA = { lineare: 'Il carico sale ogni settimana del valore scritto qui.', doppia: 'Con un intervallo di ripetizioni (8-12): una ripetizione in più a settimana; al massimo dell’intervallo sale il carico.', onda531: 'Percentuali 5/3/1 sul primo esercizio di ogni seduta; gli altri seguono la lineare. Serve il massimale.', rpe: 'L’RPE scritto sale di 0,5 a settimana.' };
const Progressione = ({ settimana, onFai }) => {
    const [m, setM] = useState('lineare'), [n, setN] = useState(4), [x, setX] = useState(2.5), [u, setU] = useState('pct'), [scarico, setS] = useState(false);
    return (
        <div className="rt-testi">
            <h2>Settimane successive a «{settimana.title}»</h2>
            <Scelta nome="Modello" voci={MODELLI} value={m} onChange={setM} />
            <p className="rt-g">{COSA[m]}</p>
            <div className="rt-campi"><Campo nome="Settimane in tutto"><Num nome="Settimane in tutto" value={n} onChange={setN} /></Campo><Campo nome="Aumento a settimana"><Num nome="Aumento a settimana" u={u === 'pct' ? '%' : 'kg'} value={x} onChange={setX} /></Campo><div className="rt-campo"><span>Unità</span><Scelta nome="Unità" voci={[['pct', '%'], ['kg', 'kg']]} value={u} onChange={setU} /></div></div>
            <label className="rt-spunta"><input type="checkbox" checked={scarico} onChange={(e) => setS(e.target.checked)} /><span>Ultima settimana di scarico: serie × 0,6, carico × 0,9</span></label>
            <p><button className="rt-b" disabled={!(n >= 2 && n <= 16) || x === null} onClick={() => onFai({ modello: m, settimane: Math.round(n), aumento: x, unita: u, scarico })}>Scrivi le settimane</button></p>
            <p className="rt-g">Carichi arrotondati a 2,5 kg. Le settimane dopo questa vengono riscritte.</p>
        </div>
    );
};

const Confronto = ({ p, a, b }) => {
    const [ia, setIa] = useState(a.weeks.length - 1), [ib, setIb] = useState(0), A = Math.min(ia, a.weeks.length - 1), B = Math.min(ib, b.weeks.length - 1), c = confrontaSchede(p, a, b, A, B);
    const max = Math.max(...c.esercizi.flatMap((x) => [x.a?.kg || 0, x.b?.kg || 0]), 1), dici = (x) => [x.testo.serie, x.testo.load && `${x.testo.load.replace(/\./g, ',')} kg`, x.testo.pct && `${x.testo.pct}%`, x.testo.rpe && `RPE ${x.testo.rpe}`].filter(Boolean).join(', '), w = (x) => x.weeks.map((y, i) => [String(i), y.title || `Settimana ${i + 1}`]);
    return (
        <div className="rt-confronto">
            <p className="rt-g">Da {nomeScheda(a)} ({giornoBreve(a.t)}) <Sel nome="Settimana della prima scheda" value={String(A)} voci={w(a)} onChange={(v) => setIa(+v)} /> a {nomeScheda(b)} ({giornoBreve(b.t)}) <Sel nome="Settimana della seconda scheda" value={String(B)} voci={w(b)} onChange={(v) => setIb(+v)} /></p>
            {c.righe.map((r) => <RigaT key={r.k} className="voce" sinistra={r.nome} destra={<><b>{r.b === null ? 'non scritto' : `${it(r.b)} ${r.u}`}</b>{r.a !== null && r.b !== null && Math.round(r.b - r.a) !== 0 && <em>{segno(r.b - r.a, 0)}</em>}</>}><Tratto v={r.b || 0} rif={r.a || 0} max={Math.max(r.a || 0, r.b || 0)} /></RigaT>)}
            {c.esercizi.map((x) => <RigaT key={x.nome} className="voce" sinistra={x.nome} destra={!x.b ? <em>tolto</em> : <><b>{dici(x.b)}</b>{!x.a ? <em>aggiunto</em> : x.a.kg && x.b.kg && x.a.kg !== x.b.kg ? <em>{segno(x.b.kg - x.a.kg, 1)} kg</em> : null}</>}><Tratto v={x.b?.kg || 0} rif={x.a?.kg || 0} max={max} fino /></RigaT>)}
        </div>
    );
};

const Massimali = ({ p, modifica, exDB, apri }) => {
    const l = Object.entries(getMassimali(p)), [nome, setNome] = useState(''), [kg, setKg] = useState(null), max = Math.max(...l.map(([, m]) => m.kg), 1);
    const salva = () => { if (nome && kg > 0) { modifica((q) => salvaMassimale(q, nome, kg), `Massimale di ${nome} salvato`); setNome(''); setKg(null); } };
    return (
        <div className="rt-confronto">
            {l.map(([k, m]) => <RigaT key={k} className="voce" sinistra={<>{m.name}<small>{[giornoBreve(m.date), m.method].filter(Boolean).join(', ')}</small></>} destra={<><Num nome={`Massimale di ${m.name}`} u="kg" value={m.kg} onChange={(v) => v > 0 && modifica((q) => salvaMassimale(q, m.name, v), 'Massimale modificato', `rm${k}`)} /><button className="rt-ic" aria-label={`Togli il massimale di ${m.name}`} onClick={() => modifica((q) => salvaMassimale(q, m.name, 0), 'Massimale tolto')}><Chiudi size={16} /></button></>}><Tratto v={m.kg} max={max} /></RigaT>)}
            <div className="rt-parole centro">{nome ? <button className="rt-p" onClick={() => setNome('')}>{nome}</button> : <Ricerca nome="Esercizio del massimale" segnaposto="esercizio" libero cerca={(q) => cercaEsercizi(q, exDB, 6)} onScegli={(v, t) => setNome(v?.name || t)} />}<Num nome="Chili" u="kg" value={kg} onChange={setKg} onKeyDown={(e) => e.key === 'Enter' && salva()} /><button className="rt-b" disabled={!nome || !kg} onClick={salva}>Salva</button><button className="rt-p" onClick={() => apri('calcoli', { quale: 'massimale' })}>Stimalo da un carico</button></div>
        </div>
    );
};

export const Lavoro = ({ p, db, scelto, setScelto, modifica, nuova, versione, apri, elimina }) => {
    const schede = useMemo(() => schedeDi(p), [p]), exDB = archivioEsercizi(db), massimali = getMassimali(p), x = schedaScelta(p, scelto);
    const [wid, setWid] = useState(null), [sed, setSed] = useState(null), [su, setSu] = useState(null), [sotto, setSotto] = useState(null), [conf, setConf] = useState(null), [corr, setCorr] = useState(null), [chiedi, setChiedi] = useState(false), [dati, setDati] = useState(false);
    useEffect(() => { setConf(null); setSu(null); setSotto(null); setChiedi(false); setWid(null); setSed(null); }, [x?.id]);
    const an = useMemo(() => (x ? analisi(p, x) : null), [x?.weeks, p.allenamento?.massimali]); // eslint-disable-line react-hooks/exhaustive-deps
    const est = memoria(p).esterni.filter((e) => e.ambito === 'allenamento');
    const quando = [...schede.map((s) => ({ id: s.id, t: s.t, nome: giornoBreve(s.t), sotto: String(s.titolo || '').trim() || nomeStato(s.stato).toLowerCase() })), ...est.map((e) => ({ id: `e${e.id}`, est: e.id, t: ms(e.da), nome: giornoBreve(e.da), sotto: `${e.tipo || 'Allenamento'}, dato esterno` }))].sort((a, b) => a.t - b.t);
    const sx = <Lato nome="Versioni" voci={quando} scelto={x?.id} onScegli={(id, y) => (y.est ? apri('esterno', { id: y.est }) : setScelto(id))}><button className="rt-p" onClick={nuova}>Nuova scheda</button></Lato>;
    if (!x) return <div className="rt-tre"><div className="sx">{sx}</div><div className="centro">{sotto === 'massimali' || Object.keys(massimali).length ? <Massimali p={p} modifica={modifica} exDB={exDB} apri={apri} /> : <p className="rt-invito">Nessuna scheda costruita qui.</p>}<p className="rt-centra"><button className="rt-b" onClick={nuova}>Inizia da una seduta</button></p></div><div className="dx" /></div>;

    const chiuso = !x.bozza && corr !== x.id, iw = Math.max(0, x.weeks.findIndex((w) => w.id === wid)), w = x.weeks[iw], aw = an?.weeks?.[iw];
    const sch = (fn, testo, k) => modifica((q) => aggiornaScheda(q, x.id, fn), testo, k && `${x.id}-${k}`);
    const sett = (fn, testo, k) => sch((s) => ({ ...s, weeks: s.weeks.map((y) => (y.id === w.id ? fn(y) : y)) }), testo, k);
    const inSed = (id, fn, testo, k) => sett((y) => ({ ...y, days: y.days.map((d) => (d.id === id ? fn(d) : d)) }), testo, k);
    const altre = schede.filter((s) => s.id !== x.id && !s.vuota), vs = altre.find((s) => s.id === conf), max = Math.max(...w.days.flatMap((d) => d.exercises.flatMap((e) => e.sets.filter(isWorkSet).map((s) => chili(s, massimali[normName(e.name)]?.kg)))), 1);
    const muscoli = Object.entries(aw?.muscles || {}).map(([k, m]) => [k, m.weighted ?? m.direct]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]), aperta = sed ?? (w.days.length === 1 ? w.days[0].id : null);
    const aggiungi = (d) => (v, t) => { const letto = leggiEsercizio(t, { scheda: true }) || { nome: t, serie: [] }, e = esercizioDa(v ? { ...letto, nome: v.name } : letto, exDB); inSed(d.id, (y) => ({ ...y, exercises: [...y.exercises.filter((z) => z.name), v ? { ...e, name: v.name, group: v.group || e.group } : e] }), `${v?.name || letto.nome} aggiunto`); };

    return (
        <div className="rt-tre">
            <div className="sx">{sx}</div>
            <div className="centro">
                <header className="rt-capo">
                    <input className="rt-nome" aria-label="Nome della scheda" value={x.titolo || ''} placeholder="Scheda di allenamento" readOnly={chiuso} onChange={(e) => sch((s) => ({ ...s, titolo: e.target.value }), 'Nome modificato', 'nome')} />
                    <p className="rt-grande">{aw?.volumeLoad > 0 ? <>{it(aw.volumeLoad)}<small>kg a settimana</small></> : <>{it(aw?.workSets || 0)}<small>serie</small></>}</p>
                    <p className="rt-g">{[aw?.volumeLoad > 0 && `${it(aw.workSets)} serie`, aw?.minutes > 0 && `circa ${it(aw.minutes)} min in ${plurale(aw.trainingDays, 'seduta', 'sedute')}`].filter(Boolean).join(', ') || 'Si scrive una riga per esercizio.'}</p>
                </header>
                {chiedi && <p className="rt-chiedi" role="alert">Eliminare «{nomeScheda(x)}»? <button className="rt-p" onClick={() => elimina(x)}>Sì, elimina</button><button className="rt-p" onClick={() => setChiedi(false)}>No</button></p>}
                {vs ? <Confronto key={conf} p={p} a={vs.t <= x.t ? vs : x} b={vs.t <= x.t ? x : vs} />
                    : sotto === 'progressione' ? <Progressione settimana={w} onFai={(o) => { sch((s) => progressione(s, w.id, o, massimali), `${o.settimane} settimane scritte`); setSotto(null); }} />
                        : sotto === 'massimali' ? <Massimali p={p} modifica={modifica} exDB={exDB} apri={apri} />
                            : sotto === 'gruppi' ? <div className="rt-confronto">{muscoli.map(([k, v]) => <RigaT key={k} className="voce" sinistra={k} destra={<b>{it(v, 1)} serie</b>}><Tratto v={v} max={muscoli[0][1]} /></RigaT>)}<p className="rt-g">Serie dirette più mezza serie per il lavoro indiretto, nella settimana aperta.{aw?.kcal > 0 ? ` Dispendio della settimana, da MET: circa ${it(aw.kcal)} kcal.` : ''}</p></div>
                                : (
                                    <div className="rt-pasti">
                                        {w.days.map((d, di) => { const es = d.exercises.filter((e) => e.name), qui = aperta === d.id, nome = d.title || `Seduta ${di + 1}`; return (
                                            <section key={d.id} className={qui ? 'su' : ''}>
                                                {qui && !chiuso ? <RigaT className="testa" sinistra={<input aria-label="Nome della seduta" value={d.title} placeholder={nome} onChange={(e) => inSed(d.id, (y) => ({ ...y, title: e.target.value }), 'Nome modificato', `s${d.id}`)} />} destra={<><Menu destra classe="rt-ic" titolo={`Azioni su ${nome}`} voci={[{ nome: 'Copia la seduta', fai: () => sett((y) => ({ ...y, days: [...y.days, riId(d)] }), 'Seduta copiata') }, di > 0 && { nome: 'Sposta su', fai: () => sett((y) => { const l = [...y.days]; [l[di - 1], l[di]] = [l[di], l[di - 1]]; return { ...y, days: l }; }, 'Seduta spostata') }, w.days.length > 1 && { nome: 'Elimina la seduta', grave: true, fai: () => sett((y) => ({ ...y, days: y.days.filter((z) => z.id !== d.id) }), 'Seduta eliminata') }]}><Altro /></Menu>{w.days.length > 1 && <button className="rt-p" onClick={() => setSed('')}>Chiudi</button>}</>} />
                                                    : <RigaT className="testa" onClick={() => { setSed(qui ? '' : d.id); setSu(null); }} aperta={qui} sinistra={nome} destra={!qui && <><b>{plurale(es.length, 'esercizio', 'esercizi')}</b><small>{es.map((e) => e.name).join(', ')}</small></>}>{!qui && es.length > 0 && <span className="rt-serie">{es.slice(0, 9).map((e) => { const k = Math.max(...e.sets.filter(isWorkSet).map((s) => chili(s, massimali[normName(e.name)]?.kg)), 0); return <Tratto key={e.id} v={k || max * 0.14} max={max} fino={!k} />; })}</span>}</RigaT>}
                                                {qui && es.map((e, i) => <Esercizio key={e.id} e={e} chiuso={chiuso} max={max} su={su === e.id} setSu={(v) => setSu(v ? e.id : null)} massimali={massimali} exDB={exDB} primo={i === 0} ultimo={i === es.length - 1} scrivi={(n) => inSed(d.id, (y) => ({ ...y, exercises: y.exercises.map((z) => (z.id === e.id ? n : z)) }), 'Esercizio modificato', `e${e.id}`)}
                                                    azioni={{ togli: () => inSed(d.id, (y) => ({ ...y, exercises: y.exercises.filter((z) => z.id !== e.id) }), `${e.name} tolto`), sposta: (v) => inSed(d.id, (y) => { const a = y.exercises.filter((z) => z.name), j = a.findIndex((z) => z.id === e.id); [a[j], a[j + v]] = [a[j + v], a[j]]; return { ...y, exercises: a }; }, 'Esercizio spostato'), ss: () => inSed(d.id, (y) => { const a = y.exercises.filter((z) => z.name), j = a.findIndex((z) => z.id === e.id); if (e.ss) return { ...y, exercises: a.map((z) => (z.ss === e.ss ? { ...z, ss: '' } : z)) }; const s = a[j + 1].ss || 'ABCDEFGH'.split('').find((c) => !a.some((z) => z.ss === c)) || 'A'; a[j] = { ...a[j], ss: s }; a[j + 1] = { ...a[j + 1], ss: s }; return { ...y, exercises: a }; }, 'Superserie modificata') }} />)}
                                                {qui && !chiuso && <div className="rt-aggiungi"><Ricerca autoFocus nome={`Aggiungi un esercizio a ${nome}`} segnaposto="panca 4x8 60 rec 90" libero cerca={(t) => cercaEsercizi(leggiEsercizio(t, { scheda: true })?.nome || t, exDB, 7)} dettaglio={(v) => v.group} onScegli={aggiungi(d)} /></div>}
                                            </section>
                                        ); })}
                                        {!chiuso && <p className="rt-centra"><button className="rt-ic" aria-label="Aggiungi una seduta" title="Aggiungi una seduta" onClick={() => { const n = { ...blankDay(), title: `Seduta ${'ABCDEFG'[w.days.length] || w.days.length + 1}`, exercises: [] }; sett((y) => ({ ...y, days: [...y.days, n] }), 'Seduta aggiunta'); setSed(n.id); }}><Piu /></button></p>}
                                    </div>
                                )}
            </div>
            <div className="dx">
                <Lato destra nome="Settimane" voci={x.weeks.length > 1 ? x.weeks.map((y, i) => ({ id: y.id, nome: y.title || `Settimana ${i + 1}`, sotto: y.kind === 'deload' && !/scarico/i.test(y.title || '') ? 'scarico' : '', v: an?.weeks?.[i]?.volumeLoad || an?.weeks?.[i]?.workSets || 0 })) : []} scelto={w.id} onScegli={(id) => { setWid(id); setSed(null); }}>
                    {vs || sotto ? <button className="rt-p" onClick={() => { setConf(null); setSotto(null); }}>Torna alle sedute</button> : chiuso ? <button className="rt-b" onClick={() => versione(x)}>Nuova versione</button> : <button className="rt-p" onClick={() => setSotto('progressione')}>Scrivi le settimane dopo</button>}
                    {!vs && !sotto && !chiuso && <button className="rt-voce-dati" aria-expanded={dati} title="Stato, data, obiettivo e livello" onClick={() => setDati(!dati)}>{nomeStato(x.stato || 'active')}, dal {giornoBreve(x.t, false)}</button>}
                    {!vs && !sotto && !chiuso && dati && <><Sel nome="Stato della scheda" value={x.stato === 'created' ? 'active' : x.stato || 'active'} onChange={(v) => { sch((s) => ({ ...s, stato: v }), `Scheda: ${nomeStato(v).toLowerCase()}`); setCorr(null); }} voci={STATUSES.filter((s) => s.id !== 'todo' || x.stato === 'todo').map((s) => [s.id, s.label])} /><input type="date" aria-label="In uso dal" title="In uso dal" value={x.iso} onChange={(e) => e.target.value && sch((s) => ({ ...s, data: e.target.value }), 'Data modificata', 'data')} /></>}
                    {!vs && !sotto && !chiuso && dati && <><Sel nome="Obiettivo della scheda" value={GOALS.some((g) => g.id === x.tipo) ? x.tipo : ''} onChange={(v) => sch((s) => ({ ...s, tipo: v }), 'Obiettivo della scheda modificato')} voci={[['', 'Obiettivo'], ...GOALS.map((g) => [g.id, g.label])]} /><Sel nome="Livello" value={LEVELS.some((g) => g.id === x.livello) ? x.livello : ''} onChange={(v) => sch((s) => ({ ...s, livello: v }), 'Livello modificato')} voci={[['', 'Livello'], ...LEVELS.map((g) => [g.id, g.label])]} /></>}
                    <Menu classe="rt-ic" titolo="Altro sulla scheda" voci={[
                        { nome: 'Massimali', fai: () => { setConf(null); setSotto('massimali'); } }, muscoli.length > 0 && { nome: 'Serie per gruppo muscolare', fai: () => { setConf(null); setSotto('gruppi'); } }, altre.length > 0 && { nome: 'Confronta con un’altra', fai: () => setConf((altre.filter((y) => y.t <= x.t).pop() || altre[0]).id) },
                        !chiuso && { nome: `Copia «${w.title || `Settimana ${iw + 1}`}»`, fai: () => sch((s) => duplicaSettimana(s, w.id), 'Settimana copiata') }, !chiuso && { nome: w.kind === 'deload' ? 'Non è più di scarico' : 'Segna come scarico', fai: () => sett((y) => ({ ...y, kind: y.kind === 'deload' ? '' : 'deload' }), 'Settimana modificata') },
                        !chiuso && x.weeks.length > 1 && { nome: 'Elimina la settimana', grave: true, fai: () => sch((s) => ({ ...s, weeks: s.weeks.filter((y) => y.id !== w.id) }), 'Settimana eliminata') },
                        !chiuso && { nome: 'Nuova versione', fai: () => versione(x) }, chiuso && { nome: 'Correggi questa scheda', sotto: 'senza creare una versione', fai: () => setCorr(x.id) }, { nome: 'Elimina la scheda', grave: true, fai: () => setChiedi(true) },
                    ]}><Altro /></Menu>
                    {vs && altre.length > 1 && <Sel nome="Confronta con" value={conf} onChange={setConf} voci={altre.map((s) => [s.id, `${giornoBreve(s.t)}, ${nomeScheda(s)}`])} />}
                </Lato>
            </div>
        </div>
    );
};
