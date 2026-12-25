import React, { useEffect, useState } from 'react';
import { liquido, arrivata } from './mondo/forme.js';
import { AuthShell, Icon } from './bits.jsx';
import { primoNome } from './nome.js';

// La «frase segreta» (nel codice la passphrase) non si crea più (D-26). Questa schermata resta per chi ha l'accesso di prima:
// la scrive un'ultima volta. `onSubmit(passphrase, congedo)` può lanciare: l'errore si mostra al posto della riga d'aiuto.
// `congedo()`: la Home fa arrivare la sfera a sciame, quindi qui prima si dissolve (se no sparirebbe di colpo).
const GUASTO = 'Non riesco ad aprire l’app. Chiudila e riaprila.';
export const Passphrase = ({ onSubmit, onForgot }) => {
    const [p, setP] = useState(''), [err, setErr] = useState(null), [volte, setVolte] = useState(0), [busy, setBusy] = useState(false), [via, setVia] = useState(false), [show, setShow] = useState(false);
    useEffect(() => { liquido.livello = .08 + .9 * Math.min(1, p.length / 16); }, [p]);
    const congedo = async () => { if (arrivata) return; setVia(true); await new Promise((r) => setTimeout(r, 200)); };
    const submit = async (e) => {
        e.preventDefault(); setErr(null);
        if (!p || busy) return;
        setBusy(true);
        try { await onSubmit(p, congedo); } catch (x) { setBusy(false); setVia(false); setVolte((n) => n + 1); setErr(x.message === 'WRONG_SECRET' ? 'Non è quella. Contano anche maiuscole e spazi.' : GUASTO); }
    };
    const nome = primoNome();
    return (
        <AuthShell title={nome ? 'Ciao, ' + nome : 'Ciao'} cls={via ? 'is-via' : ''}>
            <form onSubmit={submit} className="in-f">
                <p id="in-aiuto" key={(err || '') + volte} className={'in-aiuto' + (err ? ' is-male' : '')} role={err ? 'alert' : undefined}>{err || 'Scrivi la tua frase segreta: è l’ultima volta che te la chiedo.'}</p>
                <div className={'pt-pw' + (err ? ' is-bad' : '')}>
                    <input id="p1" className="pt-input" type={show ? 'text' : 'password'} placeholder="La tua frase segreta" aria-label="La tua frase segreta" aria-describedby="in-aiuto" enterKeyHint="go"
                        autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={p} onChange={(e) => { setP(e.target.value); setErr(null); }} />
                    <button type="button" className="pt-pw-e" aria-label={show ? 'Nascondi' : 'Mostra'} onPointerDown={(e) => e.preventDefault()} onClick={() => setShow(!show)}><Icon name={show ? 'eyeoff' : 'eye'} size={22} /></button>
                </div>
                <button type="submit" className="pt-cta" disabled={busy || !p}>{busy ? 'Un attimo…' : 'Entra'}</button>
                <button type="button" className="in-altro" onClick={onForgot}>Non la ricordo</button>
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
