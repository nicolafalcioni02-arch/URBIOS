// Rotta: la figura e la riga. Una persona disegnata dalle sue misure e un solo posto in cui scrivere. Idea e regole: PROGETTO.md; mappa dei file: README.md
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import './rotta.css';
import { Gente } from './viste/Gente';
import { Persona } from './viste/Persona';
import { Cibo } from './viste/Cibo';
import { Lavoro } from './viste/Lavoro';
import { Tempo } from './viste/Tempo';
import { Diario } from './viste/Diario';
import { Importa } from './viste/Importa';
import { Esterno } from './pannelli/Esterno';
import { Calcoli } from './pannelli/Calcoli';
import { Paziente } from './pannelli/Paziente';
import { AiEsterna, Obiettivo, Tasti } from './pannelli/Brevi';
import { Riga } from './ui/Riga';
import { Sagoma } from './ui/Figura';
import { FONDO, FONDO_BREVE, Menu } from './ui/parti';
import { Altro, Indietro } from './ui/icone';
import { indicatori } from './logic/quadro';
import { capisci, leggiMisure } from './logic/riga';
import { corpi, scriviVisita, visitaDiOggi } from './logic/visita';
import { memoria, kcalEsterno, salvaAppunto, salvaEsterno, salvaImportazione, salvaObiettivo, togliAppunto, togliEsterno, togliImportazione, togliObiettivo, togliVoce } from './logic/memoria';
import { aggiornaDettagli, nomePiano, nuovaVersione, nuovoPiano, percentualiDa, pianiDieta, scriviObiettivi, togliPiano } from './logic/dieta';
import { esercizioDa, archivioEsercizi, aggiornaScheda, nomeScheda, nuovaScheda, salvaMassimale, schedaScelta as scelta, schedeDi, togliScheda, versioneScheda } from './logic/scheda';
import { nomePaziente } from './logic/comando';
import { etaAl, giornoBreve, it, num, plurale, sessoDi } from './logic/base';
import { isExample } from '../storage/example/example';
import { applyLook, lookOf } from '../looks/looks';
import { useCompact } from '../hooks/useCompact';
import { dateKey, isActive, sameDay, startOf } from '../components/agenda/agendaLogic';
import { ArchiveStatusChip } from '../components/archive/ArchiveStatusChip';
import { SettingsModal } from '../views/settings/SettingsModal';
import { AgendaView } from '../views/agenda/AgendaView';
import { Chef } from '../chef/Chef';
import { InvoicesView } from '../invoices/InvoicesView';
import { PrintCenterProvider, usePrintCenter } from '../components/reports/printCenter/PrintCenterProvider';

const mezzogiorno = () => new Date().setHours(12, 0, 0, 0);
// dove si era rimasti, persona per persona, finché l'app è aperta
const ricordo = { pid: null, viste: {}, scorri: {} };

const Stampante = ({ porta }) => { const c = usePrintCenter(); useEffect(() => { porta.current = c?.open; }, [c, porta]); return null; };

