import React, { useEffect, useRef, useState } from 'react';
import { useArchive } from '../../storage/ArchiveProvider';
import { getAutoMinutes } from '../../storage/autoSave';

const OGNI_MINUTI = 20;

// Solo per chi salva a mano (senza cartella: Safari, Firefox). Ogni tanto, se ci sono modifiche non salvate, ricorda di salvare.
export const SaveReminder = () => {
    const { dirty, ephemeral, folderActive, saveFile, db, phoneSync } = useArchive();
    const [visibile, setVisibile] = useState(false);
    const [auto, setAuto] = useState(getAutoMinutes());
    useEffect(() => {
        const on = () => setAuto(getAutoMinutes());
        window.addEventListener('urbios-autosave', on);
        return () => window.removeEventListener('urbios-autosave', on);
    }, []);
    const salvaRef = useRef(saveFile);
    salvaRef.current = saveFile;
    const serve = dirty && !ephemeral && !folderActive && !phoneSync; // su iPhone c'è il tasto «Invia al Mac»

    // salvataggio automatico scelto nelle Impostazioni: scarica il file da solo
    useEffect(() => {
        if (!serve || auto <= 0) return undefined;
        const t = setInterval(() => { salvaRef.current().catch(() => {}); }, auto * 60 * 1000);
        return () => clearInterval(t);
    }, [serve, auto]);

    useEffect(() => {
        if (!serve || auto) { setVisibile(false); return undefined; }
        const t = setInterval(() => setVisibile(true), OGNI_MINUTI * 60 * 1000);
        return () => clearInterval(t);
    }, [serve, auto]);

    // "a ogni modifica" (auto = -1): si salva 5 secondi dopo l'ultima modifica, per non scaricare un file a ogni tasto
    useEffect(() => {
        if (!serve || auto >= 0) return undefined;
        const t = setTimeout(() => { salvaRef.current().catch(() => {}); }, 5000);
        return () => clearTimeout(t);
    }, [serve, auto, db]);

    if (!serve || auto || !visibile) return null;
    const salva = async () => {
        try { await saveFile(); setVisibile(false); } catch (e) { alert('Salvataggio non riuscito: ' + (e.message || e)); }
    };
    return (
        <div role="alert" style={{ position: 'fixed', left: '50%', bottom: 20, transform: 'translateX(-50%)', zIndex: 15000, width: 'min(520px, calc(100vw - 24px))', padding: '16px 18px', borderRadius: 20, background: '#fff', color: 'var(--ink)', border: '1px solid var(--line)', boxShadow: '0 24px 60px -20px rgba(0,0,0,.35)' }}>
            <b style={{ display: 'block', fontSize: 16 }}>Quando hai finito di lavorare, ricordati di salvare.</b>
            <span style={{ display: 'block', margin: '6px 0 12px', fontSize: 14, lineHeight: 1.45, color: 'var(--muted)' }}>Se la prossima volta apri una versione vecchia del file, perdi il lavoro fatto dopo.</span>
            <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" onClick={salva} style={{ padding: '9px 18px', borderRadius: 99, background: 'var(--ink)', color: '#fff', fontWeight: 600, fontSize: 14 }}>Salva ora</button>
                <button type="button" onClick={() => setVisibile(false)} style={{ padding: '9px 18px', borderRadius: 99, border: '1px solid var(--line)', fontWeight: 600, fontSize: 14 }}>Più tardi</button>
            </div>
        </div>
    );
};
