// Nuovo: il riquadro "URBIOS AI" sopra la schermata di lavoro, uguale per Dieta e Allenamento.
// Una domanda, un campo, qualche scorciatoia e un tasto solo: "Copia per l'AI", che poi diventa "Incolla la risposta".
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export const AiBox = ({ area, question, placeholder, chips, kind, onKind, detail, onDetail, options, optionsKey, prompt, copy, fillsPlan, pasted, onPasted, result, onRead, review, onBack, applyLabel, canApply, onApply, onClose }) => {
    const [sent, setSent] = useState(false); // testo copiato: il tasto diventa "Incolla la risposta"
    const [manual, setManual] = useState(false); // appunti non leggibili: si incolla a mano
    const restart = () => { setSent(false); setManual(false); };
    useEffect(restart, [kind, detail, optionsKey]); // eslint-disable-line react-hooks/exhaustive-deps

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
        copy();
    };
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
                    <h2>URBIOS AI <span>{area}</span></h2>
                    <button type="button" className="nv-link" onClick={onClose}>Chiudi</button>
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
                ) : (
                    <div className="nv-aiask">
                        <h3>{question}</h3>
                        <textarea aria-label="La tua richiesta" rows={3} placeholder={placeholder} value={detail} onChange={(e) => onDetail(e.target.value)} />
                        <div className="nv-aichips">
                            {chips.map(([id, label]) => (
                                <button key={id} type="button" className={kind === id ? 'on' : ''} aria-pressed={kind === id} onClick={() => onKind(id)}>{label}</button>
                            ))}
                        </div>
                        {fillsPlan && <div className="nv-aichips is-small">{options}</div>}
                        {manual && <textarea autoFocus aria-label="Risposta dell'AI" rows={6} placeholder="Incolla qui la risposta" value={pasted} onChange={(e) => onPasted(e.target.value)} />}
                        {result && !result.ok && <p className="nv-ainote" role="alert">{result.fatal}</p>}
                        {!sent && <button type="button" className="nv-aibig" onClick={send}>Copia per l'AI</button>}
                        {sent && fillsPlan && <button type="button" className="nv-aibig is-second" disabled={manual && !pasted.trim()} onClick={manual ? () => onRead(pasted) : paste}>{manual ? 'Controlla la risposta' : 'Incolla la risposta'}</button>}
                        <p className="nv-aihelp">
                            {!sent ? 'Poi la incolli in ChatGPT, Claude o Gemini. Niente nomi o contatti del paziente.'
                                : fillsPlan ? 'Copiato. Incollalo nella tua AI, copia la sua risposta e torna qui.'
                                    : 'Copiato. Incollalo nella tua AI: la risposta si legge lì.'}
                            {sent && <button type="button" className="nv-link" onClick={send}>Copia di nuovo</button>}
                        </p>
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
