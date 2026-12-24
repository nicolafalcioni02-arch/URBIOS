import React, { useState } from 'react';
import './sendToPatient.css';
import { copiaPiano } from './copiaPiano';

// Riquadro nel passo Consegna di Dieta e Training, accanto ad «Anteprima e stampa»: il QR è già nella stampa,
// questo messaggio è la seconda strada per chi non può inquadrare.
export const SendToPatient = ({ db, patient, kind, source, onUpdateDb }) => {
    const [esito, setEsito] = useState(null);
    const copia = () => {
        setEsito({ attesa: true });
        copiaPiano({ db, patient, piani: [{ kind, source }], onUpdateDb }).then(setEsito).catch((e) => setEsito({ errore: e?.message || 'Copia non riuscita.' }));
    };
    return (
        <>
            <button type="button" className="dg-action sp-tile" onClick={copia} disabled={!!esito?.attesa}>
                <i className={esito?.copiato ? 'ph ph-check' : 'ph ph-copy'}></i>
                <span className="flex-1 text-left"><b>{esito?.copiato ? 'Copiato: ora incollalo tu nella chat' : 'Copia il piano per l\'app'}</b>
                    <small>Si copia da sé, non si invia da solo: incollalo tu nella chat del paziente. Nella stampa c'è già il QR.</small></span>
                <i className="ph ph-caret-right opacity-60"></i>
            </button>
            {esito?.errore && <p className="sp-errore" role="alert">{esito.errore}</p>}
            {esito?.testo && <><textarea className="sp-testo" readOnly value={esito.testo} aria-label="Messaggio da copiare" onFocus={(e) => e.target.select()} /><button type="button" className="vw-chip" onClick={(e) => { const t = e.currentTarget.previousElementSibling; t.focus(); t.select(); }}>Seleziona tutto</button></>}
        </>
    );
};
