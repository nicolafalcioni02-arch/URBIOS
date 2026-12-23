// Hacker mode — un terminale: il suo schermo, la sua riga, il suo paziente. Terminale.jsx ne tiene aperti più d’uno.
// Lo storico vive solo qui, in memoria: contiene nomi di pazienti, quindi mai in localStorage né fuori dal componente.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Ps1 } from './Avvio';
import { completa, esegui, trovaComando } from './comandi';
import { PrintCenter } from '../components/reports/printCenter/PrintCenter';
import { isDomanda } from './domande';
import { nomePaziente } from '../rotta/logic/comando';
import { creaPacchetto } from '../rotta/logic/ponte';
import { salvaAppunto } from '../rotta/logic/memoria';
import { AiWarning } from '../ai/AiWarning';
import { UrbiosAiModal } from '../ai/UrbiosAiModal';
import { useArchive } from '../storage/ArchiveProvider';
import { Uscita } from './Uscita';
import { useScelte } from './scelte';
import { useModifiche } from './modifiche';
import { scarica, schermoIntero, testoDelloSchermo } from './dispositivo';

const AI_SITI = [['ChatGPT', 'https://chatgpt.com/'], ['Claude', 'https://claude.ai/new'], ['Gemini', 'https://gemini.google.com/app']];
export const BENVENUTO = [{ benvenuto: true }];
const sposta = (lista, i, n) => (lista.length ? (i + n + lista.length) % lista.length : 0);

