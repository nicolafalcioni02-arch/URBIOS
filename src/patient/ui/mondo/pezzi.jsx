import React, { useEffect, useRef, useState } from 'react';
import { Icon, Firma } from '../bits.jsx';
import { Lettere } from '../../../views/ProfileSetupPhone.jsx';
import { Palco, useMondo } from './Mondo.jsx';
import { stretta } from './figure/inApp.js';

// Pezzi comuni delle schermate a bollicine: titolo, tasto grande e tasti di lato.
export const Titolo = ({ t, sotto, piccolo }) => (
    <header className="mo-h">
        <h1 key={t} className={t.length > 14 ? 'is-long' : ''} aria-label={t}><Lettere testo={t} /></h1>
        {sotto ? <p key={sotto}>{sotto}</p> : <p aria-hidden="true">&nbsp;</p>}
        {piccolo ? <small>{piccolo}</small> : null}
    </header>
);

export const Lato = ({ icona, nome, segno, onClick, ...altro }) => (
    <button type="button" className="mo-lato" aria-label={segno ? `${nome} ${segno}` : nome} onClick={onClick} {...altro}>
        <span><Icon name={icona} size={22} />{segno ? <em>{segno}</em> : null}</span><b>{nome}</b>
    </button>
);

const C = 2 * Math.PI * 51;
// Il tasto grande. Con `onTenuto` si tiene premuto (la forma si stringe e poi esplode); con `onTocco` basta un tocco.
// Con `onDue` i giri sono due: lasciando dopo il primo parte `onTenuto`, tenendo fino al secondo parte `onDue`.
export const Tasto = ({ icona, nome, onTocco, onTenuto, onDue, onGiro, sotto }) => {
    const mondo = useMondo(), arco = useRef(null), btn = useRef(null), giro = useRef(0), [scossa, setScossa] = useState(0);
    const carica = (v) => { mondo.carica(v); stretta.v = v; if (arco.current) arco.current.style.strokeDashoffset = C * (1 - v); if (btn.current) btn.current.style.scale = String(1 + v * .2); };
    const arco2 = useRef(null), pieno = useRef(false);
    const secondo = (v) => { if (arco2.current) arco2.current.style.strokeDashoffset = C * (1 - v); };
    const smetti = () => { const era = giro.current; cancelAnimationFrame(giro.current); giro.current = 0; carica(0); secondo(0); if (pieno.current) { pieno.current = false; onGiro?.(false); } return era; };
    useEffect(() => () => { cancelAnimationFrame(giro.current); mondo.carica(0); stretta.v = 0; }, [mondo]);
    const compi = () => { navigator.vibrate?.(30); mondo.scoppio(1.2); onTenuto(); };
    const giu = (e) => {
        if (!onTenuto) return;
        e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId);
        const da = performance.now();
        const passo = () => {
            const t = performance.now() - da;
            if (t < 900) carica(t / 900);
            else if (!onDue) { giro.current = 0; carica(0); compi(); return; }
            else {
                if (!pieno.current) { pieno.current = true; carica(1); navigator.vibrate?.(15); onGiro?.(true); }
                const v = (t - 900) / 1100;
                if (v >= 1) { smetti(); navigator.vibrate?.(30); onDue(); return; }
                secondo(v);
            }
            giro.current = requestAnimationFrame(passo);
        };
        giro.current = requestAnimationFrame(passo);
    };
    const su = () => { if (!onTenuto) return; const primo = pieno.current; if (!smetti()) return; if (primo) compi(); else setScossa((x) => x + 1); };   // altrimenti lasciato troppo presto
    // detail 0 = tastiera o VoiceOver: chi non può tenere premuto conferma con un'attivazione
    const click = (e) => { if (!onTenuto) onTocco(); else if (e.detail === 0) compi(); };
    return (
        <div className="mo-tasto-w">
            <button ref={btn} type="button" className="mo-tasto" aria-label={nome} onPointerDown={giu} onPointerUp={su} onPointerCancel={smetti} onClick={click} onContextMenu={(e) => e.preventDefault()}>
                <svg className="mo-anello" viewBox="0 0 112 112" aria-hidden="true"><circle ref={arco} cx="56" cy="56" r="51" strokeDasharray={C} strokeDashoffset={C} />{onDue ? <circle ref={arco2} className="mo-due" cx="56" cy="56" r="51" strokeDasharray={C} strokeDashoffset={C} /> : null}</svg>
                <Icon name={icona} size={36} />
            </button>
            <span key={scossa} className={'mo-sotto' + (scossa ? ' su' : '')}>{sotto || (onTenuto ? 'Tieni premuto' : nome)}</span>
        </div>
    );
};

