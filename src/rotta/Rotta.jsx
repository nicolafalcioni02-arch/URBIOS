// Rotta: quadro del paziente, piano alimentare, scheda, diario e calcoli in una schermata sola. Mappa dei file: README.md
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import './rotta.css';
import { Quadro } from './viste/Quadro';
import { Alimentazione } from './viste/Alimentazione';
import { Allenamento } from './viste/Allenamento';
import { Diario } from './viste/Diario';
import { Importa } from './viste/Importa';
import { Visita } from './pannelli/Visita';
import { Esterno } from './pannelli/Esterno';
import { Calcoli } from './pannelli/Calcoli';
import { Paziente } from './pannelli/Paziente';
import { AiEsterna, Appunto, Obiettivo, Tasti } from './pannelli/Brevi';
import { Cerca } from './ui/Cerca';
import { FONDO, Menu } from './ui/parti';
import { Altro, Calcola, Giu, Indietro, Linea, Peso, Piatto, Piu, Stampa, Testo } from './ui/icone';
import { indicatori } from './logic/quadro';
import { memoria, kcalEsterno, salvaAppunto, salvaEsterno, salvaImportazione, salvaObiettivo, togliAppunto, togliEsterno, togliImportazione, togliObiettivo, togliVoce } from './logic/memoria';
import { aggiornaDettagli, nomePiano, nuovaVersione, nuovoPiano, percentualiDa, pianiDieta, scriviObiettivi, togliPiano } from './logic/dieta';
import { esercizioDa, archivioEsercizi, aggiornaScheda, nomeScheda, nuovaScheda, salvaMassimale, schedaScelta as scelta, schedeDi, togliScheda, versioneScheda } from './logic/scheda';
import { nomePaziente } from './logic/comando';
import { giornoBreve, num, plurale } from './logic/base';
import { isExample } from '../storage/example/example';
import { applyLook, lookOf } from '../looks/looks';
import { useCompact } from '../hooks/useCompact';
import { isActive, sameDay, startOf } from '../components/agenda/agendaLogic';
import { ArchiveStatusChip } from '../components/archive/ArchiveStatusChip';
import { SettingsModal } from '../views/settings/SettingsModal';
import { AgendaView } from '../views/agenda/AgendaView';
import { Chef } from '../chef/Chef';
import { InvoicesView } from '../invoices/InvoicesView';
import { dateKey } from '../components/agenda/agendaLogic';
import { PrintCenterProvider, usePrintCenter } from '../components/reports/printCenter/PrintCenterProvider';

const mezzogiorno = () => new Date().setHours(12, 0, 0, 0);
const TAB = [['quadro', 'Quadro', Linea], ['alimentazione', 'Alimentazione', Piatto], ['allenamento', 'Allenamento', Peso], ['diario', 'Diario', Testo]];
// dove si era rimasti, paziente per paziente, finché l'app è aperta
const ricordo = { pid: null, viste: {}, scorri: {} };

const Stampante = ({ porta }) => { const c = usePrintCenter(); useEffect(() => { porta.current = c?.open; }, [c, porta]); return null; };

