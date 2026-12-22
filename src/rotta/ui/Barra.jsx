// Una riga sola sotto la frase: o la proposta, o la bozza da confermare, o il passato che si sta guardando.
import React from 'react';

export const Barra = ({ proposta, onProva, onScarta, bozza, origine, conferma, onConferma, onTieni, onAnnulla, tenute, onRiprendi, avviso, passato, onRiparti, onOggi }) => {
    let corpo = null;
    if (passato) corpo = <><p>{passato}</p><span>{onRiparti && <button className="rt-si" onClick={onRiparti}>Riparti da questa versione</button>}<button className="rt-no" onClick={onOggi}>Torna a oggi <kbd>esc</kbd></button></span></>;
    else if (bozza) corpo = <><p>{avviso ? <em role="alert">{avviso}</em> : origine}</p><span><button className="rt-si" onClick={onConferma}>{conferma} <kbd>↵</kbd></button>{tenute.length < 2 && <button className="rt-no" onClick={onTieni}>Tieni e confronta</button>}<button className="rt-no" onClick={onAnnulla}>Scarta <kbd>esc</kbd></button></span></>;
    else if (proposta) corpo = <><p><b className="rt-voce">URBIOS propone {proposta.titolo}</b>: {proposta.perche}.</p><span><button className="rt-forse" onClick={onProva}>Prova <kbd>↵</kbd></button><button className="rt-no" onClick={onScarta}>Non ora</button></span></>;
    return (
        <div className={`rt-barra ${bozza ? 'bozza' : ''}`} aria-live="polite">
            {corpo}
            {tenute.length > 0 && !passato && <div className="rt-tenute">A confronto{tenute.map((t, i) => <button key={i} onClick={() => onRiprendi(i)} title="Riprendi questa">{'AB'[i]} · {t.nome}</button>)}</div>}
        </div>
    );
};
