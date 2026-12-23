// "Importa vecchie misure": controlli la tabella, poi le visite entrano nello storico.
// Nuovo: dentro il riquadro URBIOS AI. Classico e Vetro: a schermo intero (AiFlow), stessa logica.
import React, { useState } from 'react';
import { AiBox } from './AiBox';
import { AiFlow } from './AiFlow';
import { Note } from './AiScreen';
import { copyText } from './aiOpen';
import { redactText } from './promptBuilder';
import { FIELDS, buildImportPrompt, parseImport } from './oldMeasures';

const day = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('it-IT');
const num = (n) => String(n).replace('.', ',');

export const ImportVisits = ({ patient, avvisato, onUpdateDb, onClose, onDone }) => {
    const [detail, setDetail] = useState('');
    const [pasted, setPasted] = useState('');
    const [result, setResult] = useState(null);
    const [off, setOff] = useState([]); // date tolte a mano
    const [added, setAdded] = useState(0);
    const prompt = buildImportPrompt(redactText(detail, patient)); // niente nome e contatti nella richiesta

    const read = (t) => { setOff([]); const r = parseImport(t, (patient.visite || []).map((v) => v.data)); setResult(r); return r; };
    const chosen = result?.ok ? result.visits.filter((v) => !v.exists && !off.includes(v.data)) : [];

    const apply = () => {
        const base = Date.now();
        const added = chosen.map((v, i) => ({ id: base + i, data: v.data, peso: v.peso, dietStatus: 'todo', note: v.note || 'Importata da vecchi file', dettagli: v.dettagli }));
        onUpdateDb((prev) => ({
            ...prev,
            pazienti: prev.pazienti.map((p) => (p.id !== patient.id ? p : { ...p, visite: [...added, ...(p.visite || [])].sort((a, b) => String(b.data).localeCompare(String(a.data))) })),
        }));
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
    const copy = () => copyText(prompt);
    const applyLabel = chosen.length === 1 ? 'Aggiungi 1 visita' : `Aggiungi ${chosen.length} visite`;

    if (document.documentElement.dataset.look !== 'nuovo') {
        const toggle = (d) => setOff((o) => (o.includes(d) ? o.filter((x) => x !== d) : [...o, d]));
        const review = result?.ok && (
            <>
                <h2>Controlla le visite</h2>
                <p className="iv-sotto">Tocca una visita per toglierla o rimetterla.</p>
                <Note notes={result.notes} />
                <ul className="iv-visite">
                    {result.visits.map((v, i) => {
                        const on = !v.exists && !off.includes(v.data);
                        return (
                            <li key={v.data} style={{ animationDelay: `${Math.min(i, 8) * 0.06}s` }}>
                                <button type="button" className={on ? 'on' : ''} disabled={v.exists} aria-pressed={on} onClick={() => toggle(v.data)}>
                                    <span className="iv-spunta"><i className="ph-bold ph-check"></i></span>
                                    <span className="iv-quando"><b>{new Date(`${v.data}T12:00:00`).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}</b>{v.exists && <small>già presente</small>}</span>
                                    <span className="iv-peso">{num(v.peso)} <small>kg</small></span>
                                    {Object.keys(v.dettagli).length > 0 && (
                                        <span className="iv-valori">
                                            {FIELDS.filter(([k]) => v.dettagli[k] !== undefined).map(([k, label, unit]) => <span key={k}>{label} <b>{num(v.dettagli[k])}</b> {unit}</span>)}
                                        </span>
                                    )}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </>
        );
        return (
            <AiFlow nome="Importa vecchie misure" avvisato={avvisato} onClose={onClose}
                intro={{
                    scena: { da: [['ph-image', 'Foto'], ['ph-file-xls', 'Excel'], ['ph-note-pencil', 'Appunti']], a: [['10 feb', '94,5 kg'], ['16 giu', '87,8 kg'], ['6 ott', '84,6 kg']] },
                    titolo: 'Le vecchie misure, in ordine nello storico',
                    sotto: `Foto, fogli Excel o appunti di ${patient.nome}: un’AI li riordina, tu controlli e diventano visite.`,
                    passi: ['Scegli l’AI: la richiesta è già scritta', 'Alleghi i file e copi la sua risposta', 'Controlli visita per visita, poi aggiungi'],
                }}
                testo={prompt} sotto="Va bene qualsiasi AI: incollala nella chat, allega i file da importare (senza nomi) e invia."
                opzioni={(
                    <label className="block">
                        <span className="fld-label">Indicazioni sui file (facoltative)</span>
                        <textarea className="fld" rows={2} style={{ height: 'auto', paddingTop: 10 }} placeholder="Es. il peso è nella seconda colonna" value={detail} onChange={(e) => setDetail(e.target.value)} />
                    </label>
                )}
                onRead={read} errore={result && !result.ok ? result.fatal : ''} onForget={() => setResult(null)} review={review}
                apply={{ label: applyLabel, disabled: !chosen.length, fn: () => { setAdded(chosen.length); apply(); } }}
                fatto={{ titolo: added === 1 ? '1 visita aggiunta' : `${added} visite aggiunte`, sotto: `Le trovi nello storico di ${patient.nome}, al loro posto per data.`, cta: 'Vai allo storico', fn: onDone }} />
        );
    }

    return (
        <AiBox area="Vecchie misure" question={`Vecchie misure di ${patient.nome}`} placeholder="Vuoi dire qualcosa all’AI? Es. il peso è nella seconda colonna"
            chips={[]} kind="import" onKind={() => {}} detail={detail} onDetail={setDetail} fillsPlan options={<span>In ChatGPT allega anche i tuoi file, senza nomi.</span>}
            prompt={prompt} copy={copy} pasted={pasted} onPasted={(v) => { setPasted(v); setResult(null); }} result={result} onRead={read}
            review={table}
            onBack={() => setResult(null)} canApply={chosen.length > 0} onApply={() => { apply(); onDone(); }} applyLabel={applyLabel} onClose={onClose} />
    );
};
