import React, { useEffect, useRef, useState } from 'react';
import { liquido } from './mondo/forme.js';
import { AuthShell, Icon } from './bits.jsx';
import { Informativa } from './informativa.jsx';

// Informativa (il testo sta in `informativa.jsx`) e consensi distinti (SEC-95/96).
// Due schermate: tre frasi per capire subito, poi le condizioni intere in un riquadro che scorre. Le caselle, sotto, si
// accendono solo arrivando in fondo al testo; senza tutte e due non si va avanti.
export const Consent = ({ onContinue }) => {
    const [apre, setApre] = useState(false), [read, setRead] = useState(false), [prog, setProg] = useState(0), box = useRef(null);
    const guarda = (el) => { const m = el.scrollHeight - el.clientHeight; setProg(m > 0 ? Math.min(1, el.scrollTop / m) : 1); if (el.scrollTop + el.clientHeight >= el.scrollHeight - 8) setRead(true); };
    const more = () => { const el = box.current; if (el) el.scrollBy({ top: el.clientHeight * 0.9, behavior: 'smooth' }); };
    const [c, setC] = useState({ terms: false, sync: false }), [busy, setBusy] = useState(false);
    const set = (k) => (e) => setC({ ...c, [k]: e.target.checked });
    useEffect(() => { liquido.livello = .12 + (read ? .2 : prog * .2) + (c.terms ? .3 : 0) + (c.sync ? .3 : 0); }, [read, prog, c]);
    useEffect(() => { if (apre && box.current) { guarda(box.current); box.current.focus({ preventScroll: true }); } }, [apre]);
    return (
        <AuthShell title={apre ? 'Le condizioni' : 'Prima di iniziare'} cls={apre ? 'is-testo' : 'is-tre'} arte={apre ? false : undefined}>
            {!apre ? (
                <div className="in-f">
                    <ul className="in-tre">
                        <li>I tuoi dati restano su questo telefono.</li>
                        <li>Escono solo quando li mandi tu.</li>
                        <li>Il piano lo decide il tuo professionista: io ti accompagno.</li>
                    </ul>
                    <button type="button" className="pt-cta" onClick={() => setApre(true)}>Leggi le condizioni</button>
                    <p className="in-nota">Per usare l’app vanno lette e accettate.</p>
                </div>
            ) : (
                <>
                    <div className="in-box">
                        <i className="pt-waiver-p" style={{ '--p': read ? 1 : prog }} aria-hidden="true" />
                        <div className="pt-waiver-t" tabIndex={0} role="region" aria-label="Condizioni di utilizzo" onScroll={(e) => guarda(e.currentTarget)} ref={box}><Informativa /></div>
                        {!read && <button type="button" className="in-giu" aria-label="Vai avanti a leggere" onClick={more}><Icon name="down" size={20} /></button>}
                    </div>
                    <div className="in-f">
                        <label className="pt-check"><input type="checkbox" disabled={!read} checked={c.terms} onChange={set('terms')} /><span>Ho letto e accetto le condizioni di utilizzo.</span></label>
                        <label className="pt-check"><input type="checkbox" disabled={!read} checked={c.sync} onChange={set('sync')} /><span>Accetto di ricevere i documenti del mio professionista. I miei dati escono solo quando li mando io.</span></label>
                        <button type="button" className="pt-cta" disabled={!(read && c.terms && c.sync) || busy} onClick={() => { setBusy(true); onContinue(c); }}>Entra</button>
                    </div>
                </>
            )}
        </AuthShell>
    );
};
