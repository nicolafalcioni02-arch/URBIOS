// Nuovo: il riquadro "URBIOS AI" sopra la schermata di lavoro, uguale per Dieta e Allenamento.
// Titolo e un tasto: "Chiedi a ChatGPT", che poi diventa "Incolla la risposta". Le poche scelte sono tutte in vista.
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const ASSISTANTS = [['ChatGPT', 'https://chatgpt.com/'], ['Claude', 'https://claude.ai/new'], ['Gemini', 'https://gemini.google.com/app']];

export const AiBox = ({ area, question, placeholder, chips, kind, onKind, detail, onDetail, options, optionsKey, prompt, copy, fillsPlan, pasted, onPasted, result, onRead, review, onBack, applyLabel, canApply, onApply, onClose, form, blocked, cover }) => {
    const [sent, setSent] = useState(false); // testo copiato: il tasto diventa "Incolla la risposta"
    const [manual, setManual] = useState(false); // appunti non leggibili: si incolla a mano
    const [ai, setAi] = useState(() => localStorage.getItem('urbios_ai') || 'ChatGPT'); // l'AI usata l'ultima volta
    const [help, setHelp] = useState(false); // il punto di domanda: cosa fa e cosa fare
    const restart = () => { setSent(false); setManual(false); };
    useEffect(restart, [kind, detail, optionsKey, ai]); // eslint-disable-line react-hooks/exhaustive-deps

    // Esc e un clic su un'altra voce della barra chiudono
    useEffect(() => {
        const leave = (e) => e.target.closest?.('.pn button:not(.nv-ainav)') && onClose();
        const esc = (e) => e.key === 'Escape' && onClose();
        document.addEventListener('click', leave, true);
        window.addEventListener('keydown', esc);
        return () => {
            document.removeEventListener('click', leave, true);
            window.removeEventListener('keydown', esc);
        };
    }, [onClose]);

    const send = () => {
        setSent(true); // subito: la copia può restare in attesa del permesso
        copy(); // prima di aprire: la nuova scheda toglie il fuoco a questa
        window.open(ASSISTANTS.find(([n]) => n === ai)?.[1], '_blank', 'noopener');
    };
    const useAi = (name) => { setAi(name); localStorage.setItem('urbios_ai', name); };
    const paste = async () => {
        try {
            const t = await navigator.clipboard.readText();
            onPasted(t);
            if (!t.trim() || t === prompt) setManual(true);
            else onRead(t);
        } catch {
            setManual(true);
        }
    };

    return createPortal(
        <div className="nv-aiback" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div className={`nv-aipage ${review ? 'is-wide' : ''}`} role="dialog" aria-label="URBIOS AI">
                <header>
                    <h2>{review ? <>URBIOS AI <span>{area}</span></> : ''}</h2>
                    {!review && <button type="button" className={`nv-link nv-aihelp ${help ? 'on' : ''}`} aria-label="Come funziona" aria-expanded={help} onClick={() => setHelp(!help)}>?</button>}
                    <button type="button" className="nv-link" aria-label="Chiudi" onClick={onClose}>{review ? 'Chiudi' : '✕'}</button>
                </header>
                {review ? (
                    <>
                        <div className="nv-aicheck">
                            {result.notes.map((n, i) => <p key={i} className="nv-ainote">{n}</p>)}
                            {review}
                        </div>
                        <footer>
                            <button type="button" className="nv-link" onClick={() => { setSent(true); setManual(true); onBack(); }}>Indietro</button>
                            <button type="button" className="nv-new" disabled={!canApply} onClick={onApply}>{applyLabel}</button>
                        </footer>
                    </>
                ) : help ? (
                    <div className="nv-aiask">
                        <h3>Come funziona</h3>
                        <p className="nv-aihint">{fillsPlan ? "URBIOS scrive la richiesta per l'AI con i dati che servono, senza nome e contatti. L'AI prepara la proposta, tu la controlli e solo dopo entra nella scheda." : "URBIOS scrive la richiesta per l'AI con i dati che servono, senza nome e contatti. La risposta la leggi nell'AI."}</p>
                        <ol className="nv-aihow">
                            <li>Scegli le risposte in questo riquadro.</li>
                            <li>Premi <b>Chiedi a {ai}</b>: la richiesta viene copiata e si apre la chat.</li>
                            <li>Lì {window.matchMedia('(pointer: coarse)').matches ? <>tieni premuto, scegli <b>Incolla</b> e invia</> : <>premi <b>{/Mac/.test(navigator.platform) ? '⌘ V' : 'Ctrl V'}</b> per incollare, poi <b>Invio</b></>}.</li>
                            {fillsPlan && <li>Copia la risposta, torna qui e premi <b>Incolla la risposta</b>.</li>}
                            {fillsPlan && <li>Controlla la proposta e confermala.</li>}
                        </ol>
                        <button type="button" className="nv-aibig" onClick={() => setHelp(false)}>Ho capito</button>
                    </div>
                ) : cover || (
                    <div className="nv-aiask">
                        <h3>{question}</h3>
                        {chips.length === 0 && <p className="nv-aihint">{options}</p>}
                        {!sent && (
                            <>
                                {chips.length > 1 && (
                                    <div className="nv-aimore">
                                        <div className="nv-aichips">
                                            {chips.map(([id, label]) => (
                                                <button key={id} type="button" className={kind === id ? 'on' : ''} aria-pressed={kind === id} onClick={() => onKind(id)}>{label}</button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {form}
                                <div className="nv-aimore">
                                    {chips.length > 0 && fillsPlan && options && <div className="nv-aichips is-small">{options}</div>}
                                    {placeholder && <input className="nv-ainote-in" aria-label="Note" placeholder={placeholder} value={detail} onChange={(e) => onDetail(e.target.value)} />}
                                </div>
                            </>
                        )}
                        {manual && <textarea autoFocus aria-label="Risposta dell'AI" rows={4} placeholder="Incolla qui la risposta" value={pasted} onChange={(e) => onPasted(e.target.value)} />}
                        {!sent ? (
                            <>
                                <button type="button" className="nv-aibig" disabled={!!blocked} onClick={send}>Chiedi a {ai}</button>
                                {blocked && <p className="nv-aihint">{blocked}</p>}
                                <div className="nv-aimore">
                                    <div className="nv-aichips nv-aiwho">
                                        {ASSISTANTS.map(([name]) => <button key={name} type="button" className={ai === name ? 'on' : ''} aria-pressed={ai === name} onClick={() => useAi(name)}>{name}</button>)}
                                    </div>
                                </div>
                            </>
                        ) : (
                            <>
                                {fillsPlan && (
                                    <ol className="nv-aihow">
                                        <li>In {ai} {window.matchMedia('(pointer: coarse)').matches ? <>tieni premuto, scegli <b>Incolla</b> e invia</> : <>premi <b>{/Mac/.test(navigator.platform) ? '⌘ V' : 'Ctrl V'}</b> per incollare, poi <b>Invio</b></>}.</li>
                                        <li>Quando ha finito, premi <b>Copia</b> sul riquadro di codice della risposta.</li>
                                        <li>Torna qui e premi il tasto qui sotto.</li>
                                    </ol>
                                )}
                                {fillsPlan ? (
                                    <button type="button" className="nv-aibig" disabled={manual && !pasted.trim()} onClick={manual ? () => onRead(pasted) : paste}>{manual ? 'Controlla' : 'Incolla la risposta'}</button>
                                ) : <p className="nv-aihint">La risposta è in {ai}.</p>}
                                
                                <p className="nv-aialt"><button type="button" onClick={restart}>Ricomincia</button></p>
                            </>
                        )}
                        {result && !result.ok && <p className="nv-ainote" role="alert">{result.fatal}</p>}
                    </div>
                )}
            </div>
        </div>,
        document.querySelector('.pn-main') || document.body,
    );
};

// gruppo di scelte affiancate
export const AiSeg = ({ label, items, value, onPick }) => (
    <div className="seg-nv">
        {label && <span>{label}</span>}
        {items.map(([id, text]) => <button key={id} type="button" className={value === id ? 'on' : ''} onClick={() => onPick(id)}>{text}</button>)}
    </div>
);
