// Il tratto: ogni valore è una linea centrata, lunga quanto vale, a partire da zero. Un linguaggio solo per corpo, giornata, seduta e tempo.
import React, { useEffect, useRef } from 'react';

const pc = (v, max) => `${Math.max(0, Math.min(100, (v / (max || 1)) * 100)).toFixed(2)}%`;

// parti: [{ v, tono }] (tono: p c f, vuoto = inchiostro). tipo: '' | 'vuoto' (riportato dal paziente) | 'tratt' (professionista esterno).
// rif: valore alla data di confronto; ciò che cambia si vede alle due estremità, in accento.
export const Tratto = ({ v, parti, max, rif, meta, tipo = '', fino }) => {
    const tot = parti ? parti.reduce((a, x) => a + x.v, 0) : v || 0, diverso = rif > 0 && Math.abs(rif - tot) > 1e-6;
    return (
        <span className={`rt-tr ${tipo} ${fino ? 'fino' : ''}`} aria-hidden="true">
            {diverso && <span className="d" style={{ width: pc(Math.max(rif, tot), max) }} />}
            {meta > 0 && <span className="m" style={{ width: pc(meta, max) }} />}
            <span className="l" style={{ width: pc(diverso ? Math.min(rif, tot) : tot, max) }}>{parti && !tipo ? parti.filter((x) => x.v > 0).map((x, i) => <i key={i} className={x.tono} style={{ flexGrow: x.v }} />) : <i />}</span>
        </span>
    );
};
export const macro = (t) => [{ v: t.p * 4, tono: 'p' }, { v: t.c * 4, tono: 'c' }, { v: t.f * 9, tono: 'f' }];

// Le due liste ai lati: a sinistra «quando», a destra «quale». Su telefono scorrono in riga. Il tratto accanto a ogni voce dice quanto vale.
export const Lato = ({ nome, voci, scelto, onScegli, destra, children }) => {
    const ref = useRef(null), max = Math.max(...voci.map((x) => x.v || 0), 0);
    useEffect(() => { const el = ref.current?.querySelector('[aria-current]'), l = ref.current; if (el && l) { l.scrollTop = el.offsetTop - l.clientHeight / 2; l.scrollLeft = el.offsetLeft - l.clientWidth / 2 + el.clientWidth / 2; } }, [scelto, voci.length]);
    return (
        <nav className={`rt-lato ${destra ? 'dx' : ''}`} aria-label={nome}>
            {voci.length > 0 && <ol ref={ref}>{voci.map((x) => <li key={x.id}><button aria-current={x.id === scelto ? 'true' : undefined} onClick={() => onScegli(x.id, x)}>{max > 0 && <Tratto v={x.v || 0} max={max} tipo={x.tipo} fino />}<span><b>{x.nome}</b>{x.sotto && <small>{x.sotto}</small>}</span></button></li>)}</ol>}
            {children && <div className="rt-lato-az">{children}</div>}
        </nav>
    );
};

// Riga con il tratto in mezzo: a sinistra che cosa, a destra quanto.
export const RigaT = ({ sinistra, destra, children, className = '', onClick, aperta }) => {
    const T = onClick ? 'button' : 'div';
    return <T className={`rt-riga ${className}`} {...(onClick ? { onClick, 'aria-expanded': aperta } : {})}><span className="s">{sinistra}</span><span className="t">{children}</span><span className="q">{destra}</span></T>;
};
