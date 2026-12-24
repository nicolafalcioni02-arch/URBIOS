import React, { useEffect, useMemo, useRef, useState } from 'react';
import { apriMessaggi, applicaRapporti, ultimiArrivi } from '../../connect/scambio/smista';
import { impostazioniApp, numeroWhatsApp } from '../../connect/scambio/studio';
import { inParole } from '../../connect/scambio/letture';
import { DallApp } from '../../components/patient/dallApp/DallApp';
import { quando, quandoOra } from '../../components/patient/dallApp/formati';
import './aggiornamenti.css';

// «Aggiornamenti»: il professionista incolla le risposte dell'app (solo quelle col codice URBIOSR:), URBIOS le smista sui pazienti.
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
            campo.current?.blur();
            cima.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } catch {
            setAiuto('Non sono riuscito a leggere il messaggio: riprova.');
        } finally {
            setLeggo(false);
        }
    };

    const incolla = async () => {
        try {
            const t = await navigator.clipboard.readText();
            if (t.trim()) return smista(t);
            setAiuto('Negli appunti non c’è niente: copia prima il messaggio da WhatsApp.');
        } catch {
            setAiuto(compact ? 'Tieni premuto nel riquadro e scegli «Incolla».' : 'Clicca nel riquadro e premi Ctrl+V (⌘V sul Mac).');
            campo.current?.focus();
        }
        return undefined;
    };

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
        <button type="button" className="vw-next agg-tasto" onClick={incolla} disabled={leggo}>
            <i className="ph ph-clipboard-text"></i>{leggo ? 'Leggo…' : 'Incolla il messaggio copiato'}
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
                <div className="agg-buca panel">
                    <h2 className="agg-titolo">Incolla la risposta dell’app</h2>
                    <p className="agg-spiega">Solo il messaggio che il paziente ti manda <b>dall’app</b>, quello col codice. Le chat normali non servono: URBIOS non legge il tuo WhatsApp.</p>
                    <figure className="agg-esempio">
                        <figcaption>Si riconosce così</figcaption>
                        <p>Ecco il mio aggiornamento per URBIOS (non modificare il codice):<br /><code>URBIOSR:AZk3Qm9fX2Vz…#</code></p>
                    </figure>
                    <textarea
                        ref={campo} className="agg-campo" value={testo} aria-label="Incolla qui il messaggio con il codice" autoComplete="off" spellCheck={false}
                        placeholder="Incolla qui quel messaggio. Anche più di uno insieme."
                        onPaste={(e) => { const t = e.clipboardData?.getData('text'); if (t) { e.preventDefault(); smista(t); } }}
                        onChange={(e) => {
                            const t = e.target.value;
                            setTesto(t);
                            if (esito?.vuoto) setEsito(null);
                            if (t.includes('URBIOSR:')) smista(t);
                        }}
                    />
                    {!compact && (
                        <div className="agg-buca-piede">
                            <span>Resta sul tuo computer: non passa da nessun server di URBIOS.</span>
                            {tastoIncolla}
                        </div>
                    )}
                </div>
            )}
            {!readOnly && (
                <ol className="agg-passi" aria-label="Chi fa cosa">
                    <li><em>Fai tu</em><span>In WhatsApp tieni premuto quel messaggio e scegli <b>Copia</b>.</span></li>
                    <li><em>Fai tu</em><span>Qui premi <b>Incolla il messaggio copiato</b>.</span></li>
                    <li className="is-solo"><em>Fa da solo</em><span>Riconosce il paziente e mette diario, pesi e note nella sua scheda.</span></li>
                </ol>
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
                        <p>Le risposte dall’app dei pazienti.</p>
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
                        <p>Le risposte che i pazienti mandano dall’app, smistate da sole.</p>
                    </div>
                </header>
                {corpo}
            </div>
        </div>
    );
};
