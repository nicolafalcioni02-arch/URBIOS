import React, { useEffect, useRef, useState } from 'react';
import { startScan } from '../scan.js';
import { apri, ePezzo, creaRaccolta, daTesto } from '../../connect/offline/formato.js';
import { liquido } from './mondo/forme.js';
import { useMondo } from './mondo/Mondo.jsx';
import { AuthShell, Icon, Note } from './bits.jsx';

// Come arriva il piano: inquadrando i QR stampati (prima scelta) o incollando il messaggio. Se il QR è quello di
// collegamento mostrato in studio (servizio di scambio del professionista), si passa al codice di conferma.
const NON_VALIDO = 'Non è un piano di URBIOS, oppure manca un pezzo: copia tutto il messaggio.';
const nomi = (kinds) => (kinds.length > 1 ? 'la dieta e l’allenamento' : kinds[0] === 'diet' ? 'la dieta' : 'l’allenamento');

export const Pair = ({ rt, onDone, onCancel }) => {
    const [mode, setMode] = useState('choose'); // choose | scan | paste | pairing | done
    const [text, setText] = useState(''), [err, setErr] = useState(null);
    const [presi, setPresi] = useState(null), [esito, setEsito] = useState(null);
    const [ctl, setCtl] = useState(null), [view, setView] = useState({});
    const video = useRef(null), raccolta = useRef(null), mondo = useMondo();
    const fatto = mode === 'done' || view.state === 'done';
    useEffect(() => { liquido.livello = fatto ? 1 : presi ? .2 + .6 * (presi.presi / presi.quanti) : mode === 'choose' ? .25 : .5; if (fatto) mondo.scoppio(1.3); }, [mode, presi, fatto, mondo]);

    const importa = async (bytes) => {
        setErr(null);
        try {
            const r = await rt.importa(bytes);
            if (!r.nuovi) { setMode('choose'); setErr(r.vecchi ? 'Hai già un piano più nuovo di questo.' : 'Questo piano ce l’hai già.'); return; }
            setEsito(r); setMode('done');
        } catch { setMode('choose'); setErr(NON_VALIDO); }
    };
    const collega = async (qr) => {
        setErr(null);
        try { const c = await rt.beginPairing(qr.trim()); setCtl(c); setMode('pairing'); setView({ state: c.state }); }
        catch { setMode('choose'); setErr('Codice non riconosciuto. Inquadra i quadrati del foglio del piano, da vicino.'); }
    };
    // → true se la fotocamera ha finito
    const letto = (testo, bytes) => {
        if (ePezzo(bytes)) {
            const r = (raccolta.current ||= creaRaccolta()).aggiungi(bytes);
            setPresi({ quanti: r.quanti, presi: r.presi });
            if (navigator.vibrate) navigator.vibrate(40);
            if (r.presi < r.quanti) return false;
            if (r.bytes) importa(r.bytes); else { setMode('choose'); setErr(NON_VALIDO); }
            return true;
        }
        if (/^https?:/i.test(testo)) return false;   // il quadratino «scarica l'app» sullo stesso foglio
        collega(testo);
        return true;
    };
    const inquadra = () => { setErr(null); setPresi(null); raccolta.current = null; setMode('scan'); };
    const incolla = (testo) => { const b = daTesto(testo); if (b) importa(b); else if (/^\s*\{/.test(testo)) collega(testo); else setErr(NON_VALIDO); };
    const daAppunti = async () => {
        setErr(null); setMode('paste');
        try { const t = await navigator.clipboard.readText(); if (daTesto(t)) incolla(t); } catch { /* si incolla a mano nel riquadro */ }
    };
    // La fotocamera parte quando il riquadro video è sullo schermo, e si spegne uscendo (anche se il permesso arriva dopo).
    useEffect(() => {
        if (mode !== 'scan') return undefined;
        let stop = null, gone = false;
        startScan(video.current, (t, b) => !gone && letto(t, b))
            .then((s) => { if (gone) s(); else stop = s; })
            .catch(() => { if (!gone) { setMode('paste'); setErr('Non riesco ad aprire la fotocamera. Puoi incollare il messaggio qui sotto.'); } });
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
        <AuthShell step={3} title={mode === 'pairing' ? 'Collega il professionista' : mode === 'done' ? 'Fatto!' : 'Il tuo piano'}>
            {mode === 'choose' && (
                <>
                    <button type="button" className="pt-cta pt-cta-qr" onClick={inquadra}><Icon name="qr" size={20} />Inquadra il piano</button>
                    <button type="button" className="pt-btn ghost wide" onClick={daAppunti}>Incolla il messaggio</button>
                    {err && <Note tone="bad">{err}</Note>}
                    {onCancel && <button type="button" className="pt-link" onClick={onCancel}>Torna alla Home</button>}
                </>
            )}
            {mode === 'scan' && (
                <>
                    <p className="pt-auth-s" role="status">{!presi ? 'Inquadra da vicino un quadrato sul foglio del piano.'
                        : <>Presi <b>{presi.presi} di {presi.quanti}</b>: ora inquadra un altro.</>}</p>
                    <video ref={video} className="pt-video" muted playsInline />
                    <div className="pt-btns"><button type="button" className="pt-btn ghost" onClick={() => setMode('choose')}>Annulla</button></div>
                </>
            )}
            {mode === 'paste' && (
                <>
                    <p className="pt-auth-s">Nella chat tieni premuto il messaggio, tocca <b>Copia</b>, poi incolla qui.</p>
                    <textarea className="pt-input" aria-label="Messaggio con il piano" placeholder="Tieni premuto qui e scegli Incolla" value={text} autoComplete="off" spellCheck="false"
                        onChange={(e) => { setText(e.target.value); setErr(null); if (daTesto(e.target.value)) incolla(e.target.value); }} />
                    {err && <Note tone="bad">{err}</Note>}
                    <button type="button" className="pt-cta" disabled={!text.trim()} onClick={() => incolla(text)}>Aggiungi il piano</button>
                    <button type="button" className="pt-link" onClick={() => { setErr(null); setText(''); setMode('choose'); }}>Indietro</button>
                </>
            )}
            {mode === 'done' && esito && (
                <>
                    <p className="pt-auth-s">Ho aggiunto <b>{nomi(esito.kinds)}</b>.</p>
                    <button type="button" className="pt-cta" onClick={onDone}>Guarda</button>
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
                            <Note tone="bad">{view.error === 'codice non coincide' ? 'Collegamento annullato.' : view.error === 'scaduto' ? 'Il tempo è finito. Chiedi al professionista un codice QR nuovo.' : `Collegamento non riuscito: ${view.error}`}</Note>
                            <div className="pt-btns"><button type="button" className="pt-btn" onClick={() => { setCtl(null); setView({}); setMode('choose'); }}>Riprova</button></div>
                        </>
                    )}
                </>
            )}
        </AuthShell>
    );
};
