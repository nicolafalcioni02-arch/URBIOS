// Calcoli rapidi: campi già pieni con i dati del paziente (si cambiano), risultato, formula e fonte in una riga, «usa nel piano».
import React, { useMemo, useState } from 'react';
import * as C from '../logic/calcoli';
import { indici, misura, tacche } from '../logic/corpo';
import { indicatori, visiteMisurate } from '../logic/quadro';
import { archivioAlimenti, inVigore, pianiDieta } from '../logic/dieta';
import { archivioEsercizi, cercaEsercizi, getMassimali, schedeDi } from '../logic/scheda';
import { memoria } from '../logic/memoria';
import { cerca } from '../lettori/abbina';
import { foodValues } from '../../ai/foodMatcher';
import { calculateIdealWeight, getAdjustedWeight } from '../../components/patient/diet/logic/clinicalFormulas';
import { etaAl, giornoBreve, it, num, segno, sessoDi } from '../logic/base';
import { Campo, Num, Pannello, Ricerca, Scelta, Sel } from '../ui/parti';
import { macro, Tratto } from '../ui/tratti';

const Esito = ({ v, u, nota, children }) => <div className="rt-risultato"><output><b>{v}</b>{u && <span>{u}</span>}</output>{nota && <p>{nota}</p>}{children}</div>;
const Fonte = ({ children }) => <p className="rt-g">{children}</p>;

const Energia = ({ d, set, onUsa }) => {
    const [laf, setLaf] = useState(1.4), [formula, setFormula] = useState('mifflin'), [quale, setQuale] = useState('actual');
    const [variazione, setVar] = useState(0), [att, setAtt] = useState(''), [min, setMin] = useState(60), [volte, setVolte] = useState(3);
    const tutte = C.metabolismi({ ...d, quale }), f = tutte.find((x) => x.id === formula && x.kcal) || tutte.find((x) => x.kcal);
    const all = att ? C.dispendio({ attivita: att, kg: d.peso, minuti: min, volte }) : null;
    const r = f && C.fabbisogno({ rmr: f.kcal, laf, allenamento: all?.giorno || 0, variazione });
    const kg = C.pesoUsato({ sesso: d.sesso, peso: num(d.peso), altezza: num(d.altezza), quale });
    return (
        <>
            <div className="rt-campi">
                <Campo nome="Peso"><Num nome="Peso" u="kg" value={d.peso} onChange={set('peso')} /></Campo><Campo nome="Altezza"><Num nome="Altezza" u="cm" value={d.altezza} onChange={set('altezza')} /></Campo>
                <Campo nome="Età"><Num nome="Età" u="anni" value={d.eta} onChange={set('eta')} /></Campo><Campo nome="Massa grassa"><Num nome="Massa grassa" u="%" value={d.fm} onChange={set('fm')} /></Campo>
                <div className="rt-campo"><span>Sesso nella formula</span><Scelta nome="Sesso" voci={[['F', 'F'], ['M', 'M']]} value={d.sesso} onChange={set('sesso')} /></div>
                <Campo nome="Peso usato" sotto={quale === 'actual' ? '' : `${it(kg, 1)} kg`}><Sel nome="Peso usato" value={quale} onChange={setQuale} voci={C.PESI} /></Campo>
            </div>
            <div className="rt-formule" role="radiogroup" aria-label="Metabolismo a riposo, formule a confronto">
                {tutte.map((x) => <button type="button" key={x.id} role="radio" aria-checked={f?.id === x.id} disabled={!x.kcal} onClick={() => setFormula(x.id)}><span>{x.nome}</span>{x.kcal ? <><Tratto v={x.kcal} max={Math.max(...tutte.map((y) => y.kcal || 0))} fino /><b>{it(x.kcal)}</b></> : <small>{x.manca}</small>}</button>)}
            </div>
            {f && <Fonte>{f.scritta}. {f.fonte}.</Fonte>}
            <div className="rt-campi">
                <Campo nome="Livello di attività (LAF)"><Num nome="Livello di attività" value={laf} onChange={setLaf} /></Campo>
                <Campo nome="Variazione scritta da te"><Num nome="Variazione" u="kcal" value={variazione} onChange={setVar} /></Campo>
            </div>
            <Fonte>Tacche LAF: {C.PAL.fonte}.</Fonte>
            <Campo nome="Allenamento contato a parte"><Sel nome="Attività" value={att} onChange={setAtt} voci={[['', 'Già compreso nel LAF'], ...C.MET_ACTIVITIES.map((x) => [x.id, x.label])]} /></Campo>
            {att && <><div className="rt-campi"><Campo nome="Durata"><Num nome="Durata" u="min" value={min} onChange={setMin} /></Campo><Campo nome="Volte a settimana"><Num nome="Volte a settimana" value={volte} onChange={setVolte} /></Campo></div><Fonte>{all ? `${it(all.met, 1)} MET, ${it(all.seduta)} kcal nette a seduta (Compendium, 2011). ` : ''}Se il LAF comprende già questo allenamento, qui verrebbe contato due volte.</Fonte></>}
            {r && (
                <Esito v={it(r.tot)} u="kcal al giorno" nota={[`${it(r.rmr)} a riposo`, `${segno(r.attivita, 0)} attività`, r.allenamento ? `${segno(r.allenamento, 0)} allenamento` : '', r.variazione ? `${segno(r.variazione, 0)} variazione` : ''].filter(Boolean).join(', ')}>
                    <button className="rt-p" onClick={() => onUsa({ kcal: r.tot, calc: { formula: C.idApp(f.id, num(d.eta)), laf: num(laf), weight: num(d.peso), height: num(d.altezza) || '', age: num(d.eta) ?? '', sex: d.sesso, weightTarget: quale, fatPct: num(d.fm) || '' } })}>Usa nel piano</button>
                </Esito>
            )}
        </>
    );
};

