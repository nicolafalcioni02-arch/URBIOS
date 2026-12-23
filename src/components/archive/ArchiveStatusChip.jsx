import React, { useState } from 'react';
import { useArchive } from '../../storage/ArchiveProvider';

// Stato del salvataggio e pulsante "Salva": pastiglia in basso a sinistra, oppure tondo (orb) nella barra in alto.
// Dove c'è il tondo la pastiglia si nasconde (index.css).
export const ArchiveStatusChip = ({ orb = false }) => {
    const { dirty, ephemeral, encrypted, lastSavedAt, saveFile, folderActive, phoneSync } = useArchive();
    const [busy, setBusy] = useState(false);

    if (ephemeral) {
        if (orb || import.meta.env.DEV) return null; // in sviluppo la pastiglia demo non serve
        return (
            <div className="archive-chip fixed bottom-3 left-3 z-[900] bg-white border border-gray-200 text-gray-900 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-sm">
                Demo · nulla viene salvato
            </div>
        );
    }

    const onSave = async () => {
        setBusy(true);
        try {
            await saveFile();
        } catch (e) {
            alert('Salvataggio non riuscito: ' + (e.message || e));
        }
        setBusy(false);
    };

    if (phoneSync && !orb) return null; // su iPhone niente pastiglie sopra le schermate: si sincronizza da «Altro»

    const time = lastSavedAt ? new Date(lastSavedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : null;

    if (orb) {
        const label = phoneSync ? (dirty ? 'Invia al Mac' : 'Sincronizza con il Mac') : busy ? 'Salvataggio…' : dirty ? 'Non salvato: salva ora' : `Salvato${time ? ' alle ' + time : ''}${folderActive ? ', nella tua cartella' : ''}`;
        return (
            <button className="save-orb vw-chip relative !px-0 w-10 !h-10 justify-center flex-none" onClick={onSave} disabled={busy} title={label} aria-label={label}>
                <i className={`ph ${busy ? 'ph-circle-notch animate-spin' : phoneSync ? 'ph-arrows-down-up' : 'ph-floppy-disk'}`}></i>
                <span className="absolute top-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[color:var(--surface)]" style={{ background: dirty ? 'var(--ink)' : 'var(--ok)' }}></span>
            </button>
        );
    }

    return (
        <button
            onClick={onSave}
            disabled={busy}
            title={dirty ? 'Modifiche non salvate nel file: clicca per salvare' : 'Tutto salvato nel file'}
            className={`archive-chip fixed bottom-3 left-3 z-[900] flex items-center gap-2 rounded-full px-3 py-2 text-[11px] font-bold shadow-md border transition-all print:hidden ${
                dirty ? 'bg-black border-black text-white' : 'bg-white border-gray-200 text-gray-500'
            }`}
        >
            <span className={`w-2 h-2 rounded-full ${dirty ? 'bg-white' : 'bg-green-500'}`}></span>
            {encrypted && <i className="ph-fill ph-lock-key text-sm"></i>}
            {busy ? 'Salvataggio…' : dirty ? (folderActive ? 'Salvo da solo…' : 'Non salvato · Salva ora') : `Salvato${time ? ' alle ' + time : ''}${folderActive ? ', nella cartella' : ''}`}
        </button>
    );
};