// cosa c'è per una persona: quali viste hanno qualcosa da mostrare
const contenuti = (p) => {
    if (!p) return {};
    const m = memoria(p);
    return { cibo: pianiDieta(p).length > 0 || m.esterni.some((e) => e.ambito === 'dieta'), lavoro: schedeDi(p).some((s) => !s.vuota || s.bozza) || m.esterni.some((e) => e.ambito === 'allenamento') || Object.keys(p.allenamento?.massimali || {}).length > 0, diario: m.diario.voci.length > 0, tempo: corpi(p).length + pianiDieta(p).length + schedeDi(p).length + m.esterni.length + m.appunti.length + m.diario.voci.length > 0 };
};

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

    // chi ha appuntamento oggi viene prima, poi chi è stato visto più di recente
    const ore = useMemo(() => { const m = new Map(); (db.agenda || []).filter((a) => a.pid && isActive(a) && sameDay(startOf(a), new Date(oggi))).sort((a, b) => startOf(a) - startOf(b)).forEach((a) => { if (!m.has(a.pid)) m.set(a.pid, startOf(a).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })); }); return m; }, [db.agenda, oggi]);
    const elenco = useMemo(() => { const u = new Map((db.pazienti || []).map((x) => [x.id, (x.visite || []).reduce((a, v) => (String(v.data) > a ? String(v.data) : a), '')])); return [...(db.pazienti || [])].sort((a, b) => (ore.get(a.id) || '~').localeCompare(ore.get(b.id) || '~') || u.get(b.id).localeCompare(u.get(a.id)) || nomePaziente(a).localeCompare(nomePaziente(b), 'it')); }, [db.pazienti, ore]);
    const [pid, setPid] = useState(() => (db.pazienti.some((x) => x.id === ricordo.pid) ? ricordo.pid : null)); // null = la gente
    const p = db.pazienti.find((x) => x.id === pid) || null;
    const [viste, setViste] = useState(ricordo.viste);
    const v = (p && viste[p.id]) || {}, dove = !p ? 'gente' : v.dove || 'persona';
    useEffect(() => { ricordo.pid = p?.id ?? null; ricordo.viste = viste; }, [p?.id, viste]);
    const setV = useCallback((patch, id = p?.id) => setViste((x) => ({ ...x, [id]: { ...x[id], ...patch } })), [p?.id]);

    const [testo, setTesto] = useState('');
    const [pannello, setPannello] = useState(null); // { tipo, ... }
    const [fuori, setFuori] = useState(null); // 'agenda' | 'chef' | 'fatture': strumenti dello studio, montati da soli
    const [avviso, setAvviso] = useState(null);
    const [importa, setImporta] = useState(null);
    const storia = useRef([]), stampaRef = useRef(null), corpo = useRef(null), riga = useRef(null);
    const chiudi = useCallback(() => setPannello(null), []);
    const avvisa = useCallback((t) => setAvviso({ testo: t, k: Date.now() }), []);
    useEffect(() => { if (!avviso) return undefined; const id = setTimeout(() => setAvviso(null), avviso.annulla ? 8000 : 4000); return () => clearTimeout(id); }, [avviso]);

    // la posizione di lettura si ritrova tornando
    const luogo = `${p?.id}|${importa ? 'importa' : dove}`;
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

    // ---- cosa c'è per questa persona: decidono i dati, non un ruolo ----
    const inds = useMemo(() => (p ? indicatori(p, oggi) : []), [p, oggi]);
    const ci = useMemo(() => contenuti(p), [p]);

    // dall'elenco si arriva sempre al quadro; passando alla persona accanto resta la vista in uso
    const apriPersona = useCallback((id, d = 'persona') => { setPid(id); setViste((x) => ({ ...x, [id]: { ...x[id], dove: d, aperta: false } })); setPannello(null); setImporta(null); setTesto(''); }, []);
    const gente = () => { setPid(null); setPannello(null); setImporta(null); setTesto(''); };
    const passo = (d) => { const i = elenco.findIndex((x) => x.id === p?.id), n = elenco[(i + d + elenco.length) % elenco.length]; if (n) apriPersona(n.id, contenuti(n)[dove] ? dove : 'persona'); };
    const vai = (t, rif) => {
        setImporta(null);
        if (t === 'esterno') return setPannello({ tipo: 'esterno', id: rif, k: Date.now() });
        if (t === 'misure') return setV({ dove: 'persona', aperta: true, visita: rif });
        return setV({ dove: t, ...(t === 'persona' ? { aperta: false } : {}), ...(rif !== undefined ? { [t]: rif } : {}) });
    };

    // ---- piani e schede ----
    const creaPiano = (opz = {}, nome = 'Piano nuovo') => { const [n, id] = nuovoPiano(p, opz); modifica(() => n, nome); vai('cibo', id); };
    const creaScheda = (nome = '', esercizi = [], sedute = 1) => {
        let [n, id] = nuovaScheda(p, sedute);
        if (nome || esercizi.length) n = aggiornaScheda(n, id, (s) => ({ ...s, titolo: nome || s.titolo, weeks: esercizi.length ? s.weeks.map((w) => ({ ...w, days: w.days.map((d, i) => (i ? d : { ...d, exercises: esercizi })) })) : s.weeks }));
        modifica(() => n, 'Scheda nuova'); vai('lavoro', id);
    };
    const costruisci = (e) => {
        chiudi();
        if (e.ambito === 'dieta') {
            const g = { c: num(e.c), p: num(e.p), f: num(e.f) }, k = kcalEsterno(e).kcal, macro = Object.values(g).every((x) => x !== null) ? percentualiDa(g).macro : null;
            creaPiano({ kcal: k, macro, nome: e.regime && e.regime !== 'Altro' ? e.regime : '' }, 'Piano nuovo dai valori esterni');
        } else creaScheda(e.tipo && e.tipo !== 'Altro' ? e.tipo : '', (e.carichi || []).map((c) => esercizioDa({ nome: c.nome, serie: Array.from({ length: 3 }, () => ({ kg: num(c.kg) })), nota: '' }, archivioEsercizi(db))), Math.min(7, Math.max(1, Math.round(num(e.sedute) || 1))));
    };
    const usaNelPiano = ({ kcal, macro, calc }) => {
        const l = pianiDieta(p), b = l.find((x) => x.id === v.cibo && x.bozza) || [...l].reverse().find((x) => x.bozza);
        if (b) { modifica((q) => aggiornaDettagli(q, b.id, (d) => scriviObiettivi(d, { kcal, macro, calc })), `${Math.round(kcal)} kcal scritte in «${nomePiano(b)}»`); vai('cibo', b.id); } else creaPiano({ kcal, macro, calc }, `Piano nuovo da ${Math.round(kcal)} kcal`);
        if (stretta) chiudi();
    };

    // la stampa parte da ciò che si sta guardando
    const pianoAperto = dove === 'cibo' ? pianiDieta(p).find((x) => x.id === v.cibo) || pianiDieta(p).slice(-1)[0] : null, schedaAperta = dove === 'lavoro' ? scelta(p, v.lavoro) : null;
    const daStampare = pianoAperto?.giorni.length ? [{ type: 'dieta', visitId: pianoAperto.id }] : schedaAperta && !schedaAperta.vuota ? [{ type: 'training', schedaId: schedaAperta.id }] : null;
    const apri = (tipo, dati = {}) => {
        if (tipo === 'importa') { chiudi(); return setImporta({ k: Date.now(), ...dati }); }
        if (tipo === 'stampa') { chiudi(); return stampaRef.current?.(daStampare); }
        if (stretta) setAvviso(null); // sul telefono coprirebbe i campi
        return setPannello({ tipo, ...dati, k: Date.now() });
    };

    // ---- la riga: tutto ciò che si può fare ha un nome che si può scrivere. `subito` = compare già a riga vuota ----
    const PAROLE = p ? [['cibo', 'Piano', ci.cibo], ['lavoro', 'Scheda', ci.lavoro], ['tempo', 'Tempo', ci.tempo], ['diario', 'Diario', ci.diario]].filter(([k, , c]) => c || k === dove) : [];
    const voci = [
        ...(p ? [
            { id: 'visita', nome: 'Visita di oggi', sotto: 'misure sulla figura', subito: true, altri: ['nuova visita', 'misure', 'pliche', 'bia', 'circonferenze'], fai: () => { const o = visitaDiOggi(p); setImporta(null); setV({ dove: 'persona', aperta: true, visita: o && corpi(p).some((x) => x.id === o.id) ? o.id : 'nuova', nasce: Date.now() }); } },
            { id: 'dieta', nome: 'Nuovo piano alimentare', sotto: 'una giornata da riempire', subito: true, altri: ['dieta', 'nuovo piano', 'menù'], fai: () => creaPiano() },
            { id: 'scheda', nome: 'Nuova scheda', sotto: 'una seduta da riempire', subito: true, altri: ['nuova scheda', 'programma'], fai: () => creaScheda() },
            { id: 'esterno', nome: 'Dato di un altro professionista', sotto: 'alimentazione o allenamento', subito: true, altri: ['esterno', 'professionista esterno'], fai: () => apri('esterno', { ambito: ci.lavoro && !ci.cibo ? 'dieta' : 'allenamento' }) },
            { id: 'importa', nome: 'Diario della persona', sotto: 'da testo o da file', subito: true, altri: ['importa', 'incolla', 'diario'], fai: () => apri('importa') },
            ...PAROLE.map(([k, n]) => ({ id: `v-${k}`, nome: n, sotto: 'apri', altri: { cibo: ['alimentazione', 'dieta'], lavoro: ['allenamento'], tempo: ['storico', 'andamento', 'nel tempo'], diario: [] }[k], fai: () => vai(k) })),
            { id: 'obiettivo', nome: 'Obiettivo', sotto: 'un valore scritto da te', altri: ['traguardo'], fai: () => apri('obiettivo') },
            { id: 'stampa', nome: 'Stampa', altri: ['consegna', 'pdf'], fai: () => apri('stampa') },
            { id: 'paziente', nome: 'Dati della persona', altri: ['anagrafica', 'sesso', 'nascita'], fai: () => apri('paziente') },
            { id: 'ai', nome: 'AI esterna', altri: ['ponte', 'chat'], fai: () => apri('ai') },
        ] : []),
        { id: 'calcoli', nome: 'Calcoli', altri: ['fabbisogno', 'mifflin', 'macro', 'massimale', 'laf', 'imc', 'idratazione', 'equivalenze', 'zone'], fai: () => apri('calcoli') },
        { id: 'nuovo', nome: 'Nuova persona', subito: !p, altri: ['nuovo paziente', 'aggiungi paziente'], fai: () => apri('nuovo') },
        { id: 'agenda', nome: 'Agenda', altri: ['appuntamenti', 'calendario'], fai: () => setFuori('agenda') },
        { id: 'chef', nome: 'Chef', altri: ['cucina', 'ricette'], fai: () => setFuori('chef') },
        { id: 'fatture', nome: 'Fatture', altri: ['contabilità', 'conti', 'spese'], fai: () => setFuori('fatture') },
        { id: 'tasti', nome: 'Come si scrive', altri: ['scorciatoie', 'aiuto'], fai: () => apri('tasti') },
        { id: 'imp', nome: 'Impostazioni', fai: () => apri('impostazioni') },
        ...(onSwitchArea ? [{ id: 'area', nome: 'Cambia area', fai: onSwitchArea }] : []),
        ...(onExit ? [{ id: 'esci', nome: 'Esci', fai: onExit }] : []),
    ];
    const capite = capisci(testo, { pazienti: elenco, voci, conPaziente: !!p }), letta = useMemo(() => (p && testo ? leggiMisure(testo).misure : null), [p, testo]);
    const fai = (x) => {
        setTesto('');
        if (x.tipo === 'paziente') return apriPersona(x.pid);
        if (x.tipo === 'misure') {
            const o = visitaDiOggi(p), nota = x.resto ? { note: [o?.note, x.resto].filter(Boolean).join('\n') } : {};
            let id; modifica((q) => { const r = scriviVisita(q, null, { ...x.misure, ...nota }); id = r[1]; return r[0]; }, 'Scritto nella visita di oggi');
            setV({ visita: id, dove: 'persona' }); return setImporta(null);
        }
        if (x.tipo === 'nota') return modifica((q) => salvaAppunto(q, x.nome.slice(1, -1)), 'Nota scritta');
        if (x.tipo === 'esterno') return apri('esterno', { dati: x.dati });
        if (x.tipo === 'massimale') return apri('calcoli', { quale: 'massimale', esercizio: x.esercizio, kg: x.kg, reps: x.reps });
        return x.fai();
    };
    const incolla = (t) => { if (!p) return avvisa('Prima apri la persona a cui appartiene questo testo'); setTesto(''); return apri('importa', { inizio: t }); };

    // ---- tastiera: una lettera qualsiasi comincia a scrivere nella riga ----
    const stato = useRef({});
    stato.current = { pannello, importa, fuori, dove, v, testo };
    useEffect(() => {
        const giu = (e) => {
            const s = stato.current;
            if (s.fuori || s.pannello?.tipo === 'impostazioni' || document.querySelector('.pc-main, .report-overlay')) return;
            const cmd = e.metaKey || e.ctrlKey, scrive = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
            if (cmd && e.key.toLowerCase() === 'k') { e.preventDefault(); riga.current?.focus(); riga.current?.select(); return; }
            if (cmd && e.key.toLowerCase() === 'p' && p) { e.preventDefault(); apri('stampa'); return; }
            if (cmd && e.key.toLowerCase() === 'z' && !e.shiftKey && !(scrive && (s.importa || s.testo))) { e.preventDefault(); if (scrive) e.target.blur(); annulla(); return; }
            if (e.key === 'Escape' && !e.defaultPrevented) { if (s.pannello) chiudi(); else if (scrive) e.target.blur(); else if (s.importa) setImporta(null); else if (s.dove !== 'persona' && s.dove !== 'gente') vai('persona'); else if (s.v.aperta) setV({ aperta: false }); else if (p) gente(); return; }
            if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && p) { e.preventDefault(); passo(e.key === 'ArrowRight' ? 1 : -1); return; }
            if (e.altKey && /^Digit[1-5]$/.test(e.code) && p) { const k = ['persona', 'cibo', 'lavoro', 'tempo', 'diario'][+e.code.slice(5) - 1]; e.preventDefault(); if (k === 'persona' || ci[k]) vai(k); return; }
            if (scrive || cmd || e.altKey || s.pannello || s.importa || e.key.length !== 1 || e.key === ' ') return;
            riga.current?.focus();
        };
        window.addEventListener('keydown', giu);
        return () => window.removeEventListener('keydown', giu);
    });
    useEffect(() => { const f = (e) => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || stato.current.pannello || stato.current.importa || stato.current.fuori) return; const t = e.clipboardData?.getData('text') || ''; if (t.trim().includes('\n')) { e.preventDefault(); incolla(t); } }; window.addEventListener('paste', f); return () => window.removeEventListener('paste', f); });

    // agenda, cucina e fatture sono dello studio: si aprono intere, e una persona aperta da lì torna qui
    if (fuori) {
        const qui = { db, onUpdateDb, onBack: () => setFuori(null), onOpenPatient: (id) => { setFuori(null); apriPersona(id); } };
        return (
            <div className="rt-tutto">
                {fuori === 'agenda' ? <AgendaView {...qui} initial={{ date: dateKey(new Date()) }} onOpenSettings={() => apri('impostazioni')} /> : fuori === 'chef' ? <Chef {...qui} /> : <InvoicesView {...qui} />}
                {fuori === 'agenda' && stretta && <button className="rt-torna" onClick={qui.onBack}><Indietro size={16} />Rotta</button>}
                {pannello?.tipo === 'impostazioni' && <SettingsModal db={db} onUpdateDb={onUpdateDb} onClose={chiudi} />}
            </div>
        );
    }

    const T = pannello?.tipo, c = p && corpi(p).slice(-1)[0], inCasa = dove === 'persona' && !importa, ip = elenco.findIndex((x) => x.id === p?.id), dopo = p && elenco.length > 1 ? elenco[(ip + 1) % elenco.length] : null;
    const eta = p && etaAl(p), di = (id) => () => voci.find((x) => x.id === id)?.fai();
    return (
        <PrintCenterProvider patient={p} db={db} onUpdateDb={onUpdateDb}>
            <Stampante porta={stampaRef} />
            <div className={`rt ${pannello && T !== 'impostazioni' ? 'con-pannello' : ''}`} data-dove={importa ? 'importa' : dove}>
                <header className="rt-testata">
                    {p ? (
                        <div className="chi">
                            {(!inCasa || v.aperta) && <button className="casa" onClick={() => { setImporta(null); vai('persona'); }} aria-label={`Torna alla figura di ${nomePaziente(p)}`} title="Torna alla figura"><Sagoma corpo={c} sesso={sessoDi(p)} h={stretta ? 44 : 60} passo={0.05} /></button>}
                            <span><button className="nome" onClick={gente} title="Tutte le persone">{nomePaziente(p)}</button><button className="dati" onClick={() => apri('paziente')} title="Dati della persona">{[eta !== null && `${eta} anni`, c?.statura && `${it(c.statura, 1)} cm`].filter(Boolean).join(', ') || 'aggiungi età e sesso'}</button></span>
                        </div>
                    ) : <div className="chi"><span><b className="nome">{new Date(oggi).toLocaleDateString('it-IT', { weekday: stretta ? 'short' : 'long', day: 'numeric', month: 'long' })}</b><small className="dati">{ore.size ? `${plurale(ore.size, 'persona', 'persone')} oggi, ${it(elenco.length)} in tutto` : plurale(elenco.length, 'persona', 'persone')}</small></span></div>}
                    <div className="oltre">
                        {dopo && <button className="rt-dopo" onClick={() => passo(1)} title="Persona successiva"><small>{ore.get(dopo.id) || 'poi'}</small><span>{nomePaziente(dopo)}</span></button>}
                        <ArchiveStatusChip orb />
                        <Menu destra classe="rt-ic" titolo="Studio e impostazioni" voci={['nuovo', 'paziente', 'agenda', 'chef', 'fatture', 'ai', 'tasti', 'imp', 'area', 'esci'].map((id) => voci.find((x) => x.id === id)).filter(Boolean).map((x) => ({ nome: x.nome, fai: x.fai }))}><Altro /></Menu>
                    </div>
                </header>

                <main ref={corpo} className="rt-corpo" onScroll={(e) => { ricordo.scorri[luogo] = e.currentTarget.scrollTop; }}>
                    <div className="rt-pagina" key={dove === 'persona' && !importa ? 'persona' : luogo}>
                        {!p ? <Gente pazienti={elenco} ore={ore} filtro={testo} onApri={apriPersona} nuovo={() => apri('nuovo')} />
                            : importa ? <Importa key={importa.k} p={p} db={db} inizio={importa.inizio} demo={isExample(p) || import.meta.env?.DEV} onChiudi={() => setImporta(null)} onImporta={(x) => { modifica((q) => salvaImportazione(q, x).p, `${plurale(x.voci.length, 'voce importata', 'voci importate')}`); setImporta(null); setV({ dove: 'diario', diario: undefined }); }} />
                                : dove === 'cibo' ? <Cibo p={p} db={db} scelto={v.cibo} setScelto={(id) => setV({ cibo: id })} modifica={modifica} nuovo={() => creaPiano()} versione={(x) => { const [n, id] = nuovaVersione(p, x); modifica(() => n, 'Nuova versione del piano'); setV({ cibo: id }); }} apri={apri} elimina={(x) => { modifica((q) => togliPiano(q, x), `«${nomePiano(x)}» eliminato`); setV({ cibo: undefined }); }} />
                                    : dove === 'lavoro' ? <Lavoro p={p} db={db} scelto={v.lavoro} setScelto={(id) => setV({ lavoro: id })} modifica={modifica} nuova={() => creaScheda()} versione={(x) => { const [n, id] = versioneScheda(p, x.id); modifica(() => n, 'Nuova versione della scheda'); setV({ lavoro: id }); }} apri={apri} elimina={(x) => { modifica((q) => togliScheda(q, x.id), `«${nomeScheda(x)}» eliminata`); setV({ lavoro: undefined }); }} />
                                        : dove === 'tempo' ? <Tempo p={p} oggi={oggi} inds={inds} v={v} setV={setV} vai={vai} apri={apri} togliAppunto={(id) => modifica((q) => togliAppunto(q, id), 'Nota tolta')} />
                                            : dove === 'diario' ? <Diario p={p} scelto={v.diario} setScelto={(d) => setV({ diario: d })} importa={() => apri('importa')} togliImportazione={(i) => modifica((q) => togliImportazione(q, i.id), `Importazione del ${giornoBreve(i.quando)} annullata`)} togliVoce={(id) => modifica((q) => togliVoce(q, id), 'Voce tolta')} />
                                                : <Persona p={p} oggi={oggi} inds={inds} v={v} setV={setV} bozza={letta} modifica={modifica} vai={vai} avvisa={avvisa} />}
                    </div>
                </main>

                {!importa && (
                    <footer className="rt-base">
                        <nav aria-label="Viste">{PAROLE.filter(([k]) => !inCasa || (k !== 'cibo' && k !== 'lavoro')).map(([k, n]) => <button key={k} aria-current={dove === k ? 'page' : undefined} onClick={() => vai(k)}>{n}</button>)}</nav>
                        <Riga ref={riga} testo={testo} setTesto={setTesto} voci={capite} segnaposto={p ? (stretta ? 'peso 81,2 vita 88' : 'Scrivi: peso 81,2 vita 88, una nota, un nome') : 'Scrivi un nome'} onScegli={fai} onIncolla={incolla} onFile={(f) => (p ? apri('importa', { file: f }) : avvisa('Prima apri la persona a cui appartiene questo file'))} />
                        <nav aria-label="Strumenti" className="dx"><button aria-pressed={T === 'calcoli'} onClick={() => (T === 'calcoli' ? chiudi() : apri('calcoli'))}>Calcoli</button>{p && <button onClick={di('stampa')}>Stampa</button>}</nav>
                    </footer>
                )}
                <p className="rt-fondo">{stretta ? FONDO_BREVE : FONDO}</p>

                {T === 'esterno' && <Esterno key={pannello.k} p={p} id={pannello.id} ambito={pannello.ambito} dati={pannello.dati} onChiudi={chiudi} onSalva={(e) => { modifica((q) => salvaEsterno(q, e), 'Dato esterno salvato'); chiudi(); }} onElimina={(e) => { modifica((q) => togliEsterno(q, e.id), 'Dato esterno tolto'); chiudi(); }} onCostruisci={costruisci} />}
                {T === 'calcoli' && <Calcoli key={`${pannello.k}${p?.id}`} p={p} db={db} vista={dove} inizio={pannello} onChiudi={chiudi} onUsa={usaNelPiano} onMassimale={p ? (n, kg, m) => modifica((q) => salvaMassimale(q, n, kg, m), `Massimale di ${n} salvato`) : null} />}
                {T === 'obiettivo' && <Obiettivo key={pannello.k} p={p} inds={inds} ind={pannello.ind} onChiudi={chiudi} onSalva={(o) => { modifica((q) => salvaObiettivo(q, o), 'Obiettivo salvato'); chiudi(); }} onTogli={(k) => { modifica((q) => togliObiettivo(q, k), 'Obiettivo tolto'); chiudi(); }} />}
                {T === 'ai' && <AiEsterna key={pannello.k} p={p} db={db} attivo={!!db.rotta?.ponte} onAttiva={(x) => onUpdateDb((prev) => ({ ...prev, rotta: { ...prev.rotta, ponte: x } }))} onChiudi={chiudi} onNota={(t, o) => { modifica((q) => salvaAppunto(q, t, o), 'Risposta salvata come nota'); chiudi(); vai('tempo'); }} />}
                {T === 'tasti' && <Tasti onChiudi={chiudi} />}
                {T === 'nuovo' && <Paziente onChiudi={chiudi} onSalva={(n) => { onUpdateDb((prev) => ({ ...prev, pazienti: [...prev.pazienti, n] })); apriPersona(n.id); }} />}
                {T === 'paziente' && <Paziente key={p.id} p={p} onChiudi={chiudi} onSalva={(d) => { modifica((q) => ({ ...q, ...d }), 'Dati modificati'); chiudi(); }} />}
                {T === 'impostazioni' && <SettingsModal db={db} onUpdateDb={onUpdateDb} onClose={chiudi} />}
                {avviso && <div className="rt-avviso" role="status" key={avviso.k}><span>{avviso.testo}</span>{avviso.annulla && <button onClick={annulla}>Annulla</button>}</div>}
            </div>
        </PrintCenterProvider>
    );
};
