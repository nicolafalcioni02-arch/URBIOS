import React, { useEffect, useRef, useState } from 'react';
import { Sfondo, Lettere } from '../../views/ProfileSetupPhone.jsx';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';
import { useRetro } from '../aspetto.js';
import { Palco } from './mondo/Mondo.jsx';
import { lei } from './mondo/figure/lei.js';

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' };
const PATHS = {
    back: <path d="M15 5 8 12l7 7" />,
    lock: (<><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>),
    refresh: <path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6" />,
    balance: <path d="M12 4v16M8 20h8M5 7h14M5 7l-2.8 7a3.2 3.2 0 0 0 5.6 0L5 7zM19 7l-2.8 7a3.2 3.2 0 0 0 5.6 0L19 7z" />,
    scale: (<><circle cx="12" cy="12" r="8.5" /><path d="M8.5 10.5a4.5 4.5 0 0 1 7 0M12 12.5l2-2.5" /></>),
    fork: <path d="M7 4v7a2 2 0 0 0 2 2v7M11 4v7a2 2 0 0 1-2 2M9 4v6M17 4c-2 1.5-3 4-3 7h3v9" />,
    swap: <path d="M7 7h11l-3-3M17 17H6l3 3" />,
    bolt: <path d="M13 3 5 13h6l-1 8 8-10h-6z" />,
    home: <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
    apple: (<><path d="M12 8c-2-2-6-1.5-6 3 0 4 2.5 9 4.5 9 .8 0 1-.5 1.5-.5s.7.5 1.5.5c2 0 4.5-5 4.5-9 0-4.5-4-5-6-3z" /><path d="M12 8c0-2 1-3.5 3-4" /></>),
    dumbbell: <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />,
    user: (<><circle cx="12" cy="8" r="3.6" /><path d="M5 20c.6-3.6 3.6-5.6 7-5.6s6.4 2 7 5.6" /></>),
    pause: <path d="M9 6v12M15 6v12" />,
    play: <path d="M8 5.5v13l11-6.5z" />,
    doc: (<><path d="M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" /><path d="M14 3v4h4M9 13h6M9 17h4" /></>),
    check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
    arrow: <path d="M7 17 17 7M9 7h8v8" />,
    info: (<><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>),
    calendar: (<><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M9 3v4M15 3v4" /></>),
    chart: (<><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>),
    drop: (<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z" />),
    leaf: (<><path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14z" /><path d="M5 19l8-8" /></>),
    box: (<><path d="M4 8l8-4 8 4v8l-8 4-8-4z" /><path d="M4 8l8 4 8-4M12 12v8" /></>),
    cloud: (<path d="M7 18a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 9a4.5 4.5 0 0 1 0 9z" />),
    cart: (<><path d="M4 5h2l2 10h9l2-7H7" /><circle cx="10" cy="19" r="1" /><circle cx="16" cy="19" r="1" /></>),
    note: (<><path d="M5 20h4L19 10l-4-4L5 16z" /><path d="m13.5 7.5 3 3" /></>),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    barcode: <path d="M4 6v12M7 6v12M11 6v12M14 6v12M17 6v12M20 6v12M3 4h18M3 20h18" />,
    clock: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
    archive: (<><rect x="4" y="5" width="16" height="4" rx="1.5" /><path d="M6 9v9a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V9M10 13h4" /></>),
    trash: <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10 11v5M14 11v5" />,
    send: <path d="M12 19V5M6 11l6-6 6 6" />,
    chat: <path d="M5 5h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 3.5V17H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8.5 11h.01M12 11h.01M15.5 11h.01" />,
    paste: <path d="M9 5H7a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2M9 4h6v3H9zM12 11v5M9.8 13.8 12 16l2.2-2.2" />,
    copy: <><rect x="8" y="8" width="11" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h1" /></>,
    plane: <path d="M21 3 3 10.5l7 3.5 3.5 7zM10 14l11-11" />,
    share: <path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" />,
    link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
    eye: (<><path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z" /><circle cx="12" cy="12" r="2.6" /></>),
    eyeoff: <path d="M4 4l16 16M10 6.2A8.6 8.6 0 0 1 12 6c5 0 8 6 8 6a13 13 0 0 1-2.4 3M6.5 8.5A13 13 0 0 0 4 12s3 6 8 6c1 0 2-.2 2.8-.6M10 10a3 3 0 0 0 4 4" />,
    phone: (<><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 18h2" /></>),
    warn: <path d="M12 4 3 19h18zM12 10v4M12 16.5h.01" />,
    qr: (<><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><path d="M14 14h2v2M20 14v6h-4M14 20h.01" /></>),
    down: <path d="M12 5v14M6 13l6 6 6-6" />,
    chev: <path d="m9 5 7 7-7 7" />,
    gear: (<><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" /></>),
    image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="M21 16l-5-5-9 9" /></>,
};
export const Icon = ({ name, size = 20 }) => <svg width={size} height={size} viewBox="0 0 24 24" {...P} aria-hidden="true">{PATHS[name]}</svg>;

export const Head = ({ title, onBack, children }) => (
    <header className="pt-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {onBack && <button type="button" className="pt-icon" aria-label="Indietro" onClick={onBack}><Icon name="back" /></button>}
            <h1>{title}</h1>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>{children}</div>
    </header>
);
export const IconBtn = ({ icon, label, onClick }) => <button type="button" className="pt-icon" aria-label={label} title={label} onClick={onClick}><Icon name={icon} /></button>;
export const Note = ({ tone = '', children }) => <div className={`pt-note ${tone}`} role={tone === 'bad' ? 'alert' : undefined}>{children}</div>;

// il logo in testa alle schermate
export const Firma = () => <div className="pf-firma mo-firma"><UrbiosLogo size={26} /><b>URBIOS</b></div>;

// Cornice delle schermate d'ingresso (informativa, frase segreta, guasti): titolo grande in alto, lei in mezzo che prende lo
// spazio che resta, testo e tasti in basso vicino alla barra. Alta quanto si vede: salendo la tastiera si stringe solo lei.
// `step`: 1 informativa, 2 frase segreta. `arte`: qualcos'altro al suo posto. Stili in `ingresso.css`.
export const AuthShell = ({ step, title, arte, cls = '', children }) => {
    const retro = useRetro();
    return (
        <section className={'in' + (cls ? ' ' + cls : '')}>
            <Firma />
            {step ? <div className="pt-steps" role="img" aria-label={`Passo ${step} di 2`}>{[1, 2].map((i) => <i key={i} className={i === step ? 'on' : i < step ? 'done' : ''} />)}</div> : null}
            <h1 key={title} className="in-t" aria-label={title}><Lettere testo={title} /></h1>
            <div className="in-arte">{arte || (retro ? <UrbiosLogo size={96} className="in-logo" /> : <Palco {...lei} />)}</div>
            {children}
        </section>
    );
};

// Sfondo: le stesse macchie e bollicine del primo accesso del professionista (retro.css le nasconde e mette il suo).
export const Backdrop = ({ light }) => {
    React.useEffect(() => { document.body.classList.toggle('pt-light-bg', !!light); return () => document.body.classList.remove('pt-light-bg'); }, [light]);
    return <div className="pt-bg" aria-hidden="true"><Sfondo step={0} /><i className="pt-bg-v" /></div>;
};

const EASE = 'cubic-bezier(.2,.8,.2,1)';
// Trascinare il foglio verso il basso per chiuderlo: `ref` sull'elemento-foglio, `grab` sull'intestazione (non sul corpo che scorre).
// Si scrive direttamente nello stile (niente stato React) per restare fluidi.
export const useDragClose = (onClose) => {
    const ref = useRef(null), st = useRef(null), cb = useRef(onClose); cb.current = onClose;
    const grab = {
        onPointerDown: (e) => { if (e.target.closest && e.target.closest('button')) return; st.current = { y: e.clientY, t: performance.now(), dy: 0 }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* non supportato */ } },
        onPointerMove: (e) => { const s = st.current, el = ref.current; if (!s || !el) return; s.dy = Math.max(0, e.clientY - s.y); el.style.transition = 'none'; el.style.translate = '0 ' + s.dy + 'px'; },
        onPointerUp: () => {
            const s = st.current, el = ref.current; st.current = null; if (!s || !el) return;
            if (s.dy > 90 || s.dy / Math.max(1, performance.now() - s.t) > 0.5) { let done = false; const fin = () => { if (!done) { done = true; cb.current(); } }; el.style.transition = 'translate 180ms ease-in'; el.style.translate = '0 100%'; el.addEventListener('transitionend', fin, { once: true }); setTimeout(fin, 220); }
            else { el.style.transition = 'translate 220ms ' + EASE; el.style.translate = '0 0'; }
        },
        onPointerCancel: () => { const el = ref.current; st.current = null; if (el) { el.style.transition = 'translate 220ms ' + EASE; el.style.translate = '0 0'; } },
    };
    return { ref, grab };
};

// Foglio dal basso con maniglia: stesso markup di sempre, più il trascinamento per chiudere.
export const Sheet = ({ title, extra, label, onClose, onBack, full, cls, children }) => {
    const { ref, grab } = useDragClose(onClose), da = useRef(document.activeElement), esci = onBack || onClose;
    // chi usa tastiera o lettore di schermo entra nel foglio, ci resta, e chiudendo torna da dove era partito
    useEffect(() => { const el = ref.current, prima = da.current; if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true }); return () => prima?.focus?.({ preventScroll: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
    const tasti = (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); esci?.(); return; }
        if (e.key !== 'Tab') return;
        const l = [...ref.current.querySelectorAll('button, input, textarea, select, a[href], [tabindex="0"]')].filter((x) => !x.disabled && x.getClientRects().length && !x.closest('[inert]')), qui = document.activeElement;
        if (l.length && (e.shiftKey ? qui === l[0] || qui === ref.current : qui === l[l.length - 1])) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); }
    };
    return (
        <div className="pt-ov" onKeyDown={tasti} role="dialog" aria-modal="true" aria-label={label || title}>
            <div className="pt-ov-back" onClick={onClose} />
            <section className={'pt-dsheet' + (full ? ' is-full' : '') + (cls ? ' ' + cls : '')} ref={ref} tabIndex={-1} style={{ outline: 'none' }}>
                <header {...grab}><i className="pt-grab" /><b>{title}</b>{extra}{onBack ? <button type="button" className="pt-round" aria-label="Indietro" onClick={onBack}><Icon name="back" /></button> : <button type="button" className="pt-round" aria-label="Chiudi" onClick={onClose}><Icon name="close" /></button>}</header>
                {children}
            </section>
        </div>
    );
};

// Pulsante «±» tenuto premuto: subito un passo, dopo 400 ms ripete ogni 90 ms, dopo 20 ripetizioni passo ×5. Il click serve solo alla tastiera.
export const useHold = (fn) => {
    const t = useRef(null), f = useRef(fn); f.current = fn;
    const stop = () => { clearTimeout(t.current); clearInterval(t.current); t.current = null; };
    useEffect(() => stop, []);
    return {
        onPointerDown: (e) => { if (e.button) return; stop(); f.current(1); let n = 0; t.current = setTimeout(() => { t.current = setInterval(() => { n += 1; f.current(n > 20 ? 5 : 1); }, 90); }, 400); },
        onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop,
        onClick: (e) => { if (e.detail === 0) f.current(1); },
    };
};

// Stepper «− valore +»: il valore è toccabile e si può scrivere (virgola o punto).
export const Step = ({ value, onChange, step = 1, min = 0, max = 1e9, fmt = (x) => String(x).replace('.', ','), unit = '', text, dark, hot, label, onTap }) => {   // onTap: al posto della tastiera del telefono
    const [ed, setEd] = useState(false), [raw, setRaw] = useState('');
    const clamp = (x) => Math.min(max, Math.max(min, Math.round(x * 10) / 10));
    const hm = useHold((k) => onChange(clamp(value - step * k))), hp = useHold((k) => onChange(clamp(value + step * k)));
    const done = () => { setEd(false); const n = parseFloat(raw.replace(',', '.')); if (Number.isFinite(n)) onChange(clamp(n)); };
    return (
        <div className={'pt-step' + (dark ? ' dark' : '') + (hot ? ' is-hot' : '')}>
            <button type="button" aria-label="Meno" {...hm}><Icon name="minus" size={16} /></button>
            {ed ? <input className="pt-step-in" type="text" inputMode="decimal" autoFocus aria-label={label} value={raw} onFocus={(e) => e.target.select()} onChange={(e) => setRaw(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }} />
                : <button type="button" className="pt-step-v" aria-label={label} onClick={() => { if (onTap) { onTap(); return; } setRaw(fmt(value)); setEd(true); }}><b>{text || (fmt(value) + (unit ? ' ' + unit : ''))}</b></button>}
            <button type="button" aria-label="Più" {...hp}><Icon name="plus" size={16} /></button>
        </div>
    );
};

// Numero che sale da 0 al valore (500 ms); con «riduci animazioni» mostra subito il valore finale.
export const Count = ({ n, sep }) => {
    const still = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const [v, setV] = useState(still ? n : 0);
    useEffect(() => {
        if (still) { setV(n); return undefined; }
        let raf, t0; const f = (t) => { t0 = t0 || t; const p = Math.min(1, (t - t0) / 500); setV(Math.round(n * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(f); };
        raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
    }, [n, still]);
    return <>{sep ? v.toLocaleString('it-IT') : v}</>;
};

// Foglio «a lista» (storico, esercizi…): stesso markup di sempre, con maniglia e trascinamento sull'intestazione.
export const Lst = ({ title, label, onClose, xLabel = 'Chiudi', xIcon = 'close', onX, extra, children }) => {
    const { ref, grab } = useDragClose(onClose);
    return (
        <div className="pt-lst-ov" role="dialog" aria-modal="true" aria-label={label} onClick={onClose}>
            <div className="pt-lst" ref={ref} onClick={(e) => e.stopPropagation()}>
                <div className="pt-lst-h" {...grab}><i className="pt-grab" />{extra}<b>{title}</b><button type="button" className="pt-lst-x" aria-label={xLabel} onClick={onX || onClose}><Icon name={xIcon} size={18} /></button></div>
                <div className="pt-lst-b">{children}</div>
            </div>
        </div>
    );
};

// Sotto ogni riquadro di testo: incolla, seleziona tutto, cancella tutto. `campo` = ref del textarea.
// Senza `onValore` (testo solo da copiare) resta «Seleziona tutto».
export const Attrezzi = ({ campo, valore, onValore, max }) => {
    const [no, setNo] = React.useState(false);
    const tieni = (e) => e.preventDefault();   // il campo non perde il fuoco: la tastiera resta su
    const tutto = () => { const el = campo.current; if (!el) return; el.focus(); el.setSelectionRange(0, el.value.length); };
    const incolla = () => {
        const el = campo.current;
        if (!el) return;
        const dentro = document.activeElement === el, da = dentro ? el.selectionStart : valore.length, a = dentro ? el.selectionEnd : valore.length;
        let letto;   // gli appunti si leggono solo dentro il tocco
        try { letto = navigator.clipboard.readText(); } catch { letto = Promise.reject(); }
        letto.then((t) => { setNo(false); if (t) onValore((valore.slice(0, da) + t + valore.slice(a)).slice(0, max)); }, () => { el.focus(); setNo(true); });
    };
    return (
        <div className="at">
            {onValore && <button type="button" onPointerDown={tieni} onClick={incolla}>Incolla</button>}
            <button type="button" disabled={!valore} onPointerDown={tieni} onClick={tutto}>Seleziona tutto</button>
            {onValore && <button type="button" disabled={!valore} onPointerDown={tieni} onClick={() => { onValore(''); campo.current?.focus(); }}>Cancella tutto</button>}
            {no && <p role="status">Tieni premuto nel riquadro e scegli «Incolla».</p>}
        </div>
    );
};
