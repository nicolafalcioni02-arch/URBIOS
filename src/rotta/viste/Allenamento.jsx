// Scheda di allenamento: versioni a sinistra, scheda che si scrive. Stesso formato di sempre (paziente.allenamento).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GOALS, LEVELS } from '../../components/patient/training/logic/science/guidelines';
import { aggiornaScheda, analisi, archivioEsercizi, blankDay, blankSet, cercaEsercizi, comune, conRiscaldamento, duplicaSettimana, esercizioDa, genId, getMassimali, isWorkSet, nomeScheda, normName, progressione, quanteSerie, salvaMassimale, schedaScelta, schedeDi, scriviSerie } from '../logic/scheda';
import { STATUSES } from '../logic/dieta';
import { confrontaSchede } from '../logic/confronto';
import { loadFromPct } from '../../components/patient/training/logic/science/oneRm';
import { memoria } from '../logic/memoria';
import { giornoBreve, it, ms, num, plurale, segno } from '../logic/base';
import { leggiEsercizio } from '../lettori/esercizi';
import { Area, Campo, Menu, Num, Ricerca, Scelta, Sel } from '../ui/parti';
import { Altro, Calcola, Chiudi, Giu, Piu, Su } from '../ui/icone';
import { Versioni } from './Alimentazione';

const nomeStato = (s) => STATUSES.find((x) => x.id === s)?.label || 'Attivo';
const copia = (x) => JSON.parse(JSON.stringify(x));
const riId = (d) => ({ ...copia(d), id: genId(), exercises: copia(d.exercises).map((e) => ({ ...e, id: genId(), sets: e.sets.map((s) => ({ ...s, id: genId() })) })) });
const COL = [['reps', 'Rip.', '8'], ['load', 'kg', ''], ['pct', '% RM', ''], ['rpe', 'RPE', ''], ['rec', 'Rec.', '']];
const TIPI = [['', 'lavoro'], ['riscaldamento', 'riscaldamento'], ['drop', 'drop'], ['defaticamento', 'defaticamento']];

const Txt = ({ value, onChange, nome, ph, varia }) => <input className="rt-cella" aria-label={nome} value={value ?? ''} placeholder={varia ? 'varia' : ph} onChange={(e) => onChange(e.target.value)} />;

