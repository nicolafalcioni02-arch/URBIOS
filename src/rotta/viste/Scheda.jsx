// La scheda della versione scelta sulla linea del tempo: le sedute della settimana in tabella, un esercizio si scrive e si corregge in una riga di testo.
// Stesso formato di sempre (paziente.allenamento): archivio, centro stampa e app paziente non cambiano.
import React, { useEffect, useMemo, useState } from 'react';
import { GOALS, LEVELS } from '../../components/patient/training/logic/science/guidelines';
import { aggiornaScheda, analisi, archivioEsercizi, blankDay, blankSet, cercaEsercizi, conRiscaldamento, duplicaSettimana, esercizioDa, genId, getMassimali, isWorkSet, leggiSerie, nomeScheda, normName, progressione, salvaMassimale, schedaScelta, schedeDi, testoSerie } from '../logic/scheda';
import { STATUSES } from '../logic/dieta';
import { carico, confrontaSchede } from '../logic/confronto';
import { giornoBreve, it, num, plurale, segno } from '../logic/base';
import { leggiEsercizio } from '../lettori/esercizi';
import { Area, Campo, Menu, Num, Ricerca, Scelta, Sel } from '../ui/parti';
import { Barretta } from '../ui/linea';
import { Altro, Chiudi } from '../ui/icone';
import { nomeStato } from './Piano';

const copia = (x) => JSON.parse(JSON.stringify(x));
const riId = (d) => ({ ...copia(d), id: genId(), exercises: copia(d.exercises).map((e) => ({ ...e, id: genId(), sets: e.sets.map((s) => ({ ...s, id: genId() })) })) });
const COL = [['reps', 'rip.'], ['load', 'kg'], ['pct', '% RM'], ['rpe', 'RPE'], ['rec', 'rec.'], ['tempo', 'tempo']];
const TIPI = [['', 'lavoro'], ['riscaldamento', 'riscaldamento'], ['drop', 'drop'], ['defaticamento', 'defaticamento']];

// «4 × 8  60 kg  rec 90»: si legge, ci si scrive sopra, Invio
const Testo = ({ e, onScrivi }) => {
    const t = testoSerie(e), [x, setX] = useState(t ?? ''), [no, setNo] = useState(false);
    useEffect(() => { setX(t ?? ''); setNo(false); }, [t]);
    const fatto = () => { if (x.trim() === (t ?? '').trim()) { setNo(false); return; } const n = leggiSerie(e, x); if (n) onScrivi(n); else setNo(true); };
    return <><input className="serie" aria-label={`Serie di ${e.name}: serie per ripetizioni, chili, recupero`} aria-invalid={no || undefined} placeholder={t === null ? 'varia da serie a serie' : '4 × 8  60 kg  rec 90'} value={x} onChange={(y) => { setX(y.target.value); setNo(false); }} onBlur={fatto} onKeyDown={(y) => { if (y.key === 'Enter') y.currentTarget.blur(); if (y.key === 'Escape') { y.stopPropagation(); setX(t ?? ''); } }} />{no && <small role="alert">Non letto. Per esempio: 4x8 60 rec 90</small>}</>;
};
const inVolume = (e) => e.sets.filter(isWorkSet).reduce((a, s) => a + (num(s.load) || 0) * (parseInt(s.reps, 10) || 0), 0);

