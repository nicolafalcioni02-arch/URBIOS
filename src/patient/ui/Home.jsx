import React, { useEffect, useState } from 'react';
import { Note } from './bits.jsx';
import { daysTo, shopItems } from './Tools.jsx';
import { useRetro } from '../aspetto.js';
import { primoNome, saluto } from './nome.js';
import { RetroHome } from './retro/RetroHome.jsx';
import { Chiacchiera } from './Chiacchiera.jsx';
import { aspetta, invito, salutoDi, segna as annota } from './chiacchiera.js';
import { accade, momentoDi, proposta, ripartenza } from './legame.js';
import { arr, lastWeight, fmtKg, nextMeal, toolsOf, dietDayToday, pastiDelGiorno, ymd, setsDone, prossimoAllenamento, pienezza } from './logic.js';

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
    const eatV = (() => { const dt = docs.filter((d) => d.kind === 'diet').map((d) => ({ d, doc: rt.docs.get(d.docId) })).find((x) => x.doc && x.doc.body && arr(x.doc.body.giorni).length); if (!dt) return ''; const gg = arr(dt.doc.body.giorni), di = dietDayToday(log, dt.d.docId, gg, ymd()), pasti = arr(gg[di] && gg[di].pasti); return pasti.length ? `${pastiDelGiorno(log, dt.d.docId, gg, di).filter(Boolean).length}/${pasti.length}` : ''; })();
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
    // La Home è URBIOS: ti saluta, poi ti dice la prossima cosa; sotto di lei, solo se serve, «Rispondi a …» (il professionista aspetta notizie) o «Ricevi il tuo piano»
    return <Casa rt={rt} onNav={onNav} onAct={onAct} docs={docs} log={log} meal={meal} mealName={mealName} hero={hero}
        avvisi={conflicts > 0 ? alerts : null} />;
};

const Casa = ({ rt, onNav, onAct, docs, log, meal, mealName, hero, avvisi }) => {
    const nome = primoNome(), oggi = ymd(), u = log.tools?.urbios, scambio = rt.scambio?.stato();
    // senza piano la domanda è il titolo, così c'è da subito e resta finché ci sono le risposte; se non ce l'hai ancora, per oggi chiacchiera come sempre
    const vuota = !docs.length && !scambio?.ripristinoInAttesa, porta = vuota && !u?.giorni?.[oggi]?.attesa;
    const [inizio] = useState(() => (porta ? null : ripartenza(rt.log.get()) || salutoDi(rt.log.get().tools?.urbios)));
    useEffect(() => { if (porta && !u?.giorni?.[oggi]?.visto) rt.log.update((l) => annota(toolsOf(l), { visto: true })); }, [porta]); // eslint-disable-line react-hooks/exhaustive-deps
    const allenato = Object.keys(log.sessions).some((k) => k.endsWith('|' + oggi) && setsDone(log, k));
    const scheda = hero && hero.st.state !== 'done' && (!allenato || hero.st.state === 'part');
    const chiede = rt.scambio?.daAggiornare(), idScheda = scheda ? hero.meta.docId : null;
    // la proposta si decide entrando; vale per questa visita e per oggi (vedi legame.js)
    const segna = (e) => rt.log.update((l) => accade(toolsOf(l), e));
    const [prop, setProp] = useState(() => { const n = proposta(u, { scheda: idScheda, occupato: !!(chiede || scambio?.ripristinoInAttesa || avvisi) || hero?.st.state === 'part' }); return n && { nodo: n, oggi }; });
    const chiedi = prop?.oggi === oggi && scheda ? prop.nodo : null, momentoSuo = scheda && momentoDi(u, idScheda);
    useEffect(() => { if (idScheda && u?.legame?.scheda?.id !== idScheda) segna({ scheda: idScheda }); }, [idScheda]); // eslint-disable-line react-hooks/exhaustive-deps
    // le cose che URBIOS dice, a turno; il diario da riavere viene prima di tutto
    const c = (parola, sotto, fai) => ({ parola, sotto, fai });
    // il pasto si chiama per nome solo alla sua ora: lo spuntino della mattina alle 20 sembrerebbe un richiamo
    const ora = new Date().getHours(), notte = ora >= 23 || ora < 5;
    const [da, a] = { colazione: [5, 11], pranzo: [11, 16], merenda: [15, 19], cena: [18, 23] }[String(mealName || '').trim().toLowerCase()] || [0, 0];
    const cose = scambio?.ripristinoInAttesa ? [c('Ho il tuo diario!', 'Tocca e te lo ridò', () => onAct('recupera'))] : porta ? [] : vuota ? [c('Il tuo piano?', 'Tocca e portamelo', () => onAct('messaggi'))] : [
        rt.backup.daFare() && c('Backup?', 'Tocca e salviamo tutto', () => onAct('backup')),   // per prima: capita di rado, e la seconda arriva dopo più di un minuto
        chiedi && { parola: chiedi.dice[0], sotto: 'Tocca e decidiamo', nodo: chiedi, detta: { detta: true }, fai: () => setProp(null) },
        chiede && c(invito(chiede.nome), '', () => onAct('aggiorna')),   // sotto resta «Rispondi a …»
        meal && !notte && c(`${ora >= da && ora < a ? mealName : 'Si mangia'}?`, 'Tocca e andiamo', () => onNav({ name: 'vai', tab: 'diet' })),
        scheda && !chiedi && !notte && c(momentoSuo || 'Palestra?', momentoSuo ? 'Palestra: tocca e andiamo' : 'Tocca e andiamo', () => onNav({ name: 'vai', tab: 'train' })),
    ].filter(Boolean);
    if (!cose.length && !porta) cose.push(c(notte ? 'Notte notte!' : 'Fatto tutto!!'));
    // per gli spettacolini di URBIOS: la figura giusta per com'è messa la giornata
    const momento = { allenamento: !!scheda, finito: docs.length > 0 && !scheda && (allenato || !meal), messaggi: !!chiede && !vuota };
    // niente icona: è una frase, come le risposte. Se non serve non c'è (Messaggi resta nel Profilo)
    const chi = chiede?.nome || scambio?.studio?.nome;
    const scrive = chiede && !vuota, messaggi = (scrive || !docs.length) && <button type="button" className="ch-scrivi" onClick={() => onAct(scrive ? 'aggiorna' : 'messaggi')}><span>{scrive ? `Rispondi ${chi ? 'a ' + chi : 'al professionista'}` : 'Ricevi il tuo piano'}</span></button>;
    const consegna = (apri) => (
        <div className="ch-porta">
            <button type="button" className="ag-cta" onClick={() => onAct('messaggi')}>Sì, in un messaggio</button>
            <button type="button" className="ch-scrivi" onClick={() => onAct('foto')}><span>Sì, su un foglio</span></button>
            <button type="button" className="ch-scrivi" onClick={() => { const n = aspetta(rt.log.get().tools?.urbios); rt.log.update((l) => annota(toolsOf(l), { attesa: true })); apri(n); }}><span>Non ancora</span></button>
        </div>
    );
    return <Chiacchiera rt={rt} inizio={inizio} cose={cose} momento={momento} titolo={porta ? 'Hai già il tuo piano?' : nome ? 'Ciao, ' + nome : saluto()} livello={pienezza(docs, rt.docs.get, log)} avvisi={avvisi} piede={porta ? consegna : messaggi} blocca={!!scambio?.ripristinoInAttesa} />;
};
