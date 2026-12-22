// Rotta: il tempo del paziente su un grafico su cui si lavora. In alto la linea del tempo, sotto il foglio di ciò che si è toccato. Idea e regole: PROGETTO.md; mappa dei file: README.md
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import './rotta.css';
import { Pazienti } from './viste/Pazienti';
import { Accanto, Tabella } from './viste/Confronto';
import { Scenari } from './viste/Scenari';
import { Misure } from './viste/Misure';
import { Piano } from './viste/Piano';
import { Scheda } from './viste/Scheda';
import { Diario } from './viste/Diario';
import { Importa } from './viste/Importa';
import { Esterno } from './pannelli/Esterno';
import { Calcoli } from './pannelli/Calcoli';
import { Paziente } from './pannelli/Paziente';
import { AiEsterna, Obiettivo, Pausa, Tasti } from './pannelli/Brevi';
import { Grafico } from './ui/Grafico';
import { Barra } from './ui/Barra';
import { FONDO, FONDO_BREVE, Menu, Scelta, Sel } from './ui/parti';
import { Altro, Indietro } from './ui/icone';
import { corsie, eventi, GRUPPI, iniziali, leggi, livelli, primoGiorno } from './logic/livelli';
import { finestra, passatoDi, PERIODI } from './logic/tempo';
import { calcola, conferma, daKcal, nomeLibero, salvaScenario, scenari, togliScenario, tracciabile } from './logic/scenario';
import { appuntamenti, seleziona } from './logic/elenco';
import { capisci } from './logic/riga';
import { corpi, scriviVisita, visitaDiOggi } from './logic/visita';
import { controlla } from './logic/corpo';
import { memoria, kcalEsterno, salvaAppunto, salvaEsterno, salvaImportazione, salvaObiettivo, salvaPausa, togliAppunto, togliEsterno, togliImportazione, togliObiettivo, togliPausa, togliVoce } from './logic/memoria';
import { aggiornaDettagli, inVigore, nomePiano, nuovaVersione, nuovoPiano, percentualiDa, pianiDieta, scriviObiettivi, togliPiano } from './logic/dieta';
import { esercizioDa, archivioEsercizi, aggiornaScheda, nomeScheda, nuovaScheda, salvaMassimale, schedaScelta, schedeDi, togliScheda, versioneScheda } from './logic/scheda';
import { nomePaziente } from './logic/comando';
import { etaAl, GIORNO, giornoBreve, isoDi, it, ms, num, plurale, uid } from './logic/base';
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
const FOGLI = [['confronto', 'Andamento'], ['misure', 'Misure'], ['piano', 'Piano'], ['scheda', 'Scheda'], ['diario', 'Diario']];
const MAX_LIVELLI = 10;
// dove si era rimasti, paziente per paziente, finché l'app è aperta
const ricordo = { pid: null, viste: {}, scorri: {}, lista: { filtri: {}, ordine: 'appuntamento', linea: 'peso' }, periodo: 365, cima: { current: 0 }, scelta: 0 };

const Stampante = ({ porta }) => { const c = usePrintCenter(); useEffect(() => { porta.current = c?.open; }, [c, porta]); return null; };

