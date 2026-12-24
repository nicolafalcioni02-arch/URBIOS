import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Icon, Note, Attrezzi } from '../bits.jsx';
import { nomeDi } from '../studio.js';
import { arr, toolsOf } from '../logic.js';
import { useRetro } from '../../aspetto.js';
import { Palco } from '../mondo/Mondo.jsx';
import { aeroplano, spunta, volo } from '../mondo/aeroplano.js';

// «Manda», dentro Messaggi: il diario diventa un messaggio cifrato. Un tasto solo: con la spunta apre WhatsApp,
// senza copia e basta, per mandarlo da dove si vuole.
// Su iPhone copiare e aprire WhatsApp valgono solo dentro il tocco: il messaggio si prepara PRIMA, e il tasto
// si accende solo quando corrisponde a ciò che c'è scritto sullo schermo.
const INVITO = 'Ecco il mio aggiornamento: tieni premuto qui e scegli Incolla.\n';
const APERTURA = 'Ecco il mio aggiornamento per URBIOS (non modificare il codice):\n';
const MAX_LINK = 40000;   // oltre, WhatsApp non accetta il testo nel collegamento: si incolla a mano
const componi = (codice, tel) => {
    const lungo = encodeURIComponent(APERTURA + codice).length > MAX_LINK;
    return { lungo, href: `https://wa.me/${tel || ''}?text=${encodeURIComponent(lungo ? INVITO : APERTURA + codice)}` };
};
const SCELTA_WZ = 'urbios_pt_wz';   // '0' = il paziente ha tolto la spunta
const copiaTesto = (t) => { try { return navigator.clipboard.writeText(t); } catch (e) { return Promise.reject(e); } };
const VOCI = [['allenamenti', 'allenamento', 'allenamenti'], ['pasti', 'pasto', 'pasti'], ['pesi', 'peso', 'pesi'], ['note', 'nota', 'note']];

// Fa volare l'aereo e dice quando è andato. Il tempo passa solo mentre la schermata si vede:
// se intanto si è aperto WhatsApp, il volo si vede tornando.
const useVolo = (parte) => {
    const [andato, setAndato] = useState(false);
    useEffect(() => {
        if (!parte) return undefined;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setAndato(true); return undefined; }
        let raf, prima;
        const passo = (ora) => {
            volo.u += Math.min(.05, (ora - (prima ?? ora)) / 1000); prima = ora;
            if (volo.u < 1.3) raf = requestAnimationFrame(passo); else setAndato(true);
        };
        raf = requestAnimationFrame(passo);
        return () => { cancelAnimationFrame(raf); volo.u = 0; };
    }, [parte]);
    return andato;
};

