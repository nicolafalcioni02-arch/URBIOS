import { useEffect, useRef } from 'react';

// l'ultimo clic è stato sulla barra? Fuori dal componente: la barra si rimonta passando da una sezione all'altra
let onBar = false;
if (typeof window !== 'undefined') window.addEventListener('pointerdown', (e) => { onBar = !!e.target.closest?.('.pn'); }, true);

// Frecce su e giù, solo se si sta lavorando sulla barra (ultimo clic lì; un clic nel resto della pagina le restituisce allo scorrimento): si passa alla voce (o sottovoce) precedente o seguente della barra laterale.
// Ferme mentre si scrive o c'è una finestra aperta.
export const useNavArrows = () => {
    const ref = useRef(null);
    useEffect(() => {
        const onKey = (e) => {
            const dir = { ArrowUp: -1, ArrowDown: 1 }[e.key];
            const nav = ref.current;
            if (!dir || !onBar || !nav || !nav.offsetParent && getComputedStyle(nav).position !== 'fixed') return;
            if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
            if (e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
            if (document.querySelector('.sheet-back, .nv-show, .pc-overlay, [role="dialog"], [aria-modal="true"]')) return;
            const items = [...nav.querySelectorAll('.pn-item, .pn-sub')].filter((b) => !b.closest('.nv-homenav-end') && !b.dataset.noarrow);
            // la voce aperta più in fondo: la sottovoce, se c'è
            const at = items.reduce((found, b, i) => (b.classList.contains('on') ? i : found), -1);
            const next = items[at + dir];
            if (at < 0 || !next) return;
            e.preventDefault();
            next.click();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);
    return ref;
};
