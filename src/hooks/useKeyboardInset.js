import { useEffect } from 'react';
import { TELEFONO } from './useCompact';

const CAMPO = /^(INPUT|TEXTAREA|SELECT)$/;
// i campi che fanno salire la tastiera (date e menu a tendina aprono i loro selettori)
const SCRITTI = 'textarea, input:not([type]), input[type=text], input[type=search], input[type=email], input[type=tel], input[type=number], input[type=url], input[type=password]';
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent);

// Su iPhone la tastiera si apre sopra la pagina senza ridimensionarla: Safari allora spinge in su tutta la schermata
// e i fogli in basso restano nascosti. Calcoliamo lo spazio coperto (--kb) e quello che resta (--vvh): l'app si
// restringe a quello che si vede (orizzontale.css) e il campo che si sta scrivendo si porta in vista.
export const useKeyboardInset = () => {
    useEffect(() => {
        const vv = window.visualViewport;
        if (!vv) return undefined;
        const root = document.documentElement;
        let timer;
        const alti = {}; // altezza piena della pagina, una per orientamento
        let toccato = null; // la tastiera sale solo se il campo è stato toccato: il fuoco dato dall'app non la apre
        // si muove solo il riquadro che scorre, e solo se il campo è coperto: scrollIntoView spostava anche le cornici dell'app
        const reveal = () => {
            const t = document.activeElement;
            if (!root.hasAttribute('data-kb') && !(t && CAMPO.test(t.tagName))) return;
            if (root.hasAttribute('data-kb')) window.scrollTo(0, 0); // Safari ha spinto in su la pagina: si rimette giù
            let box = t.parentElement;
            while (box && !(/(auto|scroll)/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement;
            if (!box) return;
            const r = t.getBoundingClientRect();
            const visibile = root.hasAttribute('data-kb') ? parseFloat(root.style.getPropertyValue('--vvh')) : vv.height;
            const top = Math.max(box.getBoundingClientRect().top, 0) + 8;
            const bottom = Math.min(box.getBoundingClientRect().bottom, visibile) - 8;
            if (r.bottom > bottom || r.top < top) box.scrollBy({ top: r.top - (top + Math.max(top, bottom - r.height)) / 2, behavior: 'smooth' });
        };
        const update = () => {
            const t = document.activeElement;
            const scrive = !!t && t.matches?.(SCRITTI);
            // innerHeight si accorcia insieme alla tastiera: il confronto è con l'altezza più alta vista senza
            const full = (alti[window.innerWidth] = Math.max(alti[window.innerWidth] || 0, window.innerHeight, root.clientHeight));
            let kb = Math.max(0, full - vv.height);
            // Coricato l'iPhone dichiara molto meno di quello che la tastiera copre davvero (68 punti invece di 280):
            // lì vale almeno la quota che la tastiera occupa di solito. In verticale la misura è giusta, e la stima
            // serve solo finché non arriva: usata sempre, tagliava il contenuto più in alto della tastiera
            // a tastiera già aperta vale anche per il campo raggiunto con le frecce ^ v, che nessuno ha toccato
            if (IOS && scrive && (t === toccato || root.hasAttribute('data-kb')) && window.matchMedia(TELEFONO).matches && (window.innerWidth > full || kb < 150)) kb = Math.max(kb, Math.round(full * (window.innerWidth > full ? 0.68 : 0.45)));
            const open = scrive && kb > 80; // sotto 80px non e' una tastiera (barra del browser)
            // App aperta dall'icona: l'altezza più alta può contare anche la barra di stato, che per gli elementi
            // fissi non esiste. Senza toglierla, finestre e sfumature si fermavano 60 punti sopra la tastiera
            const extra = full - root.clientHeight;
            const barra = extra > 0 && extra < 80 ? extra : 0;
            root.style.setProperty('--kb', (open ? Math.max(0, Math.round(kb - barra)) : 0) + 'px');
            root.style.setProperty('--vvh', Math.round(full - (open ? kb : 0)) + 'px');
            root.toggleAttribute('data-kb', open);
        };
        const later = () => {
            update();
            clearTimeout(timer);
            timer = setTimeout(() => { update(); reveal(); }, 350);
        };
        const onTap = (e) => {
            const t = e.target.closest?.(SCRITTI);
            if (!t) return;
            toccato = t;
            if (t === document.activeElement) later(); // ritocco su un campo già attivo, con la tastiera chiusa
        };
        // chiusa la tastiera, iOS a volte lascia la pagina spostata: si rimette al suo posto
        const onBlur = () => setTimeout(() => {
            if (CAMPO.test(document.activeElement?.tagName || '')) return;
            toccato = null;
            update();
            window.scrollTo(0, 0);
        }, 80);
        vv.addEventListener('resize', later);
        document.addEventListener('pointerup', onTap, true);
        document.addEventListener('focusin', later);
        document.addEventListener('focusout', onBlur);
        update();
        return () => {
            clearTimeout(timer);
            vv.removeEventListener('resize', later);
            document.removeEventListener('pointerup', onTap, true);
            document.removeEventListener('focusin', later);
            document.removeEventListener('focusout', onBlur);
        };
    }, []);
};
