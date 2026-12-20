import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { MassimaliTool } from './MassimaliTool';
import { CardioTool } from './CardioTool';
import { EnergyTool } from './EnergyTool';
import { Info, n1, toNum } from './ui';
import { estimate1RM, repTable, warmupSets } from '../logic/science/oneRm';
import { hrMax, karvonenZones, percentMaxZones, hooper } from '../logic/science/heartRate';
import { MET_ACTIVITIES, kcalFromMet } from '../logic/science/energy';
import { GOALS, LEVELS, WEEKLY_SETS } from '../logic/science/guidelines';

// Aspetto Nuovo: calcolatori a passi, come la progressione. Le funzioni meno usate restano in "Altri calcoli".
const TABS = [['massimali', 'Massimale'], ['cardio', 'Battiti'], ['energia', 'Calorie'], ['recupero', 'Recupero'], ['linee', 'Linee guida']];

const Step = ({ n, title, info, children }) => (
    <div className="nv-pr-row">
        <b>{n ? `${n}. ` : ''}{title} {info && <Info text={info} label={`Cos'è: ${title}`} />}</b>
        <div>{children}</div>
    </div>
);
const Num = ({ value, onChange, label, unit }) => (
    <label>
        <input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} /> {unit}
    </label>
);
const Out = ({ children }) => <div className="nv-out">{children}</div>;
const More = ({ open, onToggle }) => (
    <button type="button" className="nv-more" onClick={onToggle} aria-expanded={open}>{open ? 'Torna al calcolo semplice' : 'Altri calcoli'}</button>
);
const kg = (v) => n1(Math.round(v * 2) / 2);

