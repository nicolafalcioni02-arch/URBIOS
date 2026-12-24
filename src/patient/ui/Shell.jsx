import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from './bits.jsx';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';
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
import { nextMeal } from './logic.js';
import { useRetro } from '../aspetto.js';

const TABS_RETRO = [['home', 'Home', 'home'], ['diet', 'Dieta', 'apple'], ['train', 'Schede', 'dumbbell'], ['me', 'Profilo', 'user']];
// Con le bollicine il Profilo si apre dalla Home e in basso c'è il Peso
const TABS = [['home', 'Oggi', 'home'], ['diet', 'Pasti', 'apple'], ['train', 'Palestra', 'dumbbell'], ['weight', 'Peso', 'balance']];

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
    // «Inizia»: schermata viola a tutto schermo con il saluto, poi parte l'allenamento
    const [hi, setHi] = useState(false);
    const retro = useRetro();
    useEffect(() => { if (!hi) return undefined; const t = setTimeout(() => setHi(false), 1700); return () => clearTimeout(t); }, [hi]);
    const go = (t) => { setTab(t); setSub(null); };
    const nav = (n) => { if (n.name === 'vai') go(n.tab); else if (n.name === 'diet') { setTab('diet'); setSub({ name: 'diet', id: n.id }); } else setSub(n); };
    // il puntatore sta solo in memoria (useRef in App): mai salvato; niente pulizia, così sopravvive al blocco
    useEffect(() => { if (onWhere) onWhere(sub && sub.name === 'live' ? { name: 'live', id: sub.id, w: sub.w, d: sub.d, da: sub.da, at: Date.now() } : null); }, [sub]);
    if (sub && sub.name === 'live' && hi) return <div className="pt-hi" role="status"><UrbiosLogo size={84} /><b>Buon allenamento</b></div>;
    // finito l'allenamento si va sulla strada, a vedere la sfera che passa alla tappa dopo (col retrò si torna alla home)
    if (sub && sub.name === 'live') return <Live rt={rt} id={sub.id} w={sub.w} d={sub.d} onExit={(done) => {
        // partito da una scheda d'archivio: si torna sulla sua strada, col titolo e il tasto indietro
        const archivio = !retro && sub.da === 'percorso', fatto = { id: sub.id, w: sub.w, d: sub.d };
        setSub(archivio ? { name: 'percorso', id: sub.id, fine: done ? fatto : null } : done && !retro ? { name: 'fine', ...fatto } : null);
        if (done || archivio) setTab(retro ? 'home' : 'train');
    }} />;
    const docs = rt.docs.list();
    const tabs = (retro ? TABS_RETRO : TABS).filter(([k]) => !docs.length || (k === 'diet' ? docs.some((d) => d.kind === 'diet') : k === 'train' ? docs.some((d) => d.kind === 'training') : true));
    const act = (k) => {
        if (k === 'me') go('me');
        else if (k === 'weight') setSheet({ kind: 'weight' });
        else if (k === 'extra') setSheet({ kind: 'extra' });
        // tutto lo scambio col professionista sta in «Messaggi»: i richiami lo aprono già sul lato giusto
        else if (k === 'messaggi' || k === 'aggiorna' || k === 'recupera') setSheet({ kind: 'messaggi', apri: k === 'aggiorna' ? 'manda' : k === 'recupera' ? 'recupero' : 'ricevi' });
        else if (k === 'visit' || k === 'notes' || k === 'shop') setSheet({ kind: k });
        else if (k === 'eat') { const m = nextMeal(docs, rt.docs.get, rt.log.get()); setTab('diet'); setSub(m ? { name: 'diet', id: m.docId } : null); if (m) setSheet({ kind: 'meal', ...m }); }
    };
    // con le bollicine tutto sta a tutta altezza; il retrò tiene le sue schermate
    const piena = !retro;
    const meal = (s) => setSheet({ kind: 'meal', ...s }), extra = (s) => setSheet({ kind: 'extra', ...s }), avvia = (s) => { setHi(true); setSub({ name: 'live', ...s, da: sub && sub.da }); };
    const schede = (vista0) => <Schede rt={rt} docs={docs} onOpen={nav} vista0={vista0} onBack={retro ? undefined : () => setSub(null)} onStart={avvia} />;
    // «Messaggi» è una schermata intera: prende il posto di quella sotto, senza barra
    const intera = sheet?.kind === 'messaggi';
    // gli appunti si aprono anche sopra «Messaggi», che resta lì sotto
    const chiudiAppunti = () => setSheet((s) => (s?.kind === 'messaggi' ? { ...s, appunti: false } : null));
    let body;
    // la scheda di un giorno si apre dalla strada: indietro torna lì
    const indietro = () => setSub(sub.da === 'percorso' ? { name: 'percorso', id: sub.id } : sub.da === 'archivio' ? { name: 'archivio' } : null);
    if (sub && sub.name === 'train') body = <TrainDetail rt={rt} id={sub.id} w0={sub.w} d0={sub.d} onBack={indietro} onStart={avvia} />;
    else if (tab === 'home') body = <Home rt={rt} onNav={nav} onAct={act} />;
    else if (tab === 'train' && retro) body = schede(sub && sub.name === 'archivio' ? 'archivio' : 'scheda');
    else if (tab === 'train') body = sub && (sub.name === 'archivio' || sub.name === 'analisi') ? schede(sub.name)
        : sub && sub.name === 'percorso' ? <Palestra rt={rt} id={sub.id} finito={sub.fine} onBack={() => setSub({ name: 'archivio' })} onScheda={(s) => setSub({ name: 'train', ...s, da: 'percorso' })} />
            : <Palestra rt={rt} finito={sub && sub.name === 'fine' ? sub : null} onScheda={(s) => setSub({ name: 'train', ...s })} onAnalisi={() => setSub({ name: 'analisi' })} onArchivio={() => setSub({ name: 'archivio' })} />;
    else if (tab === 'diet' && retro) body = <Nutrition rt={rt} id={sub && sub.id} onMeal={meal} onExtra={extra} />;
    else if (tab === 'diet') body = sub && sub.name === 'tutta' ? <Nutrition rt={rt} onMeal={meal} onExtra={extra} onBack={() => setSub(null)} />
        : <Pasti rt={rt} onMeal={meal} onExtra={extra} onTutta={() => setSub({ name: 'tutta' })} />;
    else if (tab === 'weight') body = <Peso rt={rt} onFatto={() => go('home')} onAndamento={() => setSheet({ kind: 'weight', leggi: true })} />;
    else body = <Settings rt={rt} onAct={act} onBack={() => go('home')} onLock={onLock} onForget={onForget} />;
    return (
        <>
            {intera ? <div key="messaggi" className="pt-main pt-enter is-pa"><Messaggi rt={rt} apri={sheet.apri} onClose={() => setSheet(null)} onGuarda={() => { setSheet(null); go('home'); }} onAppunti={() => setSheet((s) => ({ ...s, appunti: true }))} /></div>
                : <div key={tab + '|' + (sub ? sub.name : '')} className={'pt-main pt-enter' + (piena ? ' is-pa' : tab === 'home' && !sub ? ' is-fit' : '')}>{body}</div>}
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
