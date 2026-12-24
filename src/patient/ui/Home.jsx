import React, { useEffect } from 'react';
import { Icon, Note } from './bits.jsx';
import { daysTo, shopItems } from './Tools.jsx';
import { useRetro } from '../aspetto.js';
import { primoNome, saluto } from './nome.js';
import { RetroHome } from './retro/RetroHome.jsx';
import { Titolo, Lato, Tasto, Comandi } from './mondo/pezzi.jsx';
import { Palco } from './mondo/Mondo.jsx';
import { sfera, liquido } from './mondo/forme.js';
import { Richiamo } from './Richiamo.jsx';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';
import { arr, lastWeight, fmtKg, nextMeal, toolsOf, dietDayToday, mealKey, ymd, setsDone, prossimoAllenamento, obiettivoKcal, kcalDelGiorno, pienezza } from './logic.js';

const dayTag = (() => { const d = new Date(); return d.toLocaleDateString('it-IT', { weekday: 'short' }).replace('.', '').toUpperCase() + ' ' + d.getDate(); });

// Home «Oggi». Con l'aspetto retrò resta quella retrò (RetroHome).
export const Home = ({ rt, onNav, onAct }) => {
    const retro = useRetro();
    const docs = rt.docs.list(), conflicts = rt.docs.conflicts().length, log = rt.log.get();
    const hero = (() => { const h = prossimoAllenamento(docs, rt.docs.get, log); return h && { ...h, done: h.st.done, tot: h.st.tot }; })();
    const w = lastWeight(log), tools = toolsOf(log), dv = daysTo(tools.visit), notes = arr(tools.notes).length;
    const meal = nextMeal(docs, rt.docs.get, log), hasDiet = docs.some((d) => d.kind === 'diet');
    const mealDoc = meal && rt.docs.get(meal.docId), mealName = meal && mealDoc && mealDoc.body && arr(arr(mealDoc.body.giorni)[meal.d] && arr(mealDoc.body.giorni)[meal.d].pasti)[meal.m] ? arr(arr(mealDoc.body.giorni)[meal.d].pasti)[meal.m].nome : null;
    // pasti registrati oggi / pasti del giorno (stesso calcolo degli anelli di Progress)
    const eatV = (() => { const dt = docs.filter((d) => d.kind === 'diet').map((d) => ({ d, doc: rt.docs.get(d.docId) })).find((x) => x.doc && x.doc.body && arr(x.doc.body.giorni).length); if (!dt) return ''; const gg = arr(dt.doc.body.giorni), di = dietDayToday(log, dt.d.docId, gg, ymd()), pasti = arr(gg[di] && gg[di].pasti); return pasti.length ? `${pasti.filter((_, m) => log.meals[mealKey(dt.d.docId, di, m, ymd())]).length}/${pasti.length}` : ''; })();
    const shopAll = hasDiet ? shopItems(docs, rt.docs.get, tools.cfg.days, tools.cfg.people) : [], shopLeft = shopAll.filter((x) => !tools.shop[x.k]).length;
    // Strumenti: sotto l'icona il dato, se c'è; altrimenti la parola
    const tiles = [
        ...(hasDiet && hero ? [{ k: 'eat', ic: 'fork', q: 'Pasti', v: eatV }] : []),
        { k: 'weight', ic: 'balance', q: 'Peso', v: w ? fmtKg(w.kg) : '' },
        { k: 'visit', ic: 'calendar', q: 'Controllo', v: dv === null || dv < 0 ? '' : dv === 0 ? 'Oggi' : dv === 1 ? '1 g' : dv + ' gg' },
        ...(hasDiet ? [{ k: 'shop', ic: 'cart', q: 'Spesa', v: shopLeft ? String(shopLeft) : '', ok: shopAll.length > 0 && !shopLeft }] : []),
        { k: 'notes', ic: 'note', q: 'Appunti', v: notes ? String(notes) : '' },
    ];
    const alerts = conflicts > 0 && <div className="hm2-alerts">
        <Note tone="warn">Due versioni dello stesso piano non coincidono. Mostro quella ricevuta per prima: chiedi conferma al professionista.</Note>
    </div>;
    if (retro) return <RetroHome hero={hero} meal={meal} mealName={mealName} hasDiet={hasDiet} empty={docs.length === 0} tiles={tiles} alerts={alerts} date={dayTag()} onNav={onNav} onAct={onAct} />;
    // Oggi: la sfera si riempie con la giornata, il tasto grande porta alla prossima cosa da fare
    const nome = primoNome(), oggi = ymd();
    const target = obiettivoKcal(docs, rt.docs.get, log), livello = pienezza(docs, rt.docs.get, log);
    const allenato = Object.keys(log.sessions).some((k) => k.endsWith('|' + oggi) && setsDone(log, k));
    const scheda = hero && hero.st.state !== 'done' && (!allenato || hero.st.state === 'part');
    const sotto = meal ? mealName + ' ti aspetta' : scheda ? hero.day.titolo + ' ti aspetta' : docs.length ? 'Giornata piena' : 'Aggiungi il tuo piano';
    const meta = meal ? { nome: 'Vai a ' + mealName, vai: 'diet' } : scheda ? { nome: 'Vai in palestra', vai: 'train' } : null;
    const segno = (k) => (tiles.find((x) => x.k === k) || {}).v || '';
    const controllo = <Lato key="v" icona="calendar" nome="Controllo" segno={segno('visit')} onClick={() => onAct('visit')} />;
    const spesa = hasDiet ? <Lato key="s" icona="cart" nome="Spesa" segno={segno('shop')} onClick={() => onAct('shop')} /> : null;
    const appunti = <Lato key="n" icona="note" nome="Appunti" segno={segno('notes')} onClick={() => onAct('notes')} />;
    const profilo = <Lato key="me" icona="user" nome="Profilo" onClick={() => onAct('me')} />;
    // il diario da riavere viene prima di tutto; poi il «come va?» del professionista, rimandabile a domani
    const scambio = rt.scambio?.stato(), chiede = rt.scambio?.daAggiornare();
    const richiamo = scambio?.ripristinoInAttesa
        ? <Richiamo chi="Il tuo diario" testo="C’è il diario che avevi mandato: recuperalo." si="Recupera" onSi={() => onAct('recupera')} />
        : chiede && tools.promemoria !== oggi
            ? <Richiamo chi={chiede.nome ? chiede.nome + ' ti chiede' : 'Il professionista ti chiede'} testo={chiede.testo || 'Come va?'} si="Rispondi" onSi={() => onAct('aggiorna')}
                no="Più tardi" onNo={() => rt.log.update((l) => { toolsOf(l).promemoria = oggi; })} />
            : null;
    // senza piani il tasto grande porta a «Messaggi»; con i piani «Messaggi» è la pastiglia sopra i tasti
    const messaggi = () => onAct('messaggi');
    const qr = <Lato key="qr" icona="qr" nome="QR" onClick={() => onAct('qr')} />;
    // niente da fare adesso (giornata finita): senza tasto grande i tasti stanno in fila, al centro
    return (
        <div className={'mo mo-oggi' + (richiamo ? ' has-rc' : '')}>
            <div className="pf-firma mo-firma"><UrbiosLogo size={26} /><b>URBIOS</b></div>
            <Titolo t={nome ? 'Ciao, ' + nome : saluto()} sotto={sotto} piccolo={target ? kcalDelGiorno(log, oggi) + ' di ' + target + ' kcal' : null} />
            {alerts}
            {richiamo}
            <Palco chiave="sfera" crea={sfera} etichetta={'La tua giornata è piena al ' + Math.round(livello * 100) + '%'} />
            <Livello v={livello} />
            <div className="mo-basso">
                {docs.length > 0 && (
                    <button type="button" className="mo-msg" onClick={messaggi}>
                        <i><Icon name="chat" size={22} /></i>
                        <span><b>Messaggi</b><small>{scambio?.studio?.nome ? 'con ' + scambio.studio.nome : 'incolla il piano o inquadra il QR'}</small></span>
                        <Icon name="chev" size={18} />
                    </button>
                )}
                {!docs.length ? (
                    <Comandi sinistra={[qr, controllo]} destra={[appunti, profilo]}>
                        <Tasto icona="chat" nome="Aggiungi il piano" sotto="Messaggi" onTocco={messaggi} />
                    </Comandi>
                ) : meta ? (
                    <Comandi sinistra={[hasDiet ? null : qr, controllo, spesa]} destra={[appunti, profilo]}>
                        <Tasto icona="chev" nome={meta.nome} sotto={meta.vai === 'diet' ? 'Pasti' : 'Palestra'} onTocco={() => onNav({ name: 'vai', tab: meta.vai })} />
                    </Comandi>
                ) : <div className="mo-fila">{controllo}{spesa}{appunti}{profilo}</div>}
            </div>
        </div>
    );
};
// il livello del liquido segue la giornata (la sfera lo raggiunge piano)
const Livello = ({ v }) => { useEffect(() => { liquido.livello = v; }, [v]); return null; };
