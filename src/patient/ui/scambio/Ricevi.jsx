import React, { useEffect, useRef, useState } from 'react';
import { startScan } from '../../scan.js';
import { ePezzo, creaRaccolta, daTesto } from '../../../connect/offline/formato.js';
import { Icon } from '../bits.jsx';
import { telBello, aChi } from '../studio.js';
import { useRetro } from '../../aspetto.js';
import { Palco, useMondo } from '../mondo/Mondo.jsx';
import { fumetti, spunta, inApp } from '../mondo/figure/index.js';

const FUMETTI = inApp(fumetti, { largo: 1.35, alto: 1.2 }), SPUNTA = inApp(spunta, { largo: 1.5, alto: 1.4 });

// «Ricevi», dentro Messaggi: il messaggio incollato, i QR del foglio, il diario da riavere. Tutto succede qui.
// Nessun collegamento: entra solo ciò che il paziente ha copiato o inquadrato.
const PEZZO = 'Manca un pezzo del messaggio. Tienilo premuto e scegli «Copia», senza selezionare a mano.';
const NIENTE = 'Qui non c’è il piano. Copia tutto il messaggio del professionista e torna qui.';
const ROVINATO = 'Questo foglio non si legge bene. Riprova con più luce, o chiedi il piano in un messaggio.';
const MIO = 'Questo è il messaggio che hai mandato tu. Copia quello del piano, che ti ha mandato il professionista.';
const perche = (testo) => (testo.includes('URBIOSR:') ? MIO : testo.includes('URBIOS1:') ? PEZZO : NIENTE);
const nomi = (kinds) => (kinds.length > 1 ? 'la dieta e l’allenamento' : kinds[0] === 'diet' ? 'la dieta' : 'l’allenamento');

