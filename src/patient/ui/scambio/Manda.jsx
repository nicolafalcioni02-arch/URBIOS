import React, { useEffect, useRef, useState } from 'react';
import { Icon, Note, Attrezzi } from '../bits.jsx';
import { Clamp } from '../Clamp.jsx';
import { nomeDi } from '../studio.js';
import { arr, toolsOf } from '../logic.js';
import { useRetro } from '../../aspetto.js';
import { Palco } from '../mondo/Mondo.jsx';
import { aereoPronto, spunta, decollo, inApp } from '../mondo/figure/index.js';

const AEREO = inApp(aereoPronto, { largo: 1.4, alto: 1.15 }), SPUNTA = inApp(spunta, { largo: 1.5, alto: 1.4 });

// «Manda», dentro Messaggi: il diario diventa un messaggio cifrato e si apre WhatsApp. Un tasto solo,
// con accanto l'icona per scrivere gli appunti, che partono insieme al diario.
// Su iPhone copiare e aprire WhatsApp valgono solo dentro il tocco: il messaggio si prepara PRIMA, e il tasto
// si accende solo quando corrisponde agli appunti di adesso.
const INVITO = 'Ecco il mio aggiornamento: tieni premuto qui e scegli Incolla.\n';
const APERTURA = 'Ecco il mio aggiornamento per URBIOS (non modificare il codice):\n';
const MAX_LINK = 40000;   // oltre, WhatsApp non accetta il testo nel collegamento: si incolla a mano
const componi = (codice, tel) => {
    const lungo = encodeURIComponent(APERTURA + codice).length > MAX_LINK;
    return { lungo, href: `https://wa.me/${tel || ''}?text=${encodeURIComponent(lungo ? INVITO : APERTURA + codice)}` };
};
const copiaTesto = (t) => { try { return navigator.clipboard.writeText(t); } catch (e) { return Promise.reject(e); } };

// Fa volare l'aereo e dice quando è andato. Il tempo passa solo mentre la schermata si vede:
// se intanto si è aperto WhatsApp, il volo si vede tornando.
const useVolo = (parte) => {
    const [andato, setAndato] = useState(false);
    useEffect(() => {
        if (!parte) return undefined;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setAndato(true); return undefined; }
        let raf, prima;
        const passo = (ora) => {
            decollo.u += Math.min(.05, (ora - (prima ?? ora)) / 1000); prima = ora;
            if (decollo.u < 1.3) raf = requestAnimationFrame(passo); else setAndato(true);
        };
        raf = requestAnimationFrame(passo);
        return () => { cancelAnimationFrame(raf); decollo.u = 0; };
    }, [parte]);
    return andato;
};

