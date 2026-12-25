import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, Sheet, Firma } from './bits.jsx';
import { Titolo } from './mondo/pezzi.jsx';
import { Palco } from './mondo/Mondo.jsx';
import { atleta, inApp } from './mondo/figure/index.js';
import { Universo, TastoUniverso, preparaUniverso } from './Universo.jsx';

const ATLETA = inApp(atleta, { largo: 1.35, alto: 1.65, giu: .12 });
import { arr, daySets, dayStatus, estMinutes, fmtDay, prossimoAllenamento, ymd } from './logic.js';

const quanti = (a, b) => (b > 1 ? `${a} di ${b} fatti` : a ? 'fatto' : 'un allenamento').replace(/^./, (c) => c.toUpperCase());

// La scheda come isole sospese in 3D (ui/mondo/strada3d.js): in scena una settimana sola, un'isola per allenamento, URBIOS su
// quella di oggi. Le frecce accanto al titolo, o il dito di lato, cambiano settimana; in fondo c'è il traguardo. Sotto, un nome e un tasto solo, che seguono l'isola
// scelta: toccandone una la si sceglie, toccando quella scelta (o il tasto) si apre la scheda di quel giorno.
// «Universo» (`Universo.jsx`) copre la schermata con tutte le settimane insieme; intanto la scena di qui è spenta: ne vive una per volta.
// Con `id` si guarda una scheda vecchia. Senza grafica 3D resta un elenco.
export const Palestra = ({ rt, id, finito, posto: da, onBack, onScheda, onAnalisi, onArchivio, onRicevi }) => {
    const docs = rt.docs.list(), log = rt.log.get(), prossimo = prossimoAllenamento(docs, rt.docs.get, log);
    const docId = id || (finito && finito.id) || (prossimo && prossimo.meta.docId), doc = docId && rt.docs.get(docId), weeks = arr(doc && doc.body && doc.body.settimane);
    const tappe = weeks.flatMap((wk, w) => arr(wk.giorni).map((g, d) => { const day = g.titolo ? g : { ...g, titolo: `Allenamento ${d + 1}` }; return { w, d, wk, day, st: dayStatus(log, docId, w, d, day) }; }));
    let qui = !id && prossimo && prossimo.meta.docId === docId && prossimo.st.state !== 'done' ? tappe.findIndex((t) => t.w === prossimo.w && t.d === prossimo.di) : tappe.findIndex((t) => t.st.state !== 'done');
    if (qui < 0) qui = tappe.length;   // tutto fatto: si è al traguardo
    // la tappa appena completata, da animare
    const appena = finito ? tappe.findIndex((t) => t.w === finito.w && t.d === finito.d && t.st.state === 'done') : -1;
    const impronta = docId + '|' + tappe.map((t) => t.st.state[0] + t.st.done).join('');

    const campo = useRef(null), riga = useRef(null), testa = useRef(null), basso = useRef(null), posto = useRef({ su: 0, giu: 0 }), etichette = useRef([]), scena = useRef(null), attesa = useRef(0), dopo = useRef(0);
    const [info, setInfo] = useState(false), [senza, setSenza] = useState(false), [universo, setUniverso] = useState(false), [coperto, setCoperto] = useState(false);   // universo = montato, coperto = nasconde tutto
    // l'isola scelta (`tappe.length` = traguardo): appena finito un allenamento è quella, poi si passa alla prossima
    const [scelta, setVista] = useState(() => { const i = da && da.id === docId ? tappe.findIndex((t) => t.w === da.w && t.d === da.d) : -1; return appena >= 0 ? appena : i >= 0 ? i : qui; }), vista = Math.min(scelta, tappe.length);
    const apri = (i) => {
        const t = tappe[i]; if (!t || attesa.current) return;
        const vai = () => { attesa.current = 0; onScheda({ id: docId, w: t.w, d: t.d }); };
        if (!scena.current) { vai(); return; }
        scena.current.scoppia(i); attesa.current = setTimeout(vai, 380);   // prima lo schizzo, poi la scheda
    };
    // le settimane sono le pagine della scena; dopo l'ultima, il traguardo
    const pagine = [...new Set(tappe.map((t) => t.w))], paginaDi = (i) => (i >= tappe.length ? pagine.length : pagine.indexOf(tappe[i].w)), pagina = paginaDi(vista);
    const scegli = (i) => { clearTimeout(dopo.current); vista0.current.festa = true; setVista(i); scena.current?.scegli(i); };
    const vai = (i) => { scegli(i); scena.current?.vai(paginaDi(i)); };
    // di una settimana si sceglie oggi, o la prima ancora da fare
    const primaDi = (p) => { const sue = tappe.map((t, i) => i).filter((i) => paginaDi(i) === p); return p >= pagine.length ? tappe.length : sue.includes(qui) ? qui : sue.find((i) => tappe[i].st.state !== 'done') ?? sue[0]; };
    const arrivata = (p) => { if (p !== pagina) scegli(primaDi(p)); };   // ci si è arrivati col dito
    const tocca = (i) => (scena.current && i !== vista ? scegli(i) : apri(i));
    // se si apre mentre URBIOS sta ancora festeggiando, si parla già della prossima
    const apriUniverso = () => { if (attesa.current || universo) return; if (appena >= 0 && !vista0.current.festa) scegli(qui); scena.current?.esci?.(); setUniverso(true); };
    const scopri = (i) => { if (i !== undefined) scegli(i); vista0.current.torna = true; setCoperto(false); };
    const mani = useRef({}), vista0 = useRef({}); mani.current = { tocca, arrivata, vai, vista, paginaDi };

    useEffect(() => {
        if (coperto || !tappe.length || !campo.current) return undefined;
        let via = false; const el = campo.current;
        // la festa per l'allenamento finito si vede una volta sola; se è cambiata la scheda si riparte da oggi, se no dall'isola scelta
        const festa = appena >= 0 && !vista0.current.festa ? appena : -1, parte = festa >= 0 ? festa : vista0.current.impronta && vista0.current.impronta !== impronta ? qui : vista;
        vista0.current.impronta = impronta; if (parte !== vista) setVista(parte);
        // quanto della scena coprono le scritte, sopra e sotto: le isole stanno in mezzo
        const misura = () => { const r = campo.current?.getBoundingClientRect(); if (r && testa.current && basso.current) posto.current = { su: Math.max(0, testa.current.getBoundingClientRect().bottom - r.top) + 10, giu: Math.max(0, r.bottom - basso.current.getBoundingClientRect().top) + 14 }; };
        const occhio = new ResizeObserver(misura); [campo, testa, basso].forEach((x) => x.current && occhio.observe(x.current)); misura();
        const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        import('./mondo/strada3d.js').then(({ strada }) => {
            if (via) return;
            scena.current = strada(el, {
                qui, finito: festa, scelta: parte, calmo, daUniverso: !!vista0.current.torna, spazio: () => posto.current,
                tappe: tappe.map((t) => ({ w: t.w, n: t.d + 1, state: t.st.state, parte: t.st.tot ? t.st.done / t.st.tot : 0 })),
                onPagina: (p) => mani.current.arrivata(p), onTocco: (i) => mani.current.tocca(i),
                onPosizioni: (lista) => lista.forEach((q, i) => {
                    const b = etichette.current[i]; if (!b) return;
                    b.style.visibility = q.o ? 'visible' : 'hidden'; if (q.o) b.style.transform = `translate(${q.x}px, ${q.y}px) translate(-50%, -50%) scale(${q.k})`;
                }),
            });
            vista0.current.torna = false;
            const m = mani.current; if (m.vista !== parte || festa < 0 && paginaDi(parte) !== paginaDi(qui)) m.vai(m.vista);
            else if (festa >= 0) dopo.current = setTimeout(() => mani.current.vai(qui), calmo ? 60 : 3200);   // quando URBIOS è arrivata, si parla della prossima
        }).catch(() => { if (!via) setSenza(true); });
        return () => { via = true; occhio.disconnect(); clearTimeout(dopo.current); clearTimeout(attesa.current); attesa.current = 0; try { scena.current?.chiudi(); } catch (e) { console.error(e); el.querySelector('canvas')?.remove(); } scena.current = null; };   // un guaio della scena non deve fermare l'app
    }, [impronta, coperto]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => { if (senza && !coperto) riga.current?.scrollIntoView({ block: 'center' }); }, [senza, coperto, vista]);   // nell'elenco si vede sempre quello scelto
    // a schermata ferma si scarica già la panoramica: poi si apre senza attese
    useEffect(() => { const t = setTimeout(preparaUniverso, 5000); return () => clearTimeout(t); }, []);

    if (!tappe.length) return (
        <div className="mo"><Firma /><Titolo t="Allenamento" sotto="In attesa della scheda" /><Palco {...ATLETA} /><div className="mo-basso">{onRicevi && <button type="button" className="ag-cta" onClick={onRicevi}>Ricevi il tuo piano</button>}</div></div>
    );
    const fatti = tappe.filter((t) => t.st.state === 'done').length, inFondo = vista >= tappe.length;
    const guardata = tappe[Math.min(vista, tappe.length - 1)], sett = tappe.filter((t) => t.w === guardata.w), settFatti = sett.filter((t) => t.st.state === 'done').length;
    const sottoDi = (t) => (t.st.state === 'done' ? t.st.date === ymd() ? 'Fatto oggi' : 'Fatto il ' + fmtDay(t.st.date) : t.st.state === 'part' ? `${t.st.done} di ${daySets(t.day)} serie fatte` : `${arr(t.day.esercizi).length} esercizi, ${estMinutes(t.day)} min`);
    // un tasto solo: dice cosa succede con l'isola che si sta guardando
    const torna = inFondo && qui < tappe.length, azione = torna ? (id ? 'Torna alla scheda' : 'Torna a oggi') : inFondo || guardata.st.state === 'done' ? 'Rivedi' : vista !== qui || id ? 'Guarda' : guardata.st.state === 'part' ? 'Riprendi' : 'Inizia';
    const mancano = tappe.length - fatti, nome = inFondo ? (torna ? 'Ti aspetta qui' : 'Ce l’hai fatta!') : guardata.day.titolo;
    const freccia = (d, etichetta) => <button type="button" className={'vp-freccia' + (d < 0 ? ' is-prima' : '')} aria-label={etichetta} disabled={senza || pagina + d < 0 || pagina + d > pagine.length} onClick={() => vai(primaDi(pagina + d))}><Icon name="chev" size={26} /></button>;
    const dire = !inFondo && (guardata.wk.scarico || guardata.wk.nota), archivio = docs.filter((x) => x.kind === 'training').length > 1;
    const sotto = coperto ? { inert: '' } : {};   // sotto all'Universo non si tocca e non si legge niente
    return (
        <div className={'mo vp' + (id ? ' is-vecchia' : '')}>
            <div className="vp-testa" {...sotto}>{id ? <button type="button" className="vp-indietro" onClick={onBack}><Icon name="back" size={20} />Altre schede</button> : null}<Firma /></div>
            <div className="vp-sett" ref={testa} {...sotto}>
                {freccia(-1, 'Settimana prima')}
                <Titolo t={senza ? 'Allenamento' : inFondo ? 'Traguardo' : `Settimana ${guardata.w + 1}`} sotto={id ? doc.title || 'Scheda' : inFondo || senza ? quanti(fatti, tappe.length) : guardata.wk.scarico ? 'Scarico, ' + quanti(settFatti, sett.length).toLowerCase() : quanti(settFatti, sett.length)} />
                {freccia(1, pagina + 1 >= pagine.length ? 'Traguardo' : 'Settimana dopo')}
            </div>
            {senza ? (
                <div className="v3-elenco sc-righe" {...sotto}>
                    {tappe.map((t, i) => <button key={i} type="button" ref={i === vista ? riga : null} className={'sc-riga' + (i === vista ? ' is-scelta' : '')} onClick={() => apri(i)}><span><b>{t.day.titolo}</b><small>Settimana {t.w + 1}, {sottoDi(t)}</small></span><Icon name="chev" size={18} /></button>)}
                </div>
            ) : (
                <div className="v3" ref={campo} {...sotto}>
                    {tappe.map((t, i) => (
                        <button key={t.w + '-' + t.d} ref={(b) => { etichette.current[i] = b; }} type="button" className="v3-eti" aria-current={i === qui ? 'step' : undefined}
                            aria-label={`${t.day.titolo}, settimana ${t.w + 1}, ${sottoDi(t)}`} onClick={() => tocca(i)} />
                    ))}
                </div>
            )}
            {senza ? null : <div className="vp-vuoto" />}
            {/* fuori dalla schermata: dentro, la finestra finirebbe dietro ai tasti */}
            {info && createPortal(
                <Sheet title={`Settimana ${guardata.w + 1} di ${weeks.length}`} onClose={() => setInfo(false)}>
                    <div className="vp-info">
                        {guardata.wk.scarico ? <p><b>Settimana di scarico</b></p> : null}
                        {guardata.wk.nota ? <p>{guardata.wk.nota}</p> : null}
                        <p>Questa settimana: {quanti(settFatti, sett.length).toLowerCase()}.</p>
                        <p>In tutta la scheda: {fatti} di {tappe.length}.</p>
                    </div>
                </Sheet>, document.body)}
            <div className="vp-basso" ref={basso} {...sotto}>
                <div aria-live="polite">
                    <div className={'vp-nome' + (nome.length > 20 ? ' is-long' : '')} key={vista}>
                        <b>{nome}</b>
                        <span>{inFondo ? (torna ? (mancano === 1 ? 'Manca 1 allenamento' : `Mancano ${mancano} allenamenti`) : 'Tutta la scheda è completata') : sottoDi(guardata)}</span>
                    </div>
                </div>
                <div className="un-tasti">
                    <button type="button" className="ag-cta" onClick={() => (torna ? vai(qui) : apri(Math.min(vista, tappe.length - 1)))}>{azione}</button>
                    <TastoUniverso onClick={apriUniverso} />
                </div>
                <div className="vp-voci">
                    {!id && !torna && vista !== appena && pagina !== paginaDi(qui) ? <button type="button" onClick={() => vai(qui)}>{qui < tappe.length ? 'Torna a oggi' : 'Vai al traguardo'}</button> : <>
                        {id ? null : <button type="button" onClick={onAnalisi}>Analisi</button>}
                        {dire ? <button type="button" onClick={() => setInfo(true)}>Indicazioni</button> : null}
                        {!id && archivio ? <button type="button" onClick={onArchivio}>Altre schede</button> : null}
                    </>}
                </div>
            </div>
            {universo ? <Universo key={impronta} tappe={tappe} qui={qui} scelta={vista} vecchia={!!id} senza={senza} onCoperto={() => setCoperto(true)} onScegli={scopri} onChiudi={() => scopri()} onFine={() => setUniverso(false)} /> : null}
        </div>
    );
};
