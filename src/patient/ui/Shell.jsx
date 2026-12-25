import { figuraDa } from './mondo/pezzi.jsx';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from './bits.jsx';
import { Home } from './Home.jsx';
import { Schede } from './Schede.jsx';
import { TrainDetail } from './TrainDetail.jsx';
import { Live } from './Live.jsx';
import { Nutrition } from './Nutrition.jsx';
import { Pasti } from './Pasti.jsx';
import { Palestra } from './Palestra.jsx';
import { Peso } from './Peso.jsx';
import { MealSheet, ExtraSheet, WeightSheet } from './MealSheet.jsx';
import { VisitSheet, NotesSheet, ShopSheet } from './Tools.jsx';
import { Settings } from './Settings.jsx';
import { Messaggi } from './Messaggi.jsx';
import { arr, nextMeal, dayStatus, toolsOf, ymd } from './logic.js';
import { useRetro } from '../aspetto.js';
import { Chiacchiera } from './Chiacchiera.jsx';
import { dopoAllenamento, segna } from './chiacchiera.js';
import { allenamentiFatti, conTraguardo } from './legame.js';

const TABS_RETRO = [['home', 'Home', 'home'], ['diet', 'Dieta', 'apple'], ['train', 'Schede', 'dumbbell'], ['me', 'Profilo', 'user']];
const TABS = [['home', 'Oggi', 'home'], ['diet', 'Pasti', 'apple'], ['train', 'Palestra', 'dumbbell'], ['weight', 'Peso', 'balance'], ['me', 'Profilo', 'user']];

// Dock: la capsula attiva scorre da una tab all'altra (posizione misurata sui pulsanti) e cambia colore con la tab
const Dock = ({ tab, tabs, go }) => {
    const refs = useRef([]), [cap, setCap] = useState(null), i = tabs.findIndex(([k]) => k === tab);
    useLayoutEffect(() => { const b = refs.current[i]; setCap(b ? b.offsetLeft + b.offsetWidth / 2 - 24 : null); }, [tab, tabs.map((t) => t[0]).join()]);
    return (
        <nav className={'pt-dock' + (tab === 'home' || tab === 'me' ? ' is-glass' : '')} data-tab={tab} aria-label="Navigazione">
            <i className="pt-dock-t" style={cap == null ? { display: 'none' } : { translate: cap + 'px 0' }} />
            {tabs.map(([k, l, ic], n) => <button key={k} ref={(el) => { refs.current[n] = el; }} type="button" aria-label={l} aria-current={tab === k ? 'page' : undefined} className={tab === k ? 'is-on' : ''} onClick={() => go(k)}><Icon name={ic} size={22} /><span className="pt-dock-l" aria-hidden="true">{l}</span></button>)}
        </nav>
    );
};