const Massimale = ({ massimali, exerciseDB, saveMassimale, deleteMassimale }) => {
    const [name, setName] = useState('');
    const [load, setLoad] = useState('');
    const [reps, setReps] = useState('');
    const est = estimate1RM(toNum(load), toNum(reps));
    const rm = toNum(reps) === 1 && toNum(load) > 0 ? toNum(load) : est ? Math.round(est.average * 2) / 2 : null;
    const saved = Object.values(massimali).sort((a, b) => a.name.localeCompare(b.name));
    const wu = rm ? warmupSets(Math.round((rm * 0.75) / 2.5) * 2.5, 8) : [];
    return (
        <>
            <datalist id="nv-ex-names">{exerciseDB.map((e) => <option key={e.name} value={e.name} />)}</datalist>
            <Step n={1} title="Esercizio">
                <input className="wide" list="nv-ex-names" value={name} onChange={(e) => setName(e.target.value)} placeholder="es. Squat" aria-label="Esercizio" />
            </Step>
            <Step n={2} title="Ha sollevato" info="Il carico e quante ripetizioni ha fatto, vicino al limite. Con meno di 10 ripetizioni la stima è più precisa. Se è un massimale già provato, scrivi 1.">
                <Num value={load} onChange={setLoad} label="Carico" unit="kg per" />
                <Num value={reps} onChange={setReps} label="Ripetizioni" unit="ripetizioni" />
            </Step>
            <Step n={3} title="Massimale" info="Il carico che si solleva una sola volta (1RM). Serve a trasformare le percentuali della scheda in chili.">
                {rm ? (
                    <>
                        <Out><strong>{n1(rm)} kg</strong></Out>
                        <button type="button" className="dark" disabled={!name.trim()} onClick={() => saveMassimale(name.trim(), rm, toNum(reps) === 1 ? 'testato' : 'stimato')}>
                            {name.trim() ? 'Salva' : 'Scrivi l’esercizio per salvare'}
                        </button>
                        {toNum(reps) > 10 && <Out>Con più di 10 ripetizioni la stima è poco affidabile.</Out>}
                    </>
                ) : (
                    <Out>Scrivi carico e ripetizioni.</Out>
                )}
            </Step>
            {rm && (
                <>
                    <table className="nv-an-table nv-tool-table">
                        <thead><tr><th>Ripetizioni</th>{repTable(rm).slice(0, 12).map((r) => <th key={r.reps}>{r.reps}</th>)}</tr></thead>
                        <tbody>
                            <tr><th scope="row">Carico (kg)</th>{repTable(rm).slice(0, 12).map((r) => <td key={r.reps}>{r.load ? kg(r.load) : '-'}</td>)}</tr>
                        </tbody>
                    </table>
                    {wu.length > 0 && <p className="nv-tool-note">Riscaldamento per lavorare al 75%: {wu.map((s) => `${s.reps} × ${n1(s.load)} kg`).join(', ')}.</p>}
                </>
            )}
            {saved.length > 0 && (
                <table className="nv-an-table nv-tool-table">
                    <thead><tr><th>Massimali salvati</th><th>kg</th><th>Data</th><th></th></tr></thead>
                    <tbody>
                        {saved.map((m) => (
                            <tr key={m.name}>
                                <td>{m.name}</td>
                                <td>{n1(m.kg)}</td>
                                <td>{m.date}</td>
                                <td><button type="button" className="nv-more" onClick={() => deleteMassimale(m.name)}>Elimina</button></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </>
    );
};

const Battiti = ({ profile }) => {
    const [age, setAge] = useState(profile?.age ? String(profile.age) : '');
    const [rest, setRest] = useState('');
    const [measured, setMeasured] = useState('');
    const max = toNum(measured) > 0 ? toNum(measured) : hrMax(toNum(age), 'tanaka');
    const zones = karvonenZones(max, toNum(rest)) || percentMaxZones(max);
    return (
        <>
            <Step n={1} title="Età"><Num value={age} onChange={setAge} label="Età" unit="anni" /></Step>
            <Step n={2} title="A riposo" info="Battiti al minuto appena svegli. Facoltativo: se lo scrivi le zone sono più precise.">
                <Num value={rest} onChange={setRest} label="Battiti a riposo" unit="battiti" />
            </Step>
            <Step n={3} title="Massimi" info="Se hai un valore misurato in un test scrivilo, altrimenti si stima dall’età.">
                <Num value={measured} onChange={setMeasured} label="Battiti massimi misurati" unit="battiti (facoltativo)" />
                {max && <Out><strong>{max}</strong> al minuto</Out>}
            </Step>
            {zones && (
                <table className="nv-an-table nv-tool-table">
                    <thead><tr><th>Zona</th><th>Battiti al minuto</th><th>A cosa serve</th></tr></thead>
                    <tbody>{zones.map((z) => <tr key={z.name}><td>{z.name}</td><td>{z.bpmFrom} - {z.bpmTo}</td><td>{z.use}</td></tr>)}</tbody>
                </table>
            )}
        </>
    );
};

const Calorie = ({ profile }) => {
    const [weight, setWeight] = useState(profile?.weightKg ? String(profile.weightKg) : '');
    const [act, setAct] = useState('rt_light');
    const [min, setMin] = useState('60');
    const met = MET_ACTIVITIES.find((a) => a.id === act)?.met;
    const kcal = kcalFromMet(met, toNum(weight), toNum(min));
    return (
        <>
            <Step n={1} title="Peso"><Num value={weight} onChange={setWeight} label="Peso" unit="kg" /></Step>
            <Step n={2} title="Attività">
                <select className="wide" value={act} onChange={(e) => setAct(e.target.value)} aria-label="Attività">
                    {MET_ACTIVITIES.map((a) => <option key={a.id} value={a.id}>{a.group}: {a.label}</option>)}
                </select>
            </Step>
            <Step n={3} title="Durata">
                <Num value={min} onChange={setMin} label="Minuti" unit="minuti" />
                {kcal > 0 && <Out><strong>{Math.round(kcal)} kcal</strong></Out>}
                <Info label="Cos'è: kcal" text="Stima media (peso × durata × intensità dell’attività), compreso quello che il corpo consumerebbe a riposo." />
            </Step>
        </>
    );
};

const QUESTIONS = [['sonno', 'Sonno'], ['stress', 'Stress'], ['fatica', 'Fatica'], ['dolori', 'Dolori muscolari']];
const Recupero = () => {
    const [v, setV] = useState({ sonno: '', stress: '', fatica: '', dolori: '' });
    const h = hooper(v);
    return (
        <>
            <p className="nv-tool-note">Da chiedere prima della seduta: 1 = benissimo, 7 = malissimo.</p>
            {QUESTIONS.map(([k, label]) => (
                <Step key={k} title={label}>
                    {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                        <button key={n} type="button" className={`sq ${v[k] === n ? 'on' : ''}`} aria-pressed={v[k] === n} onClick={() => setV({ ...v, [k]: n })}>{n}</button>
                    ))}
                </Step>
            ))}
            <Step title="Risultato" info="Somma delle quattro risposte. Conta soprattutto il confronto con i valori abituali della persona.">
                <Out>
                    {h ? <><strong>{h.total} su 28</strong>{h.level === 'buono' ? ' Pronto ad allenarsi.' : h.level === 'attenzione' ? ' Riduci un po’ volume o intensità.' : ' Meglio una seduta leggera o riposo.'}</> : 'Rispondi alle quattro voci.'}
                </Out>
            </Step>
        </>
    );
};

const Linee = () => {
    const [id, setId] = useState(GOALS[0].id);
    const g = GOALS.find((x) => x.id === id);
    return (
        <>
            <Step title="Obiettivo">
                {GOALS.map((x) => <button key={x.id} type="button" className={x.id === id ? 'on' : ''} onClick={() => setId(x.id)}>{x.label}</button>)}
            </Step>
            <table className="nv-an-table nv-tool-table">
                <tbody>
                    <tr><th scope="row">Ripetizioni</th><td>{g.reps[0]}-{g.reps[1]}</td></tr>
                    <tr><th scope="row">Carico</th><td>{g.pct[0]}-{g.pct[1]}% del massimale</td></tr>
                    <tr><th scope="row">Recupero</th><td>{g.rest[0]}-{g.rest[1]} secondi</td></tr>
                    <tr><th scope="row">Sforzo (RPE)</th><td>{g.rpe[0]}-{g.rpe[1]}</td></tr>
                    <tr><th scope="row">Tempo</th><td>{g.tempo}</td></tr>
                    {WEEKLY_SETS[g.id] && LEVELS.map((l) => (
                        <tr key={l.id}><th scope="row">Serie a settimana, {l.label.toLowerCase()}</th><td>{WEEKLY_SETS[g.id][l.id][0]}-{WEEKLY_SETS[g.id][l.id][1]} per muscolo</td></tr>
                    ))}
                </tbody>
            </table>
            <p className="nv-tool-note">{g.hint}</p>
        </>
    );
};

export const ToolsNuovo = ({ profile, massimali, exerciseDB, saveMassimale, deleteMassimale, initialTab = 'massimali', onClose }) => {
    const [tab, setTab] = useState(initialTab);
    const [more, setMore] = useState(false);
    const props = { massimali, exerciseDB, saveMassimale, deleteMassimale };
    const full = { massimali: <MassimaliTool {...props} />, cardio: <CardioTool profile={profile} />, energia: <EnergyTool profile={profile} /> }[tab];
    const simple = { massimali: <Massimale {...props} />, cardio: <Battiti profile={profile} />, energia: <Calorie profile={profile} />, recupero: <Recupero />, linee: <Linee /> }[tab];
    const client = profile && [profile.weightKg && `${profile.weightKg} kg`, profile.heightCm && `${profile.heightCm} cm`, profile.age && `${profile.age} anni`].filter(Boolean).join(', ');

    return ReactDOM.createPortal(
        <div className="t-modal-overlay" style={{ display: 'flex', zIndex: 25000 }} onClick={onClose}>
            <div className="t-modal-card nv-pr nv-tools" onClick={(e) => e.stopPropagation()}>
                <header className="nv-an-head">
                    <div>
                        <h2>Massimali e calcolatori</h2>
                        {client && <p>{client}</p>}
                    </div>
                    <button type="button" onClick={onClose} className="t-icon-btn" aria-label="Chiudi">
                        <i className="ph-bold ph-x"></i>
                    </button>
                </header>
                <div className="nv-an-weeks">
                    {TABS.map(([key, label]) => (
                        <button key={key} type="button" className={tab === key ? 'on' : ''} aria-pressed={tab === key} onClick={() => { setTab(key); setMore(false); }}>{label}</button>
                    ))}
                </div>
                <div className="nv-tool-body">
                    {more && full ? full : simple}
                    {full && <More open={more} onToggle={() => setMore(!more)} />}
                </div>
            </div>
        </div>,
        document.body
    );
};
