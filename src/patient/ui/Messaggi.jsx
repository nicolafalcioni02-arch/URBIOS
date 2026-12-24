import React, { useState } from 'react';
import { Icon } from './bits.jsx';
import { Titolo } from './mondo/pezzi.jsx';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';
import { Ricevi } from './scambio/Ricevi.jsx';
import { Manda } from './scambio/Manda.jsx';

// «Messaggi»: l'UNICO posto dove si scambia col professionista. Due lati, «Ricevi» e «Manda», e tutto succede qui:
// incolla, fotocamera, passphrase, domande e invio. Ci si arriva dalla Home (e dai richiami, già sul lato giusto).
export const Messaggi = ({ rt, apri, onClose, onGuarda, onAppunti }) => {
    const [lato, setLato] = useState(apri === 'manda' ? 'manda' : 'ricevi');
    const [recupero, setRecupero] = useState(apri === 'recupero'), [nota, setNota] = useState(''), [volta, setVolta] = useState(0);
    const studio = rt.scambio.stato().studio;
    // ritoccare il lato già aperto lo riporta all'inizio
    const vai = (l) => { setRecupero(false); if (l === lato) setVolta((n) => n + 1); setLato(l); };
    return (
        <div className="mo ag ms" role="region" aria-label="Messaggi">
            <div className="ag-riga">
                <button type="button" className="sc-indietro" aria-label="Chiudi" onClick={onClose}><Icon name="back" /></button>
                <div className="pf-firma mo-firma"><UrbiosLogo size={26} /><b>URBIOS</b></div>
            </div>
            <Titolo t="Messaggi" sotto={studio?.nome ? 'con ' + studio.nome : 'col tuo professionista'} />
            <div className="ms-lati" role="group" aria-label="Cosa vuoi fare">
                {[['ricevi', 'paste', 'Ricevi'], ['manda', 'plane', 'Manda']].map(([k, ic, t]) => <button key={k} type="button" aria-pressed={lato === k} onClick={() => vai(k)}><Icon name={ic} size={19} />{t}</button>)}
            </div>
            {lato === 'ricevi' ? <Ricevi key={volta} rt={rt} daRecuperare={recupero} onGuarda={onGuarda} />
                : <Manda key={volta} rt={rt} nota={nota} setNota={setNota} onChiudi={onClose} onRicevi={() => vai('ricevi')} onAppunti={onAppunti} />}
        </div>
    );
};
