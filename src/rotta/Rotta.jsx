// Rotta: la quarta schermata. Una linea, il suo futuro si tira, il piano si riscrive. Mappa dei file: README.md
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './rotta.css';
import { Linea } from './ui/Linea';
import { Peso } from './Peso';
import { Carico } from './Carico';
import { Comando } from './ui/Comando';
import { Ponte } from './ui/Ponte';
import { NuovoPaziente, Tasti } from './ui/Pannelli';
import { Altro, Cerca, Indietro, Piu } from './ui/icone';
import { statoPeso } from './logic/peso';
import { statoCarico } from './logic/carico';
import { giro, proposteCarico, proposteDieta, verdettoCarico, verdettoPeso, base as fiducia } from './logic/proposte';
import { applicaLeva } from './logic/ponte';
import { isExample } from '../storage/example/example';
import { useCompact } from '../hooks/useCompact';
import { fmtTime, minutesOf } from '../components/agenda/agendaLogic';
import { ActionSheet } from '../components/mobile/MobileChrome';
import { ArchiveStatusChip } from '../components/archive/ArchiveStatusChip';
import { SettingsModal } from '../views/settings/SettingsModal';
import { PatientDetail } from '../views/patientDetail/PatientDetail';
import { ProfessionalSuite } from '../views/ProfessionalSuite';
import { PrintCenterProvider } from '../components/reports/printCenter/PrintCenterProvider';
import { DietPlan } from '../components/patient/diet/DietPlan';
import { TrainingPlan } from '../components/patient/training/TrainingPlan';
import { newDiet } from '../stile/PlanHome';

const mezzogiorno = () => new Date().setHours(12, 0, 0, 0);

