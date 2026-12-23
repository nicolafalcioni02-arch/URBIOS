import React, { useState } from 'react';

// Barra sopra i campi di testo dell'AI: seleziona tutto, copia tutto, incolla, cancella tutto.
// getEl() restituisce il <textarea> (o l'elemento di testo, se sola lettura); onChange è omesso nei campi di sola lettura.
// mostra: quali tasti (e in che ordine); estesi: scritte per intero.
export const AiTextTools = ({ value, onChange, getEl, mostra = ['sel', 'copy', 'paste', 'clear'], estesi = false, className = '' }) => {
    const [done, setDone] = useState('');
    const flash = (k) => { setDone(k); setTimeout(() => setDone(''), 1400); };
    const select = () => {
        const el = getEl?.();
        if (!el) return;
        if (el.select) { el.focus(); el.select(); return; }
        const r = document.createRange();
        r.selectNodeContents(el);
        const s = window.getSelection();
        s.removeAllRanges();
        s.addRange(r);
    };
    const copy = async () => {
        try { await navigator.clipboard.writeText(value || ''); flash('copy'); } catch { select(); document.execCommand?.('copy'); flash('copy'); }
    };
    const paste = async () => {
        try { onChange(await navigator.clipboard.readText()); flash('paste'); } catch { getEl?.()?.focus(); }
    };
    const clear = () => { onChange(''); getEl?.()?.focus?.(); };
    const empty = !value;
    const tasti = {
        sel: ['selection-all', 'Seleziona', 'Seleziona tutto', select, empty],
        copy: ['copy', 'Copia', 'Copia tutto', copy, empty],
        paste: onChange && ['clipboard-text', 'Incolla', estesi ? 'Incolla' : 'Incolla dagli appunti', paste, false],
        clear: onChange && ['trash', 'Svuota', estesi ? 'Elimina tutto' : 'Cancella tutto', clear, empty],
    };
    return (
        <div className={`ai-tools ${className}`} role="toolbar" aria-label="Strumenti del testo">
            {mostra.filter((k) => tasti[k]).map((k) => {
                const [icon, breve, esteso, fn, off] = tasti[k];
                return (
                    <button key={k} type="button" className="vw-chip ai-tt" onClick={fn} disabled={off} title={esteso} aria-label={esteso}>
                        <i className={`ph ph-${done === k ? 'check' : icon}`}></i><span>{estesi ? esteso : breve}</span>
                    </button>
                );
            })}
        </div>
    );
};
