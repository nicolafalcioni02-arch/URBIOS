// Pagina iniziale di Dieta e di Allenamento (solo aspetto "Nuovo"): l'elenco dei piani del paziente, da aprire o da creare
import React from 'react';
import { fmtLong, statusById } from '../components/patient/shared/planCommon';
import { isIndependent, makeIndependentVisit, planDateInfo, planName, planSummaryOf, statusOf } from '../components/patient/diet/guided/guidedLogic';
import { schedaSummary, schedaTitle } from '../components/patient/training/guided/trainingGuidedLogic';
import { blankWeek, defaultHeader, genId, getSchede, upsertScheda } from '../components/patient/training/logic/trainingModel';

const hasPlan = (v) => v.dietStatus === 'draft' || planSummaryOf(v) !== 'Piano vuoto';

// dieta nuova, da fare passo passo: riusa solo un piano mai iniziato, altrimenti ne crea uno indipendente con il peso dell'ultima visita
export const newDiet = (patient, onUpdateDb) => {
    const visite = patient.visite || [];
    const free = visite.find((v) => isIndependent(v) && !hasPlan(v) && !v.dettagli?.diet_targets?.isConfigured);
    if (free) return free.id;
    const calc = visite.find((v) => v.dettagli?.diet_calc_data)?.dettagli.diet_calc_data;
    const v = makeIndependentVisit({ calcData: calc && { ...calc, kcalAdjustPct: 0, dailyConfigs: {}, activeMatrixDayId: null, guided: {}, dataScelta: false }, targets: { kcal: 0, p: 0, c: 0, f: 0, isConfigured: false }, dietDays: [], savedReports: [] });
    v.dietStatus = 'todo';
    v.peso = visite.find((x) => !isIndependent(x) && parseFloat(x.peso))?.peso ?? '';
    if (calc) v.dettagli.diet_calc_data = { ...v.dettagli.diet_calc_data, weight: parseFloat(v.peso) || '' };
    else delete v.dettagli.diet_calc_data;
    onUpdateDb((prev) => ({ ...prev, pazienti: prev.pazienti.map((p) => (p.id === patient.id ? { ...p, visite: [v, ...(p.visite || [])] } : p)) }));
    return v.id;
};

// scheda nuova: se ce n'è una senza esercizi si riapre quella
export const newScheda = (patient, onUpdateDb) => {
    const free = getSchede(patient).find((s) => !(s.weeks || []).some((w) => (w.days || []).some((d) => (d.exercises || []).some((e) => e.name))));
    if (free) return onUpdateDb((prev) => ({ ...prev, pazienti: prev.pazienti.map((p) => (p.id === patient.id ? { ...p, allenamento: { ...(p.allenamento || {}), attiva: free.id } } : p)) }));
    const scheda = { ...defaultHeader(patient), id: genId(), weeks: [blankWeek()], updatedAt: new Date().toISOString() };
    onUpdateDb((prev) => upsertScheda(prev, patient.id, scheda));
};

export const DietHome = ({ patient, onUpdateDb, onOpen }) => {
    const visite = patient.visite || [];
    const piani = visite.filter(hasPlan).sort((a, b) => String(planDateInfo(b).iso || b.data).localeCompare(String(planDateInfo(a).iso || a.data)));

    const nuova = () => onOpen(newDiet(patient, onUpdateDb));

    return (
        <div className="nv-page">
            <header>
                <h2>Diete di {patient.nome} {patient.cognome}</h2>
                <button className="nv-new" onClick={nuova}>Nuova dieta</button>
            </header>
            {piani.length === 0 ? (
                <p className="nv-empty">Ancora nessuna dieta.</p>
            ) : (
                <table className="nv-grid">
                    <thead><tr><th>Data</th><th>Nome</th><th>Contenuto</th><th>Stato</th><th aria-label="Apri"></th></tr></thead>
                    <tbody>
                        {piani.map((v) => {
                            const d = planDateInfo(v);
                            return (
                                <tr key={v.id} className="nv-row" onClick={() => onOpen(v.id)}>
                                    <td><b>{d.none ? 'Senza data' : fmtLong(d.iso)}</b></td>
                                    <td>{planName(v) || (isIndependent(v) ? 'Senza visita' : 'Con visita')}</td>
                                    <td>{planSummaryOf(v).replace(' · ', ', ')}</td>
                                    <td>{statusOf(v).label}</td>
                                    <td><button className="nv-link" onClick={(e) => { e.stopPropagation(); onOpen(v.id); }}>Apri</button></td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export const TrainingHome = ({ patient, onUpdateDb, onOpen }) => {
    const schede = [...getSchede(patient)].sort((a, b) => String(b.data).localeCompare(String(a.data)));
    const apri = (id) => {
        onUpdateDb((prev) => ({ ...prev, pazienti: prev.pazienti.map((p) => (p.id === patient.id ? { ...p, allenamento: { ...(p.allenamento || {}), attiva: id } } : p)) }));
        onOpen();
    };
    const nuova = () => {
        const scheda = { ...defaultHeader(patient), id: genId(), weeks: [blankWeek()], updatedAt: new Date().toISOString() };
        onUpdateDb((prev) => upsertScheda(prev, patient.id, scheda));
        onOpen();
    };

    return (
        <div className="nv-page">
            <header>
                <h2>Schede di allenamento di {patient.nome} {patient.cognome}</h2>
                <button className="nv-new" onClick={nuova}>Nuova scheda</button>
            </header>
            {schede.length === 0 ? (
                <p className="nv-empty">Ancora nessuna scheda.</p>
            ) : (
                <table className="nv-grid">
                    <thead><tr><th>Data</th><th>Nome</th><th>Contenuto</th><th>Stato</th><th aria-label="Apri"></th></tr></thead>
                    <tbody>
                        {schede.map((s) => (
                            <tr key={s.id} className="nv-row" onClick={() => apri(s.id)}>
                                <td><b>{fmtLong(s.data)}</b></td>
                                <td>{schedaTitle(s)}</td>
                                <td>{String(schedaSummary(s)).replaceAll(' · ', ', ')}</td>
                                <td>{statusById(s.stato).label}</td>
                                <td><button className="nv-link" onClick={(e) => { e.stopPropagation(); apri(s.id); }}>Apri</button></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
};