export const Comandi = ({ sinistra = [], destra = [], children }) => (
    <div className="mo-comandi">
        <div>{sinistra}</div>
        {children}
        <div>{destra}</div>
    </div>
);

// Figura dei muscoli: la scelta fatta a mano vince, altrimenti il sesso arrivato con la scheda più recente (sta nel documento cifrato, non si copia in chiaro)
let delPiano = false;
export const figuraDa = (rt) => { const s = rt.docs.list().filter((d) => d.kind === 'training').sort((a, b) => (b.at || 0) - (a.at || 0)).map((d) => rt.docs.get(d.docId)?.body?.sesso).find(Boolean); delPiano = s === 'F'; };
export const donna = () => { try { const x = localStorage.getItem('pt-sex'); return x ? x === 'f' : delPiano; } catch { return delPiano; } };

// Scelta a pastiglie (giorni, settimane, periodo): scorre di lato se non ci stanno.
export const Scelte = ({ voci, i, onScegli, etichetta }) => (
    <div className="sc-scelte" role="group" aria-label={etichetta}>
        {voci.map((v, k) => <button key={k} type="button" aria-pressed={k === i} className={(k === i ? 'on ' : '') + (v.stato || '')} onClick={() => onScegli(k)}>{v.t}</button>)}
    </div>
);

// La sferetta lucida delle righe: la stessa materia delle forme.
export const Perla = ({ ok, chiara, children }) => <i className={'sc-perla' + (ok ? ' is-ok' : chiara ? ' is-chiara' : '')} aria-hidden="true">{children}</i>;

// Schermata di dettaglio: sopra la forma di bollicine col titolo, sotto l'elenco senza riquadri, in basso i comandi.
// Scorrendo l'elenco la forma si fa piccola e gli lascia posto; tornando in cima si riapre.
export const Scena = ({ t, onBack, chiave, crea, vortice, etichetta, dida, scelte, piede, fogli, classe, children }) => {
    const [su, setSu] = useState(false), corpo = useRef(null), palco = useRef(null);
    useEffect(() => { setSu(false); if (corpo.current) corpo.current.scrollTop = 0; }, [chiave]);
    // si stringe solo se dopo resta ancora da scorrere (la forma liberata è alta quanto il palco meno 62), se no rimbalzerebbe
    const scorri = (e) => { const el = e.currentTarget; if (!palco.current) return; if (!su && el.scrollTop > 16 && el.scrollHeight - el.clientHeight > palco.current.offsetHeight - 62 + 8) setSu(true); else if (su && el.scrollTop <= 0) setSu(false); };
    return (
        <div className={'mo sc' + (su ? ' is-su' : '') + (piede ? ' has-piede' : '') + (classe ? ' ' + classe : '')}>
            {classe !== 'sc-profilo' && <Firma />}
            <header className="sc-h">
                {onBack && <button type="button" className="sc-indietro" aria-label="Indietro" onClick={onBack}><Icon name="back" /></button>}
                <h1 aria-label={t}><Lettere testo={t} /></h1>
            </header>
            {crea ? <div className="sc-palco" ref={palco}><Palco chiave={chiave} crea={crea} vortice={vortice} etichetta={etichetta} /></div> : null}
            {dida ? <p className="sc-dida" key={dida}>{dida}</p> : null}
            {scelte}
            <div className="sc-corpo" ref={corpo} onScroll={scorri}>{children}</div>
            {piede}
            {fogli}
        </div>
    );
};
