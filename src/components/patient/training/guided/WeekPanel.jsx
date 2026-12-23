import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { move } from './trainingGuidedLogic';
import { isNuovo } from '../tools/ui';

// Dettagli di una settimana (dalla griglia): nome, scarico, posizione, duplica, elimina (con conferma).
export const WeekPanel = ({ weeks, setWeeks, weekId, ops, onClose }) => {
    const [confirm, setConfirm] = useState(false);
    const i = weeks.findIndex((w) => w.id === weekId);
    const w = weeks[i];
    if (!w) return null;
    const shift = (to) => setWeeks((ws) => move(ws, i, to));

    if (isNuovo()) {
        const n = i + 1;
        const custom = /^settimana \d+( \(scarico\))?$/i.test(w.title || '') ? '' : w.title || '';
        const row = (title, help, children) => (
            <div className="nv-wk-row">
                <div><b>{title}</b><span>{help}</span></div>
                <div>{children}</div>
            </div>
        );
        return createPortal(
            <div className="t-modal-overlay" style={{ display: 'flex', zIndex: 25000 }} onClick={onClose}>
                <div className="t-modal-card nv-pr nv-wk" onClick={(e) => e.stopPropagation()}>
                    <header className="nv-an-head">
                        <div>
                            <h2>Settimana {n} di {weeks.length}</h2>
                        </div>
                        <button type="button" className="t-icon-btn" onClick={onClose} aria-label="Chiudi">
                            <i className="ph-bold ph-x"></i>
                        </button>
                    </header>
                    {row('Nome', 'Facoltativo', <input value={custom} onChange={(e) => ops.updateWeekField(w.id, 'title', e.target.value)} placeholder={`Settimana ${n}`} aria-label="Nome della settimana" />)}
                    {row('Settimana di scarico', 'Più leggera, per recuperare', (
                        <label>
                            <input type="checkbox" checked={w.kind === 'deload'} onChange={(e) => ops.updateWeekField(w.id, 'kind', e.target.checked ? 'deload' : '')} /> Sì, è di scarico
                        </label>
                    ))}
                    {weeks.length > 1 && row('Ordine', 'Scambia di posto questa settimana con quella vicina', (
                        <>
                            {i > 0 && <button type="button" onClick={() => shift(i - 1)}>Falla diventare la {n - 1}ª</button>}
                            {i < weeks.length - 1 && <button type="button" onClick={() => shift(i + 1)}>Falla diventare la {n + 1}ª</button>}
                        </>
                    ))}
                    {row('Copia', 'Crea un’altra settimana identica, in fondo', <button type="button" onClick={() => { ops.duplicateWeek(w.id); onClose(); }}>Fai una copia</button>)}
                    {weeks.length > 1 && row('Elimina', 'Toglie la settimana con i suoi esercizi', (
                        <button type="button" className={confirm ? 'danger' : ''} onClick={() => { if (!confirm) return setConfirm(true); ops.removeWeek(w.id); onClose(); }}>
                            {confirm ? 'Confermi? Si perdono i dati' : 'Elimina la settimana'}
                        </button>
                    ))}
                    <footer className="nv-pr-foot">
                        <span></span>
                        <button type="button" className="dark" onClick={onClose}>Fatto</button>
                    </footer>
                </div>
            </div>,
            document.body
        );
    }

    return createPortal(
        <div className="sheet-back" onClick={onClose}>
            <div className="sheet t-cellsheet" onClick={(e) => e.stopPropagation()}>
                <div className="t-cell-head">
                    <div className="min-w-0">
                        <p>{w.title || `Settimana ${i + 1}`}</p>
                        <span>Settimana {i + 1} di {weeks.length} · {w.days.length} {w.days.length === 1 ? 'seduta' : 'sedute'}</span>
                    </div>
                    <button className="dg-ghost" onClick={onClose} aria-label="Chiudi">
                        <i className="ph-bold ph-x"></i>
                    </button>
                </div>

                <div className="t-wk-field">
                    <label className="fld-label">Nome</label>
                    <input className="fld" value={w.title} onChange={(e) => ops.updateWeekField(w.id, 'title', e.target.value)} placeholder={`Settimana ${i + 1}`} />
                </div>
                <label className="t-wk-switch">
                    <span>
                        <b>Settimana di scarico</b>
                        <small>Meno volume e/o carico per recuperare</small>
                    </span>
                    <input type="checkbox" checked={w.kind === 'deload'} onChange={(e) => ops.updateWeekField(w.id, 'kind', e.target.checked ? 'deload' : '')} />
                </label>

                <div className="t-wk-actions">
                    <button className="dg-sm" disabled={i === 0} onClick={() => shift(i - 1)}>
                        <i className="ph ph-caret-left"></i> Prima
                    </button>
                    <button className="dg-sm" disabled={i === weeks.length - 1} onClick={() => shift(i + 1)}>
                        Dopo <i className="ph ph-arrow-right"></i>
                    </button>
                    <button className="dg-sm" onClick={() => { ops.duplicateWeek(w.id); onClose(); }}>
                        <i className="ph ph-copy"></i> Duplica
                    </button>
                </div>

                {weeks.length > 1 && (confirm ? (
                    <div className="t-wk-del">
                        <p>Eliminare questa settimana? Sedute ed esercizi andranno persi.</p>
                        <div>
                            <button className="dg-sm" onClick={() => setConfirm(false)}>Annulla</button>
                            <button className="dg-sm t-danger" onClick={() => { ops.removeWeek(w.id); onClose(); }}>Sì, elimina</button>
                        </div>
                    </div>
                ) : (
                    <button className="t-wk-delbtn" onClick={() => setConfirm(true)}>
                        <i className="ph ph-trash"></i> Elimina la settimana
                    </button>
                ))}
                <button className="vw-next t-cell-done" onClick={onClose}>Fatto</button>
            </div>
        </div>,
        document.body
    );
};
