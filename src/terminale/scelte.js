// Hacker mode — scegliere con la tastiera ciò che si può toccare nell'ultima risposta (data-scelta):
// domande proposte, righe di un elenco, parole dell'avvio. La scelta si segna con data-qui.
import { useEffect, useState } from 'react';

const FRECCE = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

// ← → scorrono in fila; ↑ ↓ vanno alla riga sopra o sotto, nel punto più vicino. -1: sotto non c'è altro, si torna al prompt
export const prossima = (riquadri, i, tasto) => {
    if (tasto === 'ArrowLeft') return Math.max(i - 1, 0);
    if (tasto === 'ArrowRight') return Math.min(i + 1, riquadri.length - 1);
    const verso = tasto === 'ArrowDown' ? 1 : -1, qui = riquadri[i];
    const oltre = riquadri.map((q, j) => ({ j, alto: (q.top - qui.top) * verso, lato: Math.abs(q.left - qui.left) })).filter((x) => x.alto > 4);
    if (!oltre.length) return verso > 0 ? -1 : i;
    return oltre.sort((a, b) => a.alto - b.alto || a.lato - b.lato)[0].j;
};

// di una riga di tabella, le colonne separate
const nomeScelta = (e) => (!e ? '' : e.dataset.scelta ? e.dataset.scelta : e.cells ? [...e.cells].map((c) => c.textContent.trim()).filter(Boolean).join(' · ') : e.textContent.trim());

export const useScelte = (schermo, log) => {
    const [voci, setVoci] = useState([]);
    const [qui, setQui] = useState(-1);
    useEffect(() => {
        const ultimo = [...(schermo.current?.querySelectorAll('.tm-blocco') || [])].pop();
        setVoci(ultimo ? [...ultimo.querySelectorAll('[data-scelta]')] : []);
        setQui(-1);
    }, [log, schermo]);
    useEffect(() => {
        voci.forEach((e, i) => e.toggleAttribute('data-qui', i === qui));
        voci[qui]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        // il segno va tolto quando arriva una risposta nuova, se no resta acceso in quella vecchia
        return () => voci.forEach((e) => e.removeAttribute('data-qui'));
    }, [voci, qui]);

    // con la riga vuota. true: il tasto era per le scelte
    const tasto = (e) => {
        const n = voci.length;
        if (!n) return false;
        if (e.key === 'Tab') {
            const passo = e.shiftKey ? -1 : 1;
            setQui(qui < 0 ? (e.shiftKey ? n - 1 : 0) : (qui + passo + n) % n);
        } else if (FRECCE.includes(e.key)) {
            if (qui < 0 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return false;
            setQui(qui < 0 ? (e.key === 'ArrowUp' ? n - 1 : 0) : prossima(voci.map((v) => v.getBoundingClientRect()), qui, e.key));
        } else if (e.key === 'Enter' && qui >= 0) {
            voci[qui].click();
        } else if (e.key === 'Escape') {
            // si lascia l'elenco: da qui ↑ ↓ tornano allo storico
            setVoci([]);
        } else return false;
        e.preventDefault();
        return true;
    };
    return { quante: voci.length, scelta: nomeScelta(voci[qui]), tasto };
};
