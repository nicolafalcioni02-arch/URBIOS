// Le finestre "chiedi a un'AI": schermata intera, animata, con i tasti in basso. I pezzi che hanno in comune.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AvvisoCorpo } from './AiWarning';
import { AiTextTools } from './AiTextTools';
import { AI, apriAi, copyText, leggiDove, salvaDove, suTelefono } from './aiOpen';
import './aiScreen.css';

// passi di un percorso: dove sono e da che parte ci arrivo (per l'animazione)
export const usePasso = (ordine, iniziale) => {
    const [passo, set] = useState(iniziale ?? ordine[0]);
    const [verso, setVerso] = useState('avanti');
    const go = (s) => {
        setVerso(ordine.indexOf(s) < ordine.indexOf(passo) ? 'indietro' : 'avanti');
        set(s);
    };
    return [passo, go, verso, setVerso];
};

// left: { icona, nome, fn } il tasto tondo in basso a sinistra; main: [testo, fn, spento, 'chiaro' se secondario]
export const AiScreen = ({ nome, punti, at, chiave, verso, onClose, left, main, largo, children }) => {
    const body = useRef(null);
    useEffect(() => { body.current?.scrollTo(0, 0); }, [chiave]);
    useEffect(() => {
        const esc = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', esc);
        return () => window.removeEventListener('keydown', esc);
    }, [onClose]);

    return createPortal(
        <div className="iv-full fixed inset-0 z-[9000]" role="dialog" aria-modal="true" aria-label={nome}>
            <header className="iv-top">
                <span>{nome}</span>
                <span className="iv-punti" aria-hidden="true">{Array.from({ length: punti }, (_, i) => <i key={i} className={i === at ? 'on' : ''}></i>)}</span>
                {left?.icona !== 'ph-x' && <button type="button" className="iv-esci" onClick={onClose} aria-label="Chiudi" title="Chiudi"><i className="ph ph-x"></i></button>}
            </header>
            <div className="iv-body" ref={body}>
                <div key={chiave} className={`iv-step is-${verso}${largo ? ' is-largo' : ''}`}>{children}</div>
            </div>
            <footer className="ph-next iv-foot">
                {left && (
                    <button type="button" className="ph-next-b" onClick={left.fn} aria-label={left.nome} title={left.nome}>
                        <i className={`ph ${left.icona}`}></i>
                    </button>
                )}
                {main ? <button type="button" className={`vw-next${main[3] ? ' is-chiaro' : ''}`} disabled={!!main[2]} onClick={main[1]}><span>{main[0]}</span></button> : <span className="flex-1"></span>}
            </footer>
        </div>,
        document.body,
    );
};
export const chiudi = (fn) => ({ icona: 'ph-x', nome: 'Chiudi', fn });
export const indietro = (fn) => ({ icona: 'ph-caret-left', nome: 'Indietro', fn });

// cose sparse che diventano righe ordinate. da: [[icona, nome]] ×3, a: [[voce, valore]] ×3
const Scena = ({ da, a }) => (
    <div className="iv-scena" aria-hidden="true">
        <div className="iv-fogli">
            {da.map(([ic, t]) => <span key={t} className="iv-foglio"><i className={`ph ${ic}`}></i><b>{t}</b><s></s><s></s></span>)}
        </div>
        <i className="ph ph-arrow-down iv-giu"></i>
        <div className="iv-righe">
            {a.map(([voce, valore]) => <span key={voce} className="iv-riga"><i className="ph-bold ph-check"></i><span>{voce}</span><b>{valore}</b></span>)}
        </div>
    </div>
);

export const Presentazione = ({ scena, titolo, sotto, passi }) => (
    <>
        <Scena {...scena} />
        <h2>{titolo}</h2>
        <p className="iv-sotto">{sotto}</p>
        <ol className="iv-passi">{passi.map((p, i) => <li key={p}><b>{i + 1}</b>{p}</li>)}</ol>
    </>
);

export const Avviso = () => (
    <div className="av">
        <div className="av-testa">
            <h3>Stai per uscire da URBIOS</h3>
            <p>ChatGPT, Claude e Gemini sono AI esterne.</p>
        </div>
        <AvvisoCorpo />
        <p className="av-nota">URBIOS non risponde dei dati che invii né delle risposte che ricevi.</p>
    </div>
);