const Esercizio = ({ e, chiuso, prima, su, setSu, scrivi, azioni, primo, ultimo, exDB }) => {
    const risc = e.sets.filter((s) => s.tipo === 'riscaldamento').length, [fine, setFine] = useState(false), t = testoSerie(e), k = carico(e), v = inVolume(e);
    const uno = (id, c, x) => scrivi({ ...e, sets: e.sets.map((y) => (y.id === id ? { ...y, [c]: c === 'load' || c === 'pct' ? x.replace(',', '.') : x } : y)) });
    return (
        <>
            <tr className={su ? 'su' : ''}>
                <th scope="row"><button className="rt-n" aria-expanded={su} onClick={() => setSu(!su)}>{e.name || 'Esercizio'}</button>{(risc > 0 || e.note || e.ss) && <small>{[e.ss && `superserie ${e.ss}`, risc && `${risc} di riscaldamento`, e.note].filter(Boolean).join(', ')}</small>}</th>
                <td className="s">{chiuso ? t?.replace(/\s{2,}/g, ', ').replace('rpe', 'RPE') ?? e.sets.filter(isWorkSet).map((s) => `${s.reps || '–'}${num(s.load) ? ` a ${it(num(s.load), 1)}` : ''}`).join(', ') : <Testo e={e} onScrivi={scrivi} />}</td>
                <td className="mn">{prima && k && prima !== k ? segno(k - prima, 1) : ''}</td>
                <td className="mn">{v > 0 ? it(v) : ''}</td>
            </tr>
            {su && (
                <tr className="dentro"><td colSpan={4}>
                    {!chiuso && <><div className="rt-parole"><Ricerca nome="Cambia esercizio" segnaposto="cambia esercizio" libero cerca={(q) => cercaEsercizi(q, exDB, 6)} onScegli={(y, x) => scrivi({ ...e, name: y?.name || x, group: y?.group || e.group })} /><button className="rt-p" onClick={() => scrivi(conRiscaldamento(e))}>{risc ? 'Togli il riscaldamento' : 'Riscaldamento'}</button>{!ultimo && <button className="rt-p" onClick={azioni.ss}>{e.ss ? 'Sciogli la superserie' : 'Superserie con il successivo'}</button>}{!primo && <button className="rt-p" onClick={() => azioni.sposta(-1)}>Su</button>}{!ultimo && <button className="rt-p" onClick={() => azioni.sposta(1)}>Giù</button>}<button className="rt-p" onClick={azioni.togli}>Togli</button></div>
                        <Area aria-label={`Note su ${e.name}`} placeholder="Note sull’esercizio, finiscono nella stampa" value={e.note} onChange={(x) => scrivi({ ...e, note: x })} /></>}
                    {fine || t === null || chiuso ? (
                        <div className="rt-scorri"><table className="rt-tab"><thead><tr><th>Serie</th>{COL.map(([c, n]) => <th key={c}>{n}</th>)}<th>Tipo</th><th /></tr></thead>
                            <tbody>{e.sets.map((s, i) => <tr key={s.id}><td>{i + 1}</td>{COL.map(([c, n]) => <td key={c}>{chiuso ? String(s[c] || '').replace('.', ',') : <input aria-label={`${n}, serie ${i + 1}`} value={s[c] ?? ''} onChange={(x) => uno(s.id, c, x.target.value)} />}</td>)}<td>{chiuso ? s.tipo || 'lavoro' : <Sel nome={`Tipo della serie ${i + 1}`} value={s.tipo || ''} voci={TIPI} onChange={(y) => uno(s.id, 'tipo', y)} />}</td><td>{!chiuso && e.sets.length > 1 && <button className="rt-ic" aria-label={`Togli la serie ${i + 1}`} onClick={() => scrivi({ ...e, sets: e.sets.filter((y) => y.id !== s.id) })}><Chiudi size={16} /></button>}</td></tr>)}</tbody>
                        </table>{!chiuso && <button className="rt-p" onClick={() => scrivi({ ...e, sets: [...e.sets, { ...(e.sets[e.sets.length - 1] || blankSet()), id: genId() }] })}>Aggiungi una serie</button>}</div>
                    ) : <button className="rt-p" onClick={() => setFine(true)}>Serie per serie</button>}
                </td></tr>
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

const Accanto = ({ p, a, b }) => {
    const [ia, setIa] = useState(a.weeks.length - 1), [ib, setIb] = useState(0), A = Math.min(ia, a.weeks.length - 1), B = Math.min(ib, b.weeks.length - 1), c = confrontaSchede(p, a, b, A, B);
    const dici = (x) => [x.testo.serie, x.testo.load && `${x.testo.load.replace(/\./g, ',')} kg`, x.testo.pct && `${x.testo.pct}%`, x.testo.rpe && `RPE ${x.testo.rpe}`].filter(Boolean).join(', '), w = (x) => x.weeks.map((y, i) => [String(i), y.title || `Settimana ${i + 1}`]);
    return (
        <table className="rt-tab largo"><thead><tr><th /><th>{nomeScheda(a)}<small>{giornoBreve(a.t)} <Sel nome="Settimana della prima scheda" value={String(A)} voci={w(a)} onChange={(v) => setIa(+v)} /></small></th><th>{nomeScheda(b)}<small>{giornoBreve(b.t)} <Sel nome="Settimana della seconda scheda" value={String(B)} voci={w(b)} onChange={(v) => setIb(+v)} /></small></th><th>differenza</th></tr></thead>
            <tbody>{c.righe.map((r) => <tr key={r.k}><th scope="row">{r.nome}</th><td>{r.a === null ? '–' : `${it(r.a)} ${r.u}`}</td><td><b>{r.b === null ? '–' : `${it(r.b)} ${r.u}`}</b></td><td>{r.a !== null && r.b !== null && Math.round(r.b - r.a) !== 0 ? segno(r.b - r.a, 0) : ''}</td></tr>)}</tbody>
            <tbody>{c.esercizi.map((x) => <tr key={x.nome}><th scope="row">{x.nome}</th><td>{x.a ? dici(x.a) : '–'}</td><td>{x.b ? <b>{dici(x.b)}</b> : '–'}</td><td>{!x.b ? 'tolto' : !x.a ? 'aggiunto' : x.a.kg && x.b.kg && x.a.kg !== x.b.kg ? `${segno(x.b.kg - x.a.kg, 1)} kg` : ''}</td></tr>)}</tbody>
        </table>
    );
};

const Massimali = ({ p, modifica, exDB, apri }) => {
    const l = Object.entries(getMassimali(p)), [nome, setNome] = useState(''), [kg, setKg] = useState(null);
    const salva = () => { if (nome && kg > 0) { modifica((q) => salvaMassimale(q, nome, kg), `Massimale di ${nome} salvato`); setNome(''); setKg(null); } };
    return (
        <>
            {l.length > 0 && <table className="rt-tab largo"><thead><tr><th>Massimali</th><th>kg</th><th>da</th><th /></tr></thead><tbody>{l.map(([k, m]) => <tr key={k}><th scope="row">{m.name}</th><td><Num nome={`Massimale di ${m.name}`} value={m.kg} onChange={(v) => v > 0 && modifica((q) => salvaMassimale(q, m.name, v), 'Massimale modificato', `rm${k}`)} /></td><td><small>{[giornoBreve(m.date), m.method].filter(Boolean).join(', ')}</small></td><td><button className="rt-ic" aria-label={`Togli il massimale di ${m.name}`} onClick={() => modifica((q) => salvaMassimale(q, m.name, 0), 'Massimale tolto')}><Chiudi size={16} /></button></td></tr>)}</tbody></table>}
            <div className="rt-parole">{nome ? <button className="rt-p" onClick={() => setNome('')}>{nome}</button> : <Ricerca nome="Esercizio del massimale" segnaposto="esercizio" libero cerca={(q) => cercaEsercizi(q, exDB, 6)} onScegli={(v, t) => setNome(v?.name || t)} />}<Num nome="Chili" u="kg" value={kg} onChange={setKg} onKeyDown={(e) => e.key === 'Enter' && salva()} /><button className="rt-b" disabled={!nome || !kg} onClick={salva}>Salva</button><button className="rt-p" onClick={() => apri('calcoli', { quale: 'massimale' })}>Stimalo da un carico</button></div>
        </>
    );
};

export const Scheda = ({ p, db, scelto, modifica, nuova, versione, apri, elimina }) => {
    const schede = useMemo(() => schedeDi(p), [p]), exDB = archivioEsercizi(db), massimali = getMassimali(p), x = schedaScelta(p, scelto);
    const [wid, setWid] = useState(null), [su, setSu] = useState(null), [sotto, setSotto] = useState(null), [conf, setConf] = useState(null), [corr, setCorr] = useState(null), [chiedi, setChiedi] = useState(false);
    useEffect(() => { setConf(null); setSu(null); setSotto(null); setChiedi(false); setWid(null); }, [x?.id]);
    const an = useMemo(() => (x ? analisi(p, x) : null), [x?.weeks, p.allenamento?.massimali]); // eslint-disable-line react-hooks/exhaustive-deps
    if (!x) return <div className="rt-vuoto">{Object.keys(massimali).length > 0 ? <Massimali p={p} modifica={modifica} exDB={exDB} apri={apri} /> : <p>Nessuna scheda costruita qui.</p>}<button className="rt-b" onClick={nuova}>Inizia da una seduta</button></div>;

    const chiuso = !x.bozza && corr !== x.id, iw = Math.max(0, x.weeks.findIndex((w) => w.id === wid)), w = x.weeks[iw], aw = an?.weeks?.[iw], misuraW = (i) => an?.weeks?.[i]?.volumeLoad || an?.weeks?.[i]?.workSets || 0, maxW = Math.max(...x.weeks.map((_, i) => misuraW(i)), 1);
    const sch = (fn, testo, k) => modifica((q) => aggiornaScheda(q, x.id, fn), testo, k && `${x.id}-${k}`);
    const sett = (fn, testo, k) => sch((s) => ({ ...s, weeks: s.weeks.map((y) => (y.id === w.id ? fn(y) : y)) }), testo, k);
    const inSed = (id, fn, testo, k) => sett((y) => ({ ...y, days: y.days.map((d) => (d.id === id ? fn(d) : d)) }), testo, k);
    const altre = schede.filter((s) => s.id !== x.id && !s.vuota), vs = altre.find((s) => s.id === conf), muscoli = Object.entries(aw?.muscles || {}).map(([k, m]) => [k, m.weighted ?? m.direct]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    // il carico di prima: la settimana precedente, o l'ultima della scheda di prima
    const sP = iw > 0 ? x.weeks[iw - 1] : altre.filter((s) => s.t < x.t && !s.bozza).pop()?.weeks.slice(-1)[0], prima = new Map((sP?.days || []).flatMap((d) => d.exercises.filter((e) => e.name).map((e) => [normName(e.name), carico(e)])));
    const aggiungi = (d) => (v, t) => { const letto = leggiEsercizio(t, { scheda: true }) || { nome: t, serie: [] }, e = esercizioDa(v ? { ...letto, nome: v.name } : letto, exDB); inSed(d.id, (y) => ({ ...y, exercises: [...y.exercises.filter((z) => z.name), v ? { ...e, name: v.name, group: v.group || e.group } : e] }), `${v?.name || letto.nome} aggiunto`); };

    return (
        <div className="rt-piano scheda">
            <header className="rt-testa">
                <input className="rt-nome" aria-label="Nome della scheda" value={x.titolo || ''} placeholder={x.bozza ? 'Nome della scheda' : 'Scheda di allenamento'} readOnly={chiuso} onChange={(e) => sch((s) => ({ ...s, titolo: e.target.value }), 'Nome modificato', 'nome')} />
                {chiuso ? <span className="rt-g">{nomeStato(x.stato || 'active').toLowerCase()}, dal {giornoBreve(x.t)}</span> : <><Sel nome="Stato della scheda" value={x.stato === 'created' ? 'active' : x.stato || 'active'} onChange={(v) => { sch((s) => ({ ...s, stato: v }), `Scheda: ${nomeStato(v).toLowerCase()}`); setCorr(null); }} voci={STATUSES.filter((s) => s.id !== 'todo' || x.stato === 'todo').map((s) => [s.id, s.label])} /><label className="rt-inriga">dal <input type="date" aria-label="In uso dal" value={x.iso} onChange={(e) => e.target.value && sch((s) => ({ ...s, data: e.target.value }), 'Data modificata', 'data')} /></label></>}
                <span className="az">
                    {vs || sotto ? <button className="rt-b chiaro" onClick={() => { setConf(null); setSotto(null); }}>Torna alle sedute</button> : <>{altre.length > 0 && <button className="rt-b chiaro affianca" onClick={() => setConf((altre.filter((y) => y.t <= x.t).pop() || altre[0]).id)}>Accanto a un’altra</button>}{chiuso ? <button className="rt-b" onClick={() => versione(x)}>Nuova versione</button> : <button className="rt-b chiaro" onClick={() => setSotto('progressione')}>Scrivi le settimane dopo</button>}</>}
                    <Menu destra classe="rt-ic" titolo="Altro sulla scheda" voci={[
                        { nome: 'Massimali', fai: () => { setConf(null); setSotto('massimali'); } },
                        !chiuso && { nome: `Copia «${w.title || `Settimana ${iw + 1}`}»`, fai: () => sch((s) => duplicaSettimana(s, w.id), 'Settimana copiata') }, !chiuso && { nome: w.kind === 'deload' ? 'Non è più di scarico' : 'Segna come scarico', fai: () => sett((y) => ({ ...y, kind: y.kind === 'deload' ? '' : 'deload' }), 'Settimana modificata') },
                        !chiuso && x.weeks.length > 1 && { nome: 'Elimina la settimana', grave: true, fai: () => sch((s) => ({ ...s, weeks: s.weeks.filter((y) => y.id !== w.id) }), 'Settimana eliminata') },
                        { nome: 'Scheda nuova da zero', fai: nuova }, !chiuso && { nome: 'Nuova versione', fai: () => versione(x) }, chiuso && { nome: 'Correggi questa scheda', sotto: 'senza creare una versione', fai: () => setCorr(x.id) }, { nome: 'Elimina la scheda', grave: true, fai: () => setChiedi(true) },
                    ]}><Altro /></Menu>
                </span>
                {chiedi && <p className="rt-chiedi" role="alert">Eliminare «{nomeScheda(x)}»? <button className="rt-p" onClick={() => elimina(x)}>Sì, elimina</button><button className="rt-p" onClick={() => setChiedi(false)}>No</button></p>}
            </header>
            <div className="rt-due">
                <div className="corpo">
                    {vs ? <>{altre.length > 1 && <p className="rt-inriga">Accanto a <Sel nome="Confronta con" value={conf} onChange={setConf} voci={altre.map((s) => [s.id, `${giornoBreve(s.t)}, ${nomeScheda(s)}`])} /></p>}<Accanto key={conf} p={p} a={vs.t <= x.t ? vs : x} b={vs.t <= x.t ? x : vs} /></>
                        : sotto === 'progressione' ? <Progressione settimana={w} onFai={(o) => { sch((s) => progressione(s, w.id, o, massimali), `${o.settimane} settimane scritte`); setSotto(null); }} />
                            : sotto === 'massimali' ? <Massimali p={p} modifica={modifica} exDB={exDB} apri={apri} />
                                : (
                                    <>
                                        {x.weeks.length > 1 && <nav className="rt-giorni sett" aria-label="Settimane">{x.weeks.map((y, i) => <button key={y.id} aria-current={y.id === w.id ? 'true' : undefined} onClick={() => { setWid(y.id); setSu(null); }}><i style={{ height: `${4 + (misuraW(i) / maxW) * 24}px` }} />{y.title || `Settimana ${i + 1}`}{y.kind === 'deload' && !/scarico/i.test(y.title || '') && <small>scarico</small>}</button>)}</nav>}
                                        <table className="rt-pasti sedute"><thead><tr><th>Esercizio</th><th>serie, carico, recupero</th><th className="mn">{iw > 0 ? 'dalla sett. prima' : sP ? 'da prima' : ''}</th><th className="mn">volume, kg</th></tr></thead>
                                            {w.days.map((d, di) => { const es = d.exercises.filter((e) => e.name), nome = d.title || `Seduta ${di + 1}`; return (
                                                <tbody key={d.id}>
                                                    <tr className="pasto"><th scope="rowgroup">{chiuso ? nome : <><input aria-label="Nome della seduta" value={d.title} placeholder={nome} onChange={(e) => inSed(d.id, (y) => ({ ...y, title: e.target.value }), 'Nome modificato', `s${d.id}`)} /><Menu classe="rt-ic" titolo={`Azioni su ${nome}`} voci={[{ nome: 'Copia la seduta', fai: () => sett((y) => ({ ...y, days: [...y.days, riId(d)] }), 'Seduta copiata') }, di > 0 && { nome: 'Sposta su', fai: () => sett((y) => { const l = [...y.days]; [l[di - 1], l[di]] = [l[di], l[di - 1]]; return { ...y, days: l }; }, 'Seduta spostata') }, w.days.length > 1 && { nome: 'Elimina la seduta', grave: true, fai: () => sett((y) => ({ ...y, days: y.days.filter((z) => z.id !== d.id) }), 'Seduta eliminata') }]}><Altro size={17} /></Menu></>}</th><td>{es.length ? plurale(es.reduce((a, e) => a + e.sets.filter(isWorkSet).length, 0), 'serie', 'serie') : ''}</td><td /><td className="mn">{es.length ? it(es.reduce((a, e) => a + inVolume(e), 0)) : ''}</td></tr>
                                                    {es.map((e, i) => <Esercizio key={e.id} e={e} chiuso={chiuso} prima={prima.get(normName(e.name))} su={su === e.id} setSu={(v) => setSu(v ? e.id : null)} exDB={exDB} primo={i === 0} ultimo={i === es.length - 1} scrivi={(n) => inSed(d.id, (y) => ({ ...y, exercises: y.exercises.map((z) => (z.id === e.id ? n : z)) }), 'Esercizio modificato', `e${e.id}`)}
                                                        azioni={{ togli: () => inSed(d.id, (y) => ({ ...y, exercises: y.exercises.filter((z) => z.id !== e.id) }), `${e.name} tolto`), sposta: (v) => inSed(d.id, (y) => { const a = y.exercises.filter((z) => z.name), j = a.findIndex((z) => z.id === e.id); [a[j], a[j + v]] = [a[j + v], a[j]]; return { ...y, exercises: a }; }, 'Esercizio spostato'), ss: () => inSed(d.id, (y) => { const a = y.exercises.filter((z) => z.name), j = a.findIndex((z) => z.id === e.id); if (e.ss) return { ...y, exercises: a.map((z) => (z.ss === e.ss ? { ...z, ss: '' } : z)) }; const s = a[j + 1].ss || 'ABCDEFGH'.split('').find((c) => !a.some((z) => z.ss === c)) || 'A'; a[j] = { ...a[j], ss: s }; a[j + 1] = { ...a[j + 1], ss: s }; return { ...y, exercises: a }; }, 'Superserie modificata') }} />)}
                                                    {!chiuso && <tr className="nuova"><td colSpan={4}><Ricerca nome={`Aggiungi un esercizio a ${nome}`} segnaposto="aggiungi: panca 4x8 60 rec 90" libero cerca={(t) => cercaEsercizi(leggiEsercizio(t, { scheda: true })?.nome || t, exDB, 7)} dettaglio={(v) => v.group} onScegli={aggiungi(d)} /></td></tr>}
                                                </tbody>
                                            ); })}
                                        </table>
                                        {!chiuso && <button className="rt-p" onClick={() => sett((y) => ({ ...y, days: [...y.days, { ...blankDay(), title: `Seduta ${'ABCDEFG'[w.days.length] || w.days.length + 1}`, exercises: [] }] }), 'Seduta aggiunta')}>Aggiungi una seduta</button>}
                                    </>
                                )}
                </div>
                <aside>
                    <h2>{w.title || 'Settimana'}</h2>
                    <p className="rt-grande">{aw?.volumeLoad > 0 ? <>{it(aw.volumeLoad)}<small>kg, volume</small></> : <>{it(aw?.workSets || 0)}<small>serie</small></>}</p>
                    <p className="rt-g">{[aw?.volumeLoad > 0 && `${it(aw.workSets)} serie`, aw?.minutes > 0 && `circa ${it(aw.minutes)} min in ${plurale(aw.trainingDays, 'seduta', 'sedute')}`, aw?.kcal > 0 && `dispendio da MET circa ${it(aw.kcal)} kcal`].filter(Boolean).join(', ') || 'Si scrive una riga per esercizio.'}</p>
                    {muscoli.length > 0 && <table className="rt-tab"><thead><tr><th>Serie per gruppo</th><th /><th /></tr></thead><tbody>{muscoli.slice(0, 9).map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{it(v, 1)}</td><td className="b"><Barretta v={v} max={muscoli[0][1]} /></td></tr>)}</tbody></table>}
                    {muscoli.length > 0 && <p className="rt-g">Serie dirette più mezza serie per il lavoro indiretto.</p>}
                    {!chiuso && <div className="rt-parole"><Sel nome="Obiettivo della scheda" value={GOALS.some((g) => g.id === x.tipo) ? x.tipo : ''} onChange={(v) => sch((s) => ({ ...s, tipo: v }), 'Obiettivo della scheda modificato')} voci={[['', 'Obiettivo'], ...GOALS.map((g) => [g.id, g.label])]} /><Sel nome="Livello" value={LEVELS.some((g) => g.id === x.livello) ? x.livello : ''} onChange={(v) => sch((s) => ({ ...s, livello: v }), 'Livello modificato')} voci={[['', 'Livello'], ...LEVELS.map((g) => [g.id, g.label])]} /></div>}
                </aside>
            </div>
        </div>
    );
};
