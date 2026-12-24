import React, { useEffect, useState } from 'react';
import { AuthShell, Icon, Note } from './bits.jsx';
import { liquido } from './mondo/forme.js';
import { useMondo } from './mondo/Mondo.jsx';
import { aChi } from './studio.js';

// Il professionista ha ridato il diario insieme al piano: si riapre con la passphrase usata allora.
export const Recupero = ({ rt, onDone }) => {
    const [p, setP] = useState(''), [vedi, setVedi] = useState(false), [err, setErr] = useState(''), [attendo, setAttendo] = useState(false);
    const [quante, setQuante] = useState(null), [butto, setButto] = useState(false), mondo = useMondo();
    const studio = rt.scambio.stato().studio;
    useEffect(() => { liquido.livello = quante !== null ? 1 : .3 + .5 * Math.min(1, p.length / 16); }, [p, quante]);
    const recupera = async (e) => {
        e.preventDefault();
        if (!p || attendo) return;
        setErr(''); setAttendo(true);
        try { setQuante(await rt.scambio.ripristina(p)); setP(''); mondo?.scoppio(1.3); }
        catch (x) { setErr(x.message === 'PASSPHRASE' ? 'Non è quella. Prova con la passphrase che usavi quando hai mandato l’ultimo aggiornamento.' : 'Non riesco a recuperare il diario. Chiedi ' + aChi(studio) + ' di mandarti di nuovo il messaggio.'); }
        setAttendo(false);
    };
    const butta = async () => { await rt.scambio.scartaRipristino(); onDone(); };
    if (quante !== null) return (
        <AuthShell title="Bentornato!">
            <p className="pt-auth-s">{quante === 0 ? 'Era già tutto qui.' : quante === 1 ? 'Ho rimesso al suo posto 1 cosa del tuo diario.' : <>Ho rimesso al loro posto <b>{quante} cose</b> del tuo diario.</>}</p>
            <button type="button" className="pt-cta" onClick={onDone}>Guarda</button>
        </AuthShell>
    );
    if (butto) return (
        <AuthShell title="Sicuro?" sub={'Il diario arrivato con il messaggio viene tolto. Per riaverlo dovrai richiederlo ' + aChi(studio) + '.'}>
            <button type="button" className="pt-cta" onClick={() => setButto(false)}>No, torno indietro</button>
            <button type="button" className="pt-link rp-via" onClick={butta}>Sì, non mi serve</button>
        </AuthShell>
    );
    return (
        <AuthShell title="Recupero i tuoi dati" sub="C’è il diario che avevi mandato. Scrivi la passphrase che usavi allora.">
            <form className="pt-auth-f" onSubmit={recupera}>
                <div className={'pt-pw' + (err ? ' is-bad' : '')}>
                    <input className="pt-input" type={vedi ? 'text' : 'password'} aria-label="La passphrase che usavi" placeholder="Quella che usavi" autoComplete="current-password" autoCapitalize="none" autoCorrect="off" value={p} onChange={(e) => { setP(e.target.value); setErr(''); }} />
                    <button type="button" className="pt-pw-e" aria-label={vedi ? 'Nascondi' : 'Mostra'} onClick={() => setVedi(!vedi)}><Icon name={vedi ? 'eyeoff' : 'eye'} size={22} /></button>
                </div>
                {err && <Note tone="bad">{err}</Note>}
                <button type="submit" className="pt-cta" disabled={attendo || !p}>{attendo ? 'Recupero…' : 'Recupera'}</button>
                <button type="button" className="pt-link" onClick={onDone}>Più tardi</button>
                <button type="button" className="pt-link rp-via" onClick={() => setButto(true)}>Non mi serve</button>
            </form>
        </AuthShell>
    );
};
