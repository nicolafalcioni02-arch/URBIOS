import React, { useState } from 'react';
import { useRetro } from '../aspetto.js';
import { TrainDetail } from './TrainDetail.jsx';
import { Icon } from './bits.jsx';
import { BodyMap } from './BodyMap.jsx';
import { Tabella } from './Tabella.jsx';
import { fmtDay } from './logic.js';
import { Frase, Giorni, Serie, Fatica, Forza, Massimi } from './Progress.jsx';
import { MUSCLES, setsByMuscle, setsSince, muscoliTop, carichi, giorniInPalestra, schedeDi } from './muscles.js';
import { Scena, donna as eDonna } from './mondo/pezzi.jsx';
import { Palco } from './mondo/Mondo.jsx';
import { atleta, inApp } from './mondo/figure/index.js';
import './analisi.css';

const ATLETA = inApp(atleta, { largo: 1.35, alto: 1.65, giu: .12 });   // la stessa della Palestra senza scheda

// Le voci e le scelte di ogni voce: tutte in basso, sotto il pollice, sempre nello stesso punto
const VOCI = [['a', 'Giorni'], ['s', 'Serie'], ['m', 'Muscoli'], ['f', 'Forza'], ['t', 'Tabella']];
const VUOTO = { a: 'Ogni allenamento accende un giorno', s: 'Le tue serie si contano da sole', m: 'I muscoli che alleni si accendono qui', f: 'Qui vedi crescere i tuoi kg', t: 'La tua scheda compare qui, appena arriva' };
const Righello = ({ voci, scelto, onScegli, etichetta, classe }) => (
    <div className={classe} role="group" aria-label={etichetta}>{voci.map(([k, t]) => <button key={k} type="button" aria-pressed={k === scelto} onClick={() => onScegli(k)}>{t}</button>)}</div>
);
const elenco = (l) => l.map((k) => MUSCLES[k].toLowerCase()).join(' e ');

const Muscoli = ({ hist, giorni, donna }) => {
    const [sel, setSel] = useState(null), sets = setsByMuscle(hist, giorni), { primi, poi, tutti } = muscoliTop(sets), periodo = `negli ultimi ${giorni} giorni`;
    const n = Math.round(sets[sel] || 0);
    const t = sel ? MUSCLES[sel] : primi.length ? 'Soprattutto ' + elenco(primi) : 'Muscoli a riposo';
    const sotto = sel ? (sets[sel] ? `circa ${Math.max(1, n)} serie ${periodo}` : `a riposo ${periodo}`) : primi.length ? (poi.length ? 'poi ' + elenco(poi) : periodo) : setsSince(hist, giorni) ? 'Di questi esercizi non so dirti i muscoli' : periodo;
    return <>
        <Frase t={t} sotto={sotto} due={primi.length > 1} />
        <BodyMap sets={sets} full={giorni === 7 ? 10 : 40} sel={sel} donna={donna} onPick={(k) => setSel((s) => (s === k ? null : k))} />
        {/* gli stessi numeri per chi usa il lettore di schermo */}
        <ul className="mo-voce">{tutti.map(([k, v]) => <li key={k}>{MUSCLES[k]}: circa {v} serie</li>)}</ul>
    </>;
};

// Analisi: una frase vera e un grafico per volta. Restituisce il contenuto e i comandi, che ogni aspetto mette dove vuole
const useAnalisi = (log, attiva) => {
    const [tab, setTab] = useState('a'), [modo, setModo] = useState({}), [donna, setDonna] = useState(eDonna);
    const righe = carichi(log.hist), vuoto = giorniInPalestra(log).mai;
    // muscoli: se in questi 7 giorni non c'è niente, si parte dai 30
    const m = { s: 'settimane', f: 'ora', m: setsSince(log.hist, 7) ? 7 : 30, ...modo };
    const scegli = (k) => setModo((x) => ({ ...x, [tab]: k })), figura = (f) => { setDonna(f); try { localStorage.setItem('pt-sex', f ? 'f' : 'm'); } catch { /* ok */ } };
    const manca = tab === 't' ? !attiva : tab === 'f' ? !righe.length : tab === 's' || tab === 'm' ? !setsSince(log.hist, 36500) : vuoto;
    const comandi = manca ? null : {
        s: <Righello classe="ana-modi" etichetta="Che cosa guardare" voci={[['settimane', 'Settimane'], ['fatica', 'Fatica']]} scelto={m.s} onScegli={scegli} />,
        m: <div className="ana-due"><Righello classe="ana-modi" etichetta="Periodo" voci={[[7, '7 giorni'], [30, '30 giorni']]} scelto={m.m} onScegli={scegli} /><Righello classe="ana-modi" etichetta="Figura" voci={[[false, 'Uomo'], [true, 'Donna']]} scelto={donna} onScegli={figura} /></div>,
        f: <Righello classe="ana-modi" etichetta="Che cosa guardare" voci={[['ora', 'Andamento'], ['massimi', 'Massimi']]} scelto={m.f} onScegli={scegli} />,
    }[tab] || null;
    const corpo = manca ? <div className="ana-vuoto"><Palco {...ATLETA} /><p key={tab}>{VUOTO[tab]}</p></div>
        : <div className={'ana-v is-' + tab} key={tab + (m[tab] || '')}>
            {tab === 'a' ? <Giorni log={log} />
                : tab === 's' ? (m.s === 'fatica' ? <Fatica hist={log.hist} /> : <Serie hist={log.hist} />)
                : tab === 'm' ? <Muscoli hist={log.hist} giorni={m.m} donna={donna} />
                : tab === 'f' ? (m.f === 'massimi' ? <Massimi righe={righe} /> : <Forza righe={righe} />)
                : <Tabella log={log} docId={attiva.meta.docId} titolo={attiva.meta.title || 'Scheda'} weeks={attiva.weeks} />}
        </div>;
    return { corpo, comandi: <div className="ana-basso">{comandi}<Righello classe="ana-voci" etichetta="Che cosa" voci={VOCI} scelto={tab} onScegli={setTab} /></div> };
};