// la richiesta finisce negli appunti da sola (auto: ci si arriva andando avanti, così non copre una risposta appena copiata)
// e va bene qualsiasi AI; sotto, le scorciatoie per tre. children: le indicazioni facoltative
export const Chiedi = ({ testo, sotto, onAsk, auto, torna, children }) => {
    const [dove, setDove] = useState(leggiDove);
    const [aperto, setAperto] = useState(null); // 'testo' | 'dettagli'
    const telefono = suTelefono();
    const [copiato, setCopiato] = useState(null); // il testo che è davvero negli appunti
    const copia = () => copyText(testo).then((ok) => setCopiato(ok ? testo : null));
    useEffect(() => { if (auto) copia(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
    const pronta = copiato === testo;
    const scegli = (d) => { setDove(d); salvaDove(d); };
    const ask = (ai) => {
        const come = telefono ? dove : 'sito';
        copia(); // prima di aprire: poi il fuoco non è più qui
        apriAi(ai, come);
        onAsk(ai, come);
    };
    return (
        <>
            <h2>A chi lo chiediamo?</h2>
            <div className="iv-appunti" aria-live="polite">
                <i className={`ph ${pronta ? 'ph-check' : 'ph-clipboard-text'}${pronta ? ' is-ok' : ''}`}></i>
                <b>{pronta ? 'Già copiata negli appunti' : 'La richiesta da incollare'}</b>
                <p>{sotto || 'Va bene qualsiasi AI: incollala nella chat e invia.'}</p>
                {torna && <p>Una volta che hai la risposta, torna qua e clicca su <b>«Ho già la risposta»</b>.</p>}
                {!pronta && <button type="button" className="iv-copia" onClick={copia}><i className="ph ph-copy"></i>Copia</button>}
                <div className="iv-extra">
                    {[['testo', 'ph-eye', 'Leggi la richiesta'], ...(children ? [['dettagli', 'ph-plus', 'Indicazioni']] : [])].map(([id, ic, nome]) => (
                        <button key={id} type="button" className={aperto === id ? 'on' : ''} aria-expanded={aperto === id} onClick={() => { if (aperto === 'dettagli') copia(); setAperto(aperto === id ? null : id); }}><i className={`ph ${ic}`}></i>{nome}</button>
                    ))}
                </div>
                {aperto === 'testo' && <pre className="iv-testo">{testo}</pre>}
                {aperto === 'dettagli' && children}
            </div>
            <div className="iv-ai">
                <p className="iv-apri">Oppure aprine una da qui</p>
                {telefono && (
                    <div className="iv-dove" data-dove={dove} role="group" aria-label="Dove aprire l'AI">
                        {[['app', 'ph-device-mobile', 'Nell’app'], ['sito', 'ph-globe', 'Sul sito']].map(([id, ic, nome]) => (
                            <button key={id} type="button" className={dove === id ? 'on' : ''} aria-pressed={dove === id} onClick={() => scegli(id)}><i className={`ph ${ic}`}></i>{nome}</button>
                        ))}
                    </div>
                )}
                {AI.map((ai) => (
                    <button key={ai.nome} type="button" className="iv-chi" onClick={() => ask(ai)}>
                        <span><b>{ai.nome}</b><small>{ai.di} · {telefono && dove === 'app' ? 'si apre l’app' : new URL(ai.web).host}</small></span>
                        <i className="ph ph-arrow-up-right"></i>
                    </button>
                ))}
            </div>
        </>
    );
};

// se si è scelta l'app e non si è aperta, da qui si passa al sito
export const Riserva = ({ ai }) => (ai ? (
    <a className="iv-link" href={ai.web} target="_blank" rel="noopener noreferrer">L’app di {ai.nome} non si è aperta? Vai al sito</a>
) : null);

// la risposta: sopra il campo seleziona e incolla, sotto copia ed elimina
export const Incolla = ({ value, onChange, copiata, testo, errore, app }) => {
    const campo = useRef(null);
    const tools = (mostra) => <AiTextTools className="iv-tools" estesi mostra={mostra} value={value} onChange={onChange} getEl={() => campo.current} />;
    return (
        <>
            <h2>Incolla la risposta</h2>
            <p className="iv-sotto">{copiata ? 'Richiesta copiata. Quando l’AI ha finito, copia tutta la risposta e portala qui.' : 'Copia tutta la risposta dell’AI e portala qui.'}</p>
            <Riserva ai={app} />
            {tools(['sel', 'paste'])}
            <textarea ref={campo} className="fld iv-risposta" aria-label="Risposta dell'AI" placeholder="incolla qui" value={value} onChange={(e) => onChange(e.target.value)} />
            {tools(['copy', 'clear'])}
            {errore && <p className="iv-errore" role="alert">{errore}</p>}
            <button type="button" className="iv-link" onClick={() => copyText(testo)}>Copia di nuovo la richiesta</button>
        </>
    );
};

export const Note = ({ notes }) => (notes || []).map((n, i) => <p key={i} className="iv-avvertenza"><i className="ph ph-warning-circle"></i>{n}</p>);

export const Fatto = ({ titolo, sotto, children }) => (
    <div className="iv-fatto">
        <svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="44" /><path d="M28 50l14 14 27-30" /></svg>
        <h2>{titolo}</h2>
        {sotto && <p className="iv-sotto">{sotto}</p>}
        {children}
    </div>
);