// quali fogli esistono per un paziente lo dicono i suoi dati
const contenuti = (p) => (p ? { confronto: true, misure: corpi(p).length > 0, piano: pianiDieta(p).length > 0, scheda: schedeDi(p).some((s) => !s.vuota || s.bozza) || Object.keys(p.allenamento?.massimali || {}).length > 0, diario: memoria(p).diario.voci.length > 0 } : {});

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

    // ---- il tempo di questo paziente ----
    const livs = useMemo(() => livelli(p, oggi), [p, oggi]), ci = useMemo(() => contenuti(p), [p]);
    const sotto = useMemo(() => (p ? corsie(p, oggi) : []), [p, oggi]), fatti = useMemo(() => (p ? eventi(p) : []), [p]), primo = useMemo(() => (p ? primoGiorno(p, livs, oggi) : oggi), [p, livs, oggi]);
    const attivi = (v.attivi || iniziali(livs, stretta ? 3 : window.innerHeight >= 1000 ? 10 : 7)).filter((id) => livs.some((l) => l.id === id));
    const passato = passatoDi(oggi, periodo, primo), sposta = v.sposta || 0, lista_sc = p ? scenari(p) : [];
    const fino = p ? Math.max(0, ...[...lista_sc, ...memoria(p).obiettivi].map((x) => ms(x.entro) || 0), app.get(p.id) || 0) : 0;
    const dom = useMemo(() => finestra(oggi, periodo, { primo, sposta, fino }), [oggi, periodo, primo, sposta, fino]);
    const inizio = Math.max(primo, dom.da), A = Math.min(v.da ?? inizio, v.al ?? oggi), B = v.al ?? oggi, date = [giornoBreve(A, false), v.al ? giornoBreve(v.al, false) : 'oggi'], ultimaMisura = Math.max(0, ...livs.filter((l) => l.gruppo === 'corpo').flatMap((l) => l.punti.filter((x) => x.origine !== 'paziente' && x.t <= B).map((x) => x.t)));
    const  tutti = tiro ? [...lista_sc.filter((x) => x.id !== tiro.id), tiro].sort((a, b) => a.nome.localeCompare(b.nome)) : lista_sc;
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
    // un tocco sul grafico: nel confronto sceglie «allora», negli altri fogli apre ciò che valeva quel giorno
    const tocca = (t) => {
        if (t === null) return setV({ da: null, al: null });
        const vicino = (l, d) => l.reduce((a, b) => (!a || Math.abs(d(b) - t) < Math.abs(d(a) - t) ? b : a), null);
        if (foglio === 'piano') return setV({ piano: (inVigore(pianiDieta(p), t) || pianiDieta(p)[0])?.id, accanto: undefined });
        if (foglio === 'scheda') { const l = schedeDi(p).filter((x) => !x.vuota && !x.bozza); return setV({ scheda: ([...l].reverse().find((x) => x.t <= t) || l[0])?.id }); }
        if (foglio === 'diario') return setV({ diario: vicino(fatti.filter((x) => x.tipo === 'diario'), (x) => x.t)?.rif });
        if (foglio === 'misure') return setV({ visita: vicino(corpi(p), (x) => x.t)?.id });
        return setV({ da: t, ...(v.al && v.al <= t ? { al: null } : {}) });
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
    const posa = () => { const s = tiroRef.current; tiroRef.current = null; setTiro(null); if (s) modifica((q) => salvaScenario(q, s), `Scenario ${s.nome}`, `sc${s.id}`); };
    const inPiu = () => {
        const base = traccia.find((x) => x.sc.id === sc)?.sc, l = livs.find((x) => x.id === attivi[0] && tracciabile(x)) || livs.find((x) => x.id === 'peso') || livs.find(tracciabile);
        if (!nomeLibero(p)) return avvisa('Gli scenari sono già tre: togline uno');
        if (!base && !(l && leggi(l, oggi))) return avvisa('Per uno scenario serve almeno una misura o un carico');
        const s = base ? { ...base, id: uid('sc'), nome: nomeLibero(p), entro: isoDi(ms(base.entro) + 28 * GIORNO) } : nuovoScenario(l.id, leggi(l, oggi).v, oggi + 84 * GIORNO);
        modifica((q) => salvaScenario(q, s), `Scenario ${s.nome}`, `sc${s.id}`);
        setImporta(null);
        return setV({ foglio: 'confronto', insieme: false, scenario: s.id, attivi: [s.ind, ...attivi.filter((x) => x !== s.ind)].slice(0, MAX_LIVELLI) });
    };
    const confermaSc = (s, opz) => { const [n, dove] = conferma(p, s, oggi, opz); if (n === p) return; modifica(() => n, `Scenario ${s.nome} confermato`); if (dove) vai(dove.foglio, dove.id); };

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
        livs.some((l) => tracciabile(l) && leggi(l, oggi)) && { id: 'scenario', nome: 'Scenario', sotto: 'un valore e una data, tracciati sulla linea', subito: true, altri: ['obiettivo', 'traccia'], fai: inPiu },
        { id: 'esterno', nome: 'Dato di un altro professionista', sotto: 'alimentazione o allenamento', subito: true, altri: ['esterno', 'professionista esterno'], fai: () => apri('esterno', { ambito: ci.scheda && !ci.piano ? 'dieta' : 'allenamento' }) },
        { id: 'importa', nome: 'Diario del paziente', sotto: 'da testo o da file', subito: true, altri: ['importa', 'incolla', 'diario'], fai: () => apri('importa') },
        { id: 'pausa', nome: 'Interruzione', sotto: 'un periodo da segnare sulla linea', altri: ['pausa', 'vacanza', 'infortunio', 'stop'], fai: () => apri('pausa') },
    ].filter(Boolean) : [];
    const voci = [
        ...nuovi,
        ...(p ? [
            ...fogli.map(([k, n]) => ({ id: `v-${k}`, nome: n, sotto: 'apri', altri: { piano: ['alimentazione', 'dieta'], scheda: ['allenamento'], confronto: ['storico', 'andamento', 'allora e oggi'] }[k] || [], fai: () => vai(k) })),
            { id: 'obiettivo', nome: 'Obiettivo', sotto: 'un valore scritto da te', altri: ['traguardo'], fai: () => apri('obiettivo') },
            { id: 'stampa', nome: 'Stampa', altri: ['consegna', 'pdf'], fai: () => apri('stampa') },
            { id: 'paziente', nome: 'Dati del paziente', altri: ['anagrafica', 'sesso', 'nascita'], fai: () => apri('paziente') },
            { id: 'ai', nome: 'AI esterna', altri: ['ponte', 'chat'], fai: () => apri('ai') },
        ] : []),
        { id: 'calcoli', nome: 'Calcoli', altri: ['fabbisogno', 'mifflin', 'macro', 'massimale', 'laf', 'imc', 'idratazione', 'equivalenze', 'zone'], fai: () => apri('calcoli') },
        { id: 'nuovo', nome: 'Nuovo paziente', altri: ['aggiungi paziente'], fai: () => apri('nuovo') },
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
            // sul paziente: ← e → portano «allora» alla data segnata prima o dopo
            if (p && s.foglio === 'confronto' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.closest?.('[role=menu]')) { const g = [...new Set([...fatti.map((x) => x.t), ...sotto.flatMap((c) => c.voci.map((x) => x.t))])].filter((t) => t < oggi - GIORNO / 2).sort((a, b) => a - b), ora = s.v.da ?? oggi, n = e.key === 'ArrowLeft' ? g.filter((t) => t < ora - 1).pop() : g.find((t) => t > ora + 1); e.preventDefault(); setV({ da: n ?? (e.key === 'ArrowLeft' ? s.v.da ?? null : null) }); return; }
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
                {fuori === 'agenda' ? <AgendaView {...qui} initial={{ date: dateKey(new Date()) }} onOpenSettings={() => apri('impostazioni')} /> : fuori === 'chef' ? <Chef {...qui} /> : <InvoicesView {...qui} />}
                {fuori === 'agenda' && stretta && <button className="rt-torna" onClick={qui.onBack}><Indietro size={16} />Rotta</button>}
                {pannello?.tipo === 'impostazioni' && <SettingsModal db={db} onUpdateDb={onUpdateDb} onClose={chiudi} />}
            </div>
        );
    }

    const T = pannello?.tipo, eta = p && etaAl(p), statura = p && corpi(p).slice(-1)[0]?.statura, menu = (ids) => ids.map((id) => voci.find((x) => x.id === id)).filter(Boolean).map((x) => ({ nome: x.nome, fai: x.fai }));
    const durate = PERIODI.some(([g]) => g === periodo) ? PERIODI : [...PERIODI, [periodo, plurale(Math.max(1, Math.round(periodo / 30.4)), 'mese', 'mesi')]];
    const corto = p && (!periodo || passato < periodo * GIORNO), offerti = p ? durate.filter(([g]) => !g || g * GIORNO < (oggi - primo) * 1.06) : durate.filter(([g]) => g);
    const quanto = <Sel nome="Periodo" value={corto ? '0' : String(periodo)} onChange={(x) => { setPeriodo(+x); if (p) setV({ sposta: 0 }); }} voci={offerti.map(([g, n]) => [String(g), n])} />;
    const accendi = (id) => setV({ attivi: attivi.includes(id) ? (attivi.length > 1 ? attivi.filter((x) => x !== id) : attivi) : [...attivi.slice(0, MAX_LIVELLI - 1), id] });
    const compatto = foglio !== 'confronto', grande = !compatto && livs.length > 0, partita = p && apertura.current?.id === p.id && Date.now() - apertura.current.t < 1500 ? apertura.current : null;
    // sui fogli resta solo il nastro del tempo, con ciò che li riguarda: si tocca una versione e si apre
    const nastro = { piano: (c) => c.id.startsWith('dieta'), scheda: (c) => c.id.startsWith('allenamento') }[foglio] || (() => false), segnati = compatto ? fatti.filter((x) => x.tipo === 'visita' || (foglio === 'diario' && x.tipo === 'diario')) : fatti;
    const mano = {
        fuoco: (id) => setV({ attivi: [id, ...attivi.filter((x) => x !== id)] }), togli: accendi, punto: tocca, intervallo: (a, b) => (compatto ? tocca(b ?? oggi) : setV({ da: a, al: b })), oggi: () => setV({ al: null, sposta: 0 }),
        sposta: (d) => setV({ sposta: Math.max(Math.min(0, primo - oggi + passato * 0.4), Math.min(passato * 0.8, sposta + d)) }), zoom: (k) => setPeriodo((x) => Math.round(Math.max(45, Math.min(3650, (x || passato / GIORNO) * k)))),
        apri: vai, scegli: (id) => setV({ scenario: id }), traccia: trascina, posa,
    };
    return (
        <PrintCenterProvider patient={p} db={db} onUpdateDb={onUpdateDb}>
            <Stampante porta={stampaRef} />
            <div className={`rt ${pannello && T !== 'impostazioni' ? 'con-pannello' : ''}`} data-dove={!p ? 'lista' : importa ? 'importa' : foglio}>
                <header className="rt-testata">
                    {p ? (
                        <div className="chi"><button className="torna" onClick={pazienti} title="Tutti i pazienti (Esc)"><Indietro size={18} /><span>Pazienti</span></button><button className="nome" onClick={() => apri('paziente')} title="Dati del paziente">{nomePaziente(p)}<small>{[eta !== null && `${eta} anni`, statura && `${it(statura, 1)} cm`].filter(Boolean).join(', ') || 'aggiungi età e sesso'}</small></button></div>
                    ) : <div className="chi"><h1 className="nome">Pazienti<small>{righe.length === db.pazienti.length ? it(righe.length) : `${it(righe.length)} di ${it(db.pazienti.length)}`}</small></h1></div>}
                    <Barra ref={barra} testo={testo} setTesto={(t) => { setTesto(t); if (!p) { setScelta(0); ricordo.cima.current = 0; } }} voci={capite} lista={p ? null : { k: scelta }} segnaposto={p ? (stretta ? 'peso 81,2 vita 88' : 'Scrivi peso 81,2 vita 88, una nota, un nome') : 'Cerca un paziente'} onScegli={fai} onIncolla={incolla} onFile={(f) => (p ? apri('importa', { file: f }) : avvisa('Prima apri il paziente a cui appartiene questo file'))} />
                    <div className="oltre">
                        {p ? <><Menu destra classe="rt-b" etichetta="Nuovo" titolo="Aggiungi a questo paziente" voci={nuovi.map((x) => ({ nome: x.nome, sotto: x.sotto, fai: x.fai }))} />{!stretta && <button className="rt-b chiaro" onClick={() => apri('stampa')}>Stampa</button>}</> : <><button className="rt-b" onClick={() => apri('nuovo')}>{stretta ? 'Nuovo' : 'Nuovo paziente'}</button>{!stretta && <button className="rt-b chiaro" onClick={() => setFuori('agenda')}>Agenda</button>}</>}
                        <ArchiveStatusChip orb />
                        <Menu destra classe="rt-ic" titolo="Studio e impostazioni" voci={menu([p && stretta && 'stampa', p && 'paziente', p && 'obiettivo', 'calcoli', 'nuovo', 'agenda', 'chef', 'fatture', 'ai', 'tasti', 'imp', 'area', 'esci'])}><Altro /></Menu>
                    </div>
                </header>

                {!p ? (
                    <main className="rt-corpo fermo"><Pazienti righe={righe} totale={db.pazienti.length} oggi={oggi} stretta={stretta} stato={lista} setStato={cambiaLista} salvate={salvate} salva={() => salvaViste([...salvate, { id: uid('vi'), mia: true, filtri: lista.filtri, ordine: lista.ordine }])} togli={(id) => salvaViste(salvate.filter((x) => x.id !== id))} testo={testo} scelta={scelta} setScelta={setScelta} onApri={apriPaziente} periodo={periodo} comandi={stretta ? null : quanto} nuovo={() => apri('nuovo')} memoria={ricordo.cima} /></main>
                ) : (
                    <main ref={corpo} className="rt-corpo" onScroll={(e) => { ricordo.scorri[luogo] = e.currentTarget.scrollTop; }}>
                        {importa ? <Importa key={importa.k} p={p} db={db} inizio={importa.inizio} file={importa.file} demo={isExample(p) || import.meta.env?.DEV} onChiudi={() => setImporta(null)} onImporta={(x) => { modifica((q) => salvaImportazione(q, x).p, `${plurale(x.voci.length, 'voce importata', 'voci importate')}`); setImporta(null); setV({ foglio: 'diario', diario: undefined }); }} />
                            : (
                                <>
                                    <nav className="rt-fogli" aria-label="Fogli">{fogli.map(([k, n]) => <button key={k} aria-current={foglio === k ? 'page' : undefined} onClick={() => vai(k)}>{n}</button>)}<button className="calc" aria-pressed={T === 'calcoli'} onClick={() => (T === 'calcoli' ? chiudi() : apri('calcoli'))}>Calcoli</button></nav>
                                    <div className={compatto || !(livs.length || sotto.length || fatti.length) ? '' : 'rt-tavolo'}>
                                    {(livs.length > 0 || sotto.length > 0 || fatti.length > 0) && (
                                        <section className={`rt-tempo ${compatto ? 'compatto' : ''}`} aria-label="Il tempo del paziente">
                                            <Grafico key={p.id} oggi={oggi} livs={livs} attivi={attivi} insieme={!!v.insieme && attivi.length > 1} dom={dom} inizio={inizio} ultima={ultimaMisura} da={compatto ? null : v.da ?? null} al={compatto ? null : v.al ?? null} corsie={compatto ? sotto.filter(nastro) : sotto} eventi={segnati} pause={memoria(p).pause} app={app.get(p.id) || null} obiettivi={memoria(p).obiettivi} traccia={traccia} scelto={sc} compatto={compatto} stretta={stretta} partenza={partita} aperto={compatto ? `${{ misure: 'visita' }[foglio] || foglio}|${{ piano: pianoAperto?.id, scheda: schedaAperta?.id, misure: visitaAperta?.id, diario: v.diario ?? fatti.find((x) => x.tipo === 'diario')?.rif }[foglio]}` : null} comandi={stretta ? null : quanto} on={mano} />
                                            {grande && (
                                                <div className="rt-livelli">
                                                    {stretta && quanto}
                                                    {attivi.length > 1 && <Scelta nome="Come si leggono i livelli" voci={[['no', 'Corsie'], ['si', 'Insieme']]} value={v.insieme ? 'si' : 'no'} onChange={(x) => setV({ insieme: x === 'si' })} />}
                                                    {livs.length > 1 && <Menu classe="rt-b chiaro" etichetta={stretta ? 'Righe' : 'Scegli le righe'} titolo="Righe del grafico" voci={GRUPPI.flatMap(([g]) => livs.filter((l) => l.gruppo === g)).map((l) => ({ nome: l.nome, sotto: l.unita, spunta: attivi.includes(l.id), resta: true, fai: () => accendi(l.id) }))} />}
                                                    {!stretta && livs.length > attivi.length && <button className="rt-p" aria-expanded={!!v.tutte} onClick={() => setV({ tutte: !v.tutte })}>{v.tutte ? 'Chiudi la tabella' : `Tutte le misure (${livs.length})`}</button>}
                                                    {(v.da || v.al) && <button className="rt-p" onClick={() => setV({ da: null, al: null })}>Dall’inizio a oggi</button>}
                                                    {sposta !== 0 && <button className="rt-p" onClick={mano.oggi}>Torna a oggi</button>}
                                                </div>
                                            )}
                                            {grande && v.tutte && <Tabella livs={livs} a={A} b={B} date={date} ultima={ultimaMisura} />}
                                        </section>
                                    )}
                                    <div className={`rt-foglio ${compatto ? '' : 'accanto'}`} key={foglio}>
                                        {foglio === 'piano' ? <Piano p={p} db={db} cartella={() => apri('paziente')} scelto={v.piano} accanto={v.accanto} modifica={modifica} nuovo={() => creaPiano()} versione={(x) => { const [n, id] = nuovaVersione(p, x); modifica(() => n, 'Nuova versione del piano'); setV({ piano: id, accanto: undefined }); }} apri={apri} elimina={(x) => { modifica((q) => togliPiano(q, x), `«${nomePiano(x)}» eliminato`); setV({ piano: undefined }); }} />
                                            : foglio === 'scheda' ? <Scheda p={p} db={db} scelto={v.scheda} modifica={modifica} nuova={() => creaScheda()} versione={(x) => { const [n, id] = versioneScheda(p, x.id); modifica(() => n, 'Nuova versione della scheda'); setV({ scheda: id }); }} apri={apri} elimina={(x) => { modifica((q) => togliScheda(q, x.id), `«${nomeScheda(x)}» eliminata`); setV({ scheda: undefined }); }} />
                                                : foglio === 'diario' ? <Diario p={p} scelto={v.diario} scegli={(d) => setV({ diario: d })} importa={() => apri('importa')} togliImportazione={(i) => modifica((q) => togliImportazione(q, i.id), `Importazione del ${giornoBreve(i.quando)} annullata`)} togliVoce={(id) => modifica((q) => togliVoce(q, id), 'Voce tolta')} />
                                                    : foglio === 'misure' ? <Misure p={p} scelta={v.visita} scegli={(id) => setV({ visita: id })} da={v.da} modifica={modifica} avvisa={avvisa} nasce={v.nasce} stretta={stretta} />
                                                        : livs.length || sotto.length || fatti.length ? (
                                                            <><Scenari traccia={traccia} scelto={sc} scegli={(id) => setV({ scenario: id })} scrivi={(s) => modifica((q) => salvaScenario(q, s), `Scenario ${s.nome}`, `sc${s.id}`)} togli={(id) => modifica((q) => togliScenario(q, id), 'Scenario tolto')} conferma={confermaSc} nuovo={inPiu} oggi={oggi} /><Accanto p={p} livs={livs} date={date} a={A} b={B} apri={vai} togliNota={(id) => modifica((q) => togliAppunto(q, id), 'Nota tolta')} /></>
                                                        ) : <div className="rt-vuoto"><p>La linea di {p.nome || 'questo paziente'} comincia dal primo dato: una misura, un piano, una scheda o un diario.</p><p><button className="rt-b" onClick={nuovi[0].fai}>Visita di oggi</button> <button className="rt-b chiaro" onClick={() => creaPiano()}>Piano alimentare</button> <button className="rt-b chiaro" onClick={() => creaScheda()}>Scheda</button> <button className="rt-b chiaro" onClick={() => apri('importa')}>Diario</button></p></div>}
                                    </div>
                                    </div>
                                </>
                            )}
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
