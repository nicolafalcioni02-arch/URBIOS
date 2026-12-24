import React, { useState, useSyncExternalStore } from 'react';
import './sendToPatient.css';
import { connectManager } from '../manager';
import { AppWizard } from './AppWizard';
import { copiaPiano } from './copiaPiano';

// Riquadri nel passo Consegna di Dieta e Training, accanto ad «Anteprima e stampa».
// Sempre: «Copia il piano per l'app» (il QR è già nella stampa; il messaggio è la seconda strada).
// Solo con la connettività Online (un servizio di scambio tuo): invio diretto, col collegamento del paziente.
export const SendToPatient = ({ db, patient, kind, source, status, onUpdateDb }) => {
    const st = useSyncExternalStore(connectManager.subscribe, connectManager.getState);
    const [open, setOpen] = useState(false);
    const [esito, setEsito] = useState(null);
    const api = st.status === 'on' ? connectManager.api() : null;
    const linked = !!(api && patient.connessione && api.peers.list().some((p) => p.pid === patient.connessione.pid));
    const copia = () => {
        setEsito({ attesa: true });
        copiaPiano({ db, patient, piani: [{ kind, source }] }).then(setEsito).catch((e) => setEsito({ errore: e?.message || 'Copia non riuscita.' }));
    };
    return (
        <>
            <button type="button" className="dg-action sp-tile" onClick={copia} disabled={!!esito?.attesa}>
                <i className={esito?.copiato ? 'ph ph-check' : 'ph ph-copy'}></i>
                <span className="flex-1 text-left"><b>{esito?.copiato ? 'Copiato: incollalo nella chat' : 'Copia il piano per l\'app'}</b>
                    <small>Messaggio da incollare su WhatsApp Business o email. Nella stampa c'è già il QR.</small></span>
                <i className="ph ph-caret-right opacity-60"></i>
            </button>
            {esito?.errore && <p className="sp-errore" role="alert">{esito.errore}</p>}
            {esito?.testo && <textarea className="sp-testo" readOnly value={esito.testo} aria-label="Messaggio da copiare" onFocus={(e) => e.target.select()} />}
            {api && <button type="button" className="dg-action sp-tile" onClick={() => setOpen(true)}>
                <i className="ph ph-paper-plane-tilt"></i>
                <span className="flex-1 text-left"><b>{linked ? 'Invia all\'app paziente' : 'Paziente non collegato'}</b></span>
                <i className="ph ph-caret-right opacity-60"></i>
            </button>}
            {open && api && <AppWizard db={db} mode={linked ? 'send' : 'pair'} patient={patient} kind={kind} source={source} status={status} onUpdateDb={onUpdateDb} onClose={() => setOpen(false)} />}
        </>
    );
};
