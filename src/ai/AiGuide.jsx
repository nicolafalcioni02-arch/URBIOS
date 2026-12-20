// Nuovo: "URBIOS AI" nella barra laterale. Dice in un colpo d'occhio dove si usa l'AI, come funziona, e ci porta.
import React from 'react';

export const AiGuide = ({ rows, onClose }) => (
    <div className="sheet-back" onClick={onClose}>
        <div className="sheet nv-ai" role="dialog" aria-label="URBIOS AI" onClick={(e) => e.stopPropagation()}>
            <header>
                <h2>URBIOS AI</h2>
                <button type="button" className="nv-link" onClick={onClose}>Chiudi</button>
            </header>
            <ol>
                <li><b>1</b>Copi il testo che prepara URBIOS</li>
                <li><b>2</b>Lo incolli in ChatGPT, Claude o Gemini</li>
                <li><b>3</b>Riporti qui la risposta e controlli</li>
            </ol>
            <table className="nv-grid">
                <tbody>
                    {rows.map(([what, where, label, onClick]) => (
                        <tr key={what}>
                            <td><b>{what}</b><small>{where}</small></td>
                            <td>{onClick && <button type="button" className="nv-new" onClick={() => { onClose(); onClick(); }}>{label}</button>}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <p>Il testo non contiene nome, contatti o indirizzo del paziente. Nulla viene inviato in automatico.</p>
        </div>
    </div>
);
