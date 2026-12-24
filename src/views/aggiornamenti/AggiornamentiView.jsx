import React, { useEffect, useMemo, useRef, useState } from 'react';
import { apriMessaggi, applicaRapporti, ultimiArrivi } from '../../connect/scambio/smista';
import { impostazioniApp, numeroWhatsApp } from '../../connect/scambio/studio';
import { inParole } from '../../connect/scambio/letture';
import { DallApp } from '../../components/patient/dallApp/DallApp';
import { quando, quandoOra } from '../../components/patient/dallApp/formati';
import './aggiornamenti.css';

// «Aggiornamenti»: il professionista incolla i messaggi ricevuti su WhatsApp, URBIOS li smista da solo sui pazienti.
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
                setTesto(incollato);
                setEsito({ esiti: [], errori: {}, vuoto: true });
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
            <i className="ph ph-clipboard-text"></i>{leggo ? 'Leggo…' : 'Incolla dagli appunti'}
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
                    <textarea
                        ref={campo} className="agg-campo" value={testo} aria-label="Incolla qui i messaggi" autoComplete="off" spellCheck={false}
                        placeholder={'Incolla qui i messaggi\nAnche tanti insieme, con saluti e orari in mezzo.'}
                        onChange={(e) => {
                            const t = e.target.value;
                            setTesto(t);
                            if (esito?.vuoto) setEsito(null);
                            if (t.includes('URBIOSR:')) smista(t);
                        }}
                    />
                    {!compact && (
                        <div className="agg-buca-piede">
                            <span>Restano sul tuo computer: non passano da nessun server di URBIOS.</span>
                            {tastoIncolla}
                        </div>
                    )}
                </div>
            )}
            {aiuto && <p className="agg-avviso" role="status"><i className="ph ph-info"></i><span>{aiuto}</span></p>}

            <div ref={cima} aria-live="polite">
                {esito?.vuoto && <p className="agg-avviso"><i className="ph ph-warning"></i><span>Qui dentro non c’è nessun messaggio dell’app. Il messaggio giusto contiene un codice che comincia con <b>URBIOSR:</b></span></p>}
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

            {arrivi.length > 0 ? (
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
            ) : (
                <section className="panel agg-giro">
                    <h3>Come funziona</h3>
                    <ol>
                        <li><b>Consegni il piano</b> con il QR stampato o con «Copia il piano per l’app».</li>
                        <li><b>Il paziente ti risponde</b> dall’app con un messaggio su WhatsApp.</li>
                        <li><b>Lo copi e lo incolli qui.</b> Diario, allenamenti, pesi e note vanno nella sua scheda.</li>
                    </ol>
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
                        <p>Quello che i pazienti ti mandano.</p>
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
                        <p>Quello che i pazienti ti mandano su WhatsApp, smistato da solo.</p>
                    </div>
                </header>
                {corpo}
            </div>
        </div>
    );
};
