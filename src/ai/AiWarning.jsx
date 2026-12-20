// Avviso da accettare ogni volta che si apre URBIOS AI: cosa non dare a un'AI esterna e perché.
import React from 'react';
import { createPortal } from 'react-dom';

const WHY = [
    ['Escono dal tuo computer', 'ChatGPT, Claude e Gemini sono servizi esterni: quello che incolli arriva ai loro server, anche fuori dall’Unione Europea.'],
    ['Possono restare sui loro server', 'L’azienda dell’AI esterna può conservare la tua chat sui propri computer, farla leggere per controlli o usarla per addestrare i suoi modelli. Una volta inviata non la puoi riprendere. Non succede dentro URBIOS.'],
    ['Sono dati protetti', 'Le informazioni sulla salute sono dati particolari (GDPR, art. 9): ne rispondi tu verso il paziente.'],
];

export const AiWarning = ({ onAccept, onClose }) => createPortal(
    <div className="nv-aiback fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/30">
        <div className="nv-aipage w-full max-w-lg max-h-full overflow-y-auto rounded-2xl bg-white p-6" role="alertdialog" aria-labelledby="ai-warning-title">
            <div className="nv-aiask flex flex-col gap-3">
                <h3 id="ai-warning-title" className="text-xl font-semibold text-center">Non dare informazioni sanitarie all’AI</h3>
                <ol className="nv-aihow flex flex-col gap-2 pl-0">
                    {WHY.map(([t, d]) => <li key={t}><b>{t}.</b> {d}</li>)}
                </ol>
                <p className="text-sm">URBIOS toglie nome e contatti, ma la richiesta può contenere patologie, allergie, farmaci, misure ed esami. Controlla cosa invii, non scrivere nomi o dettagli che facciano riconoscere la persona e usa l’AI solo se il paziente è informato. URBIOS non può controllare quello che aggiungi tu: <b>rileggi sempre con attenzione la richiesta prima di inviarla.</b></p>
                <p className="text-sm text-center font-semibold">Se usi questa funzione lo fai sotto la tua esclusiva responsabilità: URBIOS non risponde dei dati che invii all’AI né delle risposte che ricevi.</p>
                <p className="nv-aiwit text-xs text-center italic border-t pt-3">Fermo lì! Hai due lauree e fai fare dieta e allenamento a uno che non ha mai mangiato un piatto di pasta né fatto uno squat? Usa quel cervello!!!</p>
                <button type="button" className="nv-aibig rounded-full bg-black text-white py-3 font-semibold" onClick={onAccept}>Accetto e continuo</button>
                <p className="nv-aialt text-center"><button type="button" className="underline" onClick={onClose}>Annulla</button></p>
            </div>
        </div>
    </div>,
    document.querySelector('.pn-main') || document.body,
);