const Esercizio = ({ e, chiuso, su, setSu, scrivi, azioni, massimali, primo, ultimo, exDB }) => {
    const n = e.sets.filter(isWorkSet).length, risc = e.sets.filter((s) => s.tipo === 'riscaldamento').length, rm = massimali[normName(e.name)]?.kg, pct = comune(e, 'pct');
    const [rin, setRin] = useState(false);
    return (
        <>
            <tr className={e.ss ? 'ss' : ''}>
                <td className="nome">{rin ? <Ricerca autoFocus nome="Nuovo esercizio" segnaposto={e.name} libero cerca={(q) => cercaEsercizi(q, exDB, 6)} onScegli={(v, t) => { scrivi({ ...e, name: v?.name || t, group: v?.group || e.group }); setRin(false); }} /> : <>{e.ss && <em>{e.ss}</em>}{e.name || 'Esercizio'}{(risc > 0 || e.note) && <small>{[risc && `${risc} di riscaldamento`, e.note].filter(Boolean).join(', ')}</small>}</>}</td>
                <td className="n">{chiuso ? n : <input className="rt-cella s" aria-label={`Serie di ${e.name}`} inputMode="numeric" value={n} onFocus={(x) => x.target.select()} onChange={(x) => { const v = parseInt(x.target.value.slice(-2), 10); if (v > 0 && v <= 20) scrivi(quanteSerie(e, v)); }} />}</td>
                {COL.map(([k, t, ph]) => { const v = comune(e, k); return <td key={k} className={`n ${k}`}>{chiuso ? (v === null ? e.sets.filter(isWorkSet).map((s) => s[k] || '–').join('/') : String(v).replace('.', ',')) : <Txt nome={`${t} di ${e.name}`} value={v} varia={v === null} ph={k === 'load' && rm && num(pct) ? it(loadFromPct(rm, num(pct)), 1) : ph} onChange={(x) => scrivi(scriviSerie(e, k, k === 'load' || k === 'pct' ? x.replace(',', '.') : x))} />}</td>; })}
                <td className="az"><button className="rt-ic" aria-expanded={su} aria-label={`Serie per serie: ${e.name}`} title="Serie per serie" onClick={() => setSu(!su)}>{su ? <Su size={16} /> : <Giu size={16} />}</button>{!chiuso && <Menu destra classe="rt-ic" titolo={`Azioni su ${e.name}`} voci={[{ nome: 'Cambia esercizio', fai: () => setRin(true) }, { nome: risc ? 'Togli il riscaldamento' : 'Aggiungi il riscaldamento', sotto: risc ? '' : 'serie a percentuali del carico', fai: () => scrivi(conRiscaldamento(e)) }, !ultimo && { nome: e.ss ? 'Sciogli la superserie' : 'Superserie con il successivo', fai: azioni.ss }, !primo && { nome: 'Sposta su', fai: () => azioni.sposta(-1) }, !ultimo && { nome: 'Sposta giù', fai: () => azioni.sposta(1) }, { nome: 'Togli', grave: true, fai: azioni.togli }]}><Altro size={16} /></Menu>}</td>
            </tr>
            {su && (
                <tr className="rt-equi"><td colSpan={8}>
                    <table className="rt-serie"><thead><tr><th>Serie</th>{COL.map(([k, t]) => <th key={k} className="n">{t}</th>)}<th className="n">Tempo</th><th>Tipo</th><th /></tr></thead>
                        <tbody>{e.sets.map((s, i) => <tr key={s.id}><td>{i + 1}</td>{[...COL, ['tempo', 'Tempo', '']].map(([k, t]) => <td key={k} className="n">{chiuso ? s[k] || '' : <Txt nome={`${t}, serie ${i + 1}`} value={s[k]} onChange={(x) => scrivi({ ...e, sets: e.sets.map((y) => (y.id === s.id ? { ...y, [k]: k === 'load' || k === 'pct' ? x.replace(',', '.') : x } : y)) })} />}</td>)}<td>{chiuso ? s.tipo || 'lavoro' : <Sel className="lieve" nome={`Tipo della serie ${i + 1}`} value={s.tipo || ''} voci={TIPI} onChange={(v) => scrivi({ ...e, sets: e.sets.map((y) => (y.id === s.id ? { ...y, tipo: v } : y)) })} />}</td><td>{!chiuso && e.sets.length > 1 && <button className="rt-ic" aria-label={`Togli la serie ${i + 1}`} onClick={() => scrivi({ ...e, sets: e.sets.filter((y) => y.id !== s.id) })}><Chiudi size={14} /></button>}</td></tr>)}</tbody>
                    </table>
                    {!chiuso && <><button className="rt-t" onClick={() => scrivi({ ...e, sets: [...e.sets, { ...(e.sets[e.sets.length - 1] || blankSet()), id: genId() }] })}><Piu size={14} />Serie</button><Area aria-label={`Note su ${e.name}`} placeholder="Note sull’esercizio, finiscono nella stampa" value={e.note} onChange={(t) => scrivi({ ...e, note: t })} /></>}
                </td></tr>
            )}
        </>
    );
};

