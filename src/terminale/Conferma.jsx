// Hacker mode — la domanda prima di chiudere un terminale o di togliere qualcosa, come in un terminale vero: s o n, e il no è già scelto.
import React, { useEffect, useRef } from 'react';

const FRECCE = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'tab'];

export const Conferma = ({ domanda, nota, si: etichetta = 'sì, chiudi', onSi, onNo }) => {
    const si = useRef(null), no = useRef(null);
    useEffect(() => no.current.focus(), []);
    const tasti = (e) => {
        e.stopPropagation(); // le scorciatoie dei terminali qui non valgono
        const k = e.key.toLowerCase();
        if (k === 's') onSi();
        else if (k === 'n' || k === 'escape') onNo();
        else if (FRECCE.includes(k)) (document.activeElement === no.current ? si : no).current.focus();
        else return;
        e.preventDefault();
    };
    return (
        // il mousedown fermato tiene il fuoco sui due tasti, anche toccando fuori dalle scritte
        <div className="tm-velo" onKeyDown={tasti} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { if (e.target === e.currentTarget) onNo(); }}>
            <div className="tm-conferma" role="alertdialog" aria-modal="true" aria-label={domanda}>
                <p>{domanda}</p>
                <p className="tm-nota">{nota}</p>
                <div>
                    <button ref={si} onClick={onSi}>[s] {etichetta}</button>
                    <button ref={no} onClick={onNo}>[n] no</button>
                </div>
            </div>
        </div>
    );
};
