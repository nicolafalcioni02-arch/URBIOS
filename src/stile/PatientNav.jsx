// Menu laterale del paziente, solo nell'aspetto "Nuovo" (al posto delle tre schede in alto)
import React, { createContext } from 'react';
import { UrbiosWordmark } from '../brand/UrbiosLogo';
import { statusById } from '../components/patient/shared/planCommon';
import { planDateInfo, planSummaryOf, statusOf } from '../components/patient/diet/guided/guidedLogic';
import { useNavArrows } from './useNavArrows';
import { getSchede } from '../components/patient/training/logic/trainingModel';
import { daLeggere } from '../connect/scambio/smista';

// Nuova visita mette qui le sue fasi (null = non siamo nell'aspetto Nuovo)
export const NavSlot = createContext(null);

const ITEMS = [
    ['summary', 'Riepilogo'], ['info', 'Anagrafica'], ['history', 'Storico'],
    ['visit', 'Visita'], ['diet', 'Dieta'], ['Allenamento', 'Allenamento'], ['app', 'Dall’app'],
];

// Nuovo: la freccia di un piano aperto da "Dieta"/"Allenamento" torna alla loro pagina iniziale
export const PlanHome = createContext(null);
// un passo del piano può dire alla freccia di tornare al passo prima (ref con la funzione)
export const StepBack = createContext(null);

export const PatientNav = ({ patient, active, onBack, onPick, setSlot, bare, onAi, aiOn }) => {
    const nav = useNavArrows();
    return (
    <nav className="pn" ref={nav}>
        <div className="pn-logo"><UrbiosWordmark /></div>
        <button className="pn-item" onClick={onBack} data-noarrow>‹ Pazienti</button>
        <div className="pn-who">{patient.nome} {patient.cognome}</div>
        {ITEMS.map(([id, label]) => (
            <React.Fragment key={id}>
                <button className={`pn-item ${active === id && !aiOn ? 'on' : ''}`} onClick={() => onPick(id)}>{label}{id === 'app' && daLeggere(patient) && <span className="agg-nuovo" role="img" aria-label="Novità"></span>}</button>
                {/* fasi, diete o passi della voce aperta */}
                {active === id && !bare && ['visit', 'diet', 'Allenamento'].includes(id) && <div ref={setSlot} />}
            </React.Fragment>
        ))}
        {onAi && <button className={`pn-item nv-ainav ${aiOn ? 'on' : ''}`} onClick={onAi} data-noarrow>Chiedi a URBIOS AI</button>}
    </nav>
    );
};

const fmt = (d) => (d ? new Date(d).toLocaleDateString('it-IT') : 'Nessuna');
const num = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const testo = (x) => (Array.isArray(x) ? x.map((y) => y?.nome || y?.name || y).join(', ') : String(x || '').trim());

// Riepilogo come una cartella: dati clinici e piani in corso a sinistra, ultime visite a destra
export const PatientSummary = ({ patient, onPick }) => {
    const visite = patient.visite || [];
    const pesate = visite.filter((v) => parseFloat(v.peso));
    const peso = parseFloat(pesate[0]?.peso);
    const primo = parseFloat(pesate[pesate.length - 1]?.peso);
    const altezza = parseFloat(visite.find((v) => parseFloat(v.altezza))?.altezza || visite.find((v) => v.dettagli?.diet_calc_data?.height)?.dettagli.diet_calc_data.height || patient.altezza);
    const anni = patient.dataNascita ? Math.floor((Date.now() - new Date(patient.dataNascita)) / 31557600000) : null;
    const delta = peso - primo;
    const dieta = visite.find((v) => planSummaryOf(v) !== 'Piano vuoto');
    const scheda = [...getSchede(patient)].sort((a, b) => String(b.data).localeCompare(String(a.data)))[0];

    const dati = [
        ['Obiettivo', testo(patient.obiettivo)],
        ['Età', anni ? `${anni} anni` : ''],
        ['Sesso', testo(patient.sesso)],
        ['Altezza', altezza ? `${num(altezza)} cm` : ''],
        ['Peso', peso ? `${num(peso)} kg${pesate.length > 1 ? `, ${delta > 0 ? '+' : ''}${num(delta)} dalla prima visita` : ''}` : ''],
        ['BMI', peso && altezza ? num(peso / (altezza / 100) ** 2) : ''],
        ['Allergie', testo(patient.allergie)],
        ['Patologie', testo(patient.patologie)],
        ['Farmaci', testo(patient.farmaci)],
    ];

    return (
        <div className="nv-page nv-sum">
            <header>
                <h2>{patient.nome} {patient.cognome}</h2>
                <button className="nv-new" onClick={() => onPick('visit')}>Nuova visita</button>
            </header>
            <div className="nv-cols">
                <section>
                    <h3>Dati clinici</h3>
                    <table className="nv-grid nv-kv">
                        <tbody>
                            {dati.map(([k, val]) => (
                                <tr key={k}><th>{k}</th><td className={val ? '' : 'is-void'}>{val || 'Da compilare'}</td></tr>
                            ))}
                        </tbody>
                    </table>
                </section>
                <div>
                    <section>
                        <h3>Piani in corso</h3>
                        <table className="nv-grid">
                            <thead><tr><th>Piano</th><th>Data</th><th>Stato</th><th aria-label="Apri"></th></tr></thead>
                            <tbody>
                                <tr>
                                    <td><b>Dieta</b></td>
                                    <td>{dieta ? fmt(planDateInfo(dieta).iso) : 'Nessuna'}</td>
                                    <td>{dieta ? statusOf(dieta).label : ''}</td>
                                    <td><button className="nv-link" onClick={() => onPick('diet')}>Apri</button></td>
                                </tr>
                                <tr>
                                    <td><b>Allenamento</b></td>
                                    <td>{scheda ? fmt(scheda.data) : 'Nessuna'}</td>
                                    <td>{scheda ? statusById(scheda.stato).label : ''}</td>
                                    <td><button className="nv-link" onClick={() => onPick('Allenamento')}>Apri</button></td>
                                </tr>
                            </tbody>
                        </table>
                    </section>
                    <section>
                        <h3>Ultime visite</h3>
                        {visite.length === 0 ? <p className="nv-empty">Ancora nessuna visita.</p> : (
                            <table className="nv-grid">
                                <thead><tr><th>Data</th><th>Peso</th></tr></thead>
                                <tbody>
                                    {visite.slice(0, 5).map((v) => (
                                        <tr key={v.id}><td>{fmt(v.data)}</td><td>{parseFloat(v.peso) ? `${num(parseFloat(v.peso))} kg` : ''}</td></tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                        {visite.length > 0 && <button className="pn-btn" onClick={() => onPick('history')}>Apri lo storico</button>}
                    </section>
                </div>
            </div>
        </div>
    );
};