export const Rotta = ({ db, onUpdateDb, onSwitchArea, onExit }) => {
    const stretta = useCompact(767);
    const [oggi, setOggi] = useState(mezzogiorno);
    useEffect(() => { const id = setInterval(() => setOggi(mezzogiorno()), 60000); return () => clearInterval(id); }, []);

    // qui i colori sono quelli di Rotta anche se l'aspetto scelto per il resto dell'app è un altro
    const vivo = useRef(db); vivo.current = db;
    useLayoutEffect(() => {
        const r = document.documentElement, tieni = () => { if (r.dataset.look !== 'rotta') r.dataset.look = 'rotta'; };
        tieni();
        const o = new MutationObserver(tieni);
        o.observe(r, { attributes: true, attributeFilter: ['data-look'] });
        return () => { o.disconnect(); applyLook(lookOf(vivo.current)); };
    }, []);

    const ore = useMemo(() => { const m = new Map(); (db.agenda || []).filter((a) => a.pid && isActive(a) && sameDay(startOf(a), new Date(oggi))).sort((a, b) => startOf(a) - startOf(b)).forEach((a) => { if (!m.has(a.pid)) m.set(a.pid, startOf(a).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })); }); return m; }, [db.agenda, oggi]);
    const elenco = useMemo(() => [...(db.pazienti || [])].sort((a, b) => (ore.get(a.id) || '~').localeCompare(ore.get(b.id) || '~')), [db.pazienti, ore]);
    const [pid, setPid] = useState(() => (db.pazienti.some((x) => x.id === ricordo.pid) ? ricordo.pid : elenco[0]?.id ?? null));
    const p = db.pazienti.find((x) => x.id === pid) || elenco[0] || null;
    const [viste, setViste] = useState(ricordo.viste);
    const v = (p && viste[p.id]) || {}, tab = v.tab || 'quadro';
    useEffect(() => { ricordo.pid = p?.id ?? null; ricordo.viste = viste; }, [p?.id, viste]);
    const setV = useCallback((patch, id = p?.id) => setViste((x) => ({ ...x, [id]: { ...x[id], ...patch } })), [p?.id]);

    const [pannello, setPannello] = useState(null); // { tipo, ... }
    const [cerco, setCerco] = useState(false);
    const [fuori, setFuori] = useState(null); // 'agenda' | 'chef' | 'fatture': strumenti dello studio, montati da soli
    const [avviso, setAvviso] = useState(null);
    const [importa, setImporta] = useState(null);
    const storia = useRef([]), stampaRef = useRef(null), corpo = useRef(null);
    const chiudi = useCallback(() => setPannello(null), []);
    useEffect(() => { if (!avviso) return undefined; const id = setTimeout(() => setAvviso(null), avviso.annulla ? 8000 : 4000); return () => clearTimeout(id); }, [avviso]);

    // la posizione di lettura si ritrova tornando su un paziente o su una scheda
    const luogo = `${p?.id}|${importa ? 'importa' : tab}`;
    useLayoutEffect(() => { const el = corpo.current; if (el) el.scrollTop = ricordo.scorri[luogo] || 0; }, [luogo]);

    // ---- modifiche: una sola porta, tutto si annulla ----
    const modifica = useCallback((fn, testo, chiave) => {
        const d = vivo.current, id = p?.id, prima = d.pazienti.find((x) => x.id === id);
        if (!prima) return;
        const dopo = fn(prima);
        if (dopo === prima) return;
        const n = { ...d, pazienti: d.pazienti.map((x) => (x.id === id ? dopo : x)) };
        vivo.current = n;
        onUpdateDb((prev) => ({ ...prev, pazienti: prev.pazienti.map((x) => (x.id === id ? dopo : x)) }));
        const u = storia.current[storia.current.length - 1];
        // la battitura nello stesso campo è una modifica sola
        if (chiave && u?.chiave === chiave && u.id === id && u.dopo === prima && Date.now() - u.t < 4000) { u.dopo = dopo; u.t = Date.now(); return; }
        storia.current = [...storia.current.slice(-39), { id, prima, dopo, testo, chiave, t: Date.now() }];
        if (!chiave) setAvviso({ testo, annulla: true, k: Date.now() });
    }, [p?.id, onUpdateDb]);
    const annulla = useCallback(() => {
        const u = storia.current.pop();
        if (!u) { setAvviso({ testo: 'Non c’è altro da annullare', k: Date.now() }); return; }
        const ora = vivo.current.pazienti.find((x) => x.id === u.id);
        if (ora !== u.dopo) { storia.current = []; setAvviso({ testo: 'La cartella è cambiata altrove: non si può annullare', k: Date.now() }); return; }
        vivo.current = { ...vivo.current, pazienti: vivo.current.pazienti.map((x) => (x.id === u.id ? u.prima : x)) };
        onUpdateDb((prev) => ({ ...prev, pazienti: prev.pazienti.map((x) => (x.id === u.id ? u.prima : x)) }));
        // la modifica precedente deve combaciare con ciò che è appena tornato
        const s = storia.current[storia.current.length - 1]; if (s && s.id === u.id) s.dopo = u.prima;
        setAvviso({ testo: `Annullato: ${u.testo.charAt(0).toLowerCase()}${u.testo.slice(1)}`, k: Date.now() });
    }, [onUpdateDb]);

    // ---- cosa c'è per questo paziente: decide i dati, non un ruolo ----
    const inds = useMemo(() => (p ? indicatori(p, oggi) : []), [p, oggi]);
    const ci = useMemo(() => {
        if (!p) return {};
        const m = memoria(p);
        return { alimentazione: pianiDieta(p).length > 0 || m.esterni.some((e) => e.ambito === 'dieta'), allenamento: schedeDi(p).some((s) => !s.vuota || s.bozza) || m.esterni.some((e) => e.ambito === 'allenamento') || Object.keys(p.allenamento?.massimali || {}).length > 0, diario: m.diario.voci.length > 0 };
    }, [p]);
    const linguette = TAB.filter(([id]) => id === 'quadro' || ci[id] || tab === id);

    const vai = (id) => { setPid(id); setPannello(null); setImporta(null); setCerco(false); };
    const passo = (d) => { const i = elenco.findIndex((x) => x.id === p?.id), n = elenco[(i + d + elenco.length) % elenco.length]; if (n) vai(n.id); };
    const apriTab = (t, rif) => { setImporta(null); setV({ tab: t, ...(rif !== undefined ? { [t]: rif } : {}) }); };

    // ---- piani e schede ----
    const creaPiano = (opz = {}, testo = 'Piano nuovo') => { const [n, id] = nuovoPiano(p, opz); modifica(() => n, testo); apriTab('alimentazione', id); };
    const creaScheda = (nome = '', esercizi = []) => {
        let [n, id] = nuovaScheda(p);
        if (nome || esercizi.length) n = aggiornaScheda(n, id, (s) => ({ ...s, titolo: nome || s.titolo, weeks: esercizi.length ? s.weeks.map((w) => ({ ...w, days: w.days.map((d, i) => (i ? d : { ...d, exercises: esercizi })) })) : s.weeks }));
        modifica(() => n, 'Scheda nuova'); apriTab('allenamento', id);
    };
    const costruisci = (e) => {
        chiudi();
        if (e.ambito === 'dieta') {
            const g = { c: num(e.c), p: num(e.p), f: num(e.f) }, k = kcalEsterno(e).kcal, macro = Object.values(g).every((x) => x !== null) ? percentualiDa(g).macro : null;
            creaPiano({ kcal: k, macro, nome: e.regime && e.regime !== 'Altro' ? e.regime : '' }, 'Piano nuovo dai valori esterni');
        } else creaScheda(e.tipo && e.tipo !== 'Altro' ? e.tipo : '', (e.carichi || []).map((c) => esercizioDa({ nome: c.nome, serie: Array.from({ length: 3 }, () => ({ kg: num(c.kg) })), nota: '' }, archivioEsercizi(db))));
    };
    const usaNelPiano = ({ kcal, macro, calc }) => {
        const l = pianiDieta(p), b = l.find((x) => x.id === v.alimentazione && x.bozza) || [...l].reverse().find((x) => x.bozza);
        if (b) { modifica((q) => aggiornaDettagli(q, b.id, (d) => scriviObiettivi(d, { kcal, macro, calc })), `${Math.round(kcal)} kcal scritte in «${nomePiano(b)}»`); apriTab('alimentazione', b.id); } else creaPiano({ kcal, macro, calc }, `Piano nuovo da ${Math.round(kcal)} kcal`);
        if (stretta) chiudi();
    };
    const salvaVisita = (x, nuova) => {
        modifica((q) => {
            const altre = (q.visite || []).filter((y) => y.id !== x.id);
            if (!nuova) return { ...q, visite: q.visite.map((y) => (y.id === x.id ? x : y)) };
            // le altre schermate leggono la prima visita come la più recente: si inserisce al suo posto nel tempo
            const i = altre.findIndex((y) => String(y.data) <= String(x.data));
            return { ...q, bozza: undefined, bozzaAt: undefined, visite: i < 0 ? [...altre, x] : [...altre.slice(0, i), x, ...altre.slice(i)] };
        }, nuova ? 'Visita salvata' : 'Visita corretta');
        chiudi(); if (tab !== 'quadro') apriTab('quadro');
        setV({ quadro: { ...v.quadro, al: undefined } });
    };
    // una visita con un piano dentro resta come contenitore del piano: si tolgono le misure? No: si elimina solo se è sola
    const eliminaVisita = (x) => { if ((x.dettagli?.diet_plan_data || []).length) { setAvviso({ testo: 'Questa visita contiene un piano alimentare: prima si elimina il piano', k: Date.now() }); return; } modifica((q) => ({ ...q, visite: q.visite.filter((y) => y.id !== x.id) }), 'Visita eliminata'); chiudi(); };

    // la stampa parte da ciò che si sta guardando
    const pianoAperto = p && tab === 'alimentazione' ? (pianiDieta(p).find((x) => x.id === v.alimentazione) || pianiDieta(p).slice(-1)[0]) : null, schedaAperta = p && tab === 'allenamento' ? scelta(p, v.allenamento) : null;
    const aperto = pianoAperto?.giorni.length ? [{ type: 'dieta', visitId: pianoAperto.id }] : schedaAperta && !schedaAperta.vuota ? [{ type: 'training', schedaId: schedaAperta.id }] : null;
    const apri = (tipo, dati = {}) => {
        if (tipo === 'dieta') return creaPiano();
        if (tipo === 'scheda') return creaScheda();
        if (tipo === 'importa') { chiudi(); return setImporta({ k: Date.now() }); }
        if (tipo === 'stampa') { chiudi(); return stampaRef.current?.(aperto || null); }
        if (stretta) setAvviso(null); // sul telefono coprirebbe i campi
        return setPannello({ tipo, ...dati, k: Date.now() });
    };
    const aggiungi = [
        { id: 'visita', nome: 'Visita e misure', tasto: 'V', altri: ['nuova visita', 'peso', 'pliche', 'bia', 'circonferenze'], fai: () => apri('visita') },
        { id: 'dieta', nome: 'Piano alimentare', altri: ['dieta', 'nuovo piano', 'menù'], fai: () => apri('dieta') },
        { id: 'scheda', nome: 'Scheda di allenamento', altri: ['nuova scheda', 'programma'], fai: () => apri('scheda') },
        { id: 'esterno', nome: 'Dato di un professionista esterno', sotto: 'alimentazione o allenamento', tasto: 'E', altri: ['esterno', 'altro professionista'], fai: () => apri('esterno', { ambito: ci.alimentazione && !ci.allenamento ? 'allenamento' : ci.allenamento && !ci.alimentazione ? 'dieta' : 'allenamento' }) },
        { id: 'importa', nome: 'Diario del paziente', sotto: 'da testo o da file', tasto: 'I', altri: ['importa', 'incolla'], fai: () => apri('importa') },
        { id: 'obiettivo', nome: 'Obiettivo', altri: ['traguardo'], fai: () => apri('obiettivo') },
        { id: 'appunto', nome: 'Appunto', altri: ['nota'], fai: () => apri('appunto') },
    ];
    const altroVoci = [
        ...(p ? [{ id: 'paziente', nome: 'Dati del paziente', altri: ['anagrafica', 'sesso', 'nascita'], fai: () => apri('paziente') }] : []),
        { id: 'nuovo', nome: 'Nuovo paziente', fai: () => apri('nuovo') },
        ...(p ? [{ id: 'ai', nome: 'AI esterna', altri: ['ponte', 'chat'], fai: () => apri('ai') }] : []),
        { id: 'tasti', nome: 'Scorciatoie', tasto: '?', fai: () => apri('tasti') },
        { id: 'imp', nome: 'Impostazioni', fai: () => apri('impostazioni') },
        { id: 'agenda', nome: 'Agenda', altri: ['appuntamenti', 'calendario'], fai: () => setFuori('agenda') },
        { id: 'chef', nome: 'Chef', altri: ['cucina', 'menù', 'ricette'], fai: () => setFuori('chef') },
        { id: 'fatture', nome: 'Fatture', altri: ['contabilità', 'conti', 'spese'], fai: () => setFuori('fatture') },
        ...(onSwitchArea ? [{ id: 'area', nome: 'Cambia area', fai: onSwitchArea }] : []),
        ...(onExit ? [{ id: 'esci', nome: 'Esci', fai: onExit }] : []),
    ];
    const voci = [...(p ? [...linguette.map(([id, nome]) => ({ id: `t-${id}`, nome, sotto: 'apri', fai: () => apriTab(id) })), ...aggiungi.map((x) => ({ ...x, sotto: x.sotto || 'aggiungi' }))] : []), { id: 'calcoli', nome: 'Calcoli', tasto: 'C', altri: ['fabbisogno', 'mifflin', 'macro', 'massimale', 'laf', 'imc', 'idratazione', 'equivalenze'], fai: () => apri('calcoli') }, ...(p ? [{ id: 'stampa', nome: 'Stampa', tasto: 'P', altri: ['consegna', 'pdf'], fai: () => apri('stampa') }] : []), ...altroVoci];
    const scegli = (x) => {
        setCerco(false);
        if (x.tipo === 'paziente') return vai(x.pid);
        if (x.tipo === 'misura') return p && apri('visita', { inizio: { [x.campo]: x.valore } });
        if (x.tipo === 'massimale') return apri('calcoli', { quale: 'massimale', esercizio: x.esercizio, kg: x.kg, reps: x.reps });
        return x.fai();
    };

    // ---- tastiera ----
    const stato = useRef({});
    stato.current = { cerco, pannello, importa, fuori };
    useEffect(() => {
        const giu = (e) => {
            const s = stato.current;
            if (s.fuori || s.pannello?.tipo === 'impostazioni' || document.querySelector('.pc-main, .report-overlay')) return;
            const cmd = e.metaKey || e.ctrlKey, scrive = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
            if (cmd && e.key.toLowerCase() === 'k') { e.preventDefault(); setCerco(true); return; }
            if (e.key === 'Escape' && !e.defaultPrevented) { if (s.cerco) setCerco(false); else if (s.pannello) chiudi(); return; }
            if (cmd && e.key.toLowerCase() === 'z' && !e.shiftKey && !(scrive && s.importa)) { e.preventDefault(); if (scrive) e.target.blur(); annulla(); return; }
            if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); passo(e.key === 'ArrowDown' ? 1 : -1); return; }
            if (scrive || cmd || e.altKey || s.cerco) return;
            const k = e.key.toLowerCase(), t = linguette[Number(k) - 1];
            if (t && p) { e.preventDefault(); apriTab(t[0]); return; }
            const a = { v: 'visita', e: 'esterno', i: 'importa', c: 'calcoli', p: 'stampa', '?': 'tasti' }[k];
            if (a && (p || a === 'calcoli' || a === 'tasti')) { e.preventDefault(); (voci.find((x) => x.id === a) || { fai: () => apri(a) }).fai(); }
        };
        window.addEventListener('keydown', giu);
        return () => window.removeEventListener('keydown', giu);
    });

    // agenda, cucina e fatture sono dello studio, non del paziente: si aprono intere e un paziente aperto da lì torna qui
    if (fuori) {
        const qui = { db, onUpdateDb, onBack: () => setFuori(null), onOpenPatient: (id) => { setFuori(null); vai(id); } };
        return (
            <div className="rt-tutto">
                {fuori === 'agenda' ? <AgendaView {...qui} initial={{ date: dateKey(new Date()) }} onOpenSettings={() => apri('impostazioni')} /> : fuori === 'chef' ? <Chef {...qui} /> : <InvoicesView {...qui} />}
                {fuori === 'agenda' && stretta && <button className="rt-torna" onClick={qui.onBack}><Indietro size={16} />Rotta</button>}
                {pannello?.tipo === 'impostazioni' && <SettingsModal db={db} onUpdateDb={onUpdateDb} onClose={chiudi} />}
            </div>
        );
    }

    const T = pannello?.tipo;
    return (
        <PrintCenterProvider patient={p} db={db} onUpdateDb={onUpdateDb}>
            <Stampante porta={stampaRef} />
            <div className={`rt ${pannello && T !== 'impostazioni' ? 'con-pannello' : ''}`}>
                <header className="rt-testata">
                    <button className="rt-chi" onClick={() => setCerco(true)} title="Cambia paziente (⌘K)" aria-label={p ? `${nomePaziente(p)}, cambia paziente` : 'Cerca un paziente'}><b>{p ? nomePaziente(p) : 'Rotta'}</b><Giu size={17} /></button>
                    {p && !importa && linguette.length > 1 && <nav aria-label="Sezioni">{linguette.map(([id, t, I]) => <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => apriTab(id)}><I size={19} /><span>{t}</span></button>)}</nav>}
                    <div className="rt-strumenti">
                        {p && <Menu destra classe="rt-b pieno" titolo="Aggiungi" voci={aggiungi}><Piu size={17} /><span>Aggiungi</span></Menu>}
                        <button className="rt-b" aria-pressed={T === 'calcoli'} onClick={() => (T === 'calcoli' ? chiudi() : apri('calcoli'))} title="Calcoli (C)" aria-label="Calcoli"><Calcola size={17} /><span>Calcoli</span></button>
                        {p && <button className="rt-b" onClick={() => apri('stampa')} title="Stampa e consegna (P)" aria-label="Stampa"><Stampa size={17} /><span>Stampa</span></button>}
                        <ArchiveStatusChip orb />
                        <Menu destra classe="rt-ic" titolo="Altro" voci={altroVoci.map((x) => ({ ...x, grave: x.id === 'esci' }))}><Altro /></Menu>
                    </div>
                </header>

                <main ref={corpo} className="rt-corpo" onScroll={(e) => { ricordo.scorri[luogo] = e.currentTarget.scrollTop; }}>
                    <div className="rt-pagina" key={luogo}>
                        {!p ? <div className="rt-vuoto"><h1>Il primo paziente.</h1><p className="rt-sottof">Bastano il nome o il cognome.</p><button className="rt-b pieno" onClick={() => apri('nuovo')}>Nuovo paziente</button></div>
                            : importa ? <Importa key={importa.k} p={p} db={db} demo={isExample(p) || import.meta.env.DEV} onChiudi={() => setImporta(null)} onImporta={(x) => { modifica((q) => salvaImportazione(q, x).p, `${plurale(x.voci.length, 'voce importata', 'voci importate')}`); setImporta(null); setV({ tab: 'diario', diario: undefined }); }} />
                                : tab === 'alimentazione' ? <Alimentazione p={p} db={db} scelto={v.alimentazione} setScelto={(id) => setV({ alimentazione: id })} modifica={modifica} nuovo={() => creaPiano()} versione={(x) => { const [n, id] = nuovaVersione(p, x); modifica(() => n, 'Nuova versione del piano'); setV({ alimentazione: id }); }} apri={apri} elimina={(x) => { modifica((q) => togliPiano(q, x), `«${nomePiano(x)}» eliminato`); setV({ alimentazione: undefined }); }} />
                                    : tab === 'allenamento' ? <Allenamento p={p} db={db} scelto={v.allenamento} setScelto={(id) => setV({ allenamento: id })} modifica={modifica} nuova={() => creaScheda()} versione={(x) => { const [n, id] = versioneScheda(p, x.id); modifica(() => n, 'Nuova versione della scheda'); setV({ allenamento: id }); }} apri={apri} elimina={(x) => { modifica((q) => togliScheda(q, x.id), `«${nomeScheda(x)}» eliminata`); setV({ allenamento: undefined }); }} />
                                        : tab === 'diario' ? <Diario p={p} scelto={v.diario} importa={() => apri('importa')} togliImportazione={(i) => modifica((q) => togliImportazione(q, i.id), `Importazione del ${giornoBreve(i.quando)} annullata`)} togliVoce={(id) => modifica((q) => togliVoce(q, id), 'Voce tolta')} />
                                            : <Quadro p={p} oggi={oggi} stato={v.quadro || {}} setStato={(x) => setV({ quadro: { ...v.quadro, ...x } })} apri={apri} vai={apriTab} togliAppunto={(id) => modifica((q) => togliAppunto(q, id), 'Appunto tolto')} />}
                        {p && <p className="rt-fondo">{FONDO}</p>}
                    </div>
                </main>

                {T === 'visita' && <Visita key={pannello.k} p={p} visitaId={pannello.visita} inizio={pannello.inizio} onChiudi={chiudi} onSalva={salvaVisita} onElimina={eliminaVisita} onBozza={(d) => modifica((q) => ({ ...q, bozza: d, bozzaAt: new Date().toISOString() }), 'Misure in sospeso modificate', 'bozza')} />}
                {T === 'esterno' && <Esterno key={pannello.k} p={p} id={pannello.id} ambito={pannello.ambito} onChiudi={chiudi} onSalva={(e) => { modifica((q) => salvaEsterno(q, e), 'Dato esterno salvato'); chiudi(); }} onElimina={(e) => { modifica((q) => togliEsterno(q, e.id), 'Dato esterno tolto'); chiudi(); }} onCostruisci={costruisci} />}
                {T === 'calcoli' && <Calcoli key={`${pannello.k}${p?.id}`} p={p} db={db} vista={tab} inizio={pannello} onChiudi={chiudi} onUsa={usaNelPiano} onMassimale={p ? (n, kg, m) => modifica((q) => salvaMassimale(q, n, kg, m), `Massimale di ${n} salvato`) : null} />}
                {T === 'obiettivo' && <Obiettivo key={pannello.k} p={p} inds={inds} ind={pannello.ind} onChiudi={chiudi} onSalva={(o) => { modifica((q) => salvaObiettivo(q, o), 'Obiettivo salvato'); chiudi(); }} onTogli={(k) => { modifica((q) => togliObiettivo(q, k), 'Obiettivo tolto'); chiudi(); }} />}
                {T === 'appunto' && <Appunto key={pannello.k} onChiudi={chiudi} onSalva={(t, o) => { modifica((q) => salvaAppunto(q, t, o), 'Appunto salvato'); chiudi(); }} />}
                {T === 'ai' && <AiEsterna key={pannello.k} p={p} db={db} attivo={!!db.rotta?.ponte} onAttiva={(x) => onUpdateDb((prev) => ({ ...prev, rotta: { ...prev.rotta, ponte: x } }))} onChiudi={chiudi} onNota={(t, o) => { modifica((q) => salvaAppunto(q, t, o), 'Risposta salvata come appunto'); chiudi(); setV({ tab: 'quadro', quadro: { ...v.quadro, modo: 'storico' } }); }} />}
                {T === 'tasti' && <Tasti onChiudi={chiudi} />}
                {T === 'nuovo' && <Paziente onChiudi={chiudi} onSalva={(n) => { onUpdateDb((prev) => ({ ...prev, pazienti: [...prev.pazienti, n] })); vai(n.id); }} />}
                {T === 'paziente' && <Paziente key={p.id} p={p} onChiudi={chiudi} onSalva={(d) => { modifica((q) => ({ ...q, ...d }), 'Dati del paziente modificati'); chiudi(); }} />}
                {T === 'impostazioni' && <SettingsModal db={db} onUpdateDb={onUpdateDb} onClose={chiudi} />}

                {cerco && <Cerca pazienti={elenco} voci={voci} ore={ore} onScegli={scegli} onChiudi={() => setCerco(false)} />}
                {avviso && <div className="rt-avviso" role="status" key={avviso.k}><span>{avviso.testo}</span>{avviso.annulla && <button onClick={annulla}>Annulla</button>}</div>}
            </div>
        </PrintCenterProvider>
    );
};