const Macro = ({ d, set, piano, onUsa }) => {
    const [modo, setModo] = useState('pct'), [kcal, setKcal] = useState(piano?.kcal || 2000);
    const m = piano?.macro || { c: 50, p: 20, f: 30 };
    const [v, setV] = useState({ pct: m, g: { c: null, p: null, f: null }, gkg: { c: null, p: null, f: null } });
    const r = C.ripartisci({ modo, kcal, kg: d.peso, ...v[modo] }), u = { pct: '%', g: 'g', gkg: 'g/kg' }[modo];
    const cambia = (n) => { if (r) setV({ ...v, [n]: v[n].p === null || n === 'pct' ? (n === 'pct' ? r.pct : n === 'g' ? Object.fromEntries(Object.entries(r.g).map(([k, x]) => [k, Math.round(x)])) : r.perKg ? Object.fromEntries(Object.entries(r.perKg).map(([k, x]) => [k, Math.round(x * 100) / 100])) : v[n]) : v[n] }); setModo(n); };
    return (
        <>
            <Scelta nome="Come si scrivono" voci={[['pct', 'Percentuali'], ['gkg', 'Grammi per kg'], ['g', 'Grammi']]} value={modo} onChange={cambia} />
            <div className="rt-campi"><Campo nome="Energia" sotto={modo === 'pct' ? '' : 'per ricavare un macro lasciato vuoto'}><Num nome="Energia" u="kcal" value={kcal} onChange={setKcal} /></Campo><Campo nome="Peso"><Num nome="Peso" u="kg" value={d.peso} onChange={set('peso')} /></Campo></div>
            <div className="rt-campi">{[['p', 'Proteine'], ['c', 'Carboidrati'], ['f', 'Grassi']].map(([k, n]) => <Campo key={k} nome={n}><Num key={modo} nome={n} u={u} value={v[modo][k]} onChange={(x) => setV({ ...v, [modo]: { ...v[modo], [k]: x } })} placeholder={r?.resto === k ? it(modo === 'g' ? r.g[k] : r.perKg?.[k], modo === 'g' ? 0 : 2) : ''} /></Campo>)}</div>
            {r && r.somma !== 100 && <p className="rt-errore">Le percentuali sommano {it(r.somma)}, non 100.</p>}
            {r && (
                <Esito v={it(modo === 'pct' && r.somma === 100 ? num(kcal) : r.tot)} u="kcal al giorno">
                    <Tratto parti={macro(r.g)} max={r.tot} /><table className="rt-tab"><tbody>{[['p', 'Proteine', 4], ['c', 'Carboidrati', 4], ['f', 'Grassi', 9]].map(([k, n, e]) => <tr key={k}><td>{n}</td><td className="n"><b>{it(r.g[k])} g</b></td><td className="n">{it(r.g[k] * e)} kcal</td><td className="n">{r.pct[k]}%</td>{r.perKg && <td className="n">{it(r.perKg[k], 2)} g/kg</td>}</tr>)}</tbody></table>
                    <button className="rt-p" disabled={r.somma !== 100} onClick={() => onUsa({ kcal: r.tot, macro: modo === 'pct' ? { c: num(v.pct.c) || 0, p: num(v.pct.p) || 0, f: num(v.pct.f) || 0 } : r.pct })}>Usa nel piano</button>
                </Esito>
            )}
            <Fonte>4 kcal per grammo di proteine e carboidrati, 9 di grassi (fattori di Atwater). Nel piano le percentuali sono intere.</Fonte>
        </>
    );
};