export const Manda = ({ rt, nota, setNota, onChiudi, onRicevi, onAppunti }) => {
    const { studio } = rt.scambio.stato();
    const [scrivi, setScrivi] = useState(() => !!nota);
    const [pronto, setPronto] = useState(null), [errore, setErrore] = useState('');
    const [fatto, setFatto] = useState(null), [manuale, setManuale] = useState(null);
    const [daAccettare, setDaAccettare] = useState(() => !!rt.consensoDaRinnovare?.()), [letto, setLetto] = useState(false);
    const giro = useRef(0), subito = useRef(true), campo = useRef(null), codice = useRef(null);
    const andato = useVolo(!!fatto), retro = useRetro();
    const [wz, setWz] = useState(() => { try { return localStorage.getItem(SCELTA_WZ) !== '0'; } catch { return true; } });
    const scegli = (si) => { setWz(si); try { localStorage.setItem(SCELTA_WZ, si ? '1' : '0'); } catch { /* la scelta vale per ora */ } };
    const appunti = arr(toolsOf(rt.log.get()).notes);
    // il messaggio va rifatto se cambia ciò che c'è scritto o un appunto
    const versione = nota + '|' + appunti.map((a) => a.at).join();
    const tastoAppunti = <button type="button" className="ag-scrivi" onClick={onAppunti}><Icon name="note" size={18} />{appunti.length ? `Appunti (${appunti.length})` : 'Appunti'}</button>;
    useEffect(() => {
        if (!studio) return undefined;
        const g = ++giro.current;
        setErrore('');
        const t = setTimeout(async () => {
            try {
                const r = await rt.scambio.rapporto({ messaggio: nota.trim() });
                if (g === giro.current) setPronto({ ...r, ...componi(r.testo, studio.tel), chiave: versione });
            } catch (e) {
                if (g === giro.current) setErrore(e.message === 'TROPPO_GRANDE' ? 'Il diario è troppo grande per un solo messaggio.' : 'Non riesco a preparare il messaggio. Chiudi e riprova.');
            }
        }, subito.current ? 0 : 500);
        subito.current = false;
        return () => clearTimeout(t);
    }, [versione]); // eslint-disable-line react-hooks/exhaustive-deps
    const scena = (arrivato) => (retro ? <div className="mo-palco" />
        : <Palco chiave={arrivato ? 'spunta' : 'aereo'} crea={arrivato ? spunta : aeroplano} vortice={.6} etichetta={arrivato ? 'Spunta: fatto' : 'Un aeroplanino di carta pronto a partire'} />);
    // senza un professionista non c'è a chi mandare
    if (!studio) return (
        <>
            {scena(false)}
            <div className="ag-sotto">
                <p className="ag-passo">Prima ricevi il piano dal tuo professionista: poi potrai mandargli il diario.</p>
                {tastoAppunti}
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
    // senza WhatsApp: si copia tutto, con la riga che lo fa riconoscere, e lo manda il paziente da dove vuole
    const copia = () => {
        if (!ok) return;
        const r = { ...pronto, soloCopia: true };
        copiaTesto(APERTURA + r.testo).then(() => finisci(r), () => setManuale(r));
    };
    const nome = nomeDi(studio);
    const link = (r, classe, figli, onClick) => <a className={classe} href={r ? r.href : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!r} onClick={onClick}>{figli}</a>;
    // il campo si apre solo se serve, e la tastiera sale nello stesso tocco
    const apri = () => { flushSync(() => setScrivi(true)); campo.current?.focus(); };

    let corpo;
    if (daAccettare) {
        corpo = (
            <div className="ag-sotto">
                <p className="ag-passo">L’informativa è cambiata. Quando tocchi <b>Manda</b>, il tuo diario (allenamenti, pasti, peso, note) parte <b>cifrato</b> verso {nome}.</p>
                <p className="ag-passo">Passa da WhatsApp o dall’app che scegli, che vede chi scrive a chi e quando, non il contenuto. Per poterti ridare il diario, a {nome} arriva anche una chiave ricavata dalla tua passphrase, non la passphrase.</p>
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
                <div className="ag-altri">{!manuale.soloCopia && link(manuale, '', 'Apri WhatsApp')}<button type="button" onClick={() => setManuale(null)}>Indietro</button></div>
            </div>
        );
    } else if (fatto && andato) {
        corpo = (
            <div className="ag-sotto" role="status">
                <p className="ag-passo is-fine">{fatto.soloCopia ? <>Copiato! Incollalo dove preferisci e invialo a <b>{nome}</b>.</> : <>Fatto! {fatto.lungo ? <>In WhatsApp tieni premuto nel riquadro del messaggio, scegli <b>Incolla</b>, poi premi <b>invia</b>.</>
                    : <>Ora premi <b>invia</b> in WhatsApp.</>}</>}</p>
                <button type="button" className="ag-cta" onClick={onChiudi}>Chiudi</button>
                <div className="ag-altri">{fatto.soloCopia ? <button type="button" onClick={() => { copiaTesto(APERTURA + fatto.testo).catch(() => setManuale(fatto)); }}>Copia di nuovo</button>
                    : link(fatto, '', 'Non si è aperto? Riprova', () => { copiaTesto(fatto.testo).catch(() => {}); })}</div>
            </div>
        );
    } else {
        const c = pronto?.conteggi, piene = c ? VOCI.filter(([k]) => c[k] > 0) : [];
        corpo = (
            <div className="ag-sotto">
                <div className={'ag-conti' + (ok ? '' : ' is-attesa')} aria-live="polite">
                    {!c ? <p>Preparo…</p> : piene.length ? <><small>Parte questo</small><p>{piene.map(([k, uno, tanti]) => <span key={k}><b>{c[k]}</b> {c[k] === 1 ? uno : tanti}</span>)}</p></> : <p>Niente di nuovo nel diario: puoi comunque scrivergli.</p>}
                </div>
                {scrivi ? <>
                    <textarea ref={campo} className="pt-input ag-nota" rows={3} maxLength={600} aria-label={'Due righe per ' + nome} placeholder="Scrivi qui" value={nota} onChange={(e) => setNota(e.target.value)} onBlur={() => { if (!nota.trim()) setScrivi(false); }} />
                    <Attrezzi campo={campo} valore={nota} onValore={setNota} max={600} />
                </>
                    : null}
                <div className="ms-righe">
                    {!scrivi && <button type="button" className="ag-scrivi" onClick={apri}><Icon name="send" size={18} />Scrivi due righe</button>}
                    {tastoAppunti}
                </div>
                {errore && <Note tone="bad">{errore}</Note>}
                {ok && pronto.tagliato && <p className="ag-passo is-prima">Non ci sta tutto: parte il diario <b>dal {new Date(pronto.tagliato + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}</b>.</p>}
                <p className="ag-sicuro"><Icon name="lock" size={16} />Cifrato: lo legge solo {nome}</p>
                {wz && ok && pronto.lungo && <p className="ag-passo is-prima">È lungo: in WhatsApp <b>tieni premuto nel riquadro, scegli Incolla</b>, poi invia.</p>}
                <label className="ms-wz"><input type="checkbox" checked={wz} onChange={(e) => scegli(e.target.checked)} /><span>Apri WhatsApp</span></label>
                {wz ? link(ok ? pronto : null, 'ag-cta', ok ? <><Icon name="plane" size={24} />Manda su WhatsApp</> : 'Preparo…', manda)
                    : <button type="button" className="ag-cta" disabled={!ok} onClick={copia}>{ok ? <><Icon name="copy" size={24} />Copia il messaggio</> : 'Preparo…'}</button>}
            </div>
        );
    }
    return (
        <>
            {scena(!!fatto && andato)}
            {corpo}
        </>
    );
};