// pid: il paziente di questo terminale (lo tiene Terminale.jsx, per scriverlo sulla linguetta)
// sopra: dove vanno i riquadri a tutto schermo; api: ciò che la testata chiede al terminale in vista
export const Sessione = ({ db, onUpdateDb, attiva, coperta, pid, onPid: setPid, iniziale, sopra, api, onImpostazioni, onVista, onColori, onStile, onTerminale, onConferma, onExit }) => {
    const { dirty, ephemeral, saveFile } = useArchive();
    const [log, setLog] = useState(iniziale);
    const [riga, setRiga] = useState('');
    const [scelte, setScelte] = useState([]);
    const [guida, setGuida] = useState(null); // { id, n, valori }
    const [incolla, setIncolla] = useState(null); // testo della risposta dell'AI, mentre si incolla
    const [avviso, setAvviso] = useState(null); // richiesta AI in attesa dell'avviso
    const [aiOk, setAiOk] = useState(false);
    const [aiPaziente, setAiPaziente] = useState(false);
    const [sel, setSel] = useState(0);
    const [mosso, setMosso] = useState(false); // fra i suggerimenti ci si è spostati con le frecce
    const passati = useRef([]);
    const ultimo = useRef(null); // l'ultima domanda, per i seguiti: "e domani?"
    const posto = useRef(null); // posizione nello storico mentre si scorre con ↑ ↓
    const [stampante, setStampante] = useState(null); // { pid, items }: il Centro stampa aperto
    const recenti = useRef([]); // i pazienti aperti in questo terminale, dal più recente
    useEffect(() => { if (pid) recenti.current = [pid, ...recenti.current.filter((x) => x !== pid)].slice(0, 10); }, [pid]);
    const campo = useRef(null);
    const fondo = useRef(null);
    const schermo = useRef(null);
    const elenco = useScelte(schermo, log);

    const p = (db.pazienti || []).find((x) => x.id === pid) || null;
    const ctx = { db, p, scelte, ultimo: ultimo.current, archivio: { demo: ephemeral, daSalvare: dirty }, recenti: recenti.current };
    const stampa = (...righe) => setLog((l) => [...l, ...righe].slice(-600));
    useEffect(() => {
        const ultimoBlocco = [...(schermo.current?.querySelectorAll('.tm-blocco') || [])].pop();
        if (incolla === null && ultimoBlocco && ultimoBlocco.offsetHeight > schermo.current.clientHeight) ultimoBlocco.scrollIntoView({ block: 'start' });
        else fondo.current?.scrollIntoView({ block: 'end' });
    }, [log, incolla]);
    useEffect(() => { if (attiva && !coperta && !aiPaziente && !avviso) campo.current?.focus(); }, [attiva, coperta, aiPaziente, avviso, incolla === null]); // eslint-disable-line react-hooks/exhaustive-deps

    const domanda = guida && trovaComando(guida.id).campi[guida.n];
    const suggerimenti = useMemo(() => (guida ? [] : completa(riga, { db, p })), [riga, db, p, guida]);
    // l'assistente dice prima che cosa farà Invio
    const anteprima = useMemo(() => (!guida && riga.trim() ? esegui(riga, { db, p, scelte, ultimo: ultimo.current }) : null), [riga, db, p, scelte, guida]);
    useEffect(() => { setSel(0); setMosso(false); }, [riga]);

    const { registra, annulla, rifai, elenca } = useModifiche({ db, onUpdateDb, pid, setPid, stampa });
    const copia = async (es) => {
        const testo = es.copia ?? testoDelloSchermo(log, es.tutto);
        if (!testo) return stampa({ t: 'Niente da copiare', tono: 'muted' });
        try { await navigator.clipboard.writeText(testo); } catch { return stampa({ t: 'Il browser non lascia copiare: seleziona il testo', tono: 'warn' }); }
        return stampa({ t: `Copiato negli appunti${es.copia ? `: ${es.copia}` : ''}`, tono: 'ok' });
    };
    // i comandi di prima, senza quelli che parlano dello storico stesso
    const scritti = () => passati.current.filter((x) => !/^(ripeti|!!|storico|history|cronologia)( \d+)?$/i.test(x));

    const salva = async () => {
        if (ephemeral) return stampa({ t: 'Archivio di prova: non si salva nulla', tono: 'warn' });
        try {
            await saveFile();
            stampa({ t: 'Archivio salvato', tono: 'ok' });
        } catch (e) {
            stampa({ t: `Salvataggio non riuscito: ${e.message || e}`, tono: 'bad' });
        }
        return null;
    };

    // ---- AI esterna, a mano: niente rete ----
    const chiediAi = async ({ uso, testo }) => {
        const pac = creaPacchetto({ uso, testo, paziente: p, db });
        if (pac.errore) return stampa({ t: pac.errore, tono: 'bad' }, { t: 'La domanda va fatta in generale: senza nomi, numeri o dati di salute', tono: 'muted' });
        let copiato = true;
        try { await navigator.clipboard.writeText(pac.testo); } catch { copiato = false; }
        stampa(
            { t: copiato ? 'Copiato. Questo è esattamente ciò che ho messo negli appunti:' : 'Seleziona e copia questo testo:', tono: 'acc' },
            { t: pac.testo, tono: 'quadro' },
            { t: 'Apri, incolla, e riporta qui la risposta:', tono: 'muted', link: AI_SITI },
        );
        setIncolla('');
        return null;
    };
    const chiudiIncolla = (testo) => {
        setIncolla(null);
        if (!testo?.trim()) return stampa({ t: 'Nessuna risposta incollata', tono: 'muted' });
        stampa({ t: 'Risposta dell’AI esterna', tono: 'acc' }, { t: testo.trim(), tono: 'quadro' });
        if (!p) return stampa({ t: 'Nessun paziente aperto: resta solo sullo schermo', tono: 'muted' });
        const dopo = salvaAppunto(p, testo.trim(), 'risposta di un’AI esterna, incollata da te');
        registra([{ lista: 'pazienti', id: p.id, prima: p, dopo, testo: 'risposta salvata' }]);
        return stampa({ t: `Salvata tra le note di ${nomePaziente(p)} (annulla per toglierla)`, tono: 'ok' });
    };
    const conAvviso = (cosa) => (aiOk ? cosa() : setAvviso(() => cosa));

    // ---- esecuzione ----
    const applica = (es) => {
        // ciò che toglie si chiede prima: finché non è sì, non succede niente
        if (es.conferma) return onConferma(es.conferma, () => applica({ ...es, conferma: null }), () => stampa({ t: 'Lasciato com’era', tono: 'muted' }));
        if (es.righe?.length) stampa(...es.righe);
        if (es.scelte) setScelte(es.scelte);
        if (es.ricorda) ultimo.current = es.ricorda;
        else if (ultimo.current?.attesa && !es.sconosciuto) ultimo.current = { ...ultimo.current, attesa: false };
        if (es.azione === 'stampa') setStampante(es.stampa);
        if (es.scrivi) registra([].concat(es.scrivi));
        if (es.azione === 'rifai') rifai();
        if (es.azione === 'copia') copia(es);
        if (es.azione === 'scarica') scarica(es.file);
        if (es.azione === 'schermo') schermoIntero(es.intero);
        if (es.azione === 'modifiche') elenca();
        if (es.azione === 'storico') stampa(...(scritti().length ? [{ t: '', prova: [...new Set(scritti().slice(-es.n))] }] : [{ t: 'Ancora niente', tono: 'muted' }]));
        if (es.azione === 'ripeti') { const prima = scritti().slice(-es.n)[0]; if (prima) lancia(prima); else stampa({ t: 'Niente da ripetere', tono: 'muted' }); }
        if (es.apri !== undefined) setPid(es.apri);
        if (es.guida) {
            const c = trovaComando(es.guida);
            setGuida({ id: es.guida, n: 0, valori: {} });
            stampa({ t: c.campi[0].domanda, tono: 'acc' });
        }
        if (es.azione === 'annulla') annulla();
        if (es.azione === 'salva') salva();
        if (es.azione === 'pulisci') setLog(BENVENUTO);
        if (es.azione === 'colori') onColori();
        if (es.azione === 'stile') onStile(es.stile);
        if (es.azione === 'impostazioni') onImpostazioni(es.sezione || true);
        if (es.azione === 'vista') onVista(es.vista);
        if (es.azione === 'terminale') { const no = onTerminale(es.terminale); if (no) stampa({ t: no, tono: 'warn' }); }
        if (es.azione === 'esci') onExit();
        if (es.azione === 'ai') conAvviso(() => chiediAi(es.ai));
        if (es.azione === 'ai-paziente') conAvviso(() => setAiPaziente(true));
    };
    const lancia = (testo, voluto) => {
        const t = testo.trim();
        if (!t) return;
        passati.current = [...passati.current.filter((x) => x !== t), t].slice(-100);
        posto.current = null;
        stampa({ t, chi: p ? nomePaziente(p) : '', tono: 'eco' });
        setRiga('');
        // dopo un clic il fuoco torna alla riga; sul telefono no, per non aprire la tastiera da sola
        if (!window.matchMedia('(pointer: coarse)').matches) campo.current?.focus();
        applica(esegui(t, { ...ctx, voluto }));
    };
    const rispondi = () => {
        const v = riga.trim(), c = trovaComando(guida.id);
        if (!['ai', 'nota'].includes(guida.id) && isDomanda(v) && /\?$/.test(v)) { setGuida(null); return lancia(v); }
        stampa({ t: v || '(salto)', tono: 'risposta' });
        setRiga('');
        if (!v && !domanda.vuoto) return stampa({ t: 'Serve una risposta (Esc per lasciar perdere)', tono: 'warn' });
        const giusto = !v || !domanda.valida ? true : domanda.valida(v);
        if (giusto !== true) return stampa({ t: giusto || 'Non valido', tono: 'warn' });
        const valori = { ...guida.valori, [domanda.k]: v };
        if (guida.n + 1 < c.campi.length) {
            setGuida({ ...guida, n: guida.n + 1, valori });
            return stampa({ t: c.campi[guida.n + 1].domanda, tono: 'acc' });
        }
        setGuida(null);
        const comando = c.componi(valori);
        if (!comando) return stampa({ t: 'Niente da scrivere', tono: 'muted' });
        stampa({ t: `Si può scrivere anche tutto insieme: ${comando}`, tono: 'muted' });
        return applica(esegui(comando, ctx));
    };

    const scegli = (s) => { setRiga(s.riga.endsWith('?') ? s.riga : `${s.riga} `); campo.current?.focus(); };
    const tasti = (e) => {
        const k = e.key, comando = e.ctrlKey && k.toLowerCase();
        if (k === 'PageUp' || k === 'PageDown') { e.preventDefault(); return schermo.current.scrollBy({ top: (k === 'PageUp' ? -.8 : .8) * schermo.current.clientHeight }); }
        if (comando === 'u') { e.preventDefault(); return setRiga(''); }
        // Ctrl+C annulla la riga, ma se c'è del testo selezionato copia come sempre
        if (comando === 'c' && !window.getSelection()?.toString() && e.target.selectionStart === e.target.selectionEnd) {
            e.preventDefault();
            stampa({ t: `${riga}^C`, tono: 'muted' });
            setGuida(null);
            posto.current = null;
            return setRiga('');
        }
        const scorro = posto.current !== null && posto.current < passati.current.length;
        if (!guida && !riga && elenco.tasto(e)) return null;
        // mentre si scrive, ↑ ↓ si spostano fra i suggerimenti e Invio mette nella riga quello scelto
        const proposte = !guida && riga.trim() && !scorro ? suggerimenti : [];
        if ((k === 'ArrowUp' || k === 'ArrowDown') && proposte.length) {
            e.preventDefault();
            setMosso(true);
            return setSel(mosso ? sposta(proposte, sel, k === 'ArrowDown' ? 1 : -1) : k === 'ArrowDown' ? 0 : proposte.length - 1);
        }
        if (k === 'Enter' && mosso && proposte.length) { e.preventDefault(); return scegli(proposte[sel % proposte.length]); }
        if (e.key === 'Enter') { e.preventDefault(); return guida ? rispondi() : lancia(riga); }
        if (e.key === 'Escape') {
            e.preventDefault();
            if (guida) { setGuida(null); stampa({ t: 'Lasciato perdere', tono: 'muted' }); }
            posto.current = null;
            return setRiga('');
        }
        if (e.key === 'Tab' && !guida && suggerimenti.length && riga.trim()) {
            e.preventDefault();
            const s = suggerimenti[sel % suggerimenti.length];
            return s.riga === riga.trim() ? setSel(sposta(suggerimenti, sel, e.shiftKey ? -1 : 1)) : scegli(s);
        }
        if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !guida) {
            e.preventDefault();
            const l = passati.current;
            const i = (posto.current ?? l.length) + (e.key === 'ArrowUp' ? -1 : 1);
            posto.current = Math.min(Math.max(i, 0), l.length);
            return setRiga(l[posto.current] || '');
        }
        if (e.ctrlKey && e.key.toLowerCase() === 'l') { e.preventDefault(); return setLog(BENVENUTO); }
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !riga) { e.preventDefault(); return annulla(); }
        return null;
    };

    const spiega = guida ? 'Invio conferma · Esc lascia perdere'
        : !riga.trim() && elenco.quante ? (elenco.scelta ? `Invio: ${elenco.scelta.replace(/\s+/g, ' ')} · frecce per spostarti · Esc torna al prompt` : '↑ ↓ o Tab per scegliere qui sopra · Invio esegue')
            : anteprima?.dice ? `Invio: ${anteprima.dice}` : anteprima?.sconosciuto ? 'Non è un comando · Tab completa, ↑ ↓ scelgono' : riga.trim() ? 'Invio per eseguire · Tab completa · ↑ ↓ scelgono' : '';

    // le modifiche di URBIOS AI: in cartella e nella visita in sospeso, gli stessi posti di sempre
    const applicaAi = (campi, bozza) => onUpdateDb((prev) => ({
        ...prev,
        pazienti: prev.pazienti.map((x) => (x.id !== pid ? x : bozza ? { ...x, bozza: { ...x.bozza, ...campi }, bozzaAt: new Date().toISOString() } : { ...x, ...campi })),
    }));
    const fineAi = () => {
        setAiPaziente(false);
        stampa({ t: 'URBIOS AI chiusa. Le misure importate restano nella visita in sospeso: si rivedono e salvano dalla Nuova visita (impostazioni per cambiare aspetto).', tono: 'muted' });
    };

    const passo = guida ? `domanda ${guida.n + 1} di ${trovaComando(guida.id).campi.length}` : '';

    useEffect(() => { if (attiva) api.current = { lancia, fuoco: () => campo.current?.focus() }; });

    return (
        <>
            <main className="tm-schermo" data-via={attiva ? undefined : ''} onClick={(e) => { if (!window.getSelection()?.toString() && !e.target.closest('button, a, textarea, input, label, tr')) campo.current?.focus(); }}>
                <div className="tm-log" role="log" aria-live="polite" ref={schermo}>
                    <div className="tm-colonna">
                        <Uscita log={log} lancia={lancia} metti={(t) => { setRiga(t); campo.current?.focus(); }} pazienti={db.pazienti?.length || 0} demo={ephemeral} />
                        {incolla !== null && (
                            <div className="tm-incolla">
                                <textarea
                                    ref={campo} value={incolla} rows={8} aria-label="Risposta dell’AI" placeholder="Incolla qui la risposta"
                                    onChange={(e) => setIncolla(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === 'Escape') chiudiIncolla(''); if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); chiudiIncolla(incolla); } }}
                                />
                                <button onClick={() => chiudiIncolla(incolla)} disabled={!incolla.trim()}>Fatto (⌘ Invio)</button>
                                <button onClick={() => chiudiIncolla('')}>Lascia perdere (Esc)</button>
                            </div>
                        )}
                        <div ref={fondo} />
                    </div>
                </div>

                {incolla === null && (
                    <div className="tm-basso">
                        <div className="tm-colonna">
                            {!guida && riga.trim() && suggerimenti.length > 0 && (
                                <div className="tm-suggerimenti">
                                    {suggerimenti.map((s, i) => (
                                        <button key={s.riga} className={mosso && i === sel % suggerimenti.length ? 'on' : ''} onClick={() => scegli(s)} title={s.spiega}>{s.nome}</button>
                                    ))}
                                </div>
                            )}
                            <div className={`tm-barra ${guida ? 'chiede' : ''}`}>
                                {domanda && <p className="tm-quesito"><span>{domanda.domanda}</span><small>{passo}</small></p>}
                                <label className="tm-prompt">
                                    {guida ? <span className="tm-ps1">&gt;</span> : <Ps1 chi={p && nomePaziente(p)} />}
                                    <input
                                        ref={campo} value={riga} onChange={(e) => setRiga(e.target.value)} onKeyDown={tasti}
                                        aria-label={domanda ? domanda.domanda : 'Comando'}
                                        autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="send"
                                    />
                                </label>
                                <p className="tm-assistente">{spiega || '\u00a0'}</p>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {sopra && createPortal(<>
                {stampante && <PrintCenter patient={db.pazienti.find((x) => x.id === stampante.pid)} db={db} onUpdateDb={onUpdateDb} initial={stampante.items} onClose={() => setStampante(null)} />}
                {avviso && <AiWarning onClose={() => { setAvviso(null); stampa({ t: 'AI esterna non aperta', tono: 'muted' }); }} onAccept={() => { setAiOk(true); setAvviso(null); avviso(); }} />}
                {aiPaziente && p && (
                    <UrbiosAiModal
                        avvisato patient={p} visitDraft={p.bozza || {}} db={db} onClose={fineAi}
                        onApplyPatient={(c) => applicaAi(c, false)} onApplyDraft={(c) => applicaAi(c, true)}
                        onGoVisit={fineAi} onGoDiet={fineAi} onGoTraining={fineAi}
                    />
                )}
            </>, sopra)}
        </>
    );
};
