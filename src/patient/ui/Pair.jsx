import React, { useEffect, useRef, useState } from 'react';
import { startScan } from '../scan.js';
import { ePezzo, creaRaccolta, daTesto } from '../../connect/offline/formato.js';
import { liquido } from './mondo/forme.js';
import { useMondo } from './mondo/Mondo.jsx';
import { AuthShell, Icon, Note } from './bits.jsx';
import { Recupero } from './Recupero.jsx';
import { telBello, aChi } from './studio.js';

// Come arriva il piano: inquadrando i QR stampati (prima scelta) o incollando il messaggio. Nessun collegamento.
// `subito` = si apre già sulla fotocamera. `testo` = ciò che «Messaggi» ha preso dagli appunti (vuoto se non si è potuto).
const NON_VALIDO = 'Non è un piano di URBIOS, oppure manca un pezzo: copia tutto il messaggio.';
const MIO = 'Questo è il messaggio che hai mandato tu. Copia quello del piano, che ti ha mandato il professionista.';
const perche = (testo) => (testo.includes('URBIOSR:') ? MIO : NON_VALIDO);
const nomi = (kinds) => (kinds.length > 1 ? 'la dieta e l’allenamento' : kinds[0] === 'diet' ? 'la dieta' : 'l’allenamento');

export const Pair = ({ rt, subito, testo, onDone, onCancel }) => {
    const [mode, setMode] = useState(testo !== undefined ? 'paste' : subito ? 'scan' : 'choose'); // choose | scan | paste | cambio | recupero | done
    const [text, setText] = useState(''), [err, setErr] = useState(null);
    const [presi, setPresi] = useState(null), [esito, setEsito] = useState(null), [cambio, setCambio] = useState(null);
    const video = useRef(null), raccolta = useRef(null), occupato = useRef(false), mondo = useMondo();
    const fatto = mode === 'done';
    useEffect(() => { liquido.livello = fatto ? 1 : presi ? .2 + .6 * (presi.presi / presi.quanti) : mode === 'choose' ? .25 : .5; if (fatto) mondo.scoppio(1.3); }, [mode, presi, fatto, mondo]);

    const importa = async (bytes, destinatario) => {
        if (occupato.current) return;
        occupato.current = true;
        setErr(null);
        try {
            const r = await rt.importa(bytes, destinatario ? { destinatario } : undefined);
            // il piano arriva da un altro professionista: nulla è stato aggiunto, prima si chiede
            if (r.cambio) { setCambio({ ...r.cambio, bytes }); setMode('cambio'); }
            // c'è un diario da riavere (anche se il piano era già qui)
            else if (r.ripristino) setMode('recupero');
            else if (!r.nuovi && destinatario !== 'nuovo') { setMode('choose'); setErr(r.vecchi ? 'Hai già un piano più nuovo di questo.' : 'Questo piano ce l’hai già.'); }
            else { setEsito({ ...r, destinatario }); setMode('done'); }
        } catch { setMode('choose'); setErr(NON_VALIDO); }
        occupato.current = false;
    };
    // → true se la fotocamera ha finito
    const letto = (bytes) => {
        if (!ePezzo(bytes)) return false;   // altri quadratini (quello per scaricare l'app sta sullo stesso foglio): si continua
        const r = (raccolta.current ||= creaRaccolta()).aggiungi(bytes);
        setPresi({ quanti: r.quanti, presi: r.presi });
        if (navigator.vibrate) navigator.vibrate(40);
        if (r.presi < r.quanti) return false;
        if (r.bytes) importa(r.bytes); else { setMode('choose'); setErr(NON_VALIDO); }
        return true;
    };
    const inquadra = () => { setErr(null); setPresi(null); raccolta.current = null; setMode('scan'); };
    const incolla = (t) => { const b = daTesto(t); if (b) importa(b); else setErr(perche(t)); };
    const daAppunti = async () => {
        setErr(null); setMode('paste');
        try { const t = await navigator.clipboard.readText(); if (daTesto(t)) incolla(t); } catch { /* si incolla a mano nel riquadro */ }
    };
    // il testo preso da «Messaggi»: se è il piano entra da solo, se no si dice perché (e non lo si mostra)
    useEffect(() => { if (testo) incolla(testo); }, []); // eslint-disable-line react-hooks/exhaustive-deps
    // La fotocamera parte quando il riquadro video è sullo schermo, e si spegne uscendo (anche se il permesso arriva dopo).
    useEffect(() => {
        if (mode !== 'scan') return undefined;
        let stop = null, gone = false;
        startScan(video.current, (t, b) => !gone && letto(b))
            .then((s) => { if (gone) s(); else stop = s; })
            .catch(() => { if (!gone) { setMode('paste'); setErr('Non riesco ad aprire la fotocamera. Puoi incollare il messaggio qui sotto.'); } });
        return () => { gone = true; if (stop) stop(); };
    }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

    if (mode === 'recupero') return <Recupero rt={rt} onDone={onDone} />;
    const nuovo = cambio?.nome || 'un altro professionista', prima = cambio?.prima?.nome || 'quello di prima';
    const alNuovo = cambio?.nome ? 'a ' + cambio.nome : 'al nuovo professionista';
    const tel = (t) => (t ? <small>{telBello(t)}</small> : null);
    return (
        <AuthShell step={0} title={mode === 'done' ? 'Fatto!' : mode !== 'cambio' ? 'Il tuo piano' : cambio?.tipo === 'persona' ? 'È il tuo piano?' : 'Professionista diverso'}>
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
                    <p className="pt-auth-s" role="status">{!presi ? 'Tieni fermo il telefono su un quadrato del foglio.'
                        : <>{presi.presi === 1 ? 'Preso' : 'Presi'} <b>{presi.presi} di {presi.quanti}</b>: ora il prossimo.</>}</p>
                    <video ref={video} className="pt-video" muted playsInline />
                    <button type="button" className="pt-btn ghost wide" onClick={daAppunti}>Incolla il messaggio</button>
                    <button type="button" className="pt-link" onClick={onCancel || (() => setMode('choose'))}>Annulla</button>
                </>
            )}
            {mode === 'paste' && (
                <>
                    <p className="pt-auth-s">Nella chat tieni premuto il messaggio, tocca <b>Copia</b>, poi incolla qui.</p>
                    <textarea className="pt-input" aria-label="Messaggio con il piano" placeholder="Tieni premuto qui e scegli Incolla" value={text} autoComplete="off" spellCheck="false"
                        onChange={(e) => { setText(e.target.value); setErr(null); if (daTesto(e.target.value)) incolla(e.target.value); }} />
                    {err && <Note tone="bad">{err}</Note>}
                    <button type="button" className="pt-cta" disabled={!text.trim()} onClick={() => incolla(text)}>Aggiungi il piano</button>
                    <button type="button" className="pt-link" onClick={testo !== undefined ? onCancel : () => { setErr(null); setText(''); setMode('choose'); }}>Indietro</button>
                </>
            )}
            {mode === 'cambio' && cambio?.tipo === 'persona' && (
                <>
                    <p className="pt-auth-s">Il professionista è lo stesso, ma questo piano sembra <b>preparato per un’altra persona</b>.</p>
                    <button type="button" className="cb" onClick={() => importa(cambio.bytes, 'lascia')}><b>Aggiungi solo il piano</b><span>I tuoi aggiornamenti restano a tuo nome</span></button>
                    <button type="button" className="cb" onClick={() => importa(cambio.bytes, 'nuovo')}><b>È il mio nuovo piano</b><span>Da ora scrivi con questo</span></button>
                    <button type="button" className="pt-link" onClick={() => { setCambio(null); setText(''); if (onCancel) onCancel(); else setMode('choose'); }}>Annulla, non aggiungere nulla</button>
                </>
            )}
            {mode === 'cambio' && cambio && cambio.tipo !== 'persona' && (
                <>
                    <p className="pt-auth-s">Questo piano arriva da <b>{nuovo}</b>. Finora i tuoi aggiornamenti andavano a <b>{prima}</b>. A chi li mandi da ora?</p>
                    <button type="button" className="cb" onClick={() => importa(cambio.bytes, 'nuovo')}><b>{alNuovo.charAt(0).toUpperCase() + alNuovo.slice(1)}</b>{tel(cambio.tel)}<span>Aggiungo il piano e da ora scrivi a lui</span></button>
                    <button type="button" className="cb" onClick={() => importa(cambio.bytes, 'lascia')}><b>Resto con {prima}</b>{tel(cambio.prima?.tel)}<span>Aggiungo solo il piano</span></button>
                    <p className="cb-nota">Scegli il nuovo solo se è davvero il tuo professionista.</p>
                    <button type="button" className="pt-link" onClick={() => { setCambio(null); setText(''); if (onCancel) onCancel(); else setMode('choose'); }}>Annulla, non aggiungere nulla</button>
                </>
            )}
            {mode === 'done' && esito && (
                <>
                    <p className="pt-auth-s">{esito.nuovi ? <>Ho aggiunto <b>{nomi(esito.kinds)}</b>.</> : null}{esito.destinatario === 'nuovo' && cambio?.tipo !== 'persona' ? <> Da ora i tuoi aggiornamenti vanno <b>{alNuovo}</b>.</> : null}</p>
                    <button type="button" className="pt-cta" onClick={onDone}>Guarda</button>
                </>
            )}
        </AuthShell>
    );
};
