import React, { useMemo, useState } from 'react';
import ReactDOM from 'react-dom';
import { generateWeeks } from '../logic/periodization';
import { isCardio } from '../logic/analysis';
import { isWorkSet } from '../logic/trainingModel';
import { Info } from '../tools/ui';

// Aspetto Nuovo: progressione in tre scelte (da dove, per quanto, cosa cresce) e l'anteprima esercizio per esercizio.
const CHOICES = [
    ['carico', 'Il carico', 'Ogni settimana aggiungi chili. Se nella scheda usi la percentuale del massimale, sale quella.'],
    ['ripetizioni', 'Le ripetizioni', 'Ogni settimana una ripetizione in più per serie, con lo stesso carico.'],
    ['sforzo', 'Lo sforzo', 'Ogni settimana lo sforzo richiesto (RPE) sale di mezzo punto, fino a 9. Il peso lo sceglie chi si allena.'],
];

const uid = () => 'id-' + Math.random().toString(36).slice(2, 11);
const num = (v) => {
    const n = parseFloat(String(v ?? '').replace(',', '.'));
    return Number.isFinite(n) ? n : null;
};

const short = (ex) => {
    const work = ex.sets.filter(isWorkSet);
    const s = work[0];
    if (!s) return '-';
    const kg = s.load ? `${String(s.load).replace('.', ',')} kg` : s.pct ? `${s.pct}%` : '';
    return [`${work.length}×${s.reps || '?'}`, kg, s.rpe ? `RPE ${String(s.rpe).replace('.', ',')}` : ''].filter(Boolean).join(', ');
};