const Scenario = ({ piano, onUsa }) => {
    const [verso, setVerso] = useState('kcal'), [k, setK] = useState(-300), [kg, setKg] = useState(-2), [s, setS] = useState(8);
    const r = verso === 'kcal' ? C.daEnergia(k, s) : verso === 'kg' ? C.daPeso(kg, s) : C.durata(kg, k);
    return (
        <>
            <Scelta nome="Cosa si calcola" voci={[['kcal', 'Da kcal a kg'], ['kg', 'Da kg a kcal'], ['tempo', 'Quante settimane']]} value={verso} onChange={setVerso} />
            <div className="rt-campi">
                {verso !== 'kg' && <Campo nome="Variazione di energia"><Num nome="Variazione di energia" u="kcal/g" value={k} onChange={setK} /></Campo>}
                {verso !== 'kcal' && <Campo nome="Variazione di peso"><Num nome="Variazione di peso" u="kg" value={kg} onChange={setKg} /></Campo>}
                {verso !== 'tempo' && <Campo nome="Durata"><Num nome="Durata" u="settimane" value={s} onChange={setS} /></Campo>}
            </div>
            {r !== null && Number.isFinite(r) ? (
                <Esito v={verso === 'tempo' ? it(r, 1) : segno(r, verso === 'kcal' ? 1 : 0)} u={verso === 'kcal' ? 'kg' : verso === 'kg' ? 'kcal al giorno' : 'settimane'} nota="Risultato aritmetico dei valori scritti qui sopra. Non è una previsione.">
                    {verso === 'kg' && piano?.kcal && <button className="rt-p" disabled={piano.kcal + r < 1} onClick={() => onUsa({ kcal: piano.kcal + r })}>Usa nel piano: {it(piano.kcal)} {segno(r, 0)} = {it(piano.kcal + r)} kcal</button>}
                </Esito>
            ) : <Fonte>{verso === 'tempo' ? 'Le due variazioni hanno segno opposto, oppure una è zero.' : 'Scrivi i valori.'}</Fonte>}
            <Fonte>{C.FONTE_KG}. Nella realtà il dispendio cambia nel tempo.</Fonte>
        </>
    );
};

