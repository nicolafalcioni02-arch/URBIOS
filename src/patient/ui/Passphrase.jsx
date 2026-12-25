import React, { useEffect, useRef, useState } from 'react';
import { liquido, arrivata } from './mondo/forme.js';
import { AuthShell, Icon } from './bits.jsx';
import { primoNome } from './nome.js';

// La «frase segreta»: per chi usa l'app si chiama così, nel codice e nell'informativa è la passphrase.
const MIN = 12;   // lo stesso limite di runtime.js
const GUASTO = 'Non riesco ad aprire l’app. Chiudila e riaprila.';

// mode 'setup' (crea: prima si scrive, poi si riscrive, un campo per volta) | 'unlock' (sblocca).
// onSubmit(passphrase, congedo) può lanciare: l'errore si mostra qui, al posto della riga d'aiuto, così il tasto non si sposta.
// `congedo()`: alla prima apertura la Home fa arrivare la sfera a sciame, quindi qui prima si dissolve (se no sparirebbe di colpo).
export const Passphrase = ({ mode, onSubmit, onForgot }) => {
    const setup = mode === 'setup';
    const [p1, setP1] = useState(''), [p2, setP2] = useState(''), [ancora, setAncora] = useState(false);
    const [err, setErr] = useState(null), [volte, setVolte] = useState(0), [busy, setBusy] = useState(false), [via, setVia] = useState(false), [show, setShow] = useState(setup);   // creandola si vede cosa si scrive
    const campo = useRef(null);
    const valore = ancora ? p2 : p1, corta = setup && !ancora && p1.length < MIN;
    useEffect(() => { liquido.livello = .08 + .9 * Math.min(1, ancora ? p2.length / p1.length : p1.length / (setup ? MIN : 16)); }, [p1, p2, ancora, setup]);
    const sbaglio = (t) => { setErr(t); setVolte((n) => n + 1); };
    const congedo = async () => { if (arrivata) return; setVia(true); await new Promise((r) => setTimeout(r, 200)); };
    const submit = async (e) => {
        e.preventDefault(); setErr(null);
        if (!valore || busy || corta) return;
        // il campo resta lo stesso: la tastiera non si chiude tra un passo e l'altro
        if (setup && !ancora) { setAncora(true); return; }
        if (setup && p1 !== p2) { sbaglio('Non è uguale alla prima. Correggila, o cambia frase.'); return; }
        setBusy(true);
        try { await onSubmit(p1, congedo); } catch (x) { setBusy(false); setVia(false); sbaglio(x.message === 'WRONG_SECRET' ? 'Non è quella. Contano anche maiuscole e spazi.' : GUASTO); }
    };
    const cambia = () => { setErr(null); setP2(''); setAncora(false); campo.current?.focus({ preventScroll: true }); };
    const nome = primoNome(), titolo = !setup ? (nome ? 'Ciao, ' + nome : 'Ciao') : ancora ? 'Scrivila ancora' : 'Scegli la tua frase segreta';
    const aiuto = !setup ? '' : ancora ? 'Segnala anche su un foglio: se la perdi, nessuno può ridartela.' : 'È la tua passphrase: almeno 12 lettere. Per esempio, tre parole che sai solo tu.';
    const etichetta = !setup ? 'La tua frase segreta' : ancora ? 'Ripeti la frase segreta' : 'Frase segreta';
    return (
        <AuthShell step={setup ? 2 : 0} title={titolo} cls={via ? 'is-via' : ''}>
            <form onSubmit={submit} className="in-f">
                <p id="in-aiuto" key={(err || aiuto) + volte} className={'in-aiuto' + (err ? ' is-male' : '')} role={err ? 'alert' : undefined}>{err || aiuto}</p>
                <div className={'pt-pw' + (err ? ' is-bad' : '')}>
                    <input id="p1" ref={campo} className="pt-input" type={show ? 'text' : 'password'} placeholder={etichetta} aria-label={etichetta} aria-describedby="in-aiuto" enterKeyHint={setup && !ancora ? 'next' : 'go'}
                        autoComplete={setup ? 'new-password' : 'current-password'} autoCapitalize="none" autoCorrect="off" spellCheck={false}
                        value={valore} onChange={(e) => { (ancora ? setP2 : setP1)(e.target.value); setErr(null); }} />
                    <button type="button" className="pt-pw-e" aria-label={show ? 'Nascondi' : 'Mostra'} onPointerDown={(e) => e.preventDefault()} onClick={() => setShow(!show)}><Icon name={show ? 'eyeoff' : 'eye'} size={22} /></button>
                </div>
                {setup && <div className={'pt-pwm' + (ancora ? ' is-via' : '')} role="img" aria-label={`${Math.min(p1.length, MIN)} di ${MIN} lettere`}>{Array.from({ length: MIN }, (_, i) => <i key={i} className={i < p1.length ? 'on' : ''} />)}</div>}
                <button type="submit" className="pt-cta" disabled={busy || !valore || corta}>{busy ? 'Un attimo…' : setup && !ancora ? 'Avanti' : 'Entra'}</button>
                {setup ? <button type="button" className={'in-altro' + (ancora ? '' : ' is-via')} disabled={!ancora || busy} onClick={cambia}>Cambia frase</button>
                    : <button type="button" className="in-altro" onClick={onForgot}>Non la ricordo</button>}
            </form>
        </AuthShell>
    );
};

// «Non la ricordo»: una schermata al posto dell'accesso. Cancellare è una seconda schermata, con scritto cosa si perde.
export const Dimenticata = ({ onRiprova, onCancella }) => {
    const [sicuro, setSicuro] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState('');
    useEffect(() => { liquido.livello = .08; }, []);
    const cancella = async () => { setBusy(true); try { await onCancella(); } catch { setBusy(false); setErr('Non ci riesco. Chiudi l’app, riaprila e riprova.'); } };
    if (sicuro) return (
        <AuthShell title="Cancello tutto da questo telefono?">
            <div className="in-f">
                <p className="in-aiuto is-lungo">Perdi il <b>piano</b> e tutto il <b>diario</b>: allenamenti, pasti, peso e appunti. Non si può tornare indietro.</p>
                {err && <p className="in-aiuto is-male" role="alert">{err}</p>}
                <button type="button" className="pt-cta" disabled={busy} onClick={() => setSicuro(false)}>No, torno indietro</button>
                <button type="button" className="in-altro" disabled={busy} onClick={cancella}>{busy ? 'Un attimo…' : 'Sì, cancella tutto'}</button>
            </div>
        </AuthShell>
    );
    return (
        <AuthShell title="Capita">
            <div className="in-f">
                <p className="in-aiuto is-lungo">La frase segreta la sai solo tu: non posso ridartela.</p>
                <p className="in-aiuto is-lungo">Puoi ricominciare da capo. Il piano lo riprendi dal foglio o dal messaggio. Il diario può rimandartelo il professionista, se glielo avevi mandato, ma si riapre solo con la frase di allora.</p>
                <button type="button" className="pt-cta" onClick={onRiprova}>Riprovo</button>
                <button type="button" className="in-altro" onClick={() => setSicuro(true)}>Ricomincio da capo</button>
            </div>
        </AuthShell>
    );
};
