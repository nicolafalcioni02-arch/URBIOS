import React, { useEffect, useRef, useState } from 'react';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';
import { Titolo } from './mondo/pezzi.jsx';
import { Palco, useMondo } from './mondo/Mondo.jsx';
import { sferaGiorno, sferaRespiro, liquido, arrivata } from './mondo/forme.js';
import * as FIG from './mondo/figure/index.js';
import { toolsOf } from './logic.js';
import { segna } from './chiacchiera.js';
import { accade, conTraguardo } from './legame.js';
import { apertura, festa, scaletta, poi, DICE } from './spettacolo.js';
import { Goccia, useMomenti } from './Momenti.jsx';

const fermi = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// quante volte si è aperta l'app: serve solo a cambiare ingresso ogni volta
const contaApertura = () => { try { const n = Number(localStorage.getItem('urbios_pt_aperture')) || 0; localStorage.setItem('urbios_pt_aperture', String(n + 1)); return n; } catch { return Math.floor(Math.random() * 9); } };
let ultimaFigura = null;   // resta anche cambiando schermata: mai la stessa due volte di fila

// URBIOS parla con il suo corpo: lei resta, e una parte delle sue sferette esce a scrivere la frase. È anche la Home:
// finito il saluto (`inizio`, se c'è) dice le `cose` da fare adesso ({parola, sotto, fai}), a turno se sono più d'una;
// ogni tanto si trasforma in una figura e torna (`spettacolo.js`; `momento` = cosa c'è da fare oggi, per scegliere quale);
// toccando la frase la si fa; `piede` è la frase da toccare sotto di lei (quando URBIOS dice una cosa con il suo `sotto`, al suo posto c'è quello). In casa di solito tace: è lei, grande, al centro. `chiave`: cosa segnare oggi come già fatto.
// Una cosa può avere un `nodo` al posto di un'azione: toccandola la chiacchiera continua da lì (`detta` = cosa segnare quando la dice).
// `piede` può essere una funzione: riceve `apri(nodo)`, che fa partire una chiacchiera. `subito`: la prima cosa la dice appena arrivata.
// In casa, tirandola su (o con la goccia sotto di lei) si trasforma in un gioco: `Momenti.jsx`. `blocca`: c'è una cosa più importante, niente giochi.
export const Chiacchiera = ({ rt, inizio, cose = null, titolo = '', chiave = 'visto', momento = null, livello = -.4, avvisi = null, piede = null, onFine, blocca = false }) => {
    const [nodo, setNodo] = useState(() => (chiave === 'dopo' ? conTraguardo(inizio, rt.log.get(), rt.docs.get) : inizio)), [saluta, setSaluta] = useState(!!inizio), [i, setI] = useState(0);
    const [giro, setGiro] = useState(null);   // in casa: quale cosa sta dicendo (null = ancora nessuna)
    const [entra, setEntra] = useState(() => !arrivata);   // all'apertura si forma con calma, poi parla
    const mondo = useMondo();
    // la figura di adesso: all'apertura una breve prima di lei (non sempre), poi gli spettacolini
    const [figura, setFigura] = useState(() => { const f = entra && cose && !fermi() ? apertura(contaApertura()) : null; if (f) ultimaFigura = f; return f ? [f] : null; });
    const [quiete, setQuiete] = useState(0), [vista, setVista] = useState(() => !document.hidden);
    const scena = useRef(null), interrotta = useRef(0);   // la figura in scena, e quando un tocco l'ha fermata
    scena.current = figura;
    const turno = useRef(0), fatti = useRef(0);   // quante cose ha già detto in casa, e quanti spettacolini ha fatto
    const [respirato, setRespirato] = useState(null);   // il nodo col minuto di respiro già fatto
    const [fiato, setFiato] = useState('Inspira');
    const annota = (dati, evento) => rt.log.update((l) => { segna(toolsOf(l), { [chiave]: true, ...dati }); if (evento) accade(toolsOf(l), evento); });
    const [mostrato, setMostrato] = useState(null), [rientrato, setRientrato] = useState(null);   // il nodo di cui si è già vista la figura (`mostra`), e quello in cui poi è tornata lei
    const pronta = useRef(null);   // la frase che era già scritta quando la si è toccata

    const respira = saluta && !entra && !!nodo.respiro && respirato !== nodo;
    const quadro = saluta && !entra && !respira && nodo.mostra?.[0] === i && mostrato !== nodo && !fermi() ? nodo.mostra[1] : null;
    // dopo la figura prima torna lei, al centro, e solo poi scrive: passando dritta alle parole le sferette uscirebbero in alto
    const rientra = saluta && !quadro && !!nodo.mostra && nodo.mostra[0] === i && mostrato === nodo && rientrato !== nodo;
    const ultima = saluta && !entra && !respira && !quadro && !rientra && i >= nodo.dice.length - 1;
    const domanda = ultima && nodo.risposte.length > 0;
    const cosa = (!saluta && !entra && !figura && giro !== null && cose[giro]) || null;
    const parola = saluta ? (entra || respira || rientra ? undefined : nodo.dice[i]) : cosa?.parola;
    const firma = cose ? cose.map((c) => c.parola).join('|') : '';
    // prima la domanda, poi le risposte: si aspetta che lo sciame abbia finito di scriverla
    const [scritta, setScritta] = useState(null);
    useEffect(() => {
        if (!domanda) { setScritta(null); return undefined; }
        const t = setTimeout(() => setScritta(nodo), pronta.current === nodo.dice[i] ? 200 : 2900);
        return () => clearTimeout(t);
    }, [domanda, nodo]);

    const chiudi = () => {
        annota({});
        if (cose) { setSaluta(false); setGiro(null); } else onFine();
    };

    useEffect(() => { liquido.livello = livello; }, [livello]);
    useEffect(() => {
        if (!entra) return undefined;
        // l'ingresso in `forme.js` dura 4,2 s; dopo una figura le basta raccogliersi
        const t = setTimeout(() => setEntra(false), figura ? FIG[figura[0]].dura * 1000 + 900 : 4600);
        return () => clearTimeout(t);
    }, [entra]);
    // ciò che accade quando un nodo comincia, e le sue figure (anche quelle delle risposte) calcolate prima
    useEffect(() => {
        if (!saluta) return undefined;
        if (nodo.accade) rt.log.update((l) => accade(toolsOf(l), nodo.accade));
        const dopo = fermi() ? [] : [nodo, ...nodo.risposte.map((x) => x.poi)].map((x) => x.mostra?.[1]).filter(Boolean);
        return dopo.length ? mondo.prepara([...new Set(dopo)].map((f) => FIG[f])) : undefined;
    }, [saluta, nodo]); // eslint-disable-line react-hooks/exhaustive-deps
    // a tempo con lei (`sferaRespiro`): tre quarti di secondo per raccogliersi, poi 4 s dentro e 6 fuori
    useEffect(() => {
        if (!respira) return undefined;
        const da = Date.now() + 750;
        setFiato('Inspira');
        const t = setInterval(() => setFiato((Math.max(0, Date.now() - da) % 10000) < 4000 ? 'Inspira' : 'Espira'), 100);
        return () => clearInterval(t);
    }, [respira]);
    // il saluto: una battuta alla volta; alla domanda resta in quella forma e aspetta
    useEffect(() => {
        if (!saluta || entra) return undefined;
        if (respira) { const t = setTimeout(() => setRespirato(nodo), 60000); return () => clearTimeout(t); }
        if (quadro) { const t = setTimeout(() => setMostrato(nodo), FIG[quadro].dura * 1000); return () => clearTimeout(t); }
        if (rientra) { const t = setTimeout(() => setRientrato(nodo), 1300); return () => clearTimeout(t); }
        if (domanda) { annota({}); return undefined; }
        const t = setTimeout(() => (ultima ? chiudi() : setI(i + 1)), nodo.dice[i].length > 12 ? 4900 : 3900);   // il volo dello sciame, poi il tempo di leggere
        return () => clearTimeout(t);
    }, [saluta, entra, respira, quadro, rientra, nodo, i]); // eslint-disable-line react-hooks/exhaustive-deps
    // app in secondo piano: niente spettacoli, e al ritorno la si ritrova com'è lei
    useEffect(() => {
        const cambia = () => { setVista(!document.hidden); if (document.hidden) setFigura(null); };
        document.addEventListener('visibilitychange', cambia);
        return () => document.removeEventListener('visibilitychange', cambia);
    }, []);
    // un tocco qualsiasi: torna subito lei, e la quiete ricomincia da capo
    useEffect(() => {
        const giu = () => { if (scena.current) { interrotta.current = Date.now(); setFigura(null); setEntra(false); } setQuiete((q) => q + 1); };
        window.addEventListener('pointerdown', giu);
        return () => window.removeEventListener('pointerdown', giu);
    }, []);
    // la figura in scena, poi la seguente, poi di nuovo lei
    useEffect(() => {
        if (!figura) return undefined;
        const t = setTimeout(() => setFigura(figura.length > 1 ? figura.slice(1) : null), FIG[figura[0]].dura * 1000);
        return () => clearTimeout(t);
    }, [figura]);
    // in casa: ogni tanto dice una cosa da fare, ogni tanto fa uno spettacolino, mai insieme; poi torna zitta. Sempre a parlare stanca
    useEffect(() => { setGiro(null); }, [firma]);
    // finché saluta, aspetta una risposta o c'è un avviso non si gioca; quando torna lei dice subito la prossima cosa da fare
    const rientro = useRef(false);
    const giochi = useMomenti({ puo: !!cose && !saluta && !entra && vista && !avvisi && !blocca && typeof piede !== 'function' && !cosa?.nodo, onEntra: () => { setGiro(null); setFigura(null); }, onEsce: () => { rientro.current = true; } });
    const inPace = !!cose && !saluta && !entra && !figura && vista && !giochi.carta;
    useEffect(() => {
        if (!inPace || giro === null) return undefined;
        const t = setTimeout(() => setGiro(null), DICE);
        return () => clearTimeout(t);
    }, [inPace, giro, firma]);
    useEffect(() => { if (cosa?.detta) rt.log.update((l) => accade(toolsOf(l), cosa.detta)); }, [cosa?.parola]); // eslint-disable-line react-hooks/exhaustive-deps
    const attesa = useRef(null);   // cosa farà dopo, e quando: un tocco rimanda solo lo spettacolino
    useEffect(() => { attesa.current = null; }, [giro, figura, firma, vista, giochi.carta]);
    useEffect(() => {
        if (!inPace || giro !== null) return undefined;
        const adesso = Date.now(), prima = attesa.current;
        const p = rientro.current && cose.length ? { fa: 'dice', tra: 2500 } : prima && (prima.fa === 'dice' || prima.quiete === quiete) ? prima : poi({ dette: turno.current, fatti: fatti.current, cose: cose.length > 0, mostra: !fermi() });
        if (!p) return undefined;
        if (p !== prima) Object.assign(p, { quando: adesso + p.tra, quiete });
        attesa.current = p; rientro.current = false;
        const lista = p.fa === 'mostra' ? (p.lista ||= scaletta({ ora: new Date().getHours(), ...momento }, ultimaFigura)) : null;
        const smetti = lista ? mondo.prepara(lista.map((f) => FIG[f])) : null;   // calcolate prima, così il cambio è liscio
        const t = setTimeout(() => {
            if (document.querySelector('[role="dialog"]')) { attesa.current = null; setQuiete((q) => q + 1); return; }   // c'è un foglio aperto sopra
            if (p.fa === 'dice') { setGiro(turno.current % cose.length); turno.current += 1; return; }
            fatti.current += 1; ultimaFigura = lista[lista.length - 1]; setFigura(lista);
        }, Math.max(0, p.quando - adesso));
        return () => { clearTimeout(t); smetti?.(); };
    }, [inPace, giro, firma, quiete]); // eslint-disable-line react-hooks/exhaustive-deps

    const avanti = (x) => {
        annota(x.dati, x.accade);
        pronta.current = null;
        setNodo(x.poi); setI(0);
    };
    // toccando una cosa: la si fa, oppure la chiacchiera continua da lì
    const apri = (n) => { pronta.current = cosa?.parola || null; setEntra(false); setFigura(null); setNodo(n); setI(0); setSaluta(true); };
    const tocca = cosa && (cosa.nodo ? () => { apri(cosa.nodo); cosa.fai?.(); } : cosa.fai);
    // si tocca la sfera: durante il saluto si va avanti (alla domanda si risponde e basta)
    const tocco = (e) => {
        if (giochi.carta) return;   // si sta giocando: il dito è del gioco
        if (e.type === 'keydown') { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); }
        if (Date.now() - interrotta.current < 700) return;   // questo tocco è già servito a far tornare lei
        if (entra) setEntra(false); else if (respira) setRespirato(nodo); else if (quadro) setMostrato(nodo); else if (rientra) setRientrato(nodo); else if (saluta && !ultima) setI(i + 1);
    };

    return (
        <div className={'mo ch' + (cose ? ' is-casa' : '') + (giochi.carta ? ' is-gioco' : '')}>
            <header className="ch-h">
                <div className="pf-firma mo-firma"><UrbiosLogo size={26} /><b>URBIOS</b></div>
            </header>
            {titolo && <Titolo t={titolo} />}
            {avvisi}
            <div className="ch-scena" {...giochi.gesti}>
                <div className="ch-lui" role="button" tabIndex={0} aria-label="URBIOS" onClick={tocco} onKeyDown={tocco}>
                    {/* figure e parole restano nello schermo e sopra i tasti (`dentro`, anche mentre una figura torna lei); solo lo sciame dell'ingresso si muove libero */}
                    <Palco {...(giochi.palco || (figura || quadro ? { ...FIG[quadro || figura[0]], dentro: true } : { chiave: respira ? 'respiro' : parola ? 'parla:' + parola : 'sfera-giorno', crea: respira ? sferaRespiro : parola ? (n) => sferaGiorno(n, parola) : sferaGiorno, vortice: parola ? 0 : undefined, etichetta: parola || 'URBIOS', dentro: !entra }))} />
                </div>
                {tocca && <button type="button" className="ch-parole" style={{ touchAction: 'none' }} aria-label={`${cosa.parola} ${cosa.sotto || ''}`} onClick={tocca} />}
            </div>
            <div className="ch-voce" role="status" aria-live="polite">
                {saluta && !entra && !quadro && !rientra && <span className="ch-letta">{respira ? 'Respira con lei per un minuto: inspira quando si gonfia, espira quando si sgonfia' : nodo.dice[i]}</span>}
            </div>
            {saluta && (
                <div className={'ch-basso' + (respira || nodo.risposte.length ? '' : ' is-vuoto')}>
                    {respira && <p className="ch-scrivi" key={fiato}>{fiato}</p>}
                    {respira && <button type="button" className="ch-scrivi" onClick={() => setRespirato(nodo)}><span>Tocca per smettere</span></button>}
                    {domanda && scritta === nodo && (
                        <div className="ch-risposte" key={nodo.dice.join()}>
                            {nodo.risposte.map((x) => <button key={x.t} type="button" onClick={() => avanti(x)}>{x.t}</button>)}
                        </div>
                    )}
                </div>
            )}
            {/* tutte le frasi scritte stanno qui, con lo stesso carattere */}
            {!saluta && cose && <div className="ch-piede">{figura && festa()?.figura === figura[0] ? <p className="ch-scrivi"><span>{festa().frase}</span></p> : cosa?.sotto ? <button key={cosa.sotto} type="button" className="ch-scrivi dopo" onClick={tocca}><span>{cosa.sotto}</span></button> : typeof piede === 'function' ? piede(apri) : piede}<Goccia giochi={giochi} zitta={!cosa && !figura} libero={!piede} /></div>}
        </div>
    );
};
