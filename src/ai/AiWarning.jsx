// Avviso da accettare ogni volta che si apre URBIOS AI: cosa non dare a un'AI esterna e perché.
import React from 'react';
import { createPortal } from 'react-dom';
import './aiWarning.css';

const WHY = [
    ['ph-paper-plane-tilt', 'Esce dal tuo computer', 'Quello che incolli arriva ai server di ChatGPT, Claude o Gemini, anche fuori dall’Unione Europea.'],
    ['ph-hard-drives', 'Può restare sui loro server', 'L’azienda dell’AI può conservare la chat, controllarla o usarla per addestrarsi. Non la puoi riprendere.'],
    ['ph-heartbeat', 'Sono dati sulla salute', 'Sono protetti dal GDPR (art. 9) e verso il paziente ne rispondi tu.'],
];

export const AiWarning = ({ onAccept, onClose }) => createPortal(
    <div className="nv-aiback fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/30">
        <div className="nv-aipage w-full max-w-lg max-h-full overflow-y-auto rounded-2xl bg-white p-6" role="alertdialog" aria-labelledby="ai-warning-title">
            <div className="nv-aiask av">
                <div className="av-testa">
                    <h3 id="ai-warning-title">Stai per uscire da URBIOS</h3>
                    <p>ChatGPT, Claude e Gemini sono AI esterne.</p>
                </div>
                <ul className="av-perche">
                    {WHY.map(([ic, t, d]) => (
                        <li key={t}><i className={`ph ${ic}`} aria-hidden="true"></i><span><b>{t}</b>{d}</span></li>
                    ))}
                </ul>
                <div className="av-fare">
                    <b>Prima di inviare, rileggi tutto</b>
                    <p>Niente nomi né dettagli che facciano riconoscere la persona. URBIOS toglie nome e contatti, ma restano patologie, farmaci, misure ed esami, e quello che aggiungi tu non lo può controllare. Usa l’AI solo se il paziente è informato.</p>
                </div>
                <button type="button" className="nv-aibig av-si" onClick={onAccept}>Ho capito, continua</button>
                <button type="button" className="av-no" onClick={onClose}>Annulla</button>
                <p className="av-nota">Continuando usi questa funzione sotto la tua esclusiva responsabilità: URBIOS non risponde dei dati che invii né delle risposte che ricevi.</p>
                <p className="av-nota nv-aiwit">Fermo lì! Hai due lauree e fai fare dieta e allenamento a uno che non ha mai mangiato un piatto di pasta né fatto un piegamento sulle gambe? Usa quel cervello!!!</p>
            </div>
        </div>
    </div>,
    document.querySelector('.pn-main') || document.body,
);
