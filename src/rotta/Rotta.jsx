// Rotta: prima, oggi, dopo. A sinistra, sul bianco, ciò che è stato; a destra, sul verde, ciò che si fa. Idea e regole: PROGETTO.md; mappa dei file: README.md
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import './rotta.css';
import { Pazienti } from './viste/Pazienti';
import { Percorso, tappe } from './viste/Percorso';
import { Visite } from './viste/Visite';
import { Piano } from './viste/Piano';
import { Scheda } from './viste/Scheda';
import { Diario } from './viste/Diario';
import { Importa } from './viste/Importa';
import { Esterno } from './pannelli/Esterno';
import { Calcoli } from './pannelli/Calcoli';
import { Paziente } from './pannelli/Paziente';
import { AiEsterna, Obiettivo, Pausa, Tasti } from './pannelli/Brevi';
import { Barra } from './ui/Barra';
import { FONDO, FONDO_BREVE, Menu, Sel } from './ui/parti';
import { Altro, Indietro } from './ui/icone';
import { leggi, livelli, primoGiorno } from './logic/livelli';
import { PERIODI } from './logic/tempo';
import { calcola, conferma, daKcal, nomeLibero, salvaScenario, scenari, togliScenario, tracciabile } from './logic/scenario';
import { appuntamenti, seleziona } from './logic/elenco';
import { capisci } from './logic/riga';
import { corpi, scriviVisita, visitaDiOggi } from './logic/visita';
import { controlla } from './logic/corpo';
import { memoria, kcalEsterno, salvaAppunto, salvaEsterno, salvaImportazione, salvaObiettivo, salvaPausa, togliAppunto, togliEsterno, togliImportazione, togliObiettivo, togliPausa, togliVoce } from './logic/memoria';
import { aggiornaDettagli, nomePiano, nuovaVersione, nuovoPiano, percentualiDa, pianiDieta, scriviObiettivi, togliPiano } from './logic/dieta';
import { esercizioDa, archivioEsercizi, aggiornaScheda, nomeScheda, nuovaScheda, salvaMassimale, schedaScelta, schedeDi, togliScheda, versioneScheda } from './logic/scheda';
import { nomePaziente } from './logic/comando';
import { etaAl, GIORNO, giornoBreve, isoDi, ms, num, plurale, uid } from './logic/base';
import { AggiornamentiView } from '../views/aggiornamenti/AggiornamentiView';
import { isExample } from '../storage/example/example';
import { applyLook, lookOf } from '../looks/looks';
import { useCompact } from '../hooks/useCompact';
import { dateKey } from '../components/agenda/agendaLogic';
import { ArchiveStatusChip } from '../components/archive/ArchiveStatusChip';
import { SettingsModal } from '../views/settings/SettingsModal';
import { AgendaView } from '../views/agenda/AgendaView';
import { Chef } from '../chef/Chef';
import { InvoicesView } from '../invoices/InvoicesView';
import { PrintCenterProvider, usePrintCenter } from '../components/reports/printCenter/PrintCenterProvider';

const mezzogiorno = () => new Date().setHours(12, 0, 0, 0);
const FOGLI = [['confronto', 'Percorso'], ['misure', 'Visite'], ['piano', 'Piano'], ['scheda', 'Scheda'], ['diario', 'Diario']];
// dove si era rimasti, paziente per paziente, finché l'app è aperta
const ricordo = { pid: null, viste: {}, scorri: {}, lista: { filtri: {}, ordine: 'appuntamento', linea: 'peso' }, periodo: 0, cima: { current: 0 }, scelta: 0 };

const Stampante = ({ porta }) => { const c = usePrintCenter(); useEffect(() => { porta.current = c?.open; }, [c, porta]); return null; };

// quali fogli esistono per un paziente lo dicono i suoi dati
const contenuti = (p) => (p ? { confronto: true, misure: corpi(p).length > 0, piano: pianiDieta(p).length > 0, scheda: schedeDi(p).some((s) => !s.vuota || s.bozza) || Object.keys(p.allenamento?.massimali || {}).length > 0, diario: memoria(p).diario.voci.length > 0 } : {});

