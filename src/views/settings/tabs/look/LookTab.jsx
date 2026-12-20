import React from 'react';
import { COLORI, coloreOf } from '../../../../stile/colore';
import { Page } from '../../ui/kit';

export const LookTab = ({ db, onUpdateDb }) => {
    const current = coloreOf(db);
    const pick = (colore) => onUpdateDb((prev) => ({ ...prev, colore }));

    return (
        <Page title="Aspetto" intro="Il colore del menu del paziente e delle voci attive. La scelta si salva nel file archivio.">
            <div className="flex flex-wrap items-end gap-3">
                {COLORI.map((c) => (
                    <button key={c.id} type="button" onClick={() => pick(c.id)} aria-pressed={c.id === current} className="text-[12px] text-[color:var(--ink)]">
                        <span className="block w-16 h-12 mb-1" style={{ background: c.id, border: c.id === current ? '3px solid #000' : '1px solid var(--line)' }} />
                        {c.name}
                    </button>
                ))}
                <label className="text-[12px] text-[color:var(--ink)]">
                    <input type="color" value={current} onChange={(e) => pick(e.target.value)} className="block w-16 h-12 mb-1 cursor-pointer" />
                    Altro
                </label>
            </div>
        </Page>
    );
};
