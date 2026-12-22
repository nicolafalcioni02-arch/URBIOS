// Ponte con un'altra AI, a mano. Esce solo il testo che si vede qui; rientra una risposta che diventa bozze sulla linea.
import React, { useMemo, useState } from 'react';
import { creaPacchetto, DOMANDE, leggiRisposta } from '../logic/ponte';
import { segno, it } from '../logic/proposte';
import { Chiudi } from './icone';

export const Ponte = ({ attivo, onAttiva, contesto, faccia, giri, onProva, onEsito, onChiudi, inUso }) => {
    const elenco = DOMANDE.filter((d) => d.faccia === faccia);
    const [domanda, setDomanda] = useState(elenco[0]);
    const [libera, setLibera] = useState('');
    const [copiato, setCopiato] = useState(false);
    const [amano, setAmano] = useState(null); // testo incollato a mano, se il browser non dà gli appunti
    const [letta, setLetta] = useState(null);
    const d = elenco.includes(domanda) ? domanda : elenco[0];
    const pacco = useMemo(() => creaPacchetto({ ...contesto, domanda: d, libera, faccia, giri }), [contesto, d, libera, faccia, giri]);

    const copia = async () => {
        try { await navigator.clipboard.writeText(pacco.testo); setCopiato(true); setLetta(null); }
        catch { setCopiato('mano'); }
    };
    const leggi = (t) => { setAmano(null); setLetta(leggiRisposta(t)); };
    const incolla = async () => {
        try { const t = await navigator.clipboard.readText(); if (t.trim() && t !== pacco.testo) return leggi(t); } catch { /* permesso negato: si incolla a mano */ }
        return setAmano('');
    };

    return (
        <aside className="rt-ponte" role="dialog" aria-label="Consulta un’altra AI" onKeyDown={(e) => { if (e.key !== 'Escape') e.stopPropagation(); }}
            onPaste={(e) => { if (attivo && e.target.tagName !== 'INPUT') { e.preventDefault(); leggi(e.clipboardData.getData('text')); } }}>
            <header><h3>Consulta un’altra AI</h3><button className="rt-icona" onClick={onChiudi} aria-label="Chiudi"><Chiudi /></button></header>
            {!attivo ? (
                <div className="rt-ponte-off">
                    <p>Puoi chiedere un parere a un’AI esterna copiando e incollando tu. È spento finché non lo accendi.</p>
                    <p>Esce solo un testo generico, in fasce, che vedi prima di copiarlo. <b>Non escono mai</b> nome, contatti, date, misure esatte, patologie, farmaci, note, alimenti o esercizi.</p>
                    <button className="rt-si" onClick={() => onAttiva(true)}>Accendi il ponte</button>
                </div>
            ) : (
                <>
                    <div className="rt-domande">{elenco.map((x) => <button key={x.id} className={x === d && !libera ? 'on' : ''} onClick={() => { setDomanda(x); setLibera(''); setCopiato(false); }}>{x.titolo}</button>)}</div>
                    <input className="rt-libera" value={libera} maxLength={300} onChange={(e) => { setLibera(e.target.value); setCopiato(false); }} placeholder="Oppure scrivi la tua domanda, senza dati" aria-label="La tua domanda" />
                    {pacco.errore ? <p className="rt-stop" role="alert">Niente da copiare. {pacco.errore}</p> : (
                        <>
                            <h4>Uscirà esattamente questo</h4>
                            <pre tabIndex={0}>{pacco.testo}</pre>
                            <button className={copiato === true ? 'rt-no' : 'rt-si'} onClick={copia}>{copiato === true ? 'Copiato. Copia di nuovo' : 'Va bene, copia'}</button>
                            {copiato === 'mano' && <p className="rt-nota">Il browser non permette la copia automatica: seleziona il testo qui sopra e copialo.</p>}
                        </>
                    )}
                    <h4>Rientro</h4>
                    {amano === null ? <button className={copiato === true && !letta ? 'rt-si' : 'rt-no'} onClick={incolla}>Incolla la risposta</button> : (
                        <textarea autoFocus value={amano} rows={4} placeholder="Incolla qui la risposta" aria-label="Risposta dell’altra AI" onPaste={(e) => { e.preventDefault(); e.stopPropagation(); leggi(e.clipboardData.getData('text')); }} onChange={(e) => setAmano(e.target.value)} onBlur={() => amano.trim() && leggi(amano)} />
                    )}
                    {letta && (
                        <div className="rt-rientro" aria-live="polite">
                            {letta.capite.length === 0 && <p>Non ho trovato proposte da usare. Chiedi all’altra AI di rispondere con il formato indicato, poi incolla di nuovo.</p>}
                            {letta.capite.map((x) => {
                                const g = giri.find((y) => y.leva === x.leva && y.valore === x.valore);
                                return (
                                    <div key={x.leva} className={inUso === x ? 'on' : ''}>
                                        <b>{x.nome} {x.leva === 'scarico_finale' ? (x.valore ? 'sì' : 'no') : /pct|serie/.test(x.leva) && x.leva !== 'grassi_pct' ? segno(x.valore, 1) : it(x.valore, 2)}{x.unita && ` ${x.unita}`}</b>
                                        {x.motivo && <span>{x.motivo}</span>}
                                        <p>{g ? <em>{g.esito}</em> : <><button className="rt-link" onClick={() => onProva(x)}>Prova sulla linea</button><button className="rt-link tenue" onClick={() => onEsito(x, 'scartata')}>Scarta</button></>}</p>
                                    </div>
                                );
                            })}
                            {letta.scartate.length > 0 && <p className="rt-nota">Non usato: {letta.scartate.join(' · ')}</p>}
                            {letta.avviso && <p className="rt-nota">Avviso dell’altra AI: {letta.avviso}</p>}
                        </div>
                    )}
                    <footer><button className="rt-link tenue" onClick={() => onAttiva(false)}>Spegni il ponte</button></footer>
                </>
            )}
        </aside>
    );
};