export const Rotta = ({ db, onUpdateDb, onSwitchArea, onExit }) => {
    const stretta = useCompact(767), tre = !useCompact(1139), normale = useCompact(1319), lato = stretta ? 132 : tre && !normale ? 320 : 304; // tre colonne, due, o una sola sul telefono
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

    const [pid, setPid] = useState(() => (db.pazienti.some((x) => x.id === ricordo.pid) ? ricordo.pid : null)); // null = la lista
    const p = db.pazienti.find((x) => x.id === pid) || null;
    const [viste, setViste] = useState(ricordo.viste), [lista, setLista] = useState(ricordo.lista), [periodo, setPeriodo] = useState(ricordo.periodo), [scelta, setScelta] = useState(ricordo.scelta);
    const v = (p && viste[p.id]) || {}, foglio = v.foglio || 'confronto';
    useEffect(() => { Object.assign(ricordo, { pid: p?.id ?? null, viste, lista, periodo, scelta }); }, [p?.id, viste, lista, periodo, scelta]);
    const setV = useCallback((patch, id = p?.id) => setViste((x) => ({ ...x, [id]: { ...x[id], ...patch } })), [p?.id]);

    const [testo, setTesto] = useState('');
    const [pannello, setPannello] = useState(null); // { tipo, ... }
    const [fuori, setFuori] = useState(null); // 'agenda' | 'chef' | 'fatture': strumenti dello studio, montati da soli
    const [avviso, setAvviso] = useState(null);
    const [importa, setImporta] = useState(null);
    const [tiro, setTiro] = useState(null); // lo scenario che si sta trascinando, non ancora scritto
    const storia = useRef([]), stampaRef = useRef(null), corpo = useRef(null), barra = useRef(null), tiroRef = useRef(null), apertura = useRef(null);
    const chiudi = useCallback(() => setPannello(null), []);
    const avvisa = useCallback((t) => setAvviso({ testo: t, k: Date.now() }), []);
    useEffect(() => { if (!avviso) return undefined; const id = setTimeout(() => setAvviso(null), avviso.annulla ? 8000 : 4000); return () => clearTimeout(id); }, [avviso]);

    // ---- la lista ----
    const app = useMemo(() => appuntamenti(db.agenda, Date.now()), [db.agenda, oggi]); // eslint-disable-line react-hooks/exhaustive-deps
    const righe = useMemo(() => seleziona(db.pazienti || [], app, { ...lista, testo: p ? '' : testo }, oggi), [db.pazienti, app, lista, testo, oggi, p]);
    const cambiaLista = (x) => { setLista(x); setScelta(0); ricordo.cima.current = 0; };
    const salvate = db.rotta?.viste || [];
    const salvaViste = (l) => onUpdateDb((prev) => ({ ...prev, rotta: { ...prev.rotta, viste: l } }));

    // la posizione di lettura si ritrova tornando
    const luogo = `${p?.id}|${importa ? 'importa' : foglio}`;
    // con tre colonne scorre la colonna di mezzo, altrimenti la pagina
    const scorre = (el) => (tre ? el?.querySelector('.rt-destra, .rt-griglia > .sx') : el);
    useLayoutEffect(() => { const el = scorre(corpo.current); if (el) el.scrollTop = ricordo.scorri[luogo] || 0; }, [luogo, tre]); // eslint-disable-line react-hooks/exhaustive-deps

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

    // ---- il tempo di questo paziente ----
    const livs = useMemo(() => livelli(p, oggi), [p, oggi]), ci = useMemo(() => contenuti(p), [p]);
    const primo = useMemo(() => (p ? primoGiorno(p, livs, oggi) : oggi), [p, livs, oggi]), lista_sc = p ? scenari(p) : [];
    const tutti = tiro ? [...lista_sc.filter((x) => x.id !== tiro.id), tiro].sort((a, b) => a.nome.localeCompare(b.nome)) : lista_sc;
    const traccia = p ? tutti.map((sc) => ({ sc, r: calcola(p, sc, oggi) })).filter((x) => x.r) : [], sc = traccia.some((x) => x.sc.id === v.scenario) ? v.scenario : traccia[0]?.sc.id;

    const apriPaziente = useCallback((id, da) => { apertura.current = da ? { ...da, id, t: Date.now() } : null; ricordo.scorri[`${id}|confronto`] = 0; setPid(id); setPannello(null); setImporta(null); setTesto(''); }, []);
    const pazienti = () => { const i = righe.findIndex((x) => x.p.id === p?.id); if (i >= 0) setScelta(i); setPid(null); setPannello(null); setImporta(null); setTesto(''); };
    // passando al paziente accanto resta aperto lo stesso foglio, se esiste
    const passo = (d) => { if (righe.length < 2) return; const i = righe.findIndex((x) => x.p.id === p?.id), n = righe[(i + d + righe.length) % righe.length].p; setViste((x) => ({ ...x, [n.id]: { ...x[n.id], foglio: contenuti(n)[foglio] ? foglio : 'confronto' } })); apriPaziente(n.id); };
    const vai = (tipo, rif, x) => {
        setImporta(null);
        if (tipo === 'esterno' || tipo === 'pausa') return setPannello({ tipo, id: rif, k: Date.now() });
        if (tipo === 'agenda') return setFuori('agenda');
        if (tipo === 'paziente') return setPannello({ tipo, k: Date.now() });
        if (tipo === 'appunto') return setV({ foglio: 'confronto', da: x });
        const f = { visita: 'misure', dieta: 'piano' }[tipo] || tipo, campo = { misure: 'visita', piano: 'piano', scheda: 'scheda', diario: 'diario' }[f];
        return setV({ foglio: f, ...(campo && rif !== undefined ? { [campo]: rif } : {}), accanto: typeof x === 'string' ? x : undefined });
    };
    // ---- scenari: si trascinano, si scrivono, se ne conferma uno ----
    const nuovoScenario = (ind, valore, t) => ({ id: uid('sc'), nome: nomeLibero(p), ind, valore, entro: isoDi(t), macro: 'pct' });
    const trascina = (chi, ind, valore, t) => {
        const ora = tiroRef.current;
        let s = ora && (chi === 'nuovo' || chi === ora.id) ? ora : lista_sc.find((x) => x.id === chi) || (nomeLibero(p) ? nuovoScenario(ind, valore, t) : null);
        if (!s) return;
        s = { ...s, entro: isoDi(t) };
        s = ind === 'kcal' && s.ind !== 'kcal' ? daKcal(p, s, valore, oggi) : { ...s, valore };
        tiroRef.current = s; setTiro(s);
        if (v.scenario !== s.id) setV({ scenario: s.id });
    };
    const posa = () => { const s = tiroRef.current; tiroRef.current = null; setTiro(null); if (s) modifica((q) => salvaScenario(q, s), 'Obiettivo modificato', `sc${s.id}`); };
    const inPiu = () => {
        const base = traccia.find((x) => x.sc.id === sc)?.sc, l = livs.find((x) => x.id === v.mis && tracciabile(x)) || livs.find((x) => x.id === 'peso') || livs.find(tracciabile);
        // se un obiettivo è già scritto si parte da lì
        const scritto = memoria(p).obiettivi.filter((o) => ms(o.entro) > oggi + 6 * GIORNO && livs.some((x) => x.id === o.ind && tracciabile(x))).sort((a, b) => (b.ind === v.mis) - (a.ind === v.mis))[0];
        if (!nomeLibero(p)) return avvisa('Le strade sono già tre: togline una');
        if (!base && !(l && leggi(l, oggi))) return avvisa('Per un obiettivo serve almeno una misura o un carico');
        const s = base ? { ...base, id: uid('sc'), nome: nomeLibero(p), entro: isoDi(ms(base.entro) + 28 * GIORNO) } : scritto ? nuovoScenario(scritto.ind, +scritto.valore, ms(scritto.entro)) : nuovoScenario(l.id, leggi(l, oggi).v, oggi + 84 * GIORNO);
        modifica((q) => salvaScenario(q, s), 'Obiettivo modificato', `sc${s.id}`);
        setImporta(null);
        return setV({ foglio: 'confronto', scenario: s.id, mis: s.ind });
    };
    const confermaSc = (s, opz) => { const [n, dove] = conferma(p, s, oggi, opz); if (n === p) return; modifica(() => n, 'Creato dall’obiettivo'); if (dove) vai(dove.foglio, dove.id); };

    // ---- piani e schede ----
    const creaPiano = (opz = {}, nome = 'Piano nuovo') => { const [n, id] = nuovoPiano(p, opz); modifica(() => n, nome); vai('piano', id); };
    const creaScheda = (nome = '', esercizi = [], sedute = 1) => {
        let [n, id] = nuovaScheda(p, sedute);
        if (nome || esercizi.length) n = aggiornaScheda(n, id, (s) => ({ ...s, titolo: nome || s.titolo, weeks: esercizi.length ? s.weeks.map((w) => ({ ...w, days: w.days.map((d, i) => (i ? d : { ...d, exercises: esercizi })) })) : s.weeks }));
        modifica(() => n, 'Scheda nuova'); vai('scheda', id);
    };
    const costruisci = (e) => {
        chiudi();
        if (e.ambito === 'dieta') {
            const g = { c: num(e.c), p: num(e.p), f: num(e.f) }, k = kcalEsterno(e).kcal, macro = Object.values(g).every((x) => x !== null) ? percentualiDa(g).macro : null;
            creaPiano({ kcal: k, macro, nome: e.regime && e.regime !== 'Altro' ? e.regime : '' }, 'Piano nuovo dai valori esterni');
        } else creaScheda(e.tipo && e.tipo !== 'Altro' ? e.tipo : '', (e.carichi || []).map((c) => esercizioDa({ nome: c.nome, serie: Array.from({ length: 3 }, () => ({ kg: num(c.kg) })), nota: '' }, archivioEsercizi(db))), Math.min(7, Math.max(1, Math.round(num(e.sedute) || 1))));
    };
    const usaNelPiano = ({ kcal, macro, calc }) => {
        const l = pianiDieta(p), b = l.find((x) => x.id === v.piano && x.bozza) || [...l].reverse().find((x) => x.bozza);
        if (b) { modifica((q) => aggiornaDettagli(q, b.id, (d) => scriviObiettivi(d, { kcal, macro, calc })), `${Math.round(kcal)} kcal scritte in «${nomePiano(b)}»`); vai('piano', b.id); } else creaPiano({ kcal, macro, calc }, `Piano nuovo da ${Math.round(kcal)} kcal`);
        if (stretta) chiudi();
    };

    // la stampa parte da ciò che si sta guardando
    const pianoAperto = p && foglio === 'piano' ? pianiDieta(p).find((x) => x.id === v.piano) || pianiDieta(p).slice(-1)[0] : null, schedaAperta = p && foglio === 'scheda' ? schedaScelta(p, v.scheda) : null, visitaAperta = p && foglio === 'misure' ? corpi(p).find((x) => x.id === v.visita) || corpi(p).slice(-1)[0] : null;
    const daStampare = pianoAperto?.giorni.length ? [{ type: 'dieta', visitId: pianoAperto.id }] : schedaAperta && !schedaAperta.vuota ? [{ type: 'training', schedaId: schedaAperta.id }] : null;
    const apri = (tipo, dati = {}) => {
        if (tipo === 'importa') { chiudi(); return setImporta({ k: Date.now(), ...dati }); }
        if (tipo === 'stampa') { chiudi(); return stampaRef.current?.(daStampare); }
        if (stretta) setAvviso(null); // sul telefono coprirebbe i campi
        return setPannello({ tipo, ...dati, k: Date.now() });
    };

    // ---- tutto ciò che si può fare ha un nome che si può scrivere. `subito` = compare già a casella vuota ----
    const fogli = FOGLI.filter(([k]) => ci[k] || k === foglio);
    const nuovi = p ? [
        { id: 'visita', nome: 'Visita di oggi', sotto: 'peso, circonferenze, pliche, BIA', subito: true, altri: ['nuova visita', 'misure', 'pliche', 'bia', 'circonferenze'], fai: () => { const o = visitaDiOggi(p); setImporta(null); setV({ foglio: 'misure', visita: o && corpi(p).some((x) => x.id === o.id) ? o.id : 'nuova', nasce: Date.now() }); } },
        { id: 'dieta', nome: 'Piano alimentare', sotto: 'una giornata da riempire', subito: true, altri: ['dieta', 'nuovo piano', 'menù'], fai: () => creaPiano() },
        { id: 'scheda', nome: 'Scheda di allenamento', sotto: 'una seduta da riempire', subito: true, altri: ['nuova scheda', 'programma'], fai: () => creaScheda() },
        livs.some((l) => tracciabile(l) && leggi(l, oggi)) && { id: 'scenario', nome: 'Obiettivo', sotto: 'un valore e una data, con il conto delle kcal', subito: true, altri: ['scenario', 'traguardo', 'traccia'], fai: inPiu },
        { id: 'esterno', nome: 'Dato di un altro professionista', sotto: 'alimentazione o allenamento', subito: true, altri: ['esterno', 'professionista esterno'], fai: () => apri('esterno', { ambito: ci.scheda && !ci.piano ? 'dieta' : 'allenamento' }) },
        { id: 'importa', nome: 'Diario del paziente', sotto: 'da testo o da file', subito: true, altri: ['importa', 'incolla', 'diario'], fai: () => apri('importa') },
        { id: 'pausa', nome: 'Interruzione', sotto: 'un periodo da segnare sulla linea', altri: ['pausa', 'vacanza', 'infortunio', 'stop'], fai: () => apri('pausa') },
    ].filter(Boolean) : [];
    const voci = [
        ...nuovi,
        ...(p ? [
            ...fogli.map(([k, n]) => ({ id: `v-${k}`, nome: n, sotto: 'apri', altri: { piano: ['alimentazione', 'dieta'], scheda: ['allenamento'], misure: ['misure'], confronto: ['storico', 'andamento', 'prima e oggi'] }[k] || [], fai: () => vai(k) })),
            { id: 'stampa', nome: 'Stampa', altri: ['consegna', 'pdf'], fai: () => apri('stampa') },
            { id: 'paziente', nome: 'Dati del paziente', altri: ['anagrafica', 'sesso', 'nascita'], fai: () => apri('paziente') },
            { id: 'ai', nome: 'AI esterna', altri: ['ponte', 'chat'], fai: () => apri('ai') },
        ] : []),
        { id: 'calcoli', nome: 'Calcoli', altri: ['fabbisogno', 'mifflin', 'macro', 'massimale', 'laf', 'imc', 'idratazione', 'equivalenze', 'zone'], fai: () => apri('calcoli') },
        { id: 'nuovo', nome: 'Nuovo paziente', altri: ['aggiungi paziente'], fai: () => apri('nuovo') },
        { id: 'aggiornamenti', nome: 'Aggiornamenti', altri: ['messaggi', 'whatsapp', 'app paziente'], fai: () => setFuori('aggiornamenti') },
        { id: 'agenda', nome: 'Agenda', altri: ['appuntamenti', 'calendario'], fai: () => setFuori('agenda') },
        { id: 'chef', nome: 'Chef', altri: ['cucina', 'ricette'], fai: () => setFuori('chef') },
        { id: 'fatture', nome: 'Fatture', altri: ['contabilità', 'conti', 'spese'], fai: () => setFuori('fatture') },
        { id: 'tasti', nome: 'Gesti e tasti', altri: ['scorciatoie', 'aiuto', 'come si scrive'], fai: () => apri('tasti') },
        { id: 'imp', nome: 'Impostazioni', fai: () => apri('impostazioni') },
        ...(onSwitchArea ? [{ id: 'area', nome: 'Cambia area', fai: onSwitchArea }] : []),
        ...(onExit ? [{ id: 'esci', nome: 'Esci', fai: onExit }] : []),
    ];
    const capite = p ? capisci(testo, { pazienti: db.pazienti, voci, conPaziente: true }) : [];
    const fai = (x) => {
        setTesto('');
        if (x.tipo === 'paziente') return apriPaziente(x.pid);
        if (x.tipo === 'misure') {
            const o = visitaDiOggi(p), nota = x.resto ? { note: [o?.note, x.resto].filter(Boolean).join('\n') } : {};
            // un numero battuto male si vede subito: si ricorda la misura di prima, accanto ad Annulla
            const prec = corpi(p).filter((y) => y.id !== o?.id).pop(), strano = controlla(x.misure, prec ? { ...prec.v.dettagli, peso: prec.v.peso } : {})[0];
            let id; modifica((q) => { const r = scriviVisita(q, null, { ...x.misure, ...nota }); id = r[1]; return r[0]; }, strano ? `Scritto. ${strano.testo}` : 'Scritto nella visita di oggi');
            setV({ visita: id }); return setImporta(null);
        }
        if (x.tipo === 'nota') return modifica((q) => salvaAppunto(q, x.nome.slice(1, -1)), 'Nota scritta sulla linea');
        if (x.tipo === 'esterno') return apri('esterno', { dati: x.dati });
        if (x.tipo === 'massimale') return apri('calcoli', { quale: 'massimale', esercizio: x.esercizio, kg: x.kg, reps: x.reps });
        return x.fai();
    };
    const incolla = (t) => { if (!p) return avvisa('Prima apri il paziente a cui appartiene questo testo'); setTesto(''); return apri('importa', { inizio: t }); };

    // ---- tastiera ----
    const stato = useRef({});
    stato.current = { pannello, importa, fuori, foglio, v, testo };
    useEffect(() => {
        const giu = (e) => {
            const s = stato.current;
            if (s.fuori || s.pannello?.tipo === 'impostazioni' || document.querySelector('.pc-main, .report-overlay')) return;
            const cmd = e.metaKey || e.ctrlKey, scrive = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable, inBarra = e.target === barra.current;
            if (cmd && e.key.toLowerCase() === 'k') { e.preventDefault(); barra.current?.focus(); barra.current?.select(); return; }
            if (cmd && e.key.toLowerCase() === 'p' && p) { e.preventDefault(); apri('stampa'); return; }
            if (cmd && e.key.toLowerCase() === 'z' && !e.shiftKey && !(scrive && (s.importa || s.testo))) { e.preventDefault(); if (scrive) e.target.blur(); annulla(); return; }
            // nella lista: frecce e Invio funzionano sempre, anche mentre si cerca
            if (!p && !s.pannello && !cmd && !e.altKey && (!scrive || inBarra) && !e.target.closest?.('[role=menu]')) {
                const d = { ArrowDown: 1, ArrowUp: -1, PageDown: 10, PageUp: -10 }[e.key];
                if (d) { e.preventDefault(); setScelta((x) => Math.max(0, Math.min(righe.length - 1, x + d))); return; }
                if (e.key === 'Enter' && righe[scelta] && (inBarra || e.target === document.body)) { e.preventDefault(); document.getElementById(`rt-p-${scelta}`)?.click(); return; }
                if (e.key === 'Escape' && s.testo) { setTesto(''); return; }
            }
            if (e.key === 'Escape' && !e.defaultPrevented) { if (s.pannello) chiudi(); else if (scrive) e.target.blur(); else if (s.importa) setImporta(null); else if (s.foglio !== 'confronto') vai('confronto'); else if (s.v?.da || s.v?.al) setV({ da: null, al: null }); else if (p) pazienti(); return; }
            if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && p) { e.preventDefault(); passo(e.key === 'ArrowRight' ? 1 : -1); return; }
            if (e.altKey && /^Digit[1-5]$/.test(e.code) && p) { const k = FOGLI[+e.code.slice(5) - 1][0]; e.preventDefault(); if (ci[k]) vai(k); return; }
            if (scrive || cmd || e.altKey || s.pannello || s.importa) return;
            // sul percorso: ← e → portano «Dal» alla data prima o dopo
            if (p && s.foglio === 'confronto' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.closest?.('[role=menu], [role=slider]')) { const g = tappe(p, livs, oggi), i = Math.max(0, g.indexOf(s.v.da)), n = g[i + (e.key === 'ArrowLeft' ? -1 : 1)]; e.preventDefault(); if (n) setV({ da: n, ...(s.v.al && n >= s.v.al ? { al: null } : {}) }); return; }
            if (e.key.length !== 1 || e.key === ' ') return;
            barra.current?.focus();
        };
        window.addEventListener('keydown', giu);
        return () => window.removeEventListener('keydown', giu);
    });
    useEffect(() => { const f = (e) => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || stato.current.pannello || stato.current.importa || stato.current.fuori) return; const t = e.clipboardData?.getData('text') || ''; if (t.trim().includes('\n')) { e.preventDefault(); incolla(t); } }; window.addEventListener('paste', f); return () => window.removeEventListener('paste', f); });

    // agenda, cucina e fatture sono dello studio: si aprono intere, e un paziente aperto da lì torna qui
    if (fuori) {
        const qui = { db, onUpdateDb, onBack: () => setFuori(null), onOpenPatient: (id) => { setFuori(null); apriPaziente(id); } };
        return (
            <div className="rt-tutto">
                {fuori === 'aggiornamenti' ? <AggiornamentiView db={db} onUpdateDb={onUpdateDb} onBack={qui.onBack} /> : fuori === 'agenda' ? <AgendaView {...qui} initial={{ date: dateKey(new Date()) }} onOpenSettings={() => apri('impostazioni')} /> : fuori === 'chef' ? <Chef {...qui} /> : <InvoicesView {...qui} />}
                {fuori === 'agenda' && stretta && <button className="rt-torna" onClick={qui.onBack}><Indietro size={16} />Rotta</button>}
                {pannello?.tipo === 'impostazioni' && <SettingsModal db={db} onUpdateDb={onUpdateDb} onClose={chiudi} />}
            </div>
        );
    }

    const T = pannello?.tipo, eta = p && etaAl(p), statura = p && corpi(p).slice(-1)[0]?.statura, voce = (id) => voci.find((x) => x.id === id), menu = (ids) => ids.map(voce).filter(Boolean).map((x) => ({ nome: x.nome, fai: x.fai }));
    // un periodo si sceglie solo se la storia è più lunga di così
    const offerti = p ? PERIODI.filter(([g]) => !g || g * GIORNO < (oggi - primo) * 0.9) : [], tempo = offerti.some(([g]) => g === periodo) ? periodo : 0;
    const scelteP = offerti.length > 1 ? <Sel className="periodo" nome="Quanto passato si vede" value={String(tempo)} onChange={(x) => setPeriodo(+x)} voci={offerti.map(([g, n]) => [String(g), n])} /> : null;
    const partita = p && apertura.current?.id === p.id && Date.now() - apertura.current.t < 1500 ? apertura.current : null;
    // cosa si può fare adesso: verbi. La prima è sempre la visita, il resto dipende da ciò che c'è già
    const meta = p && memoria(p).obiettivi.some((o) => ms(o.entro) > oggi + 6 * GIORNO), daFare = p ? [
        { ...voce('visita'), nome: visitaDiOggi(p) ? 'Continua la visita di oggi' : 'Scrivi la visita di oggi', primo: true, sotto: undefined },
        voce('scenario') && { ...voce('scenario'), nome: meta ? 'Fai il conto per l’obiettivo' : 'Fissa un obiettivo', sotto: undefined },
        ...[['dieta', ci.piano, 'Apri il piano alimentare', 'Crea un piano alimentare', 'piano'], ['scheda', ci.scheda, 'Apri la scheda di allenamento', 'Crea una scheda di allenamento', 'scheda']].filter(([, c]) => c || (!ci.piano && !ci.scheda)).map(([id, c, a, b, f]) => ({ id, nome: c ? a : b, apre: !!c, fai: c ? () => vai(f) : voce(id).fai })),
        !ci.diario && !ci.piano && !ci.scheda && { ...voce('importa'), nome: 'Leggi un diario', sotto: undefined },
    ].filter(Boolean) : [];
    const altre = p ? [...['dieta', 'scheda'].filter((id) => !daFare.some((x) => x.id === id)).map(voce), voce('importa'), voce('esterno'), voce('pausa'), voce('calcoli'), voce('stampa')].filter(Boolean).map((x) => ({ nome: x.nome, sotto: x.sotto === 'una giornata da riempire' || x.sotto === 'una seduta da riempire' ? 'nuovo' : x.sotto, fai: x.fai })) : [];
    const mano = { apri: vai, scegli: (id) => setV({ scenario: id }), traccia: trascina, posa, nuovo: inPiu, obiettivo: (ind) => apri('obiettivo', { ind }), togliNota: (id) => modifica((q) => togliAppunto(q, id), 'Nota tolta') };
    const conto = { scegli: mano.scegli, scrivi: (s) => modifica((q) => salvaScenario(q, s), 'Obiettivo modificato', `sc${s.id}`), togli: (id) => modifica((q) => togliScenario(q, id), 'Obiettivo tolto'), conferma: confermaSc, nuovo: inPiu };
    const schede = <nav className="rt-fogli" aria-label="Fogli">{fogli.map(([k, n]) => <button key={k} aria-current={foglio === k && !importa ? 'page' : undefined} onClick={() => vai(k)}>{n}</button>)}</nav>;
    const casella = <Barra ref={barra} testo={testo} setTesto={(t) => { setTesto(t); if (!p) { setScelta(0); ricordo.cima.current = 0; } }} voci={capite} lista={p ? null : { k: scelta }} segnaposto={p ? 'Scrivi: peso 81,2' : 'Cerca un paziente'} onScegli={fai} onIncolla={incolla} onFile={(f) => (p ? apri('importa', { file: f }) : avvisa('Prima apri il paziente a cui appartiene questo file'))} />;
    return (
        <PrintCenterProvider patient={p} db={db} onUpdateDb={onUpdateDb}>
            <Stampante porta={stampaRef} />
            <div className={`rt ${pannello && T !== 'impostazioni' ? 'con-pannello' : ''}`} ref={corpo} onScrollCapture={(e) => { if (e.target === scorre(e.currentTarget)) ricordo.scorri[luogo] = e.target.scrollTop; }} data-dove={!p ? 'lista' : importa ? 'importa' : foglio} style={{ '--D': stretta ? '0px' : `${lato}px` }}>
                <header className="rt-testata">
                    {p ? (
                        <div className="chi"><button className="rt-ic torna" onClick={pazienti} aria-label="Tutti i pazienti" title="Tutti i pazienti (Esc)"><Indietro size={20} /></button><button className="nome" onClick={() => apri('paziente')} title={[eta !== null && `${eta} anni`, statura && `${Math.round(statura)} cm`, 'apri i dati'].filter(Boolean).join(', ')}>{nomePaziente(p)}</button></div>
                    ) : <div className="chi"><h1>Pazienti <small>{db.pazienti.length}</small></h1></div>}
                    {p ? schede : casella}
                    <div className="oltre">
                        {p ? casella : <button className="rt-b" onClick={() => apri('nuovo')}>Nuovo paziente</button>}
                        <ArchiveStatusChip orb />
                        <Menu destra classe="rt-ic" titolo="Studio e impostazioni" voci={menu([p && 'stampa', p && 'paziente', 'calcoli', 'nuovo', 'aggiornamenti', 'agenda', 'chef', 'fatture', 'ai', 'tasti', 'imp', 'area', 'esci'])}><Altro /></Menu>
                    </div>
                </header>

                {!p ? (
                    <main className="rt-corpo"><Pazienti righe={righe} totale={db.pazienti.length} oggi={oggi} stretta={stretta} tre={tre} lato={stretta ? 0 : lato} stato={lista} setStato={cambiaLista} salvate={salvate} salva={() => salvaViste([...salvate, { id: uid('vi'), mia: true, filtri: lista.filtri, ordine: lista.ordine }])} togli={(id) => salvaViste(salvate.filter((x) => x.id !== id))} testo={testo} scelta={scelta} setScelta={setScelta} onApri={apriPaziente} nuovo={() => apri('nuovo')} memoria={ricordo.cima} /></main>
                ) : (
                    <main className="rt-corpo rt-griglia" key={importa ? 'importa' : foglio}>
                        {importa ? <Importa key={importa.k} p={p} db={db} inizio={importa.inizio} file={importa.file} demo={isExample(p) || import.meta.env?.DEV} onChiudi={() => setImporta(null)} onImporta={(x) => { modifica((q) => salvaImportazione(q, x).p, `${plurale(x.voci.length, 'voce importata', 'voci importate')}`); setImporta(null); setV({ foglio: 'diario', diario: undefined }); }} />
                            : foglio === 'piano' ? <Piano p={p} db={db} cartella={() => apri('paziente')} scelto={v.piano} scegli={(id) => setV({ piano: id, accanto: undefined })} accanto={v.accanto} modifica={modifica} nuovo={() => creaPiano()} versione={(x) => { const [n, id] = nuovaVersione(p, x); modifica(() => n, 'Nuova versione del piano'); setV({ piano: id, accanto: undefined }); }} apri={apri} elimina={(x) => { modifica((q) => togliPiano(q, x), `«${nomePiano(x)}» eliminato`); setV({ piano: undefined }); }} />
                                : foglio === 'scheda' ? <Scheda p={p} db={db} scelto={v.scheda} scegli={(id) => setV({ scheda: id })} modifica={modifica} nuova={() => creaScheda()} versione={(x) => { const [n, id] = versioneScheda(p, x.id); modifica(() => n, 'Nuova versione della scheda'); setV({ scheda: id }); }} apri={apri} elimina={(x) => { modifica((q) => togliScheda(q, x.id), `«${nomeScheda(x)}» eliminata`); setV({ scheda: undefined }); }} />
                                    : foglio === 'diario' ? <Diario p={p} scelto={v.diario} scegli={(d) => setV({ diario: d })} importa={() => apri('importa')} togliImportazione={(i) => modifica((q) => togliImportazione(q, i.id), `Importazione del ${giornoBreve(i.quando)} annullata`)} togliVoce={(id) => modifica((q) => togliVoce(q, id), 'Voce tolta')} />
                                        : foglio === 'misure' ? <Visite p={p} scelta={v.visita} scegli={(id) => setV({ visita: id })} modifica={modifica} avvisa={avvisa} nasce={v.nasce} stretta={stretta} />
                                            : <Percorso key={p.id} p={p} livs={livs} oggi={oggi} v={v} setV={setV} stretta={stretta} lato={lato} periodo={tempo} scelteP={scelteP} app={app.get(p.id) || null} traccia={traccia} scelto={sc} on={mano} conto={conto} daFare={daFare} altre={altre} partenza={partita} />}
                    </main>
                )}
                <p className="rt-fondo">{stretta ? FONDO_BREVE : FONDO}</p>

                {T === 'esterno' && <Esterno key={pannello.k} p={p} id={pannello.id} ambito={pannello.ambito} dati={pannello.dati} onChiudi={chiudi} onSalva={(e) => { modifica((q) => salvaEsterno(q, e), 'Dato esterno salvato'); chiudi(); }} onElimina={(e) => { modifica((q) => togliEsterno(q, e.id), 'Dato esterno tolto'); chiudi(); }} onCostruisci={costruisci} />}
                {T === 'calcoli' && <Calcoli key={`${pannello.k}${p?.id}`} p={p} db={db} vista={foglio} inizio={pannello} onChiudi={chiudi} onUsa={usaNelPiano} onMassimale={p ? (n, kg, m) => modifica((q) => salvaMassimale(q, n, kg, m), `Massimale di ${n} salvato`) : null} />}
                {T === 'obiettivo' && <Obiettivo key={pannello.k} p={p} inds={livs} ind={pannello.ind} onChiudi={chiudi} onSalva={(o) => { modifica((q) => salvaObiettivo(q, o), 'Obiettivo salvato'); chiudi(); }} onTogli={(k) => { modifica((q) => togliObiettivo(q, k), 'Obiettivo tolto'); chiudi(); }} />}
                {T === 'pausa' && <Pausa key={pannello.k} p={p} id={pannello.id} onChiudi={chiudi} onSalva={(x) => { modifica((q) => salvaPausa(q, x), 'Interruzione segnata sulla linea'); chiudi(); }} onTogli={(id) => { modifica((q) => togliPausa(q, id), 'Interruzione tolta'); chiudi(); }} />}
                {T === 'ai' && <AiEsterna key={pannello.k} p={p} db={db} attivo={!!db.rotta?.ponte} onAttiva={(x) => onUpdateDb((prev) => ({ ...prev, rotta: { ...prev.rotta, ponte: x } }))} onChiudi={chiudi} onNota={(t, o) => { modifica((q) => salvaAppunto(q, t, o), 'Risposta salvata come nota'); chiudi(); vai('confronto'); }} />}
                {T === 'tasti' && <Tasti onChiudi={chiudi} />}
                {T === 'nuovo' && <Paziente onChiudi={chiudi} onSalva={(n) => { onUpdateDb((prev) => ({ ...prev, pazienti: [...prev.pazienti, n] })); apriPaziente(n.id); }} />}
                {T === 'paziente' && <Paziente key={p.id} p={p} onChiudi={chiudi} onSalva={(d) => { modifica((q) => ({ ...q, ...d }), 'Dati modificati'); chiudi(); }} />}
                {T === 'impostazioni' && <SettingsModal db={db} onUpdateDb={onUpdateDb} onClose={chiudi} />}
                {avviso && <div className="rt-avviso" role="status" key={avviso.k}><span>{avviso.testo}</span>{avviso.annulla && <button onClick={annulla}>Annulla</button>}</div>}
            </div>
        </PrintCenterProvider>
    );
};
