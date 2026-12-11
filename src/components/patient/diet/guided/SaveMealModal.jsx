import React, { useState } from 'react';
import { createPortal } from 'react-dom';

// Salva un pasto nei "pasti salvati": si sceglie il nome (e una nota) prima di salvarlo.
export const SaveMealModal = ({ meal, kcal, library = [], onSave, onClose }) => {
    const [title, setTitle] = useState(meal.title || '');
    const [note, setNote] = useState('');
    const name = title.trim();
    const twin = library.some((l) => String(l.title).trim().toLowerCase() === name.toLowerCase());

    return createPortal(
        <div className="gs-back" onClick={onClose} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
            <form
                className="gs-panel"
                role="dialog"
                aria-modal="true"
                aria-label="Salva il pasto"
                onClick={(e) => e.stopPropagation()}
                onSubmit={(e) => {
                    e.preventDefault();
                    if (!name) return;
                    onSave(name, note.trim());
                    onClose();
                }}
            >
                <p className="text-[18px] font-medium mb-4">Salva il pasto</p>
                <label className="fld-label" htmlFor="sm-name">Nome</label>
                <input id="sm-name" className="fld" autoFocus onFocus={(e) => e.target.select()} value={title} onChange={(e) => setTitle(e.target.value)} />
                {twin && <p className="text-[12.5px] mt-1" style={{ color: 'var(--warn)' }}>Hai già un pasto con questo nome.</p>}
                <label className="fld-label mt-3" htmlFor="sm-note">Note (facoltative)</label>
                <textarea id="sm-note" className="fld" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
                <ul className="mt-3 text-[13.5px]" style={{ maxHeight: 160, overflowY: 'auto' }}>
                    {meal.items.map((it) => (
                        <li key={it.id} className="flex justify-between gap-3 py-1" style={{ borderBottom: '1px solid var(--line)' }}>
                            <span>{it.name}</span>
                            <span className="flex-none" style={{ color: 'var(--muted)' }}>{it.weight} g</span>
                        </li>
                    ))}
                </ul>
                <p className="mt-2 text-[14px]">Totale <b>{Math.round(kcal)} kcal</b></p>
                <div className="flex gap-2 mt-4">
                    <button type="button" className="dg-chip row" onClick={onClose}>Annulla</button>
                    <button type="submit" className="vw-next flex-1" disabled={!name}>Salva</button>
                </div>
            </form>
        </div>,
        document.body
    );
};
