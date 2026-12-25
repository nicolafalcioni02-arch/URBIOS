import React, { useState } from 'react';
import { Icon } from './bits.jsx';
import { Titolo } from './mondo/pezzi.jsx';
import { Palco } from './mondo/Mondo.jsx';
import { sferaGiorno } from './mondo/forme.js';
import { MOMENTI, giornoDi } from './momenti.js';
import { Goccia, useMomenti } from './Momenti.jsx';

// Solo in prova (`demo.html?momenti`): la Home finta per giocare coi momenti senza saluti né frasi. Si può chiedere un giorno e una carta:
// `&giorno=20820` · `&m=pluriball` (sempre quello) · `&rara` · `&tana` · `&variante=2` · `&eta=5` · `&specie=3` · `&urgente` (c'è già una frase sotto)
const Q = new URLSearchParams(window.location.search), num = (k) => (Q.has(k) ? Number(Q.get(k)) : undefined);
const nome = MOMENTI.some((m) => m.nome === Q.get('m')) ? Q.get('m') : null;
const giorno = () => num('giorno') ?? giornoDi();
const cambia = (c) => ({
    ...c, nome: nome || c.nome, rara: Q.has('rara') || c.rara, tana: Q.has('tana') || c.tana, variante: num('variante') ?? c.variante,
    germoglio: { specie: num('specie') ?? c.germoglio.specie, eta: num('eta') ?? c.germoglio.eta }, chiave: c.chiave + (nome || '') + window.location.search,
});

export const GalleriaMomenti = () => {
    const [volte, setVolte] = useState([0, 0]), [puo, setPuo] = useState(true);
    const giochi = useMomenti({ puo, giorno, cambia, onEntra: () => setVolte(([a, b]) => [a + 1, b]), onEsce: () => setVolte(([a, b]) => [a, b + 1]) });
    const c = giochi.carta && cambia(giochi.carta), urgente = Q.has('urgente');
    return (
        <div className="pt-main is-pa">
            <div className={'mo ch is-casa' + (c ? ' is-gioco' : '')} data-entrate={volte[0]} data-uscite={volte[1]}>
                <header className="ch-h"><div className="pf-firma mo-firma"><b>URBIOS</b></div></header>
                <Titolo t="Ciao, Nicola" />
                <div className="ch-scena" {...giochi.gesti}>
                    <div className="ch-lui" role="button" tabIndex={0} aria-label="URBIOS"><Palco {...(giochi.palco || { chiave: 'sfera-giorno', crea: sferaGiorno, etichetta: 'URBIOS', dentro: true })} /></div>
                </div>
                <div className="ch-voce" />
                <div className="ch-piede">{urgente && <button type="button" className="ch-scrivi"><span>Rispondi a Giulia</span></button>}<Goccia giochi={giochi} zitta libero={!urgente} /></div>
            </div>
            <nav className="pt-dock is-glass" data-tab="home" aria-label="Navigazione">
                <button type="button" aria-label="Oggi" onClick={() => window.dispatchEvent(new Event('urbios:casa'))}><Icon name="home" size={22} /></button>
                <span data-carta={c?.nome || ''}>{c ? [c.nome, c.variante + 1, c.rara && 'rara', c.tana && 'tana'].filter(Boolean).join(' · ') : giochi.pronta ? 'lei' : 'arriva'}</span>
                <button type="button" aria-label="Avviso urgente" onClick={() => setPuo((x) => !x)}><Icon name={puo ? 'check' : 'x'} size={22} /></button>
            </nav>
        </div>
    );
};
