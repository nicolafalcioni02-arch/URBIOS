import React, { useState } from 'react';
import { SECTIONS, countFilled } from '../data/visitSections';

// "oggi alle 14:32", oppure "9 dicembre alle 09:05"
const quando = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    const giorno = d.toDateString() === new Date().toDateString() ? 'oggi' : d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
    return `${giorno} alle ${d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`;
};

// Sotto "Che visita è?": la visita in sospeso (non ancora salvata). Quelle terminate stanno nello Storico.
export const VisitLog = ({ draft, onResume, onDiscard, draftAt, visits = [], onResumeDiet, onDropDiet }) => {
    const [confirm, setConfirm] = useState(false);
    const [drop, setDrop] = useState(null);
    const diets = visits.filter((x) => x.dietStatus === 'draft').sort((a, b) => String(b.dietSavedAt || '').localeCompare(String(a.dietSavedAt || '')));
    const hasDraft = hasDraftData(draft);
    if (!hasDraft && !diets.length) return null;
    const filled = SECTIONS.filter((s) => !s.countPatient && countFilled(s, draft) > 0).map((s) => s.short);
    if (draft?.diet_plan_data?.length) filled.push('Dieta');

    return (
        <div className="st-plans rise" style={{ animationDelay: '.3s' }}>
            <div className="st-plans-head">
                <h3>Da finire</h3>
            </div>
            <div className="flex flex-col gap-2">
                {hasDraft && (
                <div className="st-plan w-full">
                    <span className="w-2 h-2 rounded-full flex-none" style={{ background: 'var(--warn)' }}></span>
                    <span className="min-w-0 flex-1 text-left">
                        <b>Visita in sospeso</b>
                        <small>
                            {filled.length ? `Compilato: ${filled.join(', ')}` : 'Non ancora salvata'}
                            {draftAt && `, modificata ${quando(draftAt)}`}
                        </small>
                    </span>
                    <button
                        className="vw-chip"
                        style={confirm ? { color: 'var(--bad)', borderColor: 'var(--bad)' } : undefined}
                        onClick={() => {
                            if (confirm) onDiscard();
                            setConfirm(!confirm);
                        }}
                        onBlur={() => setConfirm(false)}
                    >
                        {confirm ? 'Confermi?' : 'Elimina'}
                    </button>
                    <button className="vw-chip" style={{ background: 'var(--ink)', borderColor: 'var(--ink)', color: '#fff' }} onClick={onResume}>
                        Riprendi
                    </button>
                </div>
                )}
                {diets.map((x) => (
                    <div className="st-plan w-full" key={x.id}>
                        <span className="w-2 h-2 rounded-full flex-none" style={{ background: 'var(--warn)' }}></span>
                        <span className="min-w-0 flex-1 text-left">
                            <b>Dieta in sospeso</b>
                            <small>
                                Visita del {new Date(x.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}
                                {x.dietSavedAt && `, modificata ${quando(x.dietSavedAt)}`}
                            </small>
                        </span>
                        <button
                            className="vw-chip"
                            style={drop === x.id ? { color: 'var(--bad)', borderColor: 'var(--bad)' } : undefined}
                            onClick={() => {
                                if (drop === x.id) onDropDiet(x.id);
                                setDrop(drop === x.id ? null : x.id);
                            }}
                            onBlur={() => setDrop(null)}
                        >
                            {drop === x.id ? 'Confermi?' : 'Togli'}
                        </button>
                        <button className="vw-chip" style={{ background: 'var(--ink)', borderColor: 'var(--ink)', color: '#fff' }} onClick={() => onResumeDiet(x.id)}>
                            Riprendi
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

// `percorso` ricorda solo il tipo di visita scelto: da solo non fa una visita in sospeso
export const hasDraftData = (d) => Object.entries(d || {}).some(([k, v]) => k !== 'percorso' && (Array.isArray(v) ? v.length > 0 : String(v ?? '') !== ''));
