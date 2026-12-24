import React, { useEffect, useMemo, useRef, useState } from 'react';
import { apriMessaggi, applicaRapporti, ultimiArrivi } from '../../connect/scambio/smista';
import { impostazioniApp, numeroWhatsApp } from '../../connect/scambio/studio';
import { inParole } from '../../connect/scambio/letture';
import { DallApp } from '../../components/patient/dallApp/DallApp';
import { quando, quandoOra } from '../../components/patient/dallApp/formati';
import './aggiornamenti.css';

// «Aggiornamenti»: un tasto solo legge la risposta copiata (codice URBIOSR:) e la smista sul paziente.
// Il riquadro di testo compare solo di ripiego, se il browser non lascia leggere gli appunti.
// Senza `onOpenPatient` (Rotta) la scheda «Dall'app» del paziente si apre qui dentro.
// `ricordo` (un ref di chi ospita) tiene l'ultimo smistamento anche se si esce e si torna.
const iniziali = (nome) => String(nome).split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join('');
const ERRORI = {
    PAZIENTE_SCONOSCIUTO: ['Paziente non trovato', 'Non è in questo archivio: forse è stato cancellato, o il messaggio era per un altro studio.'],
    NON_SI_APRE: ['Messaggio che non si apre', 'È tagliato (fallo copiare di nuovo per intero) oppure il piano è stato consegnato da un altro archivio: in quel caso consegnalo di nuovo.'],
};