const quanto = (a) => (a.fatti === a.tot ? 'Finita il ' + fmtDay(a.last) : !a.iniziata ? 'Da iniziare' : `${a.fatti} di ${a.tot} ${a.tot === 1 ? 'allenamento' : 'allenamenti'}, l’ultimo il ${fmtDay(a.last)}`);

// Tab Schede. Senza retrò sono due schermate che si aprono dalla Palestra: «Analisi» e «Altre schede» (`vista0`).
// Col retrò in prima vista c'è la scheda attiva (TrainDetail) con i tasti per le altre due. Tutto calcolato dal diario del telefono.
export const Schede = ({ rt, docs, onOpen, onStart, vista0 = 'scheda', onBack }) => {
    const log = rt.log.get(), retro = useRetro(), [vista, setVista] = useState(vista0);   // 'scheda' | 'analisi' | 'archivio'
    const { attiva, altre } = schedeDi(docs, rt.docs.get, log), analisi = useAnalisi(log, attiva);
    const torna = onBack || (() => setVista('scheda'));
    if (!retro && vista === 'archivio') return (
        <Scena t="Altre schede" classe="ana-schede" onBack={torna}>
            {altre.length ? <div className="sc-righe">
                {altre.map((a) => (
                    <button key={a.meta.docId} type="button" className="sc-riga" onClick={() => onOpen({ name: 'percorso', id: a.meta.docId })}>
                        <span><b>{a.meta.title || 'Scheda'}</b><small>{quanto(a)}</small></span>
                        <Icon name="chev" size={18} />
                    </button>
                ))}
            </div> : <p className="sc-vuoto">Per ora c’è solo la scheda in corso.</p>}
        </Scena>
    );
    if (!retro) return <Scena t="Analisi" classe="ana" onBack={torna} piede={analisi.comandi}>{analisi.corpo}</Scena>;
    // testata delle schermate interne, con la freccia per tornare alla scheda
    const testa = (titolo) => <div className="pt-sp-top"><header className="rt-bar rt-sk-bar"><button type="button" aria-label="Torna alla scheda" onClick={torna}><Icon name="back" size={18} /></button><b>{titolo}</b></header></div>;
    const foglio = (dentro) => <div className="pt-sp-bot pt-td-bot"><svg className="pt-td-wave" viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30V15C40 -3 90 -3 135 13S230 31 275 14 360 -2 400 12V30Z" fill="#fff" /></svg><div className="pt-sp-scroll">{dentro}</div></div>;
    if (vista === 'archivio') return (
        <div className="pt-sp">
            {testa('Altre schede')}
            {foglio(
                <div className="pt-arc" data-win="schede.lst">
                    {altre.map((a) => (
                        <button key={a.meta.docId} type="button" className="pt-arc-r" onClick={() => onOpen({ name: 'train', id: a.meta.docId, w: 0, d: 0, da: 'archivio' })}>
                            <span><b>{a.meta.title || 'Scheda'}</b><small>{quanto(a)}</small></span>
                            <Icon name="chev" size={18} />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
    if (attiva && vista === 'scheda') {
        const o = attiva.open;
        return (
            <TrainDetail key={o.id} rt={rt} id={o.id} w0={o.w} d0={o.d} onStart={onStart} azioni={<>
                    <button type="button" className="rt-sk-an pt-td-an" onClick={() => setVista('analisi')}><Icon name="chart" size={16} />Analisi</button>
                    {altre.length > 0 && <button type="button" className="pt-td-ar" aria-label="Altre schede" onClick={() => setVista('archivio')}><Icon name="archive" size={18} /></button>}
                </>} />
        );
    }
    return <div className="pt-sp">{testa('Analisi')}{foglio(<>{analisi.corpo}{analisi.comandi}</>)}</div>;
};
