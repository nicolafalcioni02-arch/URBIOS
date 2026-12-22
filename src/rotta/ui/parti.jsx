// Pezzi comuni della schermata: campi, scelte, pannello, menu, ricerca con elenco.
import React, { useEffect, useId, useRef, useState } from 'react';
import { num } from '../logic/base';
import { Chiudi } from './icone';

export const testoNum = (v) => (v === null || v === undefined || v === '' ? '' : String(v).replace('.', ','));

// Numero scritto all'italiana. Il testo resta com'è mentre si scrive; fuori passa il numero (o null se vuoto).
// `alFondo`: passa solo con Invio o uscendo dal campo. Serve quando dal numero se ne ricalcolano altri: «1» non è ancora 1600.
export const Num = ({ value, onChange, nome, u, largo, className = '', dec, alFondo, ...x }) => {
    const [t, setT] = useState(testoNum(value));
    const dentro = useRef(false), mio = useRef(false), cambiato = useRef(false);
    // un valore che torna diverso da ciò che si sta scrivendo (grammi → percentuali → grammi) non deve riscrivere il campo
    useEffect(() => { if (dentro.current && mio.current) { mio.current = false; return; } if (!dentro.current || num(t) !== num(value)) setT(testoNum(value)); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
    const manda = (s) => { mio.current = true; onChange(s.trim() === '' ? null : num(s)); };
    const scrivi = (e) => { const s = e.target.value.replace(/[^\d.,\-−]/g, '').replace('−', '-'); setT(s); if (alFondo) cambiato.current = true; else manda(s); };
    const chiudi = () => { if (cambiato.current) { cambiato.current = false; manda(t); } };
    return (
        <span className={`rt-num ${largo ? 'largo' : ''} ${className}`} style={{ '--n': Math.max(largo ? 1 : 2, String(t || x.placeholder || '').length) }}>
            <input {...x} inputMode="decimal" aria-label={x['aria-label'] || (nome ? `${nome}${u ? `, ${u}` : ''}` : undefined)} value={t} onFocus={(e) => { dentro.current = true; mio.current = false; e.target.select(); x.onFocus?.(e); }} onBlur={() => { chiudi(); dentro.current = false; mio.current = false; setT(testoNum(value)); }} onChange={scrivi} onKeyDown={(e) => { if (e.key === 'Enter' && alFondo) { e.preventDefault(); e.currentTarget.blur(); } x.onKeyDown?.(e); }} />
            {u && <span aria-hidden="true">{u}</span>}
        </span>
    );
};
// Una data che deve venire dopo `dopo`: mentre si batte l'anno («0002», «0020»…) non passa niente.
export const DataDopo = ({ value, dopo, onChange, nome }) => {
    const [t, setT] = useState(value);
    useEffect(() => setT(value), [value]);
    return <input type="date" aria-label={nome} value={t} min={dopo} onChange={(e) => { setT(e.target.value); if (e.target.value > dopo) onChange(e.target.value); }} onBlur={() => setT(value)} />;
};
export const Campo = ({ nome, sotto, children, className = '' }) => <label className={`rt-campo ${className}`}><span>{nome}</span>{children}{sotto && <small>{sotto}</small>}</label>;
export const Scelta = ({ voci, value, onChange, nome }) => (
    <div className="rt-scelta" role="group" aria-label={nome}>
        {voci.map(([id, t]) => <button type="button" key={id} aria-pressed={value === id} onClick={() => onChange(id)}>{t}</button>)}
    </div>
);
export const Sel = ({ value, onChange, voci, nome, className = '' }) => (
    <span className={`rt-sel ${className}`}><select aria-label={nome} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>{voci.map(([id, t]) => <option key={id} value={id}>{t}</option>)}</select></span>
);

// textarea che cresce con ciò che contiene
export const Area = ({ value, onChange, righe = 1, ...x }) => {
    const ref = useRef(null);
    useEffect(() => { const el = ref.current; if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 2}px`; } }, [value]);
    return <textarea ref={ref} rows={righe} value={value || ''} onChange={(e) => onChange(e.target.value)} {...x} />;
};

// Pannello: prende il posto della colonna verde (sul telefono sale dal basso). Il resto non si sposta.
export const Pannello = ({ titolo, sotto, onChiudi, children, piede }) => {
    const ref = useRef(null), id = useId();
    useEffect(() => {
        const prima = document.activeElement;
        const el = ref.current?.querySelector('[data-inizio]') || ref.current?.querySelector('.rt-p-corpo :is(input,select,textarea,button)');
        el?.focus({ preventScroll: true });
        return () => { if (prima?.isConnected) prima.focus?.({ preventScroll: true }); };
    }, []);
    return (
        <aside ref={ref} className="rt-pannello" role="dialog" aria-labelledby={id}>
            <header><div><h2 id={id}>{titolo}</h2>{sotto && <p>{sotto}</p>}</div><button className="rt-ic" onClick={onChiudi} aria-label="Chiudi" title="Chiudi"><Chiudi /></button></header>
            <div className="rt-p-corpo">{children}</div>
            {piede && <footer>{piede}</footer>}
        </aside>
    );
};

// Menu a tendina: bottone + voci. Frecce, Invio, Esc.
const fondoDi = (el) => Math.min(window.innerHeight, el.closest('.rt-p-corpo')?.getBoundingClientRect().bottom ?? Infinity) - 8;
export const Menu = ({ etichetta, voci, classe = 'rt-p', destra, su: sopra, titolo, children }) => {
    const [su, setSu] = useState(false), ref = useRef(null);
    useEffect(() => {
        if (!su) return undefined;
        const fuori = (e) => { if (!ref.current?.contains(e.target)) setSu(false); };
        document.addEventListener('pointerdown', fuori);
        ref.current?.querySelector('[role^=menuitem]')?.focus();
        const t = ref.current?.querySelector('.rt-tendina'), r = t?.getBoundingClientRect(); // vicino al fondo si apre verso l'alto
        if (r && r.bottom > fondoDi(ref.current)) t.classList.add('sopra');
        if (r && r.left < 8) t.classList.remove('destra');
        if (r && r.right > window.innerWidth - 8) t.classList.add('destra');
        return () => document.removeEventListener('pointerdown', fuori);
    }, [su]);
    const tasti = (e) => {
        if (!su) return;
        const l = [...ref.current.querySelectorAll('[role^=menuitem]')], i = l.indexOf(document.activeElement);
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setSu(false); ref.current.querySelector('button')?.focus(); }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length]?.focus(); }
    };
    return (
        <span className="rt-menu" ref={ref} onKeyDown={tasti}>
            <button type="button" className={classe} aria-haspopup="menu" aria-expanded={su} aria-label={titolo} title={titolo} onClick={() => setSu((x) => !x)}>{children || etichetta}</button>
            {su && (
                <div className={`rt-tendina ${destra ? 'destra' : ''} ${sopra ? 'sopra' : ''}`} role="menu">
                    {voci.filter(Boolean).map((v) => v.titolo ? <p key={v.titolo}>{v.titolo}</p> : <button type="button" key={v.chiave || v.nome} role={v.spunta === undefined ? 'menuitem' : 'menuitemcheckbox'} aria-checked={v.spunta} onClick={() => { if (!v.resta) setSu(false); v.fai(); }}><span>{v.nome}{v.sotto && <small>{v.sotto}</small>}</span></button>)}
                </div>
            )}
        </span>
    );
};

// Casella che cerca mentre si scrive. `cerca(testo)` → [{ name, … }]. Invio = voce evidenziata (o il testo, se `libero`).
export const Ricerca = React.forwardRef(({ cerca, onScegli, onTesto, nome, segnaposto, libero, dettaglio, tieni, onVuoto, ...x }, est) => {
    const [t, setT] = useState(''), [i, setI] = useState(0), [su, setSu] = useState(false);
    const mio = useRef(null), ref = est || mio, id = useId();
    const voci = su && t.trim() ? cerca(t) : [];
    const k = Math.min(i, Math.max(0, voci.length - 1));
    const fatto = (v) => { const r = onScegli(v, t); if (!tieni || r !== false) setT(typeof r === 'string' ? r : ''); setI(0); setSu(false); };
    return (
        <span className="rt-ricerca">
            <input
                ref={ref} {...x} role="combobox" aria-expanded={!!voci.length} aria-controls={id} aria-activedescendant={voci.length ? `${id}-${k}` : undefined} aria-label={nome} placeholder={segnaposto} autoComplete="off" value={t}
                onChange={(e) => { setT(e.target.value); setI(0); setSu(true); onTesto?.(e.target.value); }} onFocus={() => setSu(true)} onBlur={() => setTimeout(() => setSu(false), 160)}
                onKeyDown={(e) => {
                    if (e.key === 'ArrowDown' && voci.length) { e.preventDefault(); e.stopPropagation(); setI((k + 1) % voci.length); }
                    else if (e.key === 'ArrowUp' && voci.length) { e.preventDefault(); e.stopPropagation(); setI((k - 1 + voci.length) % voci.length); }
                    else if (e.key === 'Enter') { e.preventDefault(); if (voci[k]) fatto(voci[k]); else if (libero && t.trim()) fatto(null); }
                    else if (e.key === 'Escape' && (voci.length || t)) { e.stopPropagation(); setT(''); setSu(false); }
                    else if (e.key === 'Backspace' && !t) onVuoto?.();
                }}
            />
            {voci.length > 0 && (
                <ul id={id} role="listbox" className="rt-elenco" ref={(el) => { if (el && !el.classList.contains('sopra') && el.getBoundingClientRect().bottom > fondoDi(el)) el.classList.add('sopra'); }}>
                    {voci.map((v, j) => <li key={`${v.name}|${j}`} id={`${id}-${j}`} role="option" aria-selected={j === k} onPointerDown={(e) => { e.preventDefault(); fatto(v); }} onPointerMove={() => j !== k && setI(j)}><span>{v.name}</span>{dettaglio && <small>{dettaglio(v)}</small>}</li>)}
                </ul>
            )}
        </span>
    );
});
Ricerca.displayName = 'Ricerca';

export const FONDO = 'URBIOS è uno strumento di calcolo e organizzazione dei dati. Le scelte professionali restano del professionista.';
export const FONDO_BREVE = 'Calcola e organizza. Decide il professionista.';
