import React, { useEffect, useRef, useState } from 'react';
import { startScan } from '../scan.js';
import { liquido } from './mondo/forme.js';
import { useMondo } from './mondo/Mondo.jsx';
import { AuthShell, Icon, Note } from './bits.jsx';

// Collegamento al professionista: inquadra il QR mostrato in studio e fagli leggere il codice che compare.
export const Pair = ({ rt, onDone, onCancel }) => {
    const [mode, setMode] = useState('choose'); // choose | scan | pairing
    const [text, setText] = useState(''), [err, setErr] = useState(null), [paste, setPaste] = useState(false);
    const [ctl, setCtl] = useState(null), [view, setView] = useState({});
    const video = useRef(null), mondo = useMondo();
    useEffect(() => { liquido.livello = view.state === 'done' ? 1 : mode === 'pairing' ? .7 : .25; if (view.state === 'done') mondo.scoppio(1.3); }, [mode, view.state, mondo]);

    const begin = async (qr) => {
        setErr(null);
        try { const c = await rt.beginPairing(qr.trim()); setCtl(c); setMode('pairing'); setView({ state: c.state }); }
        catch (e) { setMode('choose'); setErr('Codice non valido o scaduto. Controlla che data e ora del telefono siano automatiche e chiedi un codice nuovo.'); }
    };
    const scan = () => { setErr(null); setMode('scan'); };
    // La fotocamera parte quando il riquadro video è sullo schermo, e si spegne uscendo (anche se il permesso arriva dopo).
    useEffect(() => {
        if (mode !== 'scan') return undefined;
        let stop = null, gone = false;
        startScan(video.current, (t) => { if (!gone) begin(t); })
            .then((s) => { if (gone) s(); else stop = s; })
            .catch(() => { if (!gone) { setMode('choose'); setPaste(true); setErr('Non riesco ad aprire la fotocamera. Puoi incollare il codice qui sotto.'); } });
        return () => { gone = true; if (stop) stop(); };
    }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
        if (!ctl || ['done', 'failed'].includes(view.state)) return undefined;
        const t = setInterval(async () => { try { await ctl.poll(); setView({ state: ctl.state, sas: ctl.sas, error: ctl.error }); } catch { /* si riprova */ } }, 2000);
        return () => clearInterval(t);
    }, [ctl, view.state]);
    useEffect(() => { if (view.state === 'done') onDone(); }, [view.state]);
    const answer = async (ok) => { await ctl.confirmSas(ok); setView({ state: ctl.state, sas: ctl.sas, error: ctl.error }); };

    return (
        <AuthShell step={3} title="Collega il professionista">
            {mode === 'choose' && (
                <>
                    <button type="button" className="pt-cta pt-cta-qr" onClick={scan}><Icon name="qr" size={20} />Inquadra il QR</button>
                    {!paste && <button type="button" className="pt-link" onClick={() => setPaste(true)}>Incolla il codice</button>}
                    {paste && <>
                        <textarea id="qrtext" className="pt-input" aria-label="Codice" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" spellCheck="false" />
                        <button type="button" className="pt-btn ghost wide" disabled={!text.trim()} onClick={() => begin(text)}>Collega</button>
                    </>}
                    {err && <Note tone="bad">{err}</Note>}
                    {onCancel && <button type="button" className="pt-link" onClick={onCancel}>Torna alla Home</button>}
                </>
            )}
            {mode === 'scan' && (
                <>
                    <video ref={video} className="pt-video" muted playsInline />
                    <div className="pt-btns"><button type="button" className="pt-btn ghost" onClick={() => setMode('choose')}>Annulla</button></div>
                </>
            )}
            {mode === 'pairing' && (
                <>
                    {view.state === 'waiting-record' && <Note>Mi collego al professionista…</Note>}
                    {/* il codice resta sullo schermo finché il professionista non l'ha scritto: anche dopo «Conferma» */}
                    {(view.state === 'confirm-sas' || view.state === 'waiting-peer') && (
                        <>
                            <p className="pt-auth-s">Mostra questo codice al professionista: lo <b>scrive sul suo computer</b>.</p>
                            <p className="pt-sas">{view.sas}</p>
                            {view.state === 'confirm-sas'
                                ? <div className="pt-btns"><button type="button" className="pt-btn" onClick={() => answer(true)}>Conferma</button>
                                    <button type="button" className="pt-btn ghost" onClick={() => answer(false)}>Annulla</button></div>
                                : <Note>Aspetto il professionista… Non dettare il codice a chi non è davanti a te.</Note>}
                        </>
                    )}
                    {view.state === 'failed' && (
                        <>
                            <Note tone="bad">{view.error === 'codice non coincide' ? 'Collegamento annullato.' : view.error === 'scaduto' ? 'Il tempo è finito. Chiedi al professionista un codice QR nuovo.' : `Collegamento non riuscito (${view.error || 'errore'}).`}</Note>
                            <div className="pt-btns"><button type="button" className="pt-btn" onClick={() => { setCtl(null); setView({}); setMode('choose'); }}>Riprova</button></div>
                        </>
                    )}
                </>
            )}
        </AuthShell>
    );
};