const MODELLI = [['lineare', 'Lineare'], ['doppia', 'Doppia'], ['onda531', '5/3/1'], ['rpe', 'RPE']];
const COSA = { lineare: 'Il carico sale ogni settimana del valore scritto qui.', doppia: 'Con un intervallo di ripetizioni (8-12): una ripetizione in più a settimana; al massimo dell’intervallo sale il carico.', onda531: 'Percentuali 5/3/1 sul primo esercizio di ogni seduta; gli altri seguono la lineare. Serve il massimale.', rpe: 'L’RPE scritto sale di 0,5 a settimana.' };
const Progressione = ({ settimana, onFai, onChiudi }) => {
    const [m, setM] = useState('lineare'), [n, setN] = useState(4), [x, setX] = useState(2.5), [u, setU] = useState('pct'), [scarico, setS] = useState(false);
    return (
        <div className="rt-prog">
            <h3>Settimane successive a «{settimana.title}»</h3>
            <Scelta nome="Modello" voci={MODELLI} value={m} onChange={setM} />
            <p className="rt-fonte">{COSA[m]}</p>
            <div className="rt-tre"><Campo nome="Settimane in tutto"><Num nome="Settimane in tutto" value={n} onChange={setN} /></Campo><Campo nome="Aumento a settimana"><Num nome="Aumento a settimana" u={u === 'pct' ? '%' : 'kg'} value={x} onChange={setX} /></Campo><div className="rt-campo"><span>Unità</span><Scelta nome="Unità" voci={[['pct', '%'], ['kg', 'kg']]} value={u} onChange={setU} /></div></div>
            <label className="rt-interruttore"><input type="checkbox" checked={scarico} onChange={(e) => setS(e.target.checked)} /><span>Ultima settimana di scarico<small>serie × 0,6, carico × 0,9</small></span></label>
            <p><button className="rt-b pieno" disabled={!(n >= 2 && n <= 16) || x === null} onClick={() => onFai({ modello: m, settimane: Math.round(n), aumento: x, unita: u, scarico })}>Scrivi le settimane</button><button className="rt-b" onClick={onChiudi}>Annulla</button></p>
            <p className="rt-fonte">Carichi arrotondati a 2,5 kg. Le settimane dopo questa vengono riscritte.</p>
        </div>
    );
};

const Confronto = ({ p, a, b }) => {
    const [ia, setIa] = useState(a.weeks.length - 1), [ib, setIb] = useState(0);
    const A = Math.min(ia, a.weeks.length - 1), B = Math.min(ib, b.weeks.length - 1), c = confrontaSchede(p, a, b, A, B);
    const s = (x) => (x ? [x.testo.serie, x.testo.load && `${x.testo.load.replace(/\./g, ',')} kg`, x.testo.pct && `${x.testo.pct}%`, x.testo.rpe && `RPE ${x.testo.rpe}`].filter(Boolean).join(', ') : '');
    const w = (x) => x.weeks.map((y, i) => [String(i), y.title || `Settimana ${i + 1}`]);
    return (
        <div className="rt-confronto">
            <table><thead><tr><th /><th>{nomeScheda(a)}<small>{giornoBreve(a.t)}</small><Sel className="lieve" nome="Settimana della prima scheda" value={String(A)} voci={w(a)} onChange={(v) => setIa(+v)} /></th><th>{nomeScheda(b)}<small>{giornoBreve(b.t)}</small><Sel className="lieve" nome="Settimana della seconda scheda" value={String(B)} voci={w(b)} onChange={(v) => setIb(+v)} /></th><th className="n">Differenza</th></tr></thead>
                <tbody>{c.righe.map((r) => <tr key={r.k}><td>{r.nome}</td><td>{r.a === null ? '' : `${it(r.a)} ${r.u}`}</td><td>{r.b === null ? '' : `${it(r.b)} ${r.u}`}</td><td className="n">{r.a !== null && r.b !== null ? (Math.round(r.b - r.a) ? `${segno(r.b - r.a, 0)} ${r.u}` : 'uguale') : ''}</td></tr>)}</tbody>
                <tbody>{c.esercizi.map((x) => <tr key={x.nome}><td>{x.nome}</td><td>{s(x.a)}</td><td>{s(x.b)}</td><td className="n">{!x.a ? 'aggiunto' : !x.b ? 'tolto' : x.a.kg && x.b.kg ? (x.a.kg === x.b.kg ? 'stesso carico' : `${segno(x.b.kg - x.a.kg, 1)} kg`) : ''}</td></tr>)}</tbody>
            </table>
        </div>
    );
};

