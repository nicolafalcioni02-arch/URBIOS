// Menu laterale del paziente, solo nell'aspetto "Nuovo" (al posto delle tre schede in alto)
import React, { createContext } from 'react';
import { UrbiosWordmark } from '../brand/UrbiosLogo';

// Nuova visita mette qui le sue fasi (null = non siamo nell'aspetto Nuovo)
export const NavSlot = createContext(null);

const ITEMS = [['summary', 'Riepilogo'], ['info', 'Anagrafica'], ['history', 'Storico'], ['visit', 'Visita']];
// i due piani stanno sotto Visita
const PLANS = [['diet', 'Dieta'], ['Allenamento', 'Allenamento']];

export const PatientNav = ({ patient, active, onBack, onPick, setSlot }) => (
    <nav className="pn">
        <div className="pn-logo"><UrbiosWordmark /></div>
        <button className="pn-item" onClick={onBack}>‹ Pazienti</button>
        <div className="pn-who">{patient.nome} {patient.cognome}</div>
        {ITEMS.map(([id, label]) => (
            <button key={id} className={`pn-item ${active === id ? 'on' : ''}`} onClick={() => onPick(id)}>{label}</button>
        ))}
        {/* fasi della visita aperta */}
        {active === 'visit' && <div className="pn-phases" ref={setSlot} />}
        {PLANS.map(([id, label], i) => (
            <React.Fragment key={id}>
                <button className={`pn-sub pn-plan ${active === id ? 'on' : ''} ${i === PLANS.length - 1 ? 'last' : ''}`} onClick={() => onPick(id)}>{label}</button>
                {/* diete e passi del piano aperto */}
                {active === id && <div className="pn-deep" ref={setSlot} />}
            </React.Fragment>
        ))}
    </nav>
);

const fmt = (d) => (d ? new Date(d).toLocaleDateString('it-IT') : 'Nessuna');

export const PatientSummary = ({ patient, onPick }) => {
    const visite = patient.visite || [];
    return (
        <div className="max-w-4xl mx-auto w-full flex flex-col gap-4">
            <section className="pn-box">
                <dl className="grid sm:grid-cols-3 gap-4">
                    <div><dt>Obiettivo</dt><dd>{patient.obiettivo || 'Da compilare'}</dd></div>
                    <div><dt>Ultima visita</dt><dd>{fmt(visite[0]?.data)}</dd></div>
                    <div><dt>Ultimo peso</dt><dd>{visite.find((v) => v.peso)?.peso ? `${visite.find((v) => v.peso).peso} kg` : 'Non rilevato'}</dd></div>
                </dl>
            </section>
            <section className="pn-box flex flex-wrap gap-2">
                <button className="pn-btn pri" onClick={() => onPick('visit')}>Nuova visita</button>
                <button className="pn-btn" onClick={() => onPick('diet')}>Dieta</button>
                <button className="pn-btn" onClick={() => onPick('Allenamento')}>Allenamento</button>
            </section>
            {visite.length > 0 && (
                <section className="pn-box">
                    <h3>Ultime visite</h3>
                    <table className="w-full">
                        <tbody>
                            {visite.slice(0, 5).map((v) => (
                                <tr key={v.id}><td>{fmt(v.data)}</td><td className="text-right">{v.peso ? `${v.peso} kg` : ''}</td></tr>
                            ))}
                        </tbody>
                    </table>
                    <button className="pn-btn mt-3" onClick={() => onPick('history')}>Apri lo storico</button>
                </section>
            )}
        </div>
    );
};
