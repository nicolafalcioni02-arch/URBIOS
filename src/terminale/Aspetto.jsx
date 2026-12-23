// Hacker mode — il riquadro "Colori e carattere". Si vede subito l'effetto, perché sta dentro il terminale.
import React, { useEffect, useMemo, useRef } from 'react';
import { CARATTERI, CORPO, TEMI, contrasto } from './stile';
import { Icona } from './icone';

// un carattere non installato si disegnerebbe come un altro: si offre solo quello che c'è davvero
const installato = (famiglia) => {
    const c = document.createElement('canvas').getContext('2d');
    const largo = (f) => { c.font = `72px ${f}`; return c.measureText('mmmmiiiiWW0123').width; };
    return ['monospace', 'serif'].some((base) => largo(`"${famiglia}", ${base}`) !== largo(base));
};

export const Aspetto = ({ pref, onCambia, onReset, onChiudi }) => {
    const caratteri = useMemo(() => Object.entries(CARATTERI).filter(([, c]) => !c.famiglia || installato(c.famiglia)), []);
    const riquadro = useRef(null);
    useEffect(() => riquadro.current?.querySelector('[aria-pressed="true"]')?.focus(), []);
    // frecce per passare da una scelta all'altra, Invio la prende, Esc chiude
    const tasti = (e) => {
        if (e.key === 'Escape') return onChiudi();
        const verso = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!verso) return null;
        e.preventDefault();
        const l = [...riquadro.current.querySelectorAll('button:not(:disabled), input')];
        return l[(l.indexOf(document.activeElement) + verso + l.length) % l.length]?.focus();
    };
    return (
        <aside className="tm-aspetto" aria-label="Colori e carattere" ref={riquadro} onKeyDown={tasti}>
            <header>
                <h2>Colori e carattere</h2>
                <button onClick={onChiudi} aria-label="Chiudi" title="Chiudi"><Icona nome="chiudi" /></button>
            </header>

            <h3>Fosforo</h3>
            <div className="tm-temi">
                {Object.entries(TEMI).map(([id, t]) => (
                    <button key={id} aria-pressed={pref.tema === id && !Object.keys(pref.colori).length} onClick={() => onCambia({ tema: id, colori: {} })}>
                        <span style={{ background: '#000', color: t.fosforo }}><i>›</i> peso 81</span>
                        {t.nome}
                    </button>
                ))}
            </div>

            <h3>Carattere</h3>
            <div className="tm-scelte">
                {caratteri.map(([id, c]) => <button key={id} style={{ fontFamily: c.css }} aria-pressed={pref.carattere === id} onClick={() => onCambia({ carattere: id })}>{c.nome}</button>)}
            </div>

            <h3>Grandezza</h3>
            <div className="tm-grandezza">
                <button onClick={() => onCambia({ corpo: pref.corpo - 1 })} disabled={pref.corpo <= CORPO.min} aria-label="Più piccolo">−</button>
                <output>{pref.corpo}</output>
                <button onClick={() => onCambia({ corpo: pref.corpo + 1 })} disabled={pref.corpo >= CORPO.max} aria-label="Più grande">+</button>
            </div>

            <h3>Colori a mano</h3>
            <div className="tm-colori">
                {[['sfondo', 'Sfondo'], ['testo', 'Testo'], ['accento', 'Comandi']].map(([k, nome]) => (
                    <label key={k}><input type="color" value={pref[k]} onChange={(e) => onCambia({ colori: { ...pref.colori, [k]: e.target.value } })} />{nome}</label>
                ))}
            </div>
            {contrasto(pref.testo, pref.sfondo) < 4.5 && <p className="tm-poco">Testo e sfondo si assomigliano molto: si legge con fatica.</p>}

            <button className="tm-reset" onClick={onReset}>Torna com’era</button>
            <p className="tm-guida">frecce per muoverti · Invio sceglie · Esc chiude</p>
        </aside>
    );
};
