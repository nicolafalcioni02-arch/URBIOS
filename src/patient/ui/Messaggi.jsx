import React from 'react';
import { Icon } from './bits.jsx';
import { aChi } from './studio.js';
import { useRetro } from '../aspetto.js';
import { Titolo } from './mondo/pezzi.jsx';
import { Palco } from './mondo/Mondo.jsx';
import { fumetti } from './mondo/fumetti.js';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';

// «Messaggi»: l'unico posto per scambiare col professionista. Ricevere (incolla il suo messaggio, o il QR del foglio)
// e mandare (il diario). L'app non legge WhatsApp: entra solo ciò che il paziente ha copiato lui.
export const Messaggi = ({ rt, onClose, onIncolla, onQr, onManda }) => {
    const studio = rt.scambio?.stato().studio, retro = useRetro();
    // gli appunti si leggono solo dentro il tocco: l'iPhone chiede «Incolla» e poi arriva il testo
    const incolla = () => {
        let letto;
        try { letto = navigator.clipboard.readText(); } catch { letto = Promise.reject(); }
        letto.then((t) => onIncolla(t || ''), () => onIncolla(''));
    };
    return (
        <div className="mo ag ms" role="region" aria-label="Messaggi">
            <div className="ag-riga">
                <button type="button" className="sc-indietro" aria-label="Chiudi" onClick={onClose}><Icon name="back" /></button>
                <div className="pf-firma mo-firma"><UrbiosLogo size={26} /><b>URBIOS</b></div>
            </div>
            <Titolo t="Messaggi" sotto={studio?.nome ? 'con ' + studio.nome : 'col tuo professionista'} />
            {retro ? <div className="mo-palco" /> : <Palco chiave="fumetti" crea={fumetti} vortice={.6} etichetta="Due fumetti: un messaggio che arriva e uno che parte" />}
            <div className="ag-sotto">
                <p className="ms-come">Per ricevere: in WhatsApp <b>copia</b> il messaggio del piano, poi tocca qui.</p>
                <button type="button" className="ag-cta" onClick={incolla}><Icon name="paste" size={24} />Incolla il messaggio</button>
                {studio && <button type="button" className="ag-cta is-lime" onClick={onManda} aria-label={'Manda il diario ' + aChi(studio)}><Icon name="plane" size={24} />Manda il mio diario</button>}
                <button type="button" className="ag-scrivi" onClick={onQr}><Icon name="qr" size={18} />Inquadra un QR</button>
            </div>
        </div>
    );
};