export const Manda = ({ rt, onChiudi, onRicevi, onAppunti }) => {
    const { studio } = rt.scambio.stato();
    const [pronto, setPronto] = useState(null), [errore, setErrore] = useState('');
    const [fatto, setFatto] = useState(null), [manuale, setManuale] = useState(null);
    const [daAccettare, setDaAccettare] = useState(() => !!rt.consensoDaRinnovare?.()), [letto, setLetto] = useState(false);
    // le parole con cui il professionista chiede notizie, come le ha scritte lui; all'invio restano il tempo di sfumare
    const [parole] = useState(() => rt.scambio.daAggiornare()?.testo?.trim() || '');
    const giro = useRef(0), subito = useRef(true), codice = useRef(null);
    const andato = useVolo(!!fatto), retro = useRetro();
    const appunti = arr(toolsOf(rt.log.get()).notes);
    // il messaggio va rifatto se cambia un appunto
    const versione = appunti.map((a) => a.at).join();
    const tastoAppunti = <button type="button" className={'ms-appunti' + (appunti.length ? ' has' : '')} aria-label={'Scrivi gli appunti' + (appunti.length ? `, ne hai ${appunti.length}` : '')} onClick={onAppunti}><Icon name="note" size={26} /></button>;
    useEffect(() => {
        if (!studio) return undefined;
        const g = ++giro.current;
        setErrore('');
        const t = setTimeout(async () => {
            try {
                const r = await rt.scambio.rapporto({ messaggio: '' });
                if (g === giro.current) setPronto({ ...r, ...componi(r.testo, studio.tel), chiave: versione });
            } catch (e) {
                if (g === giro.current) setErrore(e.message === 'TROPPO_GRANDE' ? 'Il diario è troppo grande per un solo messaggio.' : 'Non riesco a preparare il messaggio. Chiudi e riprova.');
            }
        }, subito.current ? 0 : 500);
        subito.current = false;
        return () => clearTimeout(t);
    }, [versione]); // eslint-disable-line react-hooks/exhaustive-deps
    const scena = (arrivato) => (retro ? <div className="mo-palco" />
        : <Palco {...(arrivato ? SPUNTA : AEREO)} />);
    // senza un professionista non c'è a chi mandare
    if (!studio) return (
        <>
            {scena(false)}
            <div className="ag-sotto">
                <p className="ag-passo">Prima ricevi il piano dal tuo professionista: poi potrai mandargli il diario.</p>
                <button type="button" className="ag-cta" onClick={onRicevi}>Ricevi il piano</button>
            </div>
        </>
    );
    const ok = !!pronto && pronto.chiave === versione;
    const finisci = (r) => { setManuale(null); setFatto(r); rt.scambio.inviato(r).catch(() => {}); };
    // dentro il tocco: prima la copia, poi il collegamento apre WhatsApp da sé
    const manda = (e) => {
        if (!ok) { e.preventDefault(); return; }
        const r = pronto;
        // lo schermo cambia solo dopo (setTimeout): se il collegamento sparisse subito, WhatsApp non si aprirebbe.
        // Se la copia non riesce ma il messaggio è già scritto in WhatsApp, va bene lo stesso.
        const poi = (riuscita) => setTimeout(() => (riuscita || !r.lungo ? finisci(r) : setManuale(r)), 0);
        copiaTesto(r.testo).then(() => poi(true), () => poi(false));
    };
    const nome = nomeDi(studio);
    const link = (r, classe, figli, onClick) => <a className={classe} href={r ? r.href : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!r} onClick={onClick}>{figli}</a>;

    let corpo;
    if (daAccettare) {
        corpo = (
            <div className="ag-sotto">
                <p className="ag-passo">L’informativa è cambiata. Quando tocchi <b>Manda</b>, il tuo diario (allenamenti, pasti, peso, note) parte <b>cifrato</b> verso {nome}.</p>
                <p className="ag-passo">Passa da WhatsApp o dall’app che scegli, che vede chi scrive a chi e quando, non il contenuto.</p>
                <p className="ag-passo">L’app non chiede più una frase segreta: chi ha in mano il telefono sbloccato può leggere i tuoi dati.</p>
                <label className="ag-si"><input type="checkbox" checked={letto} onChange={(e) => setLetto(e.target.checked)} /><span>Ho capito e accetto.</span></label>
                {errore && <Note tone="bad">{errore}</Note>}
                <button type="button" className="ag-cta" disabled={!letto} onClick={() => { rt.rinnovaConsenso().then(() => setDaAccettare(false), () => setErrore('Non riesco a salvare. Chiudi e riprova.')); }}>Continua</button>
            </div>
        );
    } else if (manuale) {
        corpo = (
            <div className="ag-sotto">
                <p className="ag-passo">La copia automatica non è riuscita. Tieni premuto sul codice, scegli <b>Seleziona tutto</b> e poi <b>Copia</b>. Incollalo nella chat con {nome}.</p>
                <textarea ref={codice} className="pt-input ag-nota ag-codice" readOnly rows={5} aria-label="Messaggio da copiare" value={manuale.testo} onFocus={(e) => e.target.setSelectionRange(0, e.target.value.length)} />
                <Attrezzi campo={codice} valore={manuale.testo} />
                <button type="button" className="ag-cta" onClick={() => finisci(manuale)}>L’ho copiato</button>
                <div className="ag-altri">{link(manuale, '', 'Apri WhatsApp')}<button type="button" onClick={() => setManuale(null)}>Indietro</button></div>
            </div>
        );
    } else if (fatto && andato) {
        corpo = (
            <div className="ag-sotto" role="status">
                <p className="ag-passo is-fine">Fatto! {fatto.lungo ? <>In WhatsApp tieni premuto nel riquadro del messaggio, scegli <b>Incolla</b>, poi premi <b>invia</b>.</>
                    : <>Ora premi <b>invia</b> in WhatsApp.</>}</p>
                <button type="button" className="ag-cta" onClick={onChiudi}>Chiudi</button>
                <div className="ag-altri">{link(fatto, '', 'Non si è aperto? Riprova', () => { copiaTesto(fatto.testo).catch(() => {}); })}</div>
            </div>
        );
    } else {
        corpo = (
            <div className="ag-sotto">
                {errore && <Note tone="bad">{errore}</Note>}
                {ok && pronto.tagliato && <p className="ag-passo is-prima">Non ci sta tutto: parte il diario <b>dal {new Date(pronto.tagliato + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}</b>.</p>}
                {ok && pronto.lungo && <p className="ag-passo is-prima">È lungo: in WhatsApp <b>tieni premuto nel riquadro, scegli Incolla</b>, poi invia.</p>}
                <div className="ms-tasti">
                    {link(ok ? pronto : null, 'ag-cta', ok ? <><Icon name="plane" size={24} />Manda</> : 'Preparo…', manda)}
                    {tastoAppunti}
                </div>
            </div>
        );
    }
    return (
        <>
            {parole && !daAccettare && !manuale && <div className={'ms-parole' + (fatto ? ' is-via' : '')}><Clamp as="p" text={`«${parole}»`} lines={3} title={nome} /></div>}
            {scena(!!fatto && andato)}
            {corpo}
        </>
    );
};