export const Rotta = ({ db, onUpdateDb, onSwitchArea, onExit }) => {
    const stretta = useCompact(767);
    const [oggi, setOggi] = useState(mezzogiorno);
    useEffect(() => { const id = setInterval(() => setOggi(mezzogiorno()), 60000); return () => clearInterval(id); }, []);

    // l'ordine si decide all'ingresso: non deve saltare sotto le dita mentre si lavora
    const [ordine] = useState(() => giro(db, mezzogiorno()).map((x) => x.p.id));
    const elenco = useMemo(() => {
        const per = new Map(giro(db, oggi).map((x) => [x.p.id, x]));
        return [...ordine.filter((id) => per.has(id)), ...[...per.keys()].filter((id) => !ordine.includes(id))].map((id) => per.get(id));
    }, [db.pazienti, db.agenda, oggi, ordine]); // eslint-disable-line react-hooks/exhaustive-deps
    const [pid, setPid] = useState(() => ordine[0] ?? null);
    const p = db.pazienti.find((x) => x.id === pid) || elenco[0]?.p || null;

    const [faccia, setFaccia] = useState('peso');
    const [bozze, setBozze] = useState({}); // { [paziente]: { peso, carico } }: cambiando paziente non si perde niente
    const [tenute, setTenute] = useState({});
    const [scelto, setScelto] = useState(null); // momento del passato che si sta guardando
    const [prova, setProva] = useState(null); // anteprima dal comando rapido
    const [comando, setComando] = useState(null);
    const [pannello, setPannello] = useState(null); // ponte | tasti | nuovo | altro | impostazioni
    const [fuori, setFuori] = useState(null); // moduli esistenti a tutto schermo: scheda | menu | allenamento | tutto
    const [nota, setNota] = useState(null);
    const [giri, setGiri] = useState([]);
    const [inUso, setInUso] = useState(null);
    const [scartateQui, setScartateQui] = useState([]);
    const storia = useRef([]);

    const sp = useMemo(() => p && statoPeso(p, oggi), [p, oggi]);
    const sc = useMemo(() => p && statoCarico(p, oggi), [p, oggi]);
    const chiave = `${p?.id}|${faccia}`;
    const bozza = bozze[p?.id]?.[faccia] || null;
    const setBozza = useCallback((b, f = faccia) => { if (b) setNota(null); setBozze((x) => ({ ...x, [p.id]: { ...x[p.id], [f]: b } })); }, [p?.id, faccia]);

    const impostazioni = db.rotta || {};
    const scrivi = (patch) => onUpdateDb((prev) => ({ ...prev, rotta: { ...prev.rotta, ...patch } }));
    const scartate = [...scartateQui, ...(impostazioni.scartate?.[p?.id] || [])];
    const proposte = useMemo(() => (!p ? [] : faccia === 'peso' ? proposteDieta(sp) : proposteCarico(sc)), [p, faccia, sp, sc]);
    const proposta = proposte.find((x) => !scartate.includes(x.id)) || null;
    const scarta = (x) => {
        setScartateQui((l) => [...l, x.id]);
        // si ricorda nel file, tranne che per il paziente di esempio (non deve creare modifiche da salvare)
        if (!isExample(p)) scrivi({ scartate: { ...impostazioni.scartate, [p.id]: [...(impostazioni.scartate?.[p.id] || []), x.id].slice(-12) } });
    };

    const vai = (id) => { setPid(id); setScelto(null); setProva(null); setGiri([]); setInUso(null); setNota(null); };
    const passo = (d) => { const i = elenco.findIndex((x) => x.p.id === p?.id); const n = elenco[(i + d + elenco.length) % elenco.length]; if (n) vai(n.p.id); };
    const cambiaFaccia = (f) => { setFaccia(f); setScelto(null); setProva(null); setInUso(null); };

    const fatto = (testo, annulla, azione = null) => { if (annulla) storia.current.push({ annulla, testo }); setNota({ testo, annulla: !!annulla, azione, k: Date.now() }); };
    const annulla = () => { const u = storia.current.pop(); if (!u) return; u.annulla(); setNota({ testo: 'Annullato', k: Date.now() }); };
    useEffect(() => { if (!nota) return undefined; const id = setTimeout(() => setNota(null), 9000); return () => clearTimeout(id); }, [nota]);

    const suPaziente = (fn) => onUpdateDb((prev) => ({ ...prev, pazienti: prev.pazienti.map((x) => (x.id === p.id ? fn(x) : x)) }));
    // le misure prese qui entrano nella visita in sospeso, la stessa che poi si completa in "Nuova visita"
    const misura = (campi, testo) => {
        const { bozza: b0, bozzaAt: t0 } = p;
        const id = p.id;
        suPaziente((x) => ({ ...x, bozza: { ...x.bozza, ...campi }, bozzaAt: new Date().toISOString() }));
        fatto(testo, () => onUpdateDb((prev) => ({ ...prev, pazienti: prev.pazienti.map((x) => (x.id === id ? { ...x, bozza: b0, bozzaAt: t0 } : x)) })), { testo: 'Completa la visita', fai: () => setFuori({ tipo: 'scheda' }) });
    };
    const pesa = (kg) => { setBozza(null, 'peso'); misura({ peso: String(kg) }, `${String(kg).replace('.', ',')} kg segnati nella visita di oggi`); };

    const confermata = (testo, r, azione) => {
        if (inUso) { setGiri((g) => [...g, { leva: inUso.leva, valore: inUso.valore, esito: 'accettata' }]); setInUso(null); }
        setBozza(null);
        setTenute((t) => ({ ...t, [chiave]: [] }));
        fatto(testo, r.annulla, azione);
    };

    const azioni = {
        scheda: () => setFuori({ tipo: 'scheda' }),
        menu: () => setFuori({ tipo: 'menu', visita: sp.attuale?.id ?? newDiet(p, onUpdateDb) }),
        allenamento: () => setFuori({ tipo: 'allenamento' }),
        tutto: () => setFuori({ tipo: 'tutto' }),
        nuovo: () => setPannello('nuovo'),
        impostazioni: () => setPannello('impostazioni'),
        ponte: () => setPannello('ponte'),
        tasti: () => setPannello('tasti'),
        peso: () => cambiaFaccia('peso'),
        carico: () => cambiaFaccia('carico'),
    };
    const chiudiComando = () => { setComando(null); setProva(null); };
    const esegui = (v) => {
        chiudiComando();
        if (v.peso) { cambiaFaccia('peso'); return pesa(v.peso); }
        if (v.bozza) { cambiaFaccia(v.faccia); return setBozza(v.bozza, v.faccia); }
        if (v.paziente) return vai(v.paziente);
        return azioni[v.azione]?.();
    };
    const contestoComando = useMemo(() => ({ peso: sp, carico: sc, bozzaPeso: bozze[p?.id]?.peso, bozzaCarico: bozze[p?.id]?.carico, pazienti: db.pazienti, faccia }), [sp, sc, bozze, p, db.pazienti, faccia]);

    // tastiera: la schermata attiva espone qui i suoi gesti
    const gesti = useRef({});
    const stato = useRef({});
    stato.current = { libero: comando === null && !pannello && !fuori, scelto };
    useEffect(() => {
        const tasto = (e) => {
            const s = stato.current;
            if (fuori || pannello === 'impostazioni') return;
            if (e.key === 'Escape') {
                if (pannello) return setPannello(null);
                if (s.scelto != null) return setScelto(null);
                setInUso(null);
                return gesti.current.scarta?.();
            }
            if (!s.libero || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return undefined;
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); return annulla(); }
            if (e.metaKey || e.ctrlKey) return undefined;
            const bottone = e.target.closest?.('button,[role="spinbutton"]');
            if (e.key === 'PageDown' || (e.altKey && e.key === 'ArrowDown')) { e.preventDefault(); return passo(1); }
            if (e.key === 'PageUp' || (e.altKey && e.key === 'ArrowUp')) { e.preventDefault(); return passo(-1); }
            if (e.altKey) return undefined;
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); return gesti.current.sposta?.(e.key === 'ArrowUp' ? 1 : -1); }
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); return gesti.current.sfoglia?.(e.key === 'ArrowLeft' ? -1 : 1); }
            if (bottone && (e.key === 'Enter' || e.key === ' ')) return undefined;
            if (e.key === 'Enter') return gesti.current.avanti?.();
            if (e.key === ' ') { e.preventDefault(); return cambiaFaccia(faccia === 'peso' ? 'carico' : 'peso'); }
            if (e.key === '?') return setPannello('tasti');
            if (e.key.length === 1 && /[\p{L}\d+\-−/]/u.test(e.key)) { e.preventDefault(); return setComando(e.key === '/' ? '' : e.key); }
            return undefined;
        };
        window.addEventListener('keydown', tasto);
        return () => window.removeEventListener('keydown', tasto);
    });

    // ---------- moduli esistenti, così come sono ----------
    if (fuori?.tipo === 'scheda' && p) return <PatientDetail key={p.id} patient={p} db={db} onUpdateDb={onUpdateDb} onBack={() => setFuori(null)} onOpenAgenda={() => setFuori({ tipo: 'tutto' })} onOpenChef={() => setFuori({ tipo: 'tutto' })} />;
    if (fuori && fuori.tipo !== 'tutto' && p)
        return (
            <PrintCenterProvider patient={p} db={db} onUpdateDb={onUpdateDb}>
                <div className="rt-fuori">
                    <div className="rt-ritorno"><button onClick={() => setFuori(null)}><Indietro /> Rotta di {p.nome}</button></div>
                    <div className="rt-modulo">{fuori.tipo === 'menu' ? <DietPlan patient={p} db={db} onUpdateDb={onUpdateDb} initialVisitId={fuori.visita} /> : <TrainingPlan patient={p} db={db} onUpdateDb={onUpdateDb} />}</div>
                </div>
            </PrintCenterProvider>
        );
    if (fuori) return <div className="rt-tutto"><ProfessionalSuite data={db} onUpdateDb={onUpdateDb} onSwitchArea={onSwitchArea} /><button className="rt-torna" onClick={() => setFuori(null)}><Indietro /> Rotta</button></div>;

    const comune = p && {
        chiave, p, oggi, stretta, bozza: prova?.faccia === faccia ? prova.bozza : bozza, setBozza, proposta, scarta, scelto, setScelto, gesti, onUpdateDb, confermata,
        inProva: !!prova, invito: !impostazioni.tirato, onTirato: () => { if (!impostazioni.tirato) scrivi({ tirato: true }); },
        tenute: tenute[chiave] || [], setTenute: (l) => setTenute((t) => ({ ...t, [chiave]: l })), esterna: inUso?.faccia === faccia ? inUso : null, scordaEsterna: () => setInUso(null), Linea,
    };

    return (
        <div className={`rt ${pannello === 'ponte' ? 'con-ponte' : ''}`}>
            <header className="rt-testa">
                <div className="rt-chi">
                    {p ? (
                        <>
                            <h1><button onClick={() => setComando('')} title="Cambia paziente o scrivi un comando">{p.nome} {p.cognome}</button></h1>
                            <p className="rt-verdetto" title={faccia === 'peso' ? fiducia(sp) : undefined}>{faccia === 'peso' ? verdettoPeso(sp) : verdettoCarico(sc)}</p>
                            {faccia === 'peso' && <p className="rt-fiducia">{fiducia(sp)}</p>}
                        </>
                    ) : <h1>Rotta</h1>}
                </div>
                <div className="rt-strumenti">
                    {p && <div className="rt-facce" role="group" aria-label="Linea">
                        {[['peso', 'Peso'], ['carico', 'Carico']].map(([id, t]) => <button key={id} aria-pressed={faccia === id} className={faccia === id ? 'on' : ''} onClick={() => cambiaFaccia(id)}>{t}</button>)}
                    </div>}
                    <button className="rt-icona" onClick={() => setComando('')} aria-label="Cerca o scrivi un comando" title="Basta iniziare a scrivere"><Cerca /></button>
                    <ArchiveStatusChip orb />
                    <button className="rt-icona" onClick={() => setPannello('altro')} aria-label="Altro"><Altro /></button>
                </div>
            </header>

            {!p ? (
                <main className="rt-inizio"><p>La linea comincia dalla prima persona che segui.</p><button className="rt-si" onClick={() => setPannello('nuovo')}>Nuovo paziente</button></main>
            ) : faccia === 'peso' ? (
                <Peso key={chiave} {...comune} st={sp} pesa={pesa} misura={misura} suPaziente={suPaziente} apriMenu={azioni.menu} />
            ) : (
                <Carico key={chiave} {...comune} st={sc} apri={azioni.allenamento} />
            )}

            <nav className="rt-giro" aria-label="Pazienti">
                {elenco.map((x) => (
                    <button key={x.p.id} ref={x.p.id === p?.id ? (el) => el?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) : null} className={x.p.id === p?.id ? 'on' : ''} aria-current={x.p.id === p?.id || undefined} onClick={() => vai(x.p.id)}>
                        {x.ora && <time>{fmtTime(minutesOf({ start: `${x.ora.getFullYear()}-1-1T${x.ora.getHours()}:${x.ora.getMinutes()}` }))}</time>}
                        {x.p.nome} {x.p.cognome}
                        {x.bisogno >= 3 && <i title="C’è una proposta importante" aria-label="proposta importante" />}
                    </button>
                ))}
                <button className="rt-piu" onClick={() => setPannello('nuovo')} aria-label="Nuovo paziente"><Piu size={16} /></button>
            </nav>

            {comando !== null && <Comando iniziale={comando} contesto={contestoComando} onAnteprima={(v) => { if (v && v.faccia !== faccia) cambiaFaccia(v.faccia); setProva(v); }} onEsegui={esegui} onChiudi={chiudiComando} />}
            {pannello === 'ponte' && p && (
                <Ponte
                    key={`ponte|${chiave}`} attivo={!!impostazioni.ponte} onAttiva={(v) => scrivi({ ponte: v })} faccia={faccia} giri={giri} inUso={inUso} onChiudi={() => setPannello(null)}
                    contesto={{ peso: sp, carico: sc, paziente: p, db }}
                    onProva={(x) => { const b = applicaLeva(x, { peso: sp, carico: sc, bozzaPeso: bozze[p.id]?.peso, bozzaCarico: bozze[p.id]?.carico }); if (b) { setInUso(x); setScelto(null); setBozza(b, x.faccia); if (x.faccia !== faccia) setFaccia(x.faccia); if (stretta) setPannello(null); } }}
                    onEsito={(x, esito) => { setGiri((g) => [...g, { leva: x.leva, valore: x.valore, esito }]); if (inUso === x) { setInUso(null); setBozza(null); } }}
                />
            )}
            {pannello === 'altro' && (
                <ActionSheet
                    title={p ? `${p.nome} ${p.cognome}` : 'Rotta'} subtitle="Il resto di URBIOS" onClose={() => setPannello((x) => (x === 'altro' ? null : x))}
                    groups={[
                        p ? [
                            { label: 'Scheda completa', icon: 'ph-user', onClick: azioni.scheda },
                            { label: 'Menù', icon: 'ph-fork-knife', onClick: azioni.menu },
                            { label: 'Allenamento', icon: 'ph-barbell', onClick: azioni.allenamento },
                            { label: 'Consulta un’altra AI', icon: 'ph-arrows-left-right', onClick: azioni.ponte },
                        ] : [],
                        [
                            { label: 'Agenda, Chef, contabilità', icon: 'ph-squares-four', onClick: azioni.tutto },
                            { label: 'Impostazioni', icon: 'ph-gear', onClick: azioni.impostazioni },
                            { label: 'Scorciatoie da tastiera', icon: 'ph-keyboard', onClick: azioni.tasti },
                            ...(onSwitchArea ? [{ label: 'Cambia area', icon: 'ph-swap', onClick: onSwitchArea }] : []),
                            ...(onExit ? [{ label: 'Esci', icon: 'ph-sign-out', tone: 'danger', onClick: onExit }] : []),
                        ],
                    ].filter((g) => g.length)}
                />
            )}
            {pannello === 'impostazioni' && <SettingsModal db={db} onUpdateDb={onUpdateDb} onClose={() => setPannello(null)} />}
            {pannello === 'tasti' && <Tasti onChiudi={() => setPannello(null)} />}
            {pannello === 'nuovo' && <NuovoPaziente onChiudi={() => setPannello(null)} onCrea={(n) => { onUpdateDb((prev) => ({ ...prev, pazienti: [...prev.pazienti, n] })); setPannello(null); vai(n.id); }} />}

            {nota && (
                <div className="rt-nota-giu" role="status" key={nota.k}>
                    <span>{nota.testo}</span>
                    {nota.azione && <button onClick={nota.azione.fai}>{nota.azione.testo}</button>}
                    {nota.annulla && <button onClick={annulla}>Annulla</button>}
                </div>
            )}
        </div>
    );
};
