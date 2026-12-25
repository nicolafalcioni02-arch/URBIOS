import React from 'react';
import { Scena } from './mondo/pezzi.jsx';
import { sferaGiorno } from './mondo/forme.js';
import './profilo.css';

export const SFERA = { chiave: 'sfera-giorno', crea: sferaGiorno, etichetta: 'URBIOS' };
// Una pagina che chiede o spiega una cosa sola: URBIOS sopra, poche righe, un tasto nero, sotto una voce leggera
export const Pagina = ({ t, onBack, righe, tasto, sotto }) => (
    <Scena t={t} onBack={onBack} classe="sc-pagina" {...SFERA} piede={(
        <div className="pr-basso">
            {righe.map((r) => <p key={r}>{r}</p>)}
            {tasto}
            {sotto || null}
        </div>
    )} />
);
