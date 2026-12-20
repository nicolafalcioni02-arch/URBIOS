// "Importa vecchie misure": controlli la tabella, poi le visite entrano nello storico.
// Nuovo: dentro il riquadro URBIOS AI. Classico e Vetro: finestra propria (ImportSheet), stessa logica.
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { AiBox } from './AiBox';
import { redactText } from './promptBuilder';
import './importVisits.css';
import { FIELDS, buildImportPrompt, parseImport } from './oldMeasures';

const day = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('it-IT');

export const ImportVisits = ({ patient, onUpdateDb, onClose, onDone }) => {
    const [detail, setDetail] = useState('');
    const [pasted, setPasted] = useState('');
    const [result, setResult] = useState(null);
    const [off, setOff] = useState([]); // date tolte a mano
    const prompt = buildImportPrompt(redactText(detail, patient)); // niente nome e contatti nella richiesta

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

    const table = result?.ok ? (
                <table className="nv-grid nv-import w-full text-[13px] text-left [&_td]:py-1.5 [&_td]:pr-4 [&_th]:pr-4 [&_small]:font-normal [&_tr.is-off]:opacity-40">
                    <thead><tr><th></th><th>Data</th>{cols.map(([k, label, unit]) => <th key={k}>{label} <small>{unit}</small></th>)}</tr></thead>
                    <tbody>
                        {result.visits.map((v) => (
                            <tr key={v.data} className={v.exists || off.includes(v.data) ? 'is-off' : ''}>
                                <td><input type="checkbox" aria-label={`Importa ${day(v.data)}`} disabled={v.exists} checked={!v.exists && !off.includes(v.data)} onChange={() => setOff((o) => (o.includes(v.data) ? o.filter((d) => d !== v.data) : [...o, v.data]))} /></td>
                                <td><b>{day(v.data)}</b>{v.exists && <small> già presente</small>}</td>
                                {cols.map(([k]) => <td key={k}>{String((k === 'peso' ? v.peso : v.dettagli[k]) ?? '').replace('.', ',')}</td>)}
                            </tr>
                        ))}
                    </tbody>
                </table>
    ) : null;
    const copy = () => navigator.clipboard?.writeText(prompt).catch(() => {});
    const applyLabel = chosen.length === 1 ? 'Aggiungi 1 visita' : `Aggiungi ${chosen.length} visite`;

    if (document.documentElement.dataset.look !== 'nuovo') {
        return <ImportSheet {...{ detail, setDetail, patient, copy, table, result, pasted, applyLabel, onClose }} onPasted={(v) => { setPasted(v); setResult(null); }} onRead={() => read(pasted)} canApply={chosen.length > 0} onApply={apply} />;
    }

    return (
        <AiBox area="Vecchie misure" question={`Vecchie misure di ${patient.nome}`} placeholder="Vuoi dire qualcosa all’AI? Es. il peso è nella seconda colonna"
            chips={[]} kind="import" onKind={() => {}} detail={detail} onDetail={setDetail} fillsPlan options={<span>In ChatGPT allega anche i tuoi file, senza nomi.</span>}
            prompt={prompt} copy={copy} pasted={pasted} onPasted={(v) => { setPasted(v); setResult(null); }} result={result} onRead={read}
            review={table}
            onBack={() => setResult(null)} canApply={chosen.length > 0} onApply={apply} applyLabel={applyLabel} onClose={onClose} />
    );
};

const AI = [['ChatGPT', 'https://chatgpt.com/'], ['Claude', 'https://claude.ai/new'], ['Gemini', 'https://gemini.google.com/app']];
const chip = 'vw-chip text-[13px] font-medium text-[color:var(--ink)]';
const main = 'rounded-full px-5 py-3 text-[14px] font-semibold text-white bg-[color:var(--ink)] disabled:opacity-30';

const ImportSheet = ({ detail, setDetail, patient, copy, table, result, pasted, onPasted, onRead, canApply, onApply, applyLabel, onClose }) => createPortal(
    <div className="iv-back fixed inset-0 z-[9000] flex items-center justify-center p-4 bg-black/30" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
        <div className={`iv w-full max-h-full overflow-auto rounded-2xl bg-white p-6 ${table ? 'max-w-4xl' : 'max-w-lg'}`} role="dialog" aria-label="Importa vecchie misure">
            <div className="flex items-center justify-between gap-3 mb-3">
                <h3 className="text-[19px] font-semibold text-[color:var(--ink)]">Vecchie misure di {patient.nome}</h3>
                <button type="button" className={chip} onClick={onClose}>Chiudi</button>
            </div>
            {table ? (
                <>
                    {result.notes.map((n, i) => <p key={i} className="text-[13px] text-[color:var(--muted)] mb-2">{n}</p>)}
                    <div className="overflow-x-auto">{table}</div>
                    <div className="flex justify-end gap-2 mt-4">
                        <button type="button" className={chip} onClick={() => onPasted(pasted)}>Indietro</button>
                        <button type="button" className={main} disabled={!canApply} onClick={onApply}>{applyLabel}</button>
                    </div>
                </>
            ) : (
                <div className="flex flex-col gap-3">
                    <p className="text-[14px] text-[color:var(--muted)]">Scegli l’AI: la richiesta si copia negli appunti. Incollala lì, allega i tuoi file senza nomi e invia. Poi copia la risposta e incollala qui sotto.</p>
                    <label className="block">
                        <span className="fld-label">Vuoi dire qualcosa all’AI? (facoltativo)</span>
                        <textarea className="fld" rows={2} style={{ height: 'auto', paddingTop: 10 }} placeholder="Es. il peso è nella seconda colonna, le date sono giorno/mese" value={detail} onChange={(e) => setDetail(e.target.value)} />
                    </label>
                    <div className="flex flex-wrap gap-2">
                        {AI.map(([name, url]) => <button key={name} type="button" className={chip} onClick={() => { copy(); window.open(url, '_blank', 'noopener'); }}>Chiedi a {name}</button>)}
                    </div>
                    <textarea className="fld" rows={5} aria-label="Risposta dell'AI" placeholder="Incolla qui la risposta" value={pasted} onChange={(e) => onPasted(e.target.value)} />
                    {result && !result.ok && <p className="text-[13px] text-[color:var(--bad)]" role="alert">{result.fatal}</p>}
                    <button type="button" className={main} disabled={!pasted.trim()} onClick={onRead}>Controlla</button>
                </div>
            )}
        </div>
    </div>,
    document.body,
);