const Massimali = ({ p, modifica, exDB, apri }) => {
    const l = Object.entries(getMassimali(p)), [nome, setNome] = useState(''), [kg, setKg] = useState(null);
    const salva = () => { if (nome && kg > 0) { modifica((q) => salvaMassimale(q, nome, kg), `Massimale di ${nome} salvato`); setNome(''); setKg(null); } };
    return (
        <section><h2>Massimali</h2>
            {l.map(([k, m]) => <div className="rt-integ due" key={k}><span>{m.name}<small>{[giornoBreve(m.date), m.method].filter(Boolean).join(', ')}</small></span><Num nome={`Massimale di ${m.name}`} u="kg" value={m.kg} onChange={(v) => v > 0 && modifica((q) => salvaMassimale(q, m.name, v), 'Massimale modificato', `rm${k}`)} /><button className="rt-ic" aria-label={`Togli il massimale di ${m.name}`} onClick={() => modifica((q) => salvaMassimale(q, m.name, 0), 'Massimale tolto')}><Chiudi size={15} /></button></div>)}
            <div className="rt-integ due">{nome ? <button className="rt-scelto" onClick={() => setNome('')}>{nome}</button> : <Ricerca nome="Esercizio del massimale" segnaposto="Aggiungi un massimale: esercizio" libero cerca={(q) => cercaEsercizi(q, exDB, 6)} onScegli={(v, t) => setNome(v?.name || t)} />}<Num nome="Chili" u="kg" value={kg} onChange={setKg} onKeyDown={(e) => e.key === 'Enter' && salva()} /><button className="rt-ic" aria-label="Salva il massimale" disabled={!nome || !kg} onClick={salva}><Piu size={16} /></button></div>
            <button className="rt-t" onClick={() => apri('calcoli', { quale: 'massimale' })}><Calcola size={14} />Stimalo da un carico e dalle ripetizioni</button>
        </section>
    );
};