export const AggiornamentiView = ({ db, onUpdateDb, onBack, onOpenPatient, onOpenSettings, compact = false, readOnly = false, ricordo }) => {
    const [esito, setEsito] = useState(() => ricordo?.current || null); // { esiti, errori: { tipo: quanti }, vuoto }
    const [testo, setTesto] = useState('');
    const [leggo, setLeggo] = useState(false);
    const [aiuto, setAiuto] = useState(null);
    const [aperto, setAperto] = useState(null); // paziente aperto qui dentro
    const [aMano, setAMano] = useState(false); // ripiego: il riquadro dove incollare
    const [scrolled, setScrolled] = useState(false);
    const campo = useRef(null), cima = useRef(null);
    const vivo = useRef(db);
    vivo.current = db;

    const arrivi = useMemo(() => ultimiArrivi(db), [db]);
    const senzaNumero = !numeroWhatsApp(impostazioniApp(db).telefono);

    const smista = async (incollato) => {
        if (readOnly || !incollato?.trim()) return;
        setAiuto(null);
        setLeggo(true);
        try {
            const aperti = await apriMessaggi(vivo.current, incollato);
            if (!aperti.length) {
                setTesto('');   // una conversazione incollata per sbaglio non resta sullo schermo
                setEsito({ esiti: [], errori: {}, vuoto: incollato.includes('URBIOS1:') ? 'piano' : 'altro' });
                return;
            }
            const ora = Date.now();
            const { esiti } = applicaRapporti(vivo.current, aperti, ora);
            const errori = aperti.reduce((t, a) => (a.errore ? { ...t, [a.errore]: (t[a.errore] || 0) + 1 } : t), {});
            if (esiti.length) onUpdateDb((prev) => applicaRapporti(prev, aperti, ora).db);
            const nuovo = { esiti, errori };
            if (ricordo) ricordo.current = nuovo;
            setEsito(nuovo);
            setTesto('');
            setAMano(false);
            campo.current?.blur();
            cima.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } catch {
            setAiuto('Non sono riuscito a leggere il messaggio: riprova.');
        } finally {
            setLeggo(false);
        }
    };

    const incolla = async () => {
        setAiuto(null);
        setEsito(null);
        try {
            const t = await navigator.clipboard.readText();
            if (t.trim()) return smista(t);
            setAiuto('Non hai ancora copiato niente: copia il messaggio del paziente, poi torna qui.');
        } catch {
            setAiuto(compact ? 'Il telefono non me lo lascia leggere: tieni premuto nel riquadro e scegli «Incolla».' : 'Il browser non me lo lascia leggere: premi ⌘V (Ctrl+V su Windows).');
            setAMano(true);
        }
        return undefined;
    };
    useEffect(() => { if (aMano) campo.current?.focus(); }, [aMano]);
    // i tasti sotto il riquadro non gli tolgono il cursore
    const tieni = (e) => e.preventDefault();
    const tutto = () => { campo.current?.focus(); campo.current?.select(); };
    const svuota = () => { setTesto(''); setAiuto(null); setEsito(null); campo.current?.focus(); };

    // ⌘V / Ctrl+V ovunque nella schermata
    const smistaRef = useRef(smista);
    smistaRef.current = smista;
    useEffect(() => {
        if (aperto) return undefined;
        const f = (e) => {
            if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || document.querySelector('.sheet-back, .st-shell, .m-settings, .pc-main')) return;
            const t = e.clipboardData?.getData('text');
            if (t) { e.preventDefault(); smistaRef.current(t); }
        };
        window.addEventListener('paste', f);
        return () => window.removeEventListener('paste', f);
    }, [aperto]);

    const apri = (id) => (onOpenPatient ? onOpenPatient(id) : setAperto(id));
    const paziente = aperto && db.pazienti.find((p) => p.id === aperto);

    const tastoIncolla = !readOnly && (
        <button type="button" className="vw-next agg-grande" onClick={incolla} disabled={leggo}>
            <i className="ph ph-clipboard-text"></i>
            <span>
                <b>{leggo ? 'Leggo…' : 'Incolla e leggi il messaggio'}</b>
                <small>Un {compact ? 'tocco' : 'clic'}: fa tutto da solo</small>
            </span>
        </button>
    );

    const corpo = paziente ? (
        <>
            <div className="agg-chi">
                <button type="button" className="nav-back vw-chip !px-0 w-10 !h-10 justify-center flex-none" onClick={() => setAperto(null)} aria-label="Torna agli aggiornamenti"><i className="ph ph-caret-left"></i></button>
                <h2>{paziente.nome} {paziente.cognome}</h2>
            </div>
            <DallApp db={db} patient={paziente} onUpdateDb={onUpdateDb} readOnly={readOnly} />
        </>
    ) : (
        <>
            {!readOnly && (
                <div className="agg-via">
                    {!compact && <p className="agg-come">Copia il messaggio del paziente, poi clicca qui.</p>}
                    {!compact && tastoIncolla}
                    <p className="agg-quale">
                        <span>Vale solo il messaggio col codice <b>URBIOSR:</b>, non le chat.</span>
                        {!aMano && <button type="button" onClick={() => setAMano(true)}>Incolla a mano</button>}
                    </p>
                    {aMano && (
                        <>
                            <textarea
                                ref={campo} className="agg-campo" value={testo} aria-label="Incolla qui il messaggio con il codice" autoComplete="off" spellCheck={false}
                                placeholder="Incolla qui il messaggio: lo leggo appena arriva."
                                onPaste={(e) => { const t = e.clipboardData?.getData('text'); if (t) { e.preventDefault(); smista(t); } }}
                                onChange={(e) => {
                                    const t = e.target.value;
                                    setTesto(t);
                                    if (esito?.vuoto) setEsito(null);
                                    if (t.includes('URBIOSR:')) smista(t);
                                }}
                            />
                            <div className="agg-tre">
                                <button type="button" className="vw-chip" onPointerDown={tieni} onClick={incolla} disabled={leggo}>Incolla</button>
                                <button type="button" className="vw-chip" onPointerDown={tieni} onClick={tutto}>Seleziona tutto</button>
                                <button type="button" className="vw-chip" onPointerDown={tieni} onClick={svuota}>Cancella tutto</button>
                            </div>
                        </>
                    )}
                </div>
            )}
            {aiuto && <p className="agg-avviso" role="status"><i className="ph ph-info"></i><span>{aiuto}</span></p>}

            <div ref={cima} aria-live="polite">
                {esito?.vuoto && <p className="agg-avviso"><i className="ph ph-warning"></i><span>{esito.vuoto === 'piano'
                    ? <>Questo è il piano che hai mandato tu. Qui va la <b>risposta del paziente</b>, con il codice <b>URBIOSR:</b></>
                    : <>Qui non c’è il codice dell’app. Le conversazioni non si incollano: copia solo il messaggio che contiene <b>URBIOSR:</b></>}</span></p>}
                {esito && !esito.vuoto && (
                    <section className="agg-blocco">
                        <h3>Appena smistati</h3>
                        {esito.esiti.map((e) => (
                            <article key={e.patientId} className="panel agg-esito rise">
                                <span className="agg-avatar">{iniziali(e.nome)}</span>
                                <div className="agg-testo">
                                    <p className="agg-nome">{e.nome}</p>
                                    <p className="agg-cosa">{e.doppio ? 'Già inserito: non è cambiato niente.' : inParole(e.nuovi) || 'Ricevuto: nessuna voce nuova.'}</p>
                                    {e.messaggi.map((m, i) => <q key={i}>{m}</q>)}
                                    {e.buco && <p className="agg-manca"><i className="ph ph-warning"></i>Un invio precedente non è arrivato: può mancare qualcosa di quel periodo.</p>}
                                    {e.tagliato && <p className="agg-manca"><i className="ph ph-warning"></i>Il diario non stava tutto in un messaggio: i giorni più vecchi possono mancare.</p>}
                                </div>
                                <button type="button" className="vw-chip agg-apri" onClick={() => apri(e.patientId)}>Apri</button>
                            </article>
                        ))}
                        {Object.entries(esito.errori).map(([k, n]) => (
                            <p key={k} className="agg-avviso is-bad"><i className="ph ph-warning"></i><span><b>{n > 1 ? `${n} × ` : ''}{ERRORI[k][0]}.</b> {ERRORI[k][1]}</span></p>
                        ))}
                    </section>
                )}
            </div>

            {arrivi.length > 0 && (
                <section className="agg-blocco">
                    <h3>Ultimi arrivi</h3>
                    <div className="panel agg-lista">
                        {arrivi.map((a) => (
                            <button key={`${a.patientId}|${a.il}|${a.seq}`} type="button" className="agg-riga" onClick={() => apri(a.patientId)}>
                                <span className={`agg-punto ${a.nuovo ? 'on' : ''}`} aria-label={a.nuovo ? 'Da leggere' : undefined}></span>
                                <span className="agg-testo">
                                    <span className="agg-nome">{a.nome}</span>
                                    <span className="agg-cosa">{inParole(a.n) || 'Nessuna voce nuova'}{a.messaggio ? ` · «${a.messaggio}»` : ''}</span>
                                </span>
                                <span className="agg-data" title={`Inserito il ${quandoOra(a.su)}`}>{quando(a.il)}</span>
                                <i className="ph ph-caret-right"></i>
                            </button>
                        ))}
                    </div>
                </section>
            )}

            {onOpenSettings && (
                <button type="button" className={`agg-imposta ${senzaNumero ? 'is-manca' : ''}`} onClick={onOpenSettings}>
                    <i className="ph ph-gear"></i>
                    <span>{senzaNumero ? 'Scrivi il tuo numero WhatsApp: il paziente ti risponde con un tocco' : 'Impostazioni dell’app paziente'}</span>
                    <i className="ph ph-caret-right"></i>
                </button>
            )}
        </>
    );

    if (compact)
        return (
            <>
                <div className="m-scroll agg-scroll" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 36)}>
                    <header className={`m-nav ${scrolled ? 'is-scrolled' : ''}`}>
                        <div className="m-nav-side"></div>
                        <span className="m-nav-title">Aggiornamenti</span>
                        <div className="m-nav-side end"></div>
                    </header>
                    <div className="m-large">
                        <h1>Aggiornamenti</h1>
                        <p>{readOnly ? 'Le risposte dall’app dei pazienti.' : 'Copia il messaggio del paziente, poi tocca il tasto in basso.'}</p>
                    </div>
                    <div className="agg agg-tel">{corpo}</div>
                </div>
                {/* l'azione principale sta in basso, a portata di pollice */}
                {!paziente && tastoIncolla && <div className="agg-piede">{tastoIncolla}</div>}
            </>
        );

    return (
        <div className="h-full w-full bg-[var(--paper)] overflow-y-auto font-sans">
            <div className="agg">
                <header className="agg-testa rise">
                    {onBack && <button type="button" className="nav-back vw-chip !px-0 w-10 !h-10 justify-center flex-none" onClick={onBack} aria-label="Torna ai pazienti"><i className="ph ph-caret-left"></i></button>}
                    <div>
                        <h1 className="display">Aggiornamenti</h1>
                        <p>Le risposte che i pazienti mandano dall’app.</p>
                    </div>
                </header>
                {corpo}
            </div>
        </div>
    );
};
