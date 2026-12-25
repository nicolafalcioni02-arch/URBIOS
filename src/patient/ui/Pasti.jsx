import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, Firma, Sheet } from './bits.jsx';
import { Titolo } from './mondo/pezzi.jsx';
import { Palco, useMondo } from './mondo/Mondo.jsx';
import { liquido, sferaGiorno, LIME, LIMA2 } from './mondo/forme.js';
import { LATTE } from './mondo/figure/base.js';
import { tazza, ciotola, mela, luna, inApp } from './mondo/figure/index.js';
import { tipoPasto } from './Disegni.jsx';
import { arr, mealKey, ymd, dietDayToday, toolsOf, pastiDelGiorno, vociPasto, vociBase, togliPasto, kcalVoce } from './logic.js';
import { shopItems, Qualita } from './Tools.jsx';
import { Giorni, Indicazioni, haIndicazioni } from './Nutrition.jsx';
import './analisi.css';
import './pasti.css';

const CIOTOLA = inApp(ciotola, { largo: 1.35, alto: 1.4, giu: .15 }), MELA = inApp(mela, { largo: 1.25, alto: 1.35, salta: 5 });
const FORME = { colazione: inApp(tazza, { largo: 1.35, alto: 1.42, giu: .12, salta: .75 }), pranzo: CIOTOLA, spuntino: MELA, cena: inApp(luna, { largo: 1.4, alto: 1.35 }), altro: CIOTOLA };
const formaDi = (p) => FORME[tipoPasto(p.nome)] || FORME.altro;
// il pasto fatto è lime, come le isole della Palestra: stessa figura, il latte resta chiaro
const fatta = (f) => ({ ...f, chiave: f.chiave + '+', crea: (n) => {
    const forma = f.crea(n), guida = forma.guida;
    forma.guida = (t, i, p, q, o, vista) => { guida(t, i, p, q, o, vista); if (o.k !== LATTE) { const buio = Math.min(1, Math.max(0, (1 - o.lu) * 1.5)); for (let j = 0; j < 3; j++) o.c[j] = LIME[j] + (LIMA2[j] - LIME[j]) * buio; } };
    return forma;
} });
const PIENA = { chiave: 'pasti:piena', etichetta: 'URBIOS, tutta piena. A domani', crea: (n) => sferaGiorno(n, 'A domani') };
const PRIMA = 750, PASSO = 1000, ANNULLA = 4000;   // ms: lo scoppio, ogni figura del finale, quanto resta «Annulla»
const calmo = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Un pasto per volta: la sua figura, grande e sola, e un tasto. Si passa agli altri col dito di lato o con le frecce, come le settimane in Palestra.
// «Segna» apre il pasto (MealSheet), dove si confermano i grammi o si sostituisce un alimento: da qui non si segna niente. «Dieta» si legge soltanto.
// Segnato l'ultimo, le figure passano una dopo l'altra e lei resta piena: «Tutto fatto».
export const Pasti = ({ rt, onMeal, onExtra, onTutta, onSpesa, onRicevi }) => {
    const meta = rt.docs.list().find((d) => d.kind === 'diet'), doc = meta && rt.docs.get(meta.docId), id = meta && meta.docId;
    const giorni = arr(doc && doc.body && doc.body.giorni), log = rt.log.get(), date = ymd(), tl = toolsOf(log);
    const di = Math.max(0, Math.min(giorni.length - 1, meta ? dietDayToday(log, id, giorni, date) : 0)), pasti = arr(giorni[di] && giorni[di].pasti);
    const segni = pastiDelGiorno(log, id, giorni, di, date), finita = segni.length > 0 && segni.every(Boolean);
    const daFare = (s) => { const k = s.findIndex((x) => !x); return k < 0 ? null : k; };   // null = tutto fatto
    const [scelto, setScelto] = useState(() => daFare(segni)), [foglio, setFoglio] = useState('');   // foglio: 'giorno' | 'registrati' | 'indicazioni' | 'qualita'
    const [avviso, setAvviso] = useState(null);   // { testo, via }: cosa è appena successo, con «Annulla»
    const [festa, setFesta] = useState(0);   // il finale: 0 = no, 1 = scoppia l'ultima figura, poi le altre una per volta
    const mondo = useMondo(), ora = useRef(null), parte = useRef(null), ultima = useRef(null);
    const figure = [...new Set(pasti.map(formaDi))], fine = scelto === null && finita;
    const i = scelto === null ? daFare(segni) ?? pasti.length - 1 : Math.min(scelto, pasti.length - 1);

    ora.current = scelto;
    // le figure del giorno si preparano prima: passando dall'una all'altra non c'è attesa
    useEffect(() => mondo.prepara([...figure, ...figure.map(fatta), PIENA]), [mondo, figure.map((f) => f.chiave).join()]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => { if (fine && !festa) liquido.livello = .94; }, [fine, festa]);   // un filo della sua pelle resta in cima
    // il finale va da solo; toccando un pasto si ferma
    useEffect(() => {
        if (!festa) return undefined;
        const t = setTimeout(() => setFesta(festa > figure.length ? 0 : festa + 1), festa === 1 ? PRIMA : PASSO);
        return () => clearTimeout(t);
    }, [festa]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => { if (!avviso) return undefined; const t = setTimeout(() => { setAvviso(null); if (avviso.k !== undefined && avviso.k === ora.current) setScelto(daFare(segni)); }, ANNULLA); return () => clearTimeout(t); }, [avviso]); // eslint-disable-line react-hooks/exhaustive-deps

    // un pasto appena segnato (da qui o dal foglio), o qualcosa di aggiunto fuori piano: lo si dice, e si può annullare
    const extra = arr(log.extras[date]), firma = [date, di, ...segni.map((s) => (s ? s.key : '-'))].join(' ');
    const prima = useRef({ firma, segni, date, di, extra: extra.length });
    useEffect(() => {
        const p = prima.current; prima.current = { firma, segni, date, di, extra: extra.length };
        if (p.date !== date || p.di !== di) return;
        if (extra.length > p.extra) { const x = extra[extra.length - 1]; setAvviso({ testo: x.n, via: () => rt.log.update((l) => { l.extras[date] = arr(l.extras[date]).filter((y) => y.at !== x.at); }) }); return; }
        const k = segni.findIndex((s, j) => s && !p.segni[j]);
        if (k < 0) { if (firma !== p.firma) { setAvviso(null); setFesta(0); if (scelto === null) setScelto(daFare(segni)); } return; }
        mondo.scoppio(.7);
        setAvviso({ testo: 'Segnato', k, via: () => { setFesta(0); setScelto(k); rt.log.update((l) => togliPasto(l, segni[k].key)); } });
        if (!finita) { setScelto(k); return; }
        ultima.current = formaDi(pasti[k]); setScelto(null);
        if (tl.pastiFesta !== date) { if (!calmo()) setFesta(1); rt.log.update((l) => { toolsOf(l).pastiFesta = date; }); }   // una volta sola al giorno
    }, [firma, extra.length]); // eslint-disable-line react-hooks/exhaustive-deps

    const daPrendere = meta ? shopItems(rt.docs.list(), rt.docs.get, tl.cfg.days, tl.cfg.people).filter((x) => !tl.shop[x.k]).length : 0;
    const spesa = meta ? <button type="button" onClick={onSpesa}>Spesa{daPrendere ? <em> {daPrendere}</em> : null}</button> : null;
    const qualita = <button type="button" aria-haspopup="dialog" onClick={() => setFoglio('qualita')}>Qualità</button>;
    const cambiaGiorno = (n) => { setFoglio(''); setFesta(0); setAvviso(null); setScelto(daFare(pastiDelGiorno(log, id, giorni, n, date))); rt.log.update((l) => { toolsOf(l).dietDay = { date: ymd(), docId: id, d: n }; }); };
    const tondo = (icona, nome, quale) => <button type="button" className="ps-tondo" aria-label={nome} aria-haspopup="dialog" onClick={() => setFoglio(quale)}><Icon name={icona} size={22} /></button>;
    // sotto al titolo: a sinistra i giorni registrati, in mezzo il giorno che si segue, a destra le indicazioni
    const pillola = meta && <div className="ps-giorno">
        {tondo('calendar', 'I tuoi giorni', 'registrati')}
        {giorni.length > 1 ? <button type="button" className="mo-pillola" aria-haspopup="dialog" aria-label={'Giorno di dieta: ' + giorni[di].titolo + '. Tocca per cambiare'} onClick={() => setFoglio('giorno')}><span>{giorni[di].titolo}</span><Icon name="chev" size={16} /></button> : null}
        {haIndicazioni(doc.body) ? tondo('info', 'Indicazioni', 'indicazioni') : giorni.length > 1 ? <span className="ps-tondo" aria-hidden="true" /> : null}
    </div>;
    const fogli = foglio === 'registrati' ? <Giorni rt={rt} cur={id} di={di} onMeal={onMeal} onClose={() => setFoglio('')} /> : foglio === 'indicazioni' ? <Indicazioni body={doc.body} onClose={() => setFoglio('')} /> : foglio === 'qualita' ? createPortal(<Qualita onClose={() => setFoglio('')} />, document.body) : foglio === 'giorno' && createPortal(
        <Sheet title="Che giorno segui oggi?" onClose={() => setFoglio('')}>
            <div className="ana-scegli ps-giorni">{giorni.map((g, k) => <button key={k} type="button" aria-pressed={k === di} onClick={() => cambiaGiorno(k)}><span>{g.titolo}</span>{k === di ? <Icon name="check" size={22} /> : null}</button>)}</div>
        </Sheet>, document.body);
    if (!pasti.length) return (
        <div className="mo mo-pasti">
            <Firma />
            <Titolo t="Pasti" sotto={meta ? 'Nessun pasto oggi' : 'In attesa della dieta'} />
            {pillola}
            <Palco {...MELA} />
            <div className="mo-basso">{meta ? <div className="vp-voci"><button type="button" onClick={onTutta}>Dieta</button>{spesa}{qualita}</div> : onRicevi && <button type="button" className="ag-cta" onClick={onRicevi}>Ricevi il tuo piano</button>}</div>
            {fogli}
        </div>
    );

    const meal = pasti[i], segno = segni[i], suo = segno && arr(giorni[segno.d].pasti)[segno.m];
    const piatto = segno ? (arr(segno.rec.list).length ? segno.rec.list : vociBase(suo, tl)) : vociPasto(log, mealKey(id, di, i, date), meal);
    const forma = festa === 1 ? ultima.current : festa ? figure[festa - 2] : fine ? PIENA : segno ? fatta(formaDi(meal)) : formaDi(meal);
    const estremo = pasti.length - (finita ? 0 : 1);
    const scegli = (k) => { setFesta(0); setScelto(k >= pasti.length ? null : k); };
    const apri = () => onMeal({ docId: id, d: di, m: i });
    const kcal = piatto.reduce((t, e) => t + kcalVoce(e), 0), quanto = [segno ? 'Fatto' : piatto.length === 1 ? '1 alimento' : piatto.length + ' alimenti', kcal ? kcal + ' kcal' : ''].filter(Boolean).join(', ');
    // il dito di lato passa al pasto accanto; un tocco sulla figura lo apre
    const qui = fine ? pasti.length : i;
    const freccia = (d, etichetta) => <button type="button" className={'vp-freccia' + (d < 0 ? ' is-prima' : '')} aria-label={etichetta} disabled={qui + d < 0 || qui + d > estremo} onClick={() => scegli(qui + d)}><Icon name="chev" size={26} /></button>;
    const lato = {
        onPointerDown: (e) => { parte.current = foglio ? null : { x: e.clientX, y: e.clientY }; },   // dentro a un foglio il dito di lato non cambia pasto
        onPointerUp: (e) => { const p = parte.current; parte.current = null; if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y, k = qui + (dx < 0 ? 1 : -1); if (Math.abs(dx) > 48 && Math.abs(dx) > 1.5 * Math.abs(dy) && k >= 0 && k <= estremo) scegli(k); else if (!fine && Math.hypot(dx, dy) < 10 && e.target.closest('.ps-scena')) apri(); },
        onPointerCancel: () => { parte.current = null; },
    };
    return (
        <div className="mo mo-pasti" {...lato}>
            <Firma />
            <div className="vp-sett">
                {pasti.length > 1 ? freccia(-1, 'Pasto prima') : null}
                <Titolo t={fine ? 'Tutto fatto' : meal.nome} sotto={fine ? 'A domani' : quanto} />
                {pasti.length > 1 ? freccia(1, 'Pasto dopo') : null}
            </div>
            {pillola}
            <div className="ps-scena"><Palco {...forma} etichetta={fine ? PIENA.etichetta : meal.nome} /></div>
            <div className="vp-basso">
                {pasti.length > 1 ? <div className="ps-punti" role="img" aria-label={`Pasto ${Math.min(qui + 1, pasti.length)} di ${pasti.length}, ${segni.filter(Boolean).length} fatti`}>{pasti.map((_, k) => <i key={k} className={(k === qui ? 'on ' : '') + (segni[k] ? 'fatto' : '')} />)}</div> : null}
                <div className="un-tasti">
                    {fine ? <button type="button" className="ag-cta" onClick={onTutta}>Vedi la dieta</button> : <>
                        <button type="button" className="ag-cta" aria-label={(segno ? 'Modifica ' : 'Segna ') + meal.nome} onClick={apri}>{segno ? 'Modifica' : 'Segna'}</button>
                        <button type="button" className="un-tasto" aria-label="Dieta: tutto il piano" onClick={onTutta}><Icon name="fork" size={24} /><span>Dieta</span></button>
                    </>}
                </div>
                <div className="vp-voci" aria-live="polite">{avviso ? <p className="ps-riga" key={avviso.testo}><span>{avviso.testo}</span><button type="button" onClick={() => { setAvviso(null); avviso.via(); }}>Annulla</button></p> : <>
                    {spesa}
                    <button type="button" onClick={() => onExtra({ names: pasti.map((p) => p.nome) })}>Fuori piano{extra.length ? <em> {extra.length}</em> : null}</button>
                    {qualita}
                </>}</div>
            </div>
            {fogli}
        </div>
    );
};
