// Avviso da accettare ogni volta che si apre URBIOS AI: cosa non dare a un'AI esterna e perché.
import React from 'react';
import { createPortal } from 'react-dom';
import './aiWarning.css';

const WHY = [
    ['ph-paper-plane-tilt', 'Esce dal tuo dispositivo', 'Quello che incolli arriva ai server di ChatGPT, Claude o Gemini, anche fuori dall’Unione Europea.'],
    ['ph-hard-drives', 'Può restare sui loro server', 'L’azienda dell’AI può conservare la chat, controllarla o usarla per addestrarsi. Non la puoi riprendere.'],
    ['ph-heartbeat', 'Sono dati sulla salute', 'Sono protetti dal GDPR (art. 9) e verso il paziente ne rispondi tu.'],
];

// il perché e cosa fare: lo stesso testo nell'avviso e dentro "Importa vecchie misure"
export const AvvisoCorpo = () => (
    <>
    <ul className="av-perche">
        {WHY.map(([ic, t, d]) => (
            <li key={t}><b><i className={`ph ${ic}`} aria-hidden="true"></i>{t}</b><p>{d}</p></li>
        ))}
    </ul>
    <div className="av-fare">
        <b><i className="ph ph-warning" aria-hidden="true"></i>Prima di inviare, rileggi tutto</b>
        <p><strong>I dati sanitari NON VANNO MAI DATI AD&nbsp;UNA&nbsp;AI.</strong></p>
        <p>Se lo fai, e se clicchi <span>«Ho capito, continua»</span>, è completamente, sotto ogni aspetto, responsabilità tua.</p>
        <p>Usa l’AI solo se il paziente è informato e acconsente. Il suo utilizzo va comunicato obbligatoriamente al paziente.</p>
    </div>
    </>
);

export const AiWarning = ({ onAccept, onClose }) => createPortal(
    <div className="nv-aiback fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/30">
        <div className="nv-aipage w-full max-w-lg max-h-full overflow-y-auto rounded-2xl bg-white p-6" role="alertdialog" aria-labelledby="ai-warning-title">
            <div className="nv-aiask av">
                <div className="av-scorri">
                    <div className="av-testa">
                        <h3 id="ai-warning-title">Stai per uscire da URBIOS</h3>
                        <p>ChatGPT, Claude e Gemini sono AI esterne.</p>
                    </div>
                    <AvvisoCorpo />
                    <p className="av-nota">URBIOS non risponde dei dati che invii né delle risposte che ricevi.</p>
                    <p className="av-nota nv-aiwit">Fermo lì! Hai due lauree e fai fare dieta e allenamento a uno che non ha mai mangiato un piatto di pasta né fatto uno squat? Usa quel cervello!!!</p>
                </div>
                <div className="av-tasti">
                    <button type="button" className="av-no" onClick={onClose} aria-label="Annulla"><i className="ph ph-x"></i></button>
                    <button type="button" className="nv-aibig av-si" onClick={onAccept}>Ho capito, continua</button>
                </div>
            </div>
        </div>
    </div>,
    document.querySelector('.pn-main') || document.body,
);