const Indici = ({ d, set }) => {
    const x = { peso: num(d.peso), altezza: num(d.altezza), fm: num(d.fm), vita: num(d.vita), fianchi: num(d.fianchi) }, I = indici(x), l = x.altezza ? calculateIdealWeight(d.sesso, x.altezza) : null;
    const righe = [['IMC', I.imc, 'kg/m²', 1, 'imc', 'peso ÷ altezza²'], ['Vita/altezza', I.whtr, '', 2, 'whtr', 'vita ÷ altezza'], ['Vita/fianchi', I.whr, '', 2, 'whr', 'vita ÷ fianchi'], ['FFMI', I.ffmi, 'kg/m²', 1, '', 'massa magra ÷ altezza²'], ['FMI', I.fmi, 'kg/m²', 1, '', 'massa grassa ÷ altezza²']].filter((r) => r[1]);
    return (
        <>
            <div className="rt-campi">{[['peso', 'Peso', 'kg'], ['altezza', 'Altezza', 'cm'], ['vita', 'Vita', 'cm'], ['fianchi', 'Fianchi', 'cm'], ['fm', 'Massa grassa', '%']].map(([k, n, u]) => <Campo key={k} nome={n}><Num nome={n} u={u} value={d[k]} onChange={set(k)} /></Campo>)}</div>
            <dl className="rt-esito">{righe.map(([n, v, u, dec, k, f]) => { const t = k && tacche(k, d.sesso); return <div key={n}><dt>{n}<small>{f}{t ? `; riferimenti ${t.v.map((y) => it(y, 2)).join(', ')}, ${t.fonte}` : ''}</small></dt><dd>{it(v, dec)} {u}</dd></div>; })}
                {l > 0 && <><div><dt>Peso secondo Lorentz<small>altezza − 100 − (altezza − 150) ÷ {d.sesso === 'M' ? 4 : 2} (Lorentz, 1929)</small></dt><dd>{it(l, 1)} kg</dd></div>{x.peso > 0 && <div><dt>Peso aggiustato<small>Lorentz + 0,25 × (attuale − Lorentz) (Wilkens, 1984)</small></dt><dd>{it(getAdjustedWeight(x.peso, l), 1)} kg</dd></div>}</>}</dl>
        </>
    );
};

const Acqua = ({ d, set }) => {
    const [ml, setMl] = useState(30), kg = num(d.peso);
    return (
        <>
            <div className="rt-campi"><Campo nome="Peso"><Num nome="Peso" u="kg" value={d.peso} onChange={set('peso')} /></Campo><Campo nome="Quota scelta da te"><Num nome="Millilitri per kg" u="ml/kg" value={ml} onChange={setMl} /></Campo></div>
            {kg > 0 && ml > 0 && <Esito v={it((kg * ml) / 1000, 1)} u="litri al giorno" nota={`${it(kg, 1)} kg × ${it(ml)} ml`} />}
            <Fonte>Riferimento: {it(C.ACQUA[d.sesso] / 1000, 1)} l al giorno, {C.ACQUA.fonte}.</Fonte>
        </>
    );
};

const Equivalenze = ({ foodDB }) => {
    const [a, setA] = useState(null), [b, setB] = useState(null), [g, setG] = useState(100), [per, setPer] = useState('kcal');
    const va = a && foodValues(a), vb = b && foodValues(b), r = va && vb && C.equivalenti(va, g, vb, per), q = (x) => cerca(x, foodDB, 6), kcal = (v) => `${it(foodValues(v).kcal)} kcal`;
    return (
        <>
            <Campo nome="Alimento di partenza">{a ? <button type="button" className="rt-scelto" onClick={() => setA(null)}>{a.name}</button> : <Ricerca data-inizio="" nome="Alimento di partenza" segnaposto="riso" cerca={q} dettaglio={kcal} onScegli={setA} />}</Campo>
            <div className="rt-campi"><Campo nome="Grammi"><Num nome="Grammi" u="g" value={g} onChange={setG} /></Campo><Campo nome="A parità di"><Sel nome="A parità di" value={per} onChange={setPer} voci={[['kcal', 'energia'], ['c', 'carboidrati'], ['p', 'proteine'], ['f', 'grassi']]} /></Campo></div>
            <Campo nome="Alimento di arrivo">{b ? <button type="button" className="rt-scelto" onClick={() => setB(null)}>{b.name}</button> : <Ricerca nome="Alimento di arrivo" segnaposto="pane" cerca={q} dettaglio={kcal} onScegli={setB} />}</Campo>
            {a && b && (r ? <Esito v={it(r)} u="g" nota={`${it(g)} g di ${a.name}: ${it((va.kcal * g) / 100)} kcal. ${it(r)} g di ${b.name}: ${it((vb.kcal * r) / 100)} kcal.`} /> : <Fonte>{b.name} non contiene {{ c: 'carboidrati', p: 'proteine', f: 'grassi', kcal: 'energia' }[per]} in archivio.</Fonte>)}
            <Fonte>Valori per 100 g dell’archivio alimenti di URBIOS.</Fonte>
        </>
    );
};