export const ProgressionNuovo = ({ weeks, massimali, onApply, onClose }) => {
    const [baseId, setBaseId] = useState(() => (weeks.find((w) => w.kind !== 'deload') || weeks[0])?.id || '');
    const [total, setTotal] = useState(4);
    const [choice, setChoice] = useState('carico');
    const [inc, setInc] = useState('2,5');
    const [deload, setDeload] = useState(true);
    const [off, setOff] = useState([]); // esercizi esclusi, "seduta:posizione"
    const [sure, setSure] = useState(false);

    const base = weeks.find((w) => w.id === baseId) || weeks[0];
    const idx = weeks.indexOf(base);
    const dropped = weeks.length - 1 - idx;

    const generated = useMemo(() => {
        const out = generateWeeks(base, {
            model: choice === 'sforzo' ? 'rpe' : 'lineare',
            total,
            increment: choice === 'carico' ? num(inc) || 0 : 0,
            unit: 'kg',
            deload,
            massimali,
            baseRpe: 7,
            startNumber: idx + 1,
        });
        return out.map((w, i) => {
            if (i === 0) return w;
            return {
                ...w,
                days: w.days.map((d, di) => ({
                    ...d,
                    exercises: d.exercises.map((e, ei) => {
                        if (isCardio(e)) return e;
                        // escluso: resta com'è nella settimana di partenza (lo scarico vale comunque per tutti)
                        if (off.includes(`${di}:${ei}`)) return w.kind === 'deload' ? e : { ...e, sets: base.days[di].exercises[ei].sets.map((s) => ({ ...s, id: uid() })) };
                        if (choice !== 'ripetizioni' || w.kind === 'deload') return e;
                        return { ...e, sets: e.sets.map((s) => (/^\d+$/.test(String(s.reps).trim()) ? { ...s, reps: String(Number(s.reps) + i) } : s)) };
                    }),
                })),
            };
        });
    }, [base, total, choice, inc, deload, massimali, off, idx]);

    const rows = base.days.flatMap((d, di) => d.exercises.map((e, ei) => ({ e, key: `${di}:${ei}`, di, ei, day: d.title || `Seduta ${di + 1}` })).filter((r) => r.e.name && !isCardio(r.e)));
    const noLoad = choice === 'carico' && rows.some((r) => !r.e.sets.some((s) => s.load || s.pct));
    // esercizi cambiati a mano nelle settimane dopo: la progressione li rimetterebbe come nella partenza
    const names = (w) => w.days.map((d) => d.exercises.map((e) => e.name).filter(Boolean).join('|')).join('/');
    const differs = weeks.slice(idx + 1).some((w) => names(w) !== names(base));
    const toggle = (key) => setOff((c) => (c.includes(key) ? c.filter((k) => k !== key) : [...c, key]));
    const apply = () => {
        if (!sure && dropped > 0) return setSure(true);
        onApply([...weeks.slice(0, idx), ...generated]);
        onClose();
    };

    return ReactDOM.createPortal(
        <div className="t-modal-overlay" style={{ display: 'flex', zIndex: 25000 }} onClick={onClose}>
            <div className="t-modal-card nv-pr" onClick={(e) => e.stopPropagation()}>
                <header className="nv-an-head">
                    <div>
                        <h2>Genera progressione</h2>
                        <p>Scrivi le settimane successive partendo da una già pronta.</p>
                    </div>
                    <button type="button" onClick={onClose} className="t-icon-btn" aria-label="Chiudi">
                        <i className="ph-bold ph-x"></i>
                    </button>
                </header>

                <div className="nv-pr-row">
                    <b>1. Parti da</b>
                    <div>
                    <select value={base.id} onChange={(e) => { setBaseId(e.target.value); setSure(false); }} aria-label="Settimana di partenza">
                        {weeks.map((w, i) => <option key={w.id} value={w.id}>{w.title || `Settimana ${i + 1}`}</option>)}
                    </select>
                    <span>e arriva a</span>
                    {[3, 4, 6, 8].map((n) => (
                        <button key={n} type="button" className={total === n ? 'on' : ''} onClick={() => setTotal(n)}>{n} settimane</button>
                    ))}
                    </div>
                </div>
                <div className="nv-pr-row">
                    <b>2. Cosa cresce</b>
                    <div>
                    {CHOICES.map(([id, label, info]) => (
                        <span key={id} className="nv-pr-choice">
                            <button type="button" className={choice === id ? 'on' : ''} onClick={() => setChoice(id)}>{label}</button>
                            <Info text={info} label={`Cos'è: ${label}`} />
                        </span>
                    ))}
                    {choice === 'carico' && (
                        <label>
                            di <input value={inc} onChange={(e) => setInc(e.target.value)} inputMode="decimal" aria-label="Chili in più a settimana" /> kg a settimana
                        </label>
                    )}
                    </div>
                </div>
                <div className="nv-pr-row">
                    <b>3. Alla fine</b>
                    <div>
                    <label>
                        <input type="checkbox" checked={deload} onChange={(e) => setDeload(e.target.checked)} /> ultima settimana di scarico
                    </label>
                    <Info text="Una settimana più leggera (circa 40% di serie in meno e carichi più bassi) per recuperare." label="Cos'è: scarico" />
                    </div>
                </div>

                {differs && <p className="nv-pr-note">Attenzione: nelle settimane successive hai esercizi diversi. Applicando tornano quelli di partenza.</p>}
                {noLoad && <p className="nv-pr-note">Alcuni esercizi non hanno il carico scritto: per loro il peso non può salire.</p>}
                <div className="nv-pr-table">
                    <table className="nv-an-table">
                        <colgroup>
                            <col className="ex" />
                            {generated.map((w, i) => <col key={i} />)}
                        </colgroup>
                        <thead>
                            <tr>
                                <th>Esercizi (togli la spunta per lasciarli uguali)</th>
                                {generated.map((w, i) => <th key={i}>{w.kind === 'deload' ? 'Scarico' : `Sett. ${idx + i + 1}`}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r) => (
                                <tr key={r.key}>
                                    <td>
                                        <label className="nv-pr-ex">
                                            <input type="checkbox" checked={!off.includes(r.key)} onChange={() => toggle(r.key)} />
                                            <span>{r.e.name}<small>{r.day}</small></span>
                                        </label>
                                    </td>
                                    {generated.map((w, i) => <td key={i}>{short(w.days[r.di].exercises[r.ei])}</td>)}
                                </tr>
                            ))}
                            {!rows.length && <tr><td colSpan={total + 1}>La settimana di partenza non ha esercizi.</td></tr>}
                        </tbody>
                    </table>
                </div>

                <footer className="nv-pr-foot">
                    <span>{dropped > 0 ? `Sostituisce ${dropped === 1 ? 'la settimana' : `le ${dropped} settimane`} dopo quella di partenza.` : 'Aggiunge le settimane dopo quella di partenza.'}</span>
                    <button type="button" onClick={onClose}>Annulla</button>
                    <button type="button" className="dark" disabled={!rows.length} onClick={apply}>{sure ? 'Confermi la sostituzione?' : 'Applica'}</button>
                </footer>
            </div>
        </div>,
        document.body
    );
};
