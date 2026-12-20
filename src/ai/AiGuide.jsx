// Nuovo: "URBIOS AI" nella barra laterale. Dice in un colpo d'occhio dove si usa l'AI, come funziona, e ci porta.
import React from 'react';

export const AiGuide = ({ rows, onClose }) => (
    <div className="sheet-back" onClick={onClose}>
        <div className="sheet nv-ai" role="dialog" aria-label="URBIOS AI" onClick={(e) => e.stopPropagation()}>
            <header>
                <h2>URBIOS AI</h2>
                <button type="button" className="nv-link" onClick={onClose}>Chiudi</button>
            </header>
            <div className="nv-aimenu">
                {rows.filter(([, , , onClick]) => onClick).map(([what, , , onClick]) => (
                    <button key={what} type="button" onClick={() => { onClose(); onClick(); }}>{what}</button>
                ))}
            </div>
        </div>
    </div>
);