const Massimale = ({ inizio, exDB, onMassimale }) => {
    const [kg, setKg] = useState(inizio?.kg ?? null), [reps, setReps] = useState(inizio?.reps ?? 5), [nome, setNome] = useState(inizio?.esercizio || '');
    const r = kg > 0 && reps > 0 ? C.massimale(kg, reps) : null, v = r ? Object.values(r.byFormula) : [];
    return (
        <>
            <Campo nome="Esercizio" sotto="facoltativo, serve a salvarlo">{nome ? <button type="button" className="rt-scelto" onClick={() => setNome('')}>{nome}</button> : <Ricerca nome="Esercizio" segnaposto="panca piana" libero cerca={(q) => cercaEsercizi(q, exDB, 6)} onScegli={(x, t) => setNome(x?.name || t)} />}</Campo>
            <div className="rt-campi"><Campo nome="Carico"><Num data-inizio="" nome="Carico" u="kg" value={kg} onChange={setKg} /></Campo><Campo nome="Ripetizioni"><Num nome="Ripetizioni" value={reps} onChange={setReps} /></Campo></div>
            {r && (
                <Esito v={it(r.average, 1)} u="kg" nota={`Media di ${v.length} formule, da ${it(Math.min(...v), 1)} a ${it(Math.max(...v), 1)} kg.${r.reliable ? '' : ' Oltre 10 ripetizioni le formule si allontanano tra loro.'}`}>
                    {nome && <button className="rt-p" onClick={() => onMassimale(nome, Math.round(r.average * 10) / 10, `stimato da ${it(kg, 1)} kg × ${reps}`)}>Salva come massimale</button>}
                </Esito>
            )}
            {r && <details className="rt-dett"><summary>Formula per formula e percentuali</summary><table className="rt-tab"><tbody>{Object.entries(r.byFormula).map(([k, x]) => <tr key={k}><td>{k}</td><td className="n">{it(x, 1)} kg</td></tr>)}</tbody></table><table className="rt-tab"><thead><tr><th>Ripetizioni</th><th className="n">%</th><th className="n">Carico</th></tr></thead><tbody>{C.tabella(r.average).map((x) => <tr key={x.reps}><td>{x.reps}</td><td className="n">{it(x.pct)}</td><td className="n">{it(x.load, 1)} kg</td></tr>)}</tbody></table></details>}
            <Fonte>Epley 1985, Brzycki 1993, Lander 1985, Lombardi 1989, Mayhew 1992, O’Conner 1989, Wathan 1994.</Fonte>
        </>
    );
};
const Percentuali = ({ massimali }) => {
    const l = Object.entries(massimali), [chi, setChi] = useState(l[0]?.[0] || ''), [rm, setRm] = useState(l[0]?.[1].kg ?? null), [pct, setPct] = useState(75), [passo, setPasso] = useState(2.5);
    const r = C.percentuale(rm, pct, num(passo) || 2.5);
    return (
        <>
            {l.length > 0 && <Campo nome="Massimale salvato"><Sel nome="Massimale salvato" value={chi} onChange={(k) => { setChi(k); if (massimali[k]) setRm(massimali[k].kg); }} voci={[...l.map(([k, m]) => [k, `${m.name}, ${it(m.kg, 1)} kg`]), ['', 'Scritto a mano']]} /></Campo>}
            <div className="rt-campi"><Campo nome="Massimale"><Num nome="Massimale" u="kg" value={rm} onChange={(x) => { setRm(x); setChi(''); }} /></Campo><Campo nome="Percentuale"><Num nome="Percentuale" u="%" value={pct} onChange={setPct} /></Campo><Campo nome="Passo"><Num nome="Passo dei dischi" u="kg" value={passo} onChange={setPasso} /></Campo></div>
            {r && <Esito v={it(r, 2)} u="kg" nota={`${it(rm, 1)} × ${it(pct)}% = ${it((rm * pct) / 100, 1)} kg, arrotondato a ${it(num(passo) || 2.5, 2)} kg`} />}
            {rm > 0 && <table className="rt-tab"><tbody>{[60, 65, 70, 75, 80, 85, 90, 95].map((x) => <tr key={x}><td>{x}%</td><td className="n">{it(C.percentuale(rm, x, num(passo) || 2.5), 2)} kg</td></tr>)}</tbody></table>}
        </>
    );
};
const Zone = ({ d, set }) => {
    const [formula, setFormula] = useState('tanaka'), [max, setMax] = useState(null), [riposo, setRiposo] = useState(null);
    const r = C.zone({ eta: d.eta, formula, max, riposo }), f = C.FC_MAX.find((x) => x.id === formula);
    return (
        <>
            <div className="rt-campi"><Campo nome="Età"><Num nome="Età" u="anni" value={d.eta} onChange={set('eta')} /></Campo><Campo nome="Formula"><Sel nome="Formula" value={formula} onChange={setFormula} voci={C.FC_MAX.map((x) => [x.id, x.nome])} /></Campo><Campo nome="Massima misurata" sotto="al posto della formula"><Num nome="Frequenza massima misurata" u="bpm" value={max} onChange={setMax} /></Campo><Campo nome="A riposo" sotto="usa la riserva cardiaca"><Num nome="Frequenza a riposo" u="bpm" value={riposo} onChange={setRiposo} /></Campo></div>
            {r && <Esito v={it(r.max)} u="bpm, frequenza massima"><table className="rt-tab"><tbody>{r.zone.map((z) => <tr key={z.z}><td>Zona {z.z}</td><td className="n">{z.pct}</td><td className="n"><b>{z.da}–{z.a}</b> bpm</td></tr>)}</tbody></table></Esito>}
            <Fonte>{max ? 'Frequenza massima scritta da te' : `${f.formula} (${f.fonte})`}. Zone in {r?.metodo || 'percentuale della frequenza massima'}.</Fonte>
        </>
    );
};
const Volume = () => {
    const [s, setS] = useState(4), [r, setR] = useState(8), [k, setK] = useState(null), x = C.tonnellaggio(s, r, k);
    return (<><div className="rt-campi"><Campo nome="Serie"><Num nome="Serie" value={s} onChange={setS} /></Campo><Campo nome="Ripetizioni"><Num nome="Ripetizioni" value={r} onChange={setR} /></Campo><Campo nome="Carico"><Num data-inizio="" nome="Carico" u="kg" value={k} onChange={setK} /></Campo></div>{x && <Esito v={it(x)} u="kg" nota={`${it(s)} × ${it(r)} × ${it(k, 1)} kg`} />}<Fonte>Volume o tonnellaggio: serie × ripetizioni × carico.</Fonte></>);
};
const Dispendio = ({ d, set }) => {
    const [att, setAtt] = useState('rt_light'), [min, setMin] = useState(60), [volte, setVolte] = useState(3), [netto, setNetto] = useState(true);
    const r = C.dispendio({ attivita: att, kg: d.peso, minuti: min, volte, netto });
    return (
        <>
            <Campo nome="Attività"><Sel nome="Attività" value={att} onChange={setAtt} voci={C.MET_ACTIVITIES.map((x) => [x.id, x.label])} /></Campo>
            <div className="rt-campi"><Campo nome="Peso"><Num nome="Peso" u="kg" value={d.peso} onChange={set('peso')} /></Campo><Campo nome="Durata"><Num nome="Durata" u="min" value={min} onChange={setMin} /></Campo><Campo nome="A settimana"><Num nome="Volte a settimana" value={volte} onChange={setVolte} /></Campo></div>
            <Scelta nome="Come si conta" voci={[['1', 'Netto, senza il riposo'], ['0', 'Lordo']]} value={netto ? '1' : '0'} onChange={(x) => setNetto(x === '1')} />
            {r && <Esito v={it(r.seduta)} u="kcal a seduta" nota={`${it(r.giorno)} kcal al giorno in media, con ${it(volte, 1)} sedute a settimana.`} />}
            <Fonte>{r ? `${it(r.met, 1)} MET × kg × ore. ` : ''}Compendium of Physical Activities (Ainsworth e altri, 2011). Valori medi.</Fonte>
        </>
    );
};