export const Allenamento = ({ p, db, scelto, setScelto, modifica, nuova, versione, apri, elimina }) => {
    const schede = useMemo(() => schedeDi(p), [p]), exDB = archivioEsercizi(db), massimali = getMassimali(p);
    const x = schedaScelta(p, scelto);
    const [wid, setWid] = useState(null), [su, setSu] = useState(null), [prog, setProg] = useState(false), [conf, setConf] = useState(null), [corr, setCorr] = useState(null), [chiedi, setChiedi] = useState(false);
    const caselle = useRef({});
    useEffect(() => { setConf(null); setSu(null); setProg(false); setChiedi(false); setWid(null); }, [x?.id]);
    const an = useMemo(() => (x ? analisi(p, x) : null), [x?.weeks, p.allenamento?.massimali]); // eslint-disable-line react-hooks/exhaustive-deps
    const est = memoria(p).esterni.filter((e) => e.ambito === 'allenamento').map((e) => ({ id: e.id, t: ms(e.da), nome: e.tipo || 'Allenamento esterno', riga: [`dal ${giornoBreve(e.da)}`, num(e.sedute) > 0 && `${e.sedute} a settimana`, 'dato esterno'].filter(Boolean).join(', ') }));
    const rail = <Versioni voci={schede.map((s) => ({ id: s.id, t: s.t, nome: nomeScheda(s), riga: [giornoBreve(s.t), plurale(s.weeks.length, 'settimana', 'settimane'), nomeStato(s.stato).toLowerCase()].join(', ') }))} scelto={x?.id} onScegli={setScelto} onNuovo={nuova} testoNuovo="Nuova scheda" esterni={est} apriEsterno={(id) => apri('esterno', { id })} />;
    if (!x) return <div className="rt-lavoro">{rail}<div className="rt-foglio"><h1 className="rt-frase">Nessuna scheda costruita qui.</h1><p className="rt-fonte">{est.length ? 'C’è un dato inserito da te, da professionista esterno: aprilo per costruirci sopra una scheda.' : 'Si scrive una riga per esercizio: «panca 4x8 60 rec 90».'}</p><button className="rt-b pieno" onClick={nuova}>Nuova scheda</button></div></div>;

    const chiuso = !x.bozza && corr !== x.id, iw = Math.max(0, x.weeks.findIndex((w) => w.id === wid)), w = x.weeks[iw], aw = an?.weeks?.[iw];
    const sch = (fn, testo, k) => modifica((q) => aggiornaScheda(q, x.id, fn), testo, k && `${x.id}-${k}`);
    const sett = (fn, testo, k) => sch((s) => ({ ...s, weeks: s.weeks.map((y) => (y.id === w.id ? fn(y) : y)) }), testo, k);
    const sed = (id, fn, testo, k) => sett((y) => ({ ...y, days: y.days.map((d) => (d.id === id ? fn(d) : d)) }), testo, k);
    const altre = schede.filter((s) => s.id !== x.id && !s.vuota), vs = altre.find((s) => s.id === conf);
    const muscoli = Object.entries(aw?.muscles || {}).map(([k, m]) => [k, m.weighted ?? m.direct]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);

    return (
        <div className="rt-lavoro">
            {rail}
            <div className="rt-foglio">
                <header className="rt-titolo">
                    <div>
                        <input className="rt-nomepiano" aria-label="Nome della scheda" value={x.titolo || ''} placeholder="Scheda senza nome" readOnly={chiuso} onChange={(e) => sch((s) => ({ ...s, titolo: e.target.value }), 'Nome modificato', 'nome')} />
                        <p><span>Dal</span> <input type="date" aria-label="In uso dal" value={x.iso} readOnly={chiuso} onChange={(e) => e.target.value && sch((s) => ({ ...s, data: e.target.value }), 'Data modificata', 'data')} />
                            <Sel nome="Stato della scheda" className="lieve" value={x.stato === 'created' ? 'active' : x.stato || 'active'} onChange={(v) => { sch((s) => ({ ...s, stato: v }), `Scheda: ${nomeStato(v).toLowerCase()}`); setCorr(null); }} voci={STATUSES.filter((s) => s.id !== 'todo' || x.stato === 'todo').map((s) => [s.id, s.label])} />
                            {!chiuso && <><Sel nome="Obiettivo della scheda" className="lieve" value={GOALS.some((g) => g.id === x.tipo) ? x.tipo : ''} onChange={(v) => sch((s) => ({ ...s, tipo: v }), 'Obiettivo della scheda modificato')} voci={[['', 'Obiettivo'], ...GOALS.map((g) => [g.id, g.label])]} /><Sel nome="Livello" className="lieve" value={LEVELS.some((g) => g.id === x.livello) ? x.livello : ''} onChange={(v) => sch((s) => ({ ...s, livello: v }), 'Livello modificato')} voci={[['', 'Livello'], ...LEVELS.map((g) => [g.id, g.label])]} /></>}
                        </p>
                    </div>
                    <div className="rt-azioni">
                        {chiuso && <button className="rt-b pieno" onClick={() => versione(x)}>Nuova versione</button>}
                        <Menu destra classe="rt-ic" titolo="Altre azioni sulla scheda" voci={[!chiuso && { nome: 'Nuova versione', fai: () => versione(x) }, chiuso && { nome: 'Correggi questa scheda', sotto: 'senza creare una versione', fai: () => setCorr(x.id) }, altre.length > 0 && { nome: 'Confronta con un’altra', fai: () => setConf(altre[altre.length - 1].id) }, { nome: 'Elimina', grave: true, fai: () => setChiedi(true) }]}><Altro /></Menu>
                    </div>
                </header>
                {chiedi && <p className="rt-chiedi" role="alert">Eliminare «{nomeScheda(x)}»? <button className="rt-b grave" onClick={() => elimina(x)}>Sì, elimina</button><button className="rt-b" onClick={() => setChiedi(false)}>No</button></p>}
                {chiuso && <p className="rt-fonte">Questa scheda è in stato «{nomeStato(x.stato).toLowerCase()}»: si legge. Per cambiarla si parte da una nuova versione, così la precedente resta nello storico.</p>}
                {vs && <section><div className="rt-riga-conf"><Sel nome="Confronta con" value={conf} onChange={setConf} voci={altre.map((s) => [s.id, `${nomeScheda(s)}, ${giornoBreve(s.t)}`])} /><button className="rt-b" onClick={() => setConf(null)}>Chiudi il confronto</button></div><Confronto key={conf} p={p} a={vs.t <= x.t ? vs : x} b={vs.t <= x.t ? x : vs} /></section>}

                <div className="rt-giorni" role="tablist" aria-label="Settimane">
                    {x.weeks.map((y, i) => <button key={y.id} role="tab" aria-selected={y.id === w.id} onClick={() => setWid(y.id)}>{y.title || `Settimana ${i + 1}`}{y.kind === 'deload' && !/scarico/i.test(y.title) && <small> scarico</small>}</button>)}
                    {!chiuso && <Menu etichetta={<><Piu size={15} />Settimane</>} classe="rt-t" voci={[{ nome: `Copia di «${w.title}»`, fai: () => sch((s) => duplicaSettimana(s, w.id), 'Settimana copiata') }, { nome: 'Progressione', sotto: 'scrive le settimane successive', fai: () => setProg(true) }, { nome: w.kind === 'deload' ? 'Non è più di scarico' : 'Segna come scarico', fai: () => sett((y) => ({ ...y, kind: y.kind === 'deload' ? '' : 'deload' }), 'Settimana modificata') }, x.weeks.length > 1 && { nome: 'Elimina la settimana', grave: true, fai: () => sch((s) => ({ ...s, weeks: s.weeks.filter((y) => y.id !== w.id) }), 'Settimana eliminata') }]} />}
                </div>
                {prog && !chiuso && <Progressione settimana={w} onChiudi={() => setProg(false)} onFai={(o) => { sch((s) => progressione(s, w.id, o, massimali), `${o.settimane} settimane scritte`); setProg(false); }} />}
                {aw && <p className="rt-totale"><b>{aw.workSets}</b> serie di lavoro{aw.volumeLoad > 0 && <span>volume {it(aw.volumeLoad)} kg</span>}{aw.minutes > 0 && <span>circa {it(aw.minutes)} min in {plurale(aw.trainingDays, 'seduta', 'sedute')}</span>}{aw.kcal > 0 && <span>circa {it(aw.kcal)} kcal (MET)</span>}</p>}

                {w.days.map((d, di) => (
                    <table className="rt-menu-giorno scheda" key={d.id}>
                        <thead><tr><th>{chiuso ? d.title || `Seduta ${di + 1}` : <input aria-label="Nome della seduta" value={d.title} placeholder={`Seduta ${di + 1}`} onChange={(e) => sed(d.id, (y) => ({ ...y, title: e.target.value }), 'Nome modificato', `s${d.id}`)} />}</th><th className="n">Serie</th>{COL.map(([k, t]) => <th key={k} className={`n ${k}`}>{t}</th>)}<th className="az">{!chiuso && <Menu destra classe="rt-ic" titolo={`Azioni su ${d.title || 'questa seduta'}`} voci={[{ nome: 'Copia la seduta', fai: () => sett((y) => ({ ...y, days: [...y.days, riId(d)] }), 'Seduta copiata') }, di > 0 && { nome: 'Sposta su', fai: () => sett((y) => { const l = [...y.days]; [l[di - 1], l[di]] = [l[di], l[di - 1]]; return { ...y, days: l }; }, 'Seduta spostata') }, w.days.length > 1 && { nome: 'Elimina la seduta', grave: true, fai: () => sett((y) => ({ ...y, days: y.days.filter((z) => z.id !== d.id) }), 'Seduta eliminata') }]}><Altro size={16} /></Menu>}</th></tr></thead>
                        <tbody>
                            {d.exercises.filter((e) => !chiuso || e.name).map((e, i, l) => <Esercizio key={e.id} e={e} chiuso={chiuso} su={su === e.id} setSu={(v) => setSu(v ? e.id : null)} massimali={massimali} exDB={exDB} primo={i === 0} ultimo={i === l.length - 1} scrivi={(n) => sed(d.id, (y) => ({ ...y, exercises: y.exercises.map((z) => (z.id === e.id ? n : z)) }), 'Esercizio modificato', `e${e.id}`)}
                                azioni={{ togli: () => sed(d.id, (y) => ({ ...y, exercises: y.exercises.filter((z) => z.id !== e.id) }), `${e.name} tolto`), sposta: (v) => sed(d.id, (y) => { const a = [...y.exercises], j = a.findIndex((z) => z.id === e.id); [a[j], a[j + v]] = [a[j + v], a[j]]; return { ...y, exercises: a }; }, 'Esercizio spostato'), ss: () => sed(d.id, (y) => { const a = [...y.exercises], j = a.findIndex((z) => z.id === e.id); if (e.ss) return { ...y, exercises: a.map((z) => (z.ss === e.ss ? { ...z, ss: '' } : z)) }; const s = a[j + 1].ss || 'ABCDEFGH'.split('').find((c) => !a.some((z) => z.ss === c)) || 'A'; a[j] = { ...a[j], ss: s }; a[j + 1] = { ...a[j + 1], ss: s }; return { ...y, exercises: a }; }, 'Superserie modificata') }} />)}
                            {!chiuso && <tr className="nuova"><td colSpan={8}><Ricerca ref={(el) => { caselle.current[d.id] = el; }} nome={`Aggiungi un esercizio a ${d.title || 'questa seduta'}`} segnaposto="Aggiungi, per esempio: panca 4x8 60 rec 90" libero cerca={(t) => cercaEsercizi(leggiEsercizio(t, { scheda: true })?.nome || t, exDB, 7)} dettaglio={(v) => v.group} onScegli={(v, t) => { const letto = leggiEsercizio(t, { scheda: true }) || { nome: t, serie: [] }, e = esercizioDa(v ? { ...letto, nome: v.name } : letto, exDB); sed(d.id, (y) => ({ ...y, exercises: [...y.exercises.filter((z) => z.name), v ? { ...e, name: v.name, group: v.group || e.group } : e] }), `${v?.name || letto.nome} aggiunto`); }} /></td></tr>}
                        </tbody>
                    </table>
                ))}
                {!chiuso && <button className="rt-b" onClick={() => sett((y) => ({ ...y, days: [...y.days, { ...blankDay(), title: `Seduta ${'ABCDEFG'[y.days.length] || y.days.length + 1}`, exercises: [] }] }), 'Seduta aggiunta')}><Piu size={16} />Seduta</button>}

                <div className="rt-coda">
                    {muscoli.length > 0 && <details className="rt-dett"><summary>Serie per gruppo muscolare</summary><table className="rt-formule"><tbody>{muscoli.map(([k, v]) => <tr key={k}><td>{k}</td><td className="n">{it(v, 1)}</td></tr>)}</tbody></table><p className="rt-fonte">Serie dirette più mezza serie per il lavoro indiretto, nella settimana aperta.</p></details>}
                    <Massimali p={p} modifica={modifica} exDB={exDB} apri={apri} />
                </div>
            </div>
        </div>
    );
};
