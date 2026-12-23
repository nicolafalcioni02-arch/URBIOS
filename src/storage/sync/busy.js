// Si possono ricaricare le schermate con i dati uniti senza far perdere ciò che si sta scrivendo?
// «A metà» = un campo toccato ancora a schermo, il cursore in un campo, una visita o una finestra aperta.
const FIELD = 'input:not([type=search]):not([type=file]):not([placeholder^="Cerca"]), textarea, select, [contenteditable="true"]';
const OPEN = '.vw-steps, .visit-bar, .modal-backdrop, .sheet-back, .report-overlay, .tp-overlay, [aria-modal="true"]:not(.ps)';
const touched = new Set();

if (typeof document !== 'undefined') {
    const mark = (e) => { if (e.target.matches?.(FIELD)) touched.add(e.target); };
    document.addEventListener('input', mark, true);
    document.addEventListener('change', mark, true);
}

export const busy = () => {
    touched.forEach((el) => { if (!el.isConnected) touched.delete(el); });
    return touched.size > 0 || !!document.activeElement?.matches?.(FIELD) || !!document.querySelector(OPEN);
};