// `foto`: si apre già con la fotocamera accesa. `onGuarda(kinds)`: cosa è appena arrivato ('diet', 'training'), o niente dopo il diario.
export const Ricevi = ({ rt, daRecuperare, foto, onGuarda }) => {
    const [fase, setFase] = useState(daRecuperare ? 'recupero' : foto ? 'foto' : 'pronto'); // pronto | foto | buio | incolla | cambio | fatto | recupero | butto | recuperato
    const [testo, setTesto] = useState(''), [err, setErr] = useState('');
    const [presi, setPresi] = useState(null), [esito, setEsito] = useState(null), [cambio, setCambio] = useState(null);
    const [p, setP] = useState(''), [vedi, setVedi] = useState(false), [attendo, setAttendo] = useState(false), [quante, setQuante] = useState(0);
    const video = useRef(null), raccolta = useRef(null), occupato = useRef(false);
    const mondo = useMondo(), retro = useRetro();
    const { studio, ripristinoInAttesa } = rt.scambio.stato();
    const torna = () => { setErr(''); setTesto(''); setCambio(null); setFase('pronto'); };

    const importa = async (bytes, destinatario, daFoglio) => {
        if (occupato.current) return;
        occupato.current = true;
        setErr('');
        try {
            const r = await rt.importa(bytes, destinatario ? { destinatario } : undefined);
            // il piano arriva da un altro professionista: nulla è stato aggiunto, prima si chiede
            if (r.cambio) { setCambio({ ...r.cambio, bytes }); setFase('cambio'); }
            // c'è un diario da riavere (anche se il piano era già qui)
            else if (r.ripristino) setFase('recupero');
            else if (!r.nuovi && destinatario !== 'nuovo') { setFase('pronto'); setErr(r.vecchi ? 'Hai già un piano più nuovo di questo.' : 'Questo piano ce l’hai già.'); }
            else { setEsito({ ...r, destinatario }); setFase('fatto'); mondo.scoppio(1.3); }
        } catch { setFase('pronto'); setErr(daFoglio ? ROVINATO : PEZZO); }
        occupato.current = false;
    };
    const prova = (t) => { const b = daTesto(t); if (b) importa(b); else setErr(perche(t)); };
    // il tasto: legge gli appunti e, se c'è il piano, fa tutto da sé. Se la lettura è negata resta il riquadro.
    const incolla = () => {
        setErr('');
        let letto;   // gli appunti si leggono solo dentro il tocco: l'iPhone chiede «Incolla» e poi arriva il testo
        try { letto = navigator.clipboard.readText(); } catch { letto = Promise.reject(); }
        letto.then((t) => { if (!t) setFase('incolla'); else if (daTesto(t)) prova(t); else setErr(perche(t)); }, () => setFase('incolla'));
    };
    const scrivi = (t) => { setTesto(t); setErr(''); if (daTesto(t)) prova(t); };
    // → true se la fotocamera ha finito
    const letto = (bytes) => {
        if (!ePezzo(bytes)) return false;   // altri quadratini (quello per scaricare l'app sta sullo stesso foglio): si continua
        const r = (raccolta.current ||= creaRaccolta()).aggiungi(bytes);
        // il numero sta nel quadratino stesso (e stampato sul foglio); se il foglio è un altro si riparte
        setPresi((x) => { const numeri = new Set(r.presi > 1 ? x?.numeri : []).add(bytes[6] + 1); return { ultimo: bytes[6] + 1, numeri, manca: Array.from({ length: r.quanti }, (_, i) => i + 1).find((n) => !numeri.has(n)) }; });
        if (navigator.vibrate) navigator.vibrate(40);
        if (r.presi < r.quanti) return false;
        if (r.bytes) importa(r.bytes, undefined, true); else { setFase('pronto'); setErr(ROVINATO); }
        return true;
    };
    const inquadra = () => { setErr(''); setPresi(null); raccolta.current = null; setFase('foto'); };
    // La fotocamera parte quando il riquadro video è sullo schermo, e si spegne uscendo (anche se il permesso arriva dopo).
    useEffect(() => {
        if (fase !== 'foto') return undefined;
        let stop = null, gone = false;
        startScan(video.current, (t, b) => !gone && letto(b))
            .then((s) => { if (gone) s(); else stop = s; })
            .catch(() => { if (!gone) setFase('buio'); });
        return () => { gone = true; if (stop) stop(); };
    }, [fase]); // eslint-disable-line react-hooks/exhaustive-deps

    const recupera = async (e) => {
        e.preventDefault();
        if (!p || attendo) return;
        setErr(''); setAttendo(true);
        try { setQuante(await rt.scambio.ripristina(p)); setP(''); setFase('recuperato'); mondo.scoppio(1.3); }
        catch (x) { setErr(x.message === 'PASSPHRASE' ? 'Non è quella. Prova con la frase che usavi quando hai mandato l’ultimo aggiornamento.' : 'Non riesco a recuperare il diario. Chiedi ' + aChi(studio) + ' di mandarti di nuovo il messaggio.'); }
        setAttendo(false);
    };

    const scena = (figura, etichetta = figura.etichetta) => (retro ? <div className="mo-palco" /> : <Palco {...figura} etichetta={etichetta} />);
    const nuovo = cambio?.nome || 'un altro professionista', prima = cambio?.prima?.nome || 'quello di prima';
    const alNuovo = cambio?.nome ? 'a ' + cambio.nome : 'al nuovo professionista';
    const tel = (t) => (t ? <small>{telBello(t)}</small> : null);
    const errore = err && <p className="ag-passo is-err" role="alert">{err}</p>;

    if (fase === 'foto') return (
        <>
            <div className="ms-foto"><video ref={video} className="pt-video" muted playsInline /></div>
            <div className="ag-sotto">
                <p className="ag-passo" role="status">{!presi?.manca ? 'Tieni fermo il telefono su un quadrato del foglio.' : <>Preso il numero {presi.ultimo}. Ora inquadra il <b>numero {presi.manca}</b>.</>}</p>
                <button type="button" className="ag-scrivi" onClick={torna}>Annulla</button>
            </div>
        </>
    );
    // la fotocamera non si apre (permesso negato, o occupata): chi ha il foglio non ha un messaggio da incollare
    if (fase === 'buio') return (
        <>
            {scena(FUMETTI)}
            <div className="ag-sotto">
                <p className="ag-passo" role="alert"><b>Non riesco ad aprire la fotocamera.</b> Permettila nelle impostazioni del telefono, oppure chiedi {aChi(studio)} di mandarti il piano in un messaggio.</p>
                <button type="button" className="ag-cta" onClick={inquadra}>Riprova</button>
                <div className="ag-altri"><button type="button" onClick={torna}>Indietro</button></div>
            </div>
        </>
    );
    if (fase === 'incolla') return (
        <>
            {scena(FUMETTI)}
            <div className="ag-sotto">
                {errore || <p className="ag-passo">Tieni premuto nel riquadro e scegli <b>Incolla</b>.</p>}
                <textarea className="pt-input ag-nota ms-codice" rows={3} aria-label="Messaggio con il piano" placeholder="Il messaggio del piano" value={testo} autoComplete="off" spellCheck="false" onChange={(e) => scrivi(e.target.value)} />
                <button type="button" className="ag-cta" disabled={!testo.trim()} onClick={() => prova(testo)}>Aggiungi il piano</button>
                <div className="ag-altri"><button type="button" onClick={torna}>Indietro</button></div>
            </div>
        </>
    );
    if (fase === 'cambio' && cambio) return (
        <div className="ms-scorre">
            {cambio.tipo === 'persona' ? (
                <>
                    <p className="ag-passo">Il professionista è lo stesso, ma questo piano sembra <b>preparato per un’altra persona</b>.</p>
                    <button type="button" className="cb" onClick={() => importa(cambio.bytes, 'lascia')}><b>Aggiungi solo il piano</b><span>I tuoi aggiornamenti restano a tuo nome</span></button>
                    <button type="button" className="cb" onClick={() => importa(cambio.bytes, 'nuovo')}><b>È il mio nuovo piano</b><span>Da ora scrivi con questo</span></button>
                </>
            ) : (
                <>
                    <p className="ag-passo">Questo piano arriva da <b>{nuovo}</b>. Finora i tuoi aggiornamenti andavano a <b>{prima}</b>. A chi li mandi da ora?</p>
                    <button type="button" className="cb" onClick={() => importa(cambio.bytes, 'nuovo')}><b>{alNuovo.charAt(0).toUpperCase() + alNuovo.slice(1)}</b>{tel(cambio.tel)}<span>Aggiungo il piano e gli aggiornamenti vanno qui</span></button>
                    <button type="button" className="cb" onClick={() => importa(cambio.bytes, 'lascia')}><b>Resto con {prima}</b>{tel(cambio.prima?.tel)}<span>Aggiungo solo il piano</span></button>
                    <p className="cb-nota">Scegli il nuovo solo se è davvero il tuo professionista.</p>
                </>
            )}
            <div className="ag-altri"><button type="button" onClick={torna}>Annulla, non aggiungere nulla</button></div>
        </div>
    );
    if (fase === 'fatto' && esito) return (
        <>
            {scena(SPUNTA)}
            <div className="ag-sotto" role="status">
                <p className="ag-passo is-fine">{esito.nuovi ? <>Fatto! Ho aggiunto <b>{nomi(esito.kinds)}</b>.</> : 'Fatto!'}{esito.destinatario === 'nuovo' && cambio?.tipo !== 'persona' ? <> Da ora i tuoi aggiornamenti vanno <b>{alNuovo}</b>.</> : null}</p>
                <button type="button" className="ag-cta" onClick={() => onGuarda(esito.kinds)}>Guarda</button>
                <div className="ag-altri"><button type="button" onClick={torna}>Ricevi altro</button></div>
            </div>
        </>
    );
    if (fase === 'recuperato') return (
        <>
            {scena(SPUNTA)}
            <div className="ag-sotto" role="status">
                <p className="ag-passo is-fine">Rieccoti! {quante === 0 ? 'Era già tutto qui.' : quante === 1 ? 'Ho rimesso al suo posto 1 cosa del tuo diario.' : <>Ho rimesso al loro posto <b>{quante} cose</b> del tuo diario.</>}</p>
                <button type="button" className="ag-cta" onClick={() => onGuarda()}>Guarda</button>
            </div>
        </>
    );
    if (fase === 'butto') return (
        <>
            {scena(FUMETTI)}
            <div className="ag-sotto">
                <p className="ag-passo">Il diario arrivato con il messaggio viene tolto. Per riaverlo dovrai richiederlo {aChi(studio)}.</p>
                <button type="button" className="ag-cta" onClick={() => setFase('recupero')}>No, torno indietro</button>
                <div className="ag-altri"><button type="button" onClick={async () => { await rt.scambio.scartaRipristino(); torna(); }}>Sì, non mi serve</button></div>
            </div>
        </>
    );
    if (fase === 'recupero') return (
        <>
            {scena(FUMETTI)}
            <form className="ag-sotto" onSubmit={recupera}>
                <p className="ag-passo">C’è il diario che avevi mandato. Scrivi la frase segreta che usavi allora.</p>
                <div className={'pt-pw ms-pw' + (err ? ' is-bad' : '')}>
                    <input className="pt-input" type={vedi ? 'text' : 'password'} aria-label="La frase segreta che usavi" placeholder="Quella che usavi" autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={p} onChange={(e) => { setP(e.target.value); setErr(''); }} />
                    <button type="button" className="pt-pw-e" aria-label={vedi ? 'Nascondi' : 'Mostra'} onClick={() => setVedi(!vedi)}><Icon name={vedi ? 'eyeoff' : 'eye'} size={22} /></button>
                </div>
                {errore}
                <button type="submit" className="ag-cta" disabled={attendo || !p}>{attendo ? 'Recupero…' : 'Recupera'}</button>
                <div className="ag-altri"><button type="button" onClick={torna}>Più tardi</button><button type="button" onClick={() => { setErr(''); setFase('butto'); }}>Non mi serve</button></div>
            </form>
        </>
    );
    return (
        <>
            {scena(FUMETTI, 'Due fumetti: un messaggio che arriva e uno che parte')}
            <div className="ag-sotto">
                {errore || <p className="ms-come"><b>Copia</b> il messaggio, poi tocca qui.</p>}
                <button type="button" className="ag-cta" onClick={incolla}><Icon name="paste" size={24} />Incolla</button>
                <div className="ag-altri"><button type="button" onClick={inquadra}>Inquadra un QR</button>{ripristinoInAttesa && <button type="button" onClick={() => setFase('recupero')}>Recupera il mio diario</button>}</div>
            </div>
        </>
    );
};