const VOCI = {
    dieta: [['energia', 'Fabbisogno energetico'], ['macro', 'Macro'], ['scenario', 'kcal e kg'], ['indici', 'Indici e pesi'], ['acqua', 'Acqua'], ['equivalenze', 'Equivalenze']],
    allenamento: [['massimale', 'Massimale'], ['percentuali', 'Percentuali di carico'], ['zone', 'Zone di frequenza'], ['volume', 'Volume'], ['dispendio', 'Dispendio']],
};
// quale gruppo sta davanti lo dicono i dati (e la vista aperta), non una scelta
const davanti = (p, vista) => { if (vista === 'lavoro' || vista === 'cibo') return vista === 'lavoro' ? 'allenamento' : 'dieta'; const d = pianiDieta(p).length, s = schedeDi(p).filter((x) => !x.vuota).length; return s && !d ? 'allenamento' : 'dieta'; };

export const Calcoli = ({ p, db, vista, inizio, onChiudi, onUsa, onMassimale }) => {
    const primo = useMemo(() => (p ? davanti(p, vista) : 'dieta'), []); // eslint-disable-line react-hooks/exhaustive-deps
    const [quale, setQuale] = useState(inizio?.quale || VOCI[primo][0][0]);
    const [d, setD] = useState(() => {
        const u = p ? visiteMisurate(p).slice(-1)[0]?.v : null, inds = p ? indicatori(p) : [], ultimo = (k) => { const x = inds.find((i) => i.id === k); const l = x?.punti || [], y = l.filter((q) => q.origine === 'misura' || q.origine === 'calcolo').pop() || l[l.length - 1]; return y ? Math.round(y.v * 10) / 10 : null; };
        return { peso: ultimo('peso'), altezza: u ? [...visiteMisurate(p)].reverse().map((x) => misura(x.v.dettagli, 'altezza')).find(Boolean) || null : null, eta: p ? etaAl(p) : null, fm: ultimo('fm'), vita: ultimo('vita'), fianchi: ultimo('fianchi'), sesso: p ? sessoDi(p) : 'F', del: u?.data };
    });
    const set = (k) => (v) => setD((x) => ({ ...x, [k]: v }));
    const foodDB = archivioAlimenti(db), exDB = archivioEsercizi(db), altro = primo === 'dieta' ? 'allenamento' : 'dieta';
    const est = p ? memoria(p).esterni.filter((e) => e.ambito === 'dieta').slice(-1)[0] : null;
    const piano = p ? pianiDieta(p).filter((x) => x.bozza).slice(-1)[0] || inVigore(pianiDieta(p), Date.now()) || (est && num(est.kcal) ? { kcal: num(est.kcal) } : null) : null;
    const usa = p ? onUsa : null;
    return (
        <Pannello titolo="Calcoli" sotto={d.del ? `Valori del ${giornoBreve(d.del)}, si possono cambiare.` : 'Scrivi i valori: non si salvano.'} onChiudi={onChiudi}>
            <div className="rt-modulo">
                <nav className="rt-quali" aria-label="Calcoli">
                    {VOCI[primo].map(([k, t]) => <button key={k} aria-pressed={quale === k} onClick={() => setQuale(k)}>{t}</button>)}
                    <Sel nome={altro === 'allenamento' ? 'Calcoli per l’allenamento' : 'Calcoli per l’alimentazione'} className={`lieve ${VOCI[altro].some(([k]) => k === quale) ? 'on' : ''}`} value={VOCI[altro].some(([k]) => k === quale) ? quale : ''} onChange={(v) => v && setQuale(v)} voci={[['', altro === 'allenamento' ? 'Per l’allenamento' : 'Per l’alimentazione'], ...VOCI[altro]]} />
                </nav>
                {quale === 'energia' && <Energia d={d} set={set} onUsa={usa} />}
                {quale === 'macro' && <Macro d={d} set={set} piano={piano} onUsa={usa} />}
                {quale === 'scenario' && <Scenario piano={piano} onUsa={usa} />}
                {quale === 'indici' && <Indici d={d} set={set} />}
                {quale === 'acqua' && <Acqua d={d} set={set} />}
                {quale === 'equivalenze' && <Equivalenze foodDB={foodDB} />}
                {quale === 'massimale' && <Massimale key={inizio?.esercizio || ''} inizio={inizio} exDB={exDB} onMassimale={onMassimale} />}
                {quale === 'percentuali' && <Percentuali massimali={p ? getMassimali(p) : {}} />}
                {quale === 'zone' && <Zone d={d} set={set} />}
                {quale === 'volume' && <Volume />}
                {quale === 'dispendio' && <Dispendio d={d} set={set} />}
            </div>
        </Pannello>
    );
};
