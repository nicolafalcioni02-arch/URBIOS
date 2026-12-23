import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, Sheet } from './bits.jsx';

// Le figure dell'esercizio (posizione iniziale e finale): le stesse dell'app del professionista, abbinate per NOME esatto
// (meglio nessuna figura che una sbagliata). Pesano circa 1 MB: si caricano solo quando serve e restano dentro l'app (offline).
let modulo = null;
const carica = () => modulo || (modulo = import('../../components/patient/training/logic/exerciseMedia.js').catch((e) => { modulo = null; throw e; }));

// Le figure di un esercizio: null finché si caricano, lista vuota se non ce ne sono
export const useFigure = (nome) => {
    const [media, setMedia] = useState(null);
    useEffect(() => { let vivo = true; carica().then((m) => vivo && setMedia(m)).catch(() => {}); return () => { vivo = false; }; }, []);
    return media ? (nome ? media.getCatalogImages(nome) : []) : null;
};

// Il tasto compare solo se la figura c'è; si apre in un foglio dal basso, così nella schermata non occupa posto
export const TastoFigura = ({ nome, className = 'pt-fig-b', testo = 'Immagine' }) => {
    const [aperta, setAperta] = useState(false), figure = useFigure(nome) || [];
    if (!figure.length) return null;
    return (
        <>
            <button type="button" className={className} aria-label={'Immagine di ' + nome} onClick={() => setAperta(true)}><Icon name="image" size={testo ? 18 : 22} />{testo}</button>
            {aperta && createPortal(
                <Sheet title={nome} onClose={() => setAperta(false)}>
                    <div className="pt-fig">
                        {figure.map((src, i) => <figure key={i}><img src={src} alt={(i ? 'Posizione finale: ' : 'Posizione iniziale: ') + nome} /><figcaption>{i ? 'Fine' : 'Inizio'}</figcaption></figure>)}
                    </div>
                </Sheet>, document.body)}
        </>
    );
};
