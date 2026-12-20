// Nuovo: "Importa vecchie misure" nel riquadro URBIOS AI. Controlli la tabella, poi le visite entrano nello storico.
import React, { useState } from 'react';
import { AiBox } from './AiBox';
import { FIELDS, buildImportPrompt, parseImport } from './oldMeasures';

const day = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('it-IT');

export const ImportVisits = ({ patient, onUpdateDb, onClose, onDone }) => {
    const [detail, setDetail] = useState('');
    const [pasted, setPasted] = useState('');
    const [result, setResult] = useState(null);
    const [off, setOff] = useState([]); // date tolte a mano
    const prompt = buildImportPrompt(detail);

    const read = (t) => { setOff([]); setResult(parseImport(t, (patient.visite || []).map((v) => v.data))); };
    const chosen = result?.ok ? result.visits.filter((v) => !v.exists && !off.includes(v.data)) : [];

    const apply = () => {
        const base = Date.now();
        const added = chosen.map((v, i) => ({ id: base + i, data: v.data, peso: v.peso, dietStatus: 'todo', note: v.note || 'Importata da vecchi file', dettagli: v.dettagli }));
        onUpdateDb((prev) => ({
            ...prev,
            pazienti: prev.pazienti.map((p) => (p.id !== patient.id ? p : { ...p, visite: [...added, ...(p.visite || [])].sort((a, b) => String(b.data).localeCompare(String(a.data))) })),
        }));
        onDone();
    };

    // solo le colonne che hanno almeno un valore
    const cols = result?.ok ? FIELDS.filter(([k]) => k === 'peso' || result.visits.some((v) => v.dettagli[k] !== undefined)) : [];

    return (
        <AiBox area="Vecchie misure" question={`Importa le vecchie misure di ${patient.nome}`} placeholder="Facoltativo: com'è fatto il file. Es. le date sono in colonna, le pliche in fondo"
            chips={[]} kind="import" onKind={() => {}} detail={detail} onDetail={setDetail} fillsPlan options={<span>Allega i tuoi file all'AI insieme alla richiesta. Se puoi, togli prima nomi e contatti.</span>}
            prompt={prompt} copy={() => navigator.clipboard?.writeText(prompt).catch(() => {})} pasted={pasted} onPasted={(v) => { setPasted(v); setResult(null); }} result={result} onRead={read}
            review={result?.ok ? (
                <table className="nv-grid nv-import">
                    <thead><tr><th></th><th>Data</th>{cols.map(([k, label, unit]) => <th key={k}>{label} <small>{unit}</small></th>)}</tr></thead>
                    <tbody>
                        {result.visits.map((v) => (
                            <tr key={v.data} className={v.exists || off.includes(v.data) ? 'is-off' : ''}>
                                <td><input type="checkbox" aria-label={`Importa ${day(v.data)}`} disabled={v.exists} checked={!v.exists && !off.includes(v.data)} onChange={() => setOff((o) => (o.includes(v.data) ? o.filter((d) => d !== v.data) : [...o, v.data]))} /></td>
                                <td><b>{day(v.data)}</b>{v.exists && <small>già presente</small>}</td>
                                {cols.map(([k]) => <td key={k}>{String((k === 'peso' ? v.peso : v.dettagli[k]) ?? '').replace('.', ',')}</td>)}
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : null}
            onBack={() => setResult(null)} canApply={chosen.length > 0} onApply={apply} applyLabel={chosen.length === 1 ? 'Aggiungi 1 visita' : `Aggiungi ${chosen.length} visite`} onClose={onClose} />
    );
};
