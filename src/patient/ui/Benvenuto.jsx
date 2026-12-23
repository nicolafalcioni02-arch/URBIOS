import React, { useEffect, useRef, useState } from 'react';
import { Lettere, Freccia } from '../../views/ProfileSetupPhone.jsx';
import { Palco, useMondo } from './mondo/Mondo.jsx';
import { sfera, ciotola, corpo, scritta, liquido } from './mondo/forme.js';
import { getNome, setNome } from './nome.js';

// Primo avvio (nessun accesso creato su questo telefono): tre presentazioni di bollicine, il nome, il saluto.
// Al nome le bollicine scrivono quello che digiti.
const PAGINE = [
    { k: 'ciao', t: 'Benvenuto nella tua app', s: 'Il piano del tuo professionista, sempre con te.' },
    { k: 'dieta', t: 'Mangiare diventa facile', s: 'I pasti sono già pronti: un tocco e li segni.' },
    { k: 'scheda', t: 'Allenati senza pensarci', s: 'Serie, pesi e recuperi: ti guida l’app, passo dopo passo.' },
    { k: 'nome', t: 'Come ti chiami?' },
];

const DEMO_MUSCOLI = { quads: 4, glutes: 3, hams: 3, calves: 2 };
const forma = (k, nome) => (k === 'dieta' ? { chiave: 'ciotola', crea: ciotola }
    : k === 'scheda' ? { chiave: 'corpo-benvenuto', crea: (n) => corpo(n, DEMO_MUSCOLI) }
        : k === 'nome' && nome ? { chiave: 'nome:' + nome, crea: (n) => scritta(n, nome), vortice: .3 }
            : { chiave: 'sfera', crea: sfera });

export const Benvenuto = ({ onStart }) => {
    const [i, setI] = useState(0), [nome, setN] = useState(getNome), [ciao, setCiao] = useState(false), [giro, setGiro] = useState(0);
    const x0 = useRef(null), ultima = i === PAGINE.length - 1, p = PAGINE[i];
    const mondo = useMondo(), [scritto, setScritto] = useState(() => getNome().split(' ')[0]);
    useEffect(() => { const t = setTimeout(() => setScritto(nome.trim().split(/\s+/)[0]), 250); return () => clearTimeout(t); }, [nome]);
    useEffect(() => { liquido.livello = ciao ? 1 : .45; if (ciao) mondo.scoppio(1.3); }, [ciao, mondo]);
    // la guida all'installazione copre questa schermata: quando si chiude, le animazioni ripartono
    useEffect(() => {
        const via = () => { mondo.pioggia(); setGiro((g) => g + 1); };
        window.addEventListener('urbios:installa-chiusa', via);
        return () => window.removeEventListener('urbios:installa-chiusa', via);
    }, []);
    useEffect(() => { if (!ciao) return undefined; const t = setTimeout(onStart, 2400); return () => clearTimeout(t); }, [ciao]); // eslint-disable-line react-hooks/exhaustive-deps
    const vai = (n) => setI(Math.max(0, Math.min(PAGINE.length - 1, n)));
    const entra = (v) => { if (document.activeElement) document.activeElement.blur(); setNome(v); setCiao(true); };
    const avanti = (e) => { e.preventDefault(); if (!ultima) return vai(i + 1); if (nome.trim()) entra(nome); return undefined; };
    const giu = (e) => { x0.current = e.clientX; };
    const su = (e) => { const d = x0.current == null ? 0 : e.clientX - x0.current; x0.current = null; if (Math.abs(d) > 60) vai(i + (d < 0 ? 1 : -1)); };
    if (ciao) {
        const primo = nome.trim().split(/\s+/)[0];
        return (
            <section className="pb pb-ciao" role="status">
                <div className="pb-arte"><Palco chiave="sfera" crea={sfera} etichetta="La sfera di URBIOS" /></div>
                <h1 className="pb-t" aria-label={primo ? 'Ciao, ' + primo : 'Ciao'}><Lettere testo={primo ? 'Ciao, ' + primo : 'Ciao!'} /></h1>
                <p className="pb-s">Ti preparo l’app.</p>
            </section>
        );
    }
    return (
        <form className="pb" key={giro} onSubmit={avanti}>
            <header className="pb-h">
                <span className="pb-punti" aria-label={`Passo ${i + 1} di ${PAGINE.length}`}>{PAGINE.map((x, k) => <i key={x.k} className={k === i ? 'on' : ''} />)}</span>
                {!ultima && <button type="button" className="pb-salta" onClick={() => vai(PAGINE.length - 1)}>Salta</button>}
            </header>
            <div className="pb-corpo" onPointerDown={giu} onPointerUp={su}>
                <div className="pb-arte"><Palco {...forma(p.k, scritto)} etichetta={p.k === 'nome' && scritto ? scritto : p.t} /></div>
                <div className="pb-testi" key={p.k}>
                    <h1 className="pb-t" aria-label={p.t}><Lettere testo={p.t} /></h1>
                    {p.s && <p className="pb-s">{p.s}</p>}
                    {ultima && <input className="pb-in" type="text" autoComplete="name" autoCapitalize="words" enterKeyHint="go" maxLength={40} placeholder="Nome e cognome" aria-label="Il tuo nome" value={nome} onChange={(e) => setN(e.target.value)} />}
                </div>
            </div>
            <footer className="pb-f">
                <button type="submit" className="pt-cta" disabled={ultima && !nome.trim()}>{ultima ? 'Entra' : 'Avanti'} <Freccia /></button>
                <button type="button" className={'pb-dopo' + (ultima ? '' : ' is-via')} tabIndex={ultima ? 0 : -1} onClick={() => entra('')}>Preferisco non dirlo</button>
            </footer>
        </form>
    );
};
