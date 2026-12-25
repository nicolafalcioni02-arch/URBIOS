import React, { useState } from 'react';
import { Palco } from '../Mondo.jsx';
import { Lettere, Freccia } from '../../../../views/ProfileSetupPhone.jsx';
import * as FIGURE from './index.js';

// Solo in prova (`demo.html?figure`): le figure animate una per una, in ciclo continuo, con il nome da usare nel codice.
const TUTTE = Object.entries(FIGURE).filter(([, f]) => f.crea);
export const Galleria = () => {
    const [i, setI] = useState(0), [nome, figura] = TUTTE[i], vai = (d) => setI((i + d + TUTTE.length) % TUTTE.length);
    return (
        <section className="pb">
            <div className="pb-corpo">
                <div className="pr-alto"><h1 key={nome} className="pr-t pr-cosa" aria-label={nome}><Lettere testo={nome} /></h1></div>
                <div className="pb-arte"><Palco dentro {...figura} /></div>
            </div>
            <footer className="pb-f fg-f">
                <button type="button" aria-label="Figura precedente" onClick={() => vai(-1)}><Freccia back /></button>
                <span>{i + 1} di {TUTTE.length}</span>
                <button type="button" aria-label="Figura successiva" onClick={() => vai(1)}><Freccia /></button>
            </footer>
        </section>
    );
};
