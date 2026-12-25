import { useEffect } from 'react';
import { TELEFONO } from './useCompact';

const CAMPO = /^(INPUT|TEXTAREA|SELECT)$/;
// i campi che fanno salire la tastiera (date e menu a tendina aprono i loro selettori)
const SCRITTI = 'textarea, input:not([type]), input[type=text], input[type=search], input[type=email], input[type=tel], input[type=number], input[type=url], input[type=password]';
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent);

// Su iPhone la tastiera si apre sopra la pagina senza ridimensionarla: Safari allora spinge in su tutta la schermata
// e i fogli in basso restano nascosti. Calcoliamo lo spazio coperto (--kb) e quello che resta (--vvh): l'app si
// restringe a quello che si vede (orizzontale.css) e il campo che si sta scrivendo si porta in vista.
// fermo: la pagina non la spinge più iOS, la muove solo l'app (serve che le schermate si restringano da sé)
export const useKeyboardInset = ({ fermo = false } = {}) => {
    useEffect(() => {
        const vv = window.visualViewport;
        if (!vv) return undefined;
        const root = document.documentElement;
        let timer;
        const alti = {}; // altezza piena della pagina, una per orientamento
        let toccato = null; // la tastiera sale solo se il campo è stato toccato: il fuoco dato dall'app non la apre
        const rimetti = () => window.scrollTo({ top: 0, behavior: fermo ? 'smooth' : 'auto' }); // anche il ritorno si vede scivolare
        // si muove solo il riquadro che scorre, e solo se il campo è coperto: scrollIntoView spostava anche le cornici dell'app
        const reveal = () => {
            const t = document.activeElement;
            if (!root.hasAttribute('data-kb') && !(t && CAMPO.test(t.tagName))) return;
            const aperta = root.hasAttribute('data-kb');
            const visibile = aperta ? parseFloat(root.style.getPropertyValue('--vvh')) : vv.height;
            let box = t.parentElement;
            while (box && box !== document.body && box !== root && !(/(auto|scroll)/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement;
            if (box === document.body || box === root) box = null;
            // nessun riquadro che scorre: è la pagina intera. Rimetterla in cima a occhi chiusi lasciava il campo
            // sotto la tastiera, senza poterci scrivere: si sposta lei, di quanto serve, facendo posto in fondo
            if (!box) {
                if (!aperta) return;
                const q = t.getBoundingClientRect(), giu = q.top + window.scrollY;
                if (giu + q.height <= visibile - 8) { rimetti(); return; }
                document.body.style.paddingBottom = Math.max(0, window.innerHeight - visibile) + 'px';
                window.scrollTo({ top: giu - Math.max(8, (visibile - q.height) / 2), behavior: 'smooth' });
                return;
            }
            if (aperta) rimetti(); // Safari ha spinto in su la pagina: si rimette giù
            const r = t.getBoundingClientRect();
            const top = Math.max(box.getBoundingClientRect().top, 0) + 8;
            const bottom = Math.min(box.getBoundingClientRect().bottom, visibile) - 8;
            const at = box.querySelector('.at')?.getBoundingClientRect(); // i tasti subito sotto il campo restano in vista con lui
            const fondo = at && at.top >= r.bottom - 12 && at.top - r.bottom < 48 ? at.bottom : r.bottom;
            if (fondo > bottom || r.top < top) box.scrollBy({ top: fermo ? Math.min(r.top - top, fondo - bottom) : r.top - (top + Math.max(top, bottom - (fondo - r.top))) / 2, behavior: 'smooth' }); // nell'app paziente, solo quanto serve
        };
        const update = () => {
            const t = document.activeElement;
            const scrive = !!t && t.matches?.(SCRITTI) && !t.readOnly; // un campo di sola lettura non apre la tastiera
            // innerHeight si accorcia insieme alla tastiera: il confronto è con l'altezza più alta vista senza
            const full = (alti[window.innerWidth] = Math.max(alti[window.innerWidth] || 0, window.innerHeight, root.clientHeight));
            let kb = Math.max(0, full - vv.height);
            // Coricato l'iPhone dichiara molto meno di quello che la tastiera copre davvero (68 punti invece di 280):
            // lì vale almeno la quota che la tastiera occupa di solito. In verticale la misura è giusta, e la stima
            // serve solo finché non arriva: usata sempre, tagliava il contenuto più in alto della tastiera
            // a tastiera già aperta vale anche per il campo raggiunto con le frecce ^ v, che nessuno ha toccato
            // Nell'app paziente in verticale non si stima mai: partendo prima della tastiera la schermata si inceppava mentre
            // iOS la apriva e faceva un salto; e dove la stima è più alta del vero saliva troppo, per poi tornare giù
            if (IOS && scrive && (!fermo || window.innerWidth > full) && (t === toccato || root.hasAttribute('data-kb')) && window.matchMedia(TELEFONO).matches && (window.innerWidth > full || kb < 150)) kb = Math.max(kb, Math.round(full * (window.innerWidth > full ? 0.68 : 0.45)));
            const open = scrive && kb > 80; // sotto 80px non e' una tastiera (barra del browser)
            // App aperta dall'icona: l'altezza più alta può contare anche la barra di stato, che per gli elementi
            // fissi non esiste. Senza toglierla, finestre e sfumature si fermavano 60 punti sopra la tastiera
            const extra = full - root.clientHeight;
            const barra = extra > 0 && extra < 80 ? extra : 0;
            root.style.setProperty('--kb', (open ? Math.max(0, Math.round(kb - barra)) : 0) + 'px');
            root.style.setProperty('--vvh', Math.round(full - (open ? kb : 0)) + 'px');
            root.toggleAttribute('data-kb', open);
            if (!open) document.body.style.paddingBottom = '';
        };
        const later = () => {
            update();
            clearTimeout(timer);
            timer = setTimeout(() => { update(); reveal(); }, fermo ? 480 : 350); // si misura a movimento finito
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
            rimetti();
        }, 80);
        // Al tocco di un campo iOS spinge su di colpo tutta la pagina: è lo scatto. Il campo prende il fuoco mentre
        // per iOS sta in cima allo schermo, così non spinge niente; poi torna dov'era e a scivolare è la schermata
        const inAlto = new WeakSet();
        const alza = (t) => {
            if (inAlto.has(t)) return;
            inAlto.add(t);
            const { transform, transition } = t.style;
            t.style.transition = 'none';
            t.style.transform = 'translateY(-2000px)';
            requestAnimationFrame(() => {
                t.style.transform = transform;
                requestAnimationFrame(() => { t.style.transition = transition; inAlto.delete(t); });
            });
        };
        const scrivibile = (t) => t?.matches?.(SCRITTI) && !t.readOnly && !t.disabled;
        let dito = null;
        const onStart = (e) => { const p = e.touches[0]; dito = { x: p.clientX, y: p.clientY, at: e.timeStamp }; };
        const onEnd = (e) => {
            const t = e.target.closest?.(SCRITTI), p = e.changedTouches[0];
            if (!scrivibile(t) || t === document.activeElement || !dito) return;
            if (Math.hypot(p.clientX - dito.x, p.clientY - dito.y) > 10 || e.timeStamp - dito.at > 500) return; // stava scorrendo, o tenendo premuto
            e.preventDefault();
            toccato = t;
            alza(t);
            t.focus({ preventScroll: true });
        };
        const onFocus = (e) => { if (scrivibile(e.target)) alza(e.target); }; // campo aperto dall'app, o frecce della tastiera
        const soloIos = fermo && IOS && window.matchMedia(TELEFONO).matches;
        if (soloIos) {
            document.addEventListener('touchstart', onStart, { capture: true, passive: true });
            document.addEventListener('touchend', onEnd, { capture: true, passive: false });
            document.addEventListener('focus', onFocus, true);
        }
        // se iOS spinge lo stesso la pagina, la si rimette subito a posto, non a movimento finito
        const spinta = () => { if (root.hasAttribute('data-kb') && !document.body.style.paddingBottom && (window.scrollY || vv.offsetTop)) window.scrollTo(0, 0); };
        if (soloIos) { window.addEventListener('scroll', spinta); vv.addEventListener('scroll', spinta); }
        vv.addEventListener('resize', later);
        document.addEventListener('pointerup', onTap, true);
        document.addEventListener('focusin', later);
        document.addEventListener('focusout', onBlur);
        update();
        return () => {
            clearTimeout(timer);
            document.removeEventListener('touchstart', onStart, true);
            document.removeEventListener('touchend', onEnd, true);
            document.removeEventListener('focus', onFocus, true);
            window.removeEventListener('scroll', spinta);
            vv.removeEventListener('scroll', spinta);
            vv.removeEventListener('resize', later);
            document.removeEventListener('pointerup', onTap, true);
            document.removeEventListener('focusin', later);
            document.removeEventListener('focusout', onBlur);
        };
    }, [fermo]);
};