// Struttura dell'app paziente: 4 tab con dock a capsula, dettaglio scheda, allenamento guidato, dieta e registro pasto.
// Senza aspetto retrò le 4 schermate principali sono le forme di bollicine (ui/mondo); il dettaglio si apre solo su richiesta.
export const Shell = ({ rt, onLock, onForget, initial, onWhere }) => {
    // dopo il blocco si rientra nell'allenamento (se lasciato da meno di 30 minuti e il piano esiste ancora)
    const [tab, setTab] = useState('home'), [sub, setSub] = useState(() => (initial && initial.name === 'live' && Date.now() - initial.at < 30 * 60000 && rt.docs.get(initial.id) ? initial : null)), [sheet, setSheet] = useState(null);
    const retro = useRetro();
    // finito l'allenamento URBIOS ti fa i complimenti (il saluto del giorno sta nella Home)
    const [chi, setChi] = useState(null);
    // le isole della Palestra si scaricano in anticipo (solo il file: prepararle qui farebbe scattare la sfera)
    useEffect(() => { const t = setTimeout(() => import('./mondo/strada3d.js').catch(() => {}), 4000); return () => clearTimeout(t); }, []);
    const [giro, setGiro] = useState(0);
    const go = (t) => { if (t === tab && !sub) { window.dispatchEvent(new Event('urbios:casa')); if (t === 'weight' || t === 'me') setGiro((n) => n + 1); } setTab(t); setSub(null); };   // ritoccando «Oggi» URBIOS smette di giocare e torna sé stessa, Peso e Profilo tornano alla prima pagina
    const nav = (n) => { if (n.name === 'vai') go(n.tab); else if (n.name === 'diet') { setTab('diet'); setSub({ name: 'diet', id: n.id }); } else setSub(n); };
    // il puntatore sta solo in memoria (useRef in App): mai salvato; niente pulizia, così sopravvive al blocco
    useEffect(() => { if (onWhere) onWhere(sub && sub.name === 'live' ? { name: 'live', id: sub.id, w: sub.w, d: sub.d, da: sub.da, at: Date.now() } : null); }, [sub]);
    // chi va subito in doccia non deve rispondere: «Dopo» c'è sempre
    const dopo = () => { rt.log.update((l) => segna(toolsOf(l), { dopo: true })); setChi(null); };
    if (chi) return <div className="pt-main is-pa lv-poi-chi"><Chiacchiera rt={rt} inizio={chi} chiave="dopo" onFine={() => setChi(null)} /><button type="button" className="lv-dopo" onClick={dopo}>Dopo</button></div>;
    // finito l'allenamento si va sulla strada, a vedere la sfera che passa alla tappa dopo (col retrò si torna alla home)
    if (sub && sub.name === 'live') return <Live key={[sub.id, sub.w, sub.d].join()} rt={rt} id={sub.id} w={sub.w} d={sub.d} saluto={!!sub.saluto} rifai={!!sub.rifai} onExit={(done) => {
        // partito da una scheda d'archivio: si torna sulla sua strada, col titolo e il tasto indietro
        const archivio = !retro && sub.da === 'percorso', fatto = { id: sub.id, w: sub.w, d: sub.d };
        setSub(archivio ? { name: 'percorso', id: sub.id, fine: done ? fatto : null } : done && !retro ? { name: 'fine', ...fatto } : null);
        if (done || archivio) setTab(retro ? 'home' : 'train');
        if (done && !retro && !rt.log.get().tools?.urbios?.giorni?.[ymd()]?.dopo) { const base = dopoAllenamento(allenamentiFatti(rt.log.get(), rt.docs.get)); setChi(conTraguardo(base, rt.log.get(), rt.docs.get) === base ? { ...base, dice: base.dice.slice(-1) } : base); }   // la festa è già stata: resta il complimento
    }} />;
    const docs = rt.docs.list();
    figuraDa(rt);
    const tabs = (retro ? TABS_RETRO : TABS).filter(([k]) => !docs.length || (k === 'diet' ? docs.some((d) => d.kind === 'diet') : k === 'train' ? docs.some((d) => d.kind === 'training') : true));
    const act = (k) => {
        if (k === 'me') go('me');
        else if (k === 'weight') setSheet({ kind: 'weight' });
        else if (k === 'extra') setSheet({ kind: 'extra' });
        // tutto lo scambio col professionista sta in «Messaggi»: i richiami lo aprono già sul lato giusto
        else if (k === 'messaggi' || k === 'aggiorna' || k === 'recupera' || k === 'foto') setSheet({ kind: 'messaggi', apri: k === 'aggiorna' ? 'manda' : k === 'recupera' ? 'recupero' : k === 'foto' ? 'foto' : 'ricevi' });
        else if (k === 'shop' && !retro) { setTab('diet'); setSub({ name: 'spesa' }); }
        else if (k === 'visit' && !retro) setSub({ name: 'controllo' });
        else if (k === 'visit' || k === 'notes' || k === 'shop') setSheet({ kind: k });
        else if (k === 'eat') { const m = nextMeal(docs, rt.docs.get, rt.log.get()); setTab('diet'); setSub(m ? { name: 'diet', id: m.docId } : null); if (m) setSheet({ kind: 'meal', ...m }); }
    };
    // con le bollicine tutto sta a tutta altezza; il retrò tiene le sue schermate
    const piena = !retro;
    const meal = (s) => setSheet({ kind: 'meal', ...s }), extra = (s) => setSheet({ kind: 'extra', ...s }), avvia = (s) => setSub({ da: sub && sub.da, ...s, name: 'live', saluto: true });
    // dalla Palestra un allenamento lasciato a metà riprende subito, senza passare dalla scheda
    const apriGiorno = (da) => (s) => { const g = arr(arr(rt.docs.get(s.id)?.body?.settimane)[s.w]?.giorni)[s.d]; if (g && dayStatus(rt.log.get(), s.id, s.w, s.d, g).state === 'part') avvia({ ...s, da }); else setSub({ name: 'train', ...s, da }); };
    const schede = (vista0) => <Schede rt={rt} docs={docs} onOpen={nav} vista0={vista0} onBack={retro ? undefined : () => setSub(null)} onStart={avvia} />;
    // «Messaggi» è una schermata intera: prende il posto di quella sotto, senza barra
    const intera = sheet?.kind === 'messaggi';
    // gli appunti si aprono anche sopra «Messaggi», che resta lì sotto
    const chiudiAppunti = () => setSheet((s) => (s?.kind === 'messaggi' ? { ...s, appunti: false } : null));
    let body;
    // la scheda di un giorno si apre dalla strada: indietro torna lì
    const indietro = () => setSub(sub.da === 'percorso' ? { name: 'percorso', id: sub.id, w: sub.w, d: sub.d } : sub.da === 'archivio' ? { name: 'archivio' } : sub.da === 'palestra' ? { name: 'posto', id: sub.id, w: sub.w, d: sub.d } : null);
    if (sub && sub.name === 'train') body = <TrainDetail rt={rt} id={sub.id} w0={sub.w} d0={sub.d} onBack={indietro} onStart={avvia} />;
    else if (sub && sub.name === 'controllo') body = <VisitSheet schermata rt={rt} onClose={() => setSub(null)} />;
    else if (tab === 'home') body = <Home rt={rt} onNav={nav} onAct={act} />;
    else if (tab === 'train' && retro) body = schede(sub && sub.name === 'archivio' ? 'archivio' : 'scheda');
    else if (tab === 'train') body = sub && (sub.name === 'archivio' || sub.name === 'analisi') ? schede(sub.name)
        : sub && sub.name === 'percorso' ? <Palestra rt={rt} id={sub.id} finito={sub.fine} posto={sub} onBack={() => setSub({ name: 'archivio' })} onScheda={apriGiorno('percorso')} />
            : <Palestra rt={rt} finito={sub && sub.name === 'fine' ? sub : null} posto={sub && sub.name === 'posto' ? sub : null} onScheda={apriGiorno('palestra')} onAnalisi={() => setSub({ name: 'analisi' })} onArchivio={() => setSub({ name: 'archivio' })} onRicevi={() => act('messaggi')} />;
    else if (tab === 'diet' && retro) body = <Nutrition rt={rt} id={sub && sub.id} onMeal={meal} onExtra={extra} />;
    else if (tab === 'diet') body = sub && sub.name === 'spesa' ? <ShopSheet schermata rt={rt} docs={docs} onClose={() => setSub(null)} />
        : sub && sub.name === 'tutta' ? <Nutrition rt={rt} onMeal={meal} onExtra={extra} onBack={() => setSub(null)} />
        : <Pasti rt={rt} onMeal={meal} onExtra={extra} onTutta={() => setSub({ name: 'tutta' })} onSpesa={() => act('shop')} onRicevi={() => act('messaggi')} />;
    else if (tab === 'weight') body = <Peso rt={rt} onFatto={() => go('home')} />;
    else body = <Settings rt={rt} onAct={act} onLock={onLock} onForget={onForget} />;
    return (
        <>
            {intera ? <div key="messaggi" className="pt-main pt-enter is-pa"><Messaggi rt={rt} apri={sheet.apri} onClose={() => setSheet(null)} onGuarda={(kinds) => { setSheet(null); go(kinds?.includes('diet') ? 'diet' : kinds?.includes('training') ? 'train' : 'home'); }} onAppunti={() => setSheet((s) => ({ ...s, appunti: true }))} /></div>
                : <div key={tab + '|' + (sub ? sub.name : '') + (tab === 'weight' || tab === 'me' ? giro : '')} className={'pt-main pt-enter' + (piena ? ' is-pa' : tab === 'home' && !sub ? ' is-fit' : '')}>{body}</div>}
            {!(sub && sub.name === 'train') && !intera && (
                <Dock tab={tab} tabs={tabs} go={go} />
            )}
            {sheet && sheet.kind === 'meal' && <MealSheet rt={rt} docId={sheet.docId} d={sheet.d} m={sheet.m} date={sheet.date} onSalvato={sheet.conferma ? () => go('home') : undefined} onClose={() => setSheet(null)} />}
            {sheet && sheet.kind === 'weight' && <WeightSheet rt={rt} leggi={sheet.leggi} onClose={() => setSheet(null)} />}
            {sheet && sheet.kind === 'visit' && <VisitSheet rt={rt} onClose={() => setSheet(null)} />}
            {sheet && (sheet.kind === 'notes' || sheet.appunti) && <NotesSheet rt={rt} onClose={chiudiAppunti} />}
            {sheet && sheet.kind === 'shop' && <ShopSheet rt={rt} docs={docs} onClose={() => setSheet(null)} />}
            {sheet && sheet.kind === 'extra' && <ExtraSheet rt={rt} names={sheet.names} date={sheet.date} onClose={() => setSheet(null)} />}
        </>
    );
};
