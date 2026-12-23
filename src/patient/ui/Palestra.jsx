import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, Sheet } from './bits.jsx';
import { Titolo, Lato } from './mondo/pezzi.jsx';
import { Palco } from './mondo/Mondo.jsx';
import { sfera } from './mondo/forme.js';
import { arr, daySets, dayStatus, estMinutes, fmtDay, prossimoAllenamento } from './logic.js';

// La scheda come una strada in 3D (ui/mondo/strada3d.js): ogni isola è una settimana, ogni tappa un allenamento.
// Le scritte delle tappe sono pulsanti veri sopra la scena. Toccando una tappa (o il tasto in basso) si apre la scheda
// di quel giorno. Con `id` si guarda una scheda vecchia. Senza grafica 3D resta un elenco.
export const Palestra = ({ rt, id, finito, onBack, onScheda, onAnalisi, onArchivio }) => {
    const docs = rt.docs.list(), log = rt.log.get(), prossimo = prossimoAllenamento(docs, rt.docs.get, log);
    const docId = id || (finito && finito.id) || (prossimo && prossimo.meta.docId), doc = docId && rt.docs.get(docId), weeks = arr(doc && doc.body && doc.body.settimane);
    const tappe = weeks.flatMap((wk, w) => arr(wk.giorni).map((day, d) => ({ w, d, wk, day, st: dayStatus(log, docId, w, d, day) })));
    let qui = !id && prossimo && prossimo.meta.docId === docId && prossimo.st.state !== 'done' ? tappe.findIndex((t) => t.w === prossimo.w && t.d === prossimo.di) : tappe.findIndex((t) => t.st.state !== 'done');
    if (qui < 0) qui = tappe.length;   // tutto fatto: si è al traguardo
    // la tappa appena completata, da animare
    const appena = finito ? tappe.findIndex((t) => t.w === finito.w && t.d === finito.d && t.st.state === 'done') : -1;
    const impronta = docId + '|' + tappe.map((t) => t.st.state[0] + t.st.done).join('');

    const campo = useRef(null), testa = useRef(null), [info, setInfo] = useState(false), etichette = useRef([]), scena = useRef(null), attesa = useRef(0);
    const [vista, setVista] = useState(qui), [senza, setSenza] = useState(false);
    const apri = (i) => {
        const t = tappe[i]; if (!t || attesa.current) return;
        const vai = () => { attesa.current = 0; onScheda({ id: docId, w: t.w, d: t.d }); };
        if (!scena.current) { vai(); return; }
        scena.current.scoppia(i); attesa.current = setTimeout(vai, 380);   // prima lo schizzo, poi la scheda
    };
    const tocco = useRef(apri); tocco.current = apri;

    useEffect(() => {
        if (!tappe.length || !campo.current) return undefined;
        let via = false;
        import('./mondo/strada3d.js').then(({ strada }) => {
            if (via) return;
            scena.current = strada(campo.current, {
                qui, finito: appena, calmo: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
                tappe: tappe.map((t) => ({ w: t.w, n: t.d + 1, state: t.st.state, parte: t.st.tot ? t.st.done / t.st.tot : 0 })),
                onVista: setVista, onTocco: (i) => tocco.current(i),
                sopra: () => (testa.current ? testa.current.offsetTop + testa.current.offsetHeight + 10 : 56),
                onPosizioni: (lista, sfera, insegne) => {
                    lista.forEach((q, i) => {
                    const b = etichette.current[i]; if (!b) return;
                    b.style.opacity = q.o; b.style.pointerEvents = q.o > .5 ? '' : 'none';
                    if (!q.o) return;
                    // una tappa oltre la porta mette il riquadro sopra l'insegna, mai davanti
                    // le misure si leggono una volta sola: chiederle a ogni fotogramma fa ricalcolare la pagina
                    const [bw, bh] = b.misure || (b.offsetWidth ? (b.misure = [b.offsetWidth, b.offsetHeight]) : [0, 0]);
                    const largo = bw * q.k, sx = q.sinistra ? q.x - largo : q.x;
                    const y = insegne.reduce((v, t) => (i >= t.da && sx < t.x1 && sx + largo > t.x0 ? Math.min(v, t.alto - bh * q.k / 2 - 5) : v), q.y);
                    // la sfera sta davanti alle tappe lontane: dove ci passa, il loro riquadro viene ritagliato
                    let ritaglio = '';
                    if (sfera && q.dietro) {
                        const w = bw, h = bh;
                        const x = (sfera.x - q.x) / q.k + (q.sinistra ? w : 0), sy = (sfera.y - y) / q.k + h / 2, r = sfera.r / q.k;
                        if (Math.hypot(x - Math.max(0, Math.min(x, w)), sy - Math.max(0, Math.min(sy, h))) < r) {
                            const f = (n) => n.toFixed(1);
                            ritaglio = `path(evenodd, "M-60 -60H${w + 60}V${h + 60}H-60Z M${f(x - r)} ${f(sy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z")`;
                        }
                    }
                    b.style.clipPath = ritaglio;
                    b.style.transformOrigin = q.sinistra ? 'right center' : 'left center';
                    b.style.transform = `translate(${q.x}px, ${y}px) translate(${q.sinistra ? '-100%' : '0'}, -50%) scale(${q.k})`;
                    });
                },
            });
        }).catch(() => { if (!via) setSenza(true); });
        return () => { via = true; clearTimeout(attesa.current); attesa.current = 0; scena.current?.chiudi(); scena.current = null; };
    }, [impronta]); // eslint-disable-line react-hooks/exhaustive-deps

    if (!tappe.length) return (
        <div className="mo"><Titolo t="Allenamento" sotto="In attesa della scheda" /><Palco chiave="sfera" crea={sfera} etichetta="La sfera di URBIOS" /><div className="mo-basso" /></div>
    );
    const fatti = tappe.filter((t) => t.st.state === 'done').length;
    const meta = tappe[Math.min(qui, tappe.length - 1)], guardata = tappe[Math.min(vista, tappe.length - 1)];
    const sett = tappe.filter((t) => t.w === guardata.w), settFatti = sett.filter((t) => t.st.state === 'done').length;
    const sottoDi = (t) => (t.st.state === 'done' ? 'Fatto il ' + fmtDay(t.st.date) : t.st.state === 'part' ? `${t.st.done} di ${daySets(t.day)} serie fatte` : `${arr(t.day.esercizi).length} esercizi, ${estMinutes(t.day)} min`);
    return (
        <div className={'mo vp' + (id ? ' is-vecchia' : '')}>
            {senza ? (
                <div className="v3-elenco sc-righe">
                    {tappe.map((t, i) => <button key={i} type="button" className="sc-riga" onClick={() => apri(i)}><span><b>{t.day.titolo}</b><small>Settimana {t.w + 1}, {sottoDi(t)}</small></span><Icon name="chev" size={18} /></button>)}
                </div>
            ) : (
                <div className="v3" ref={campo}>
                    {tappe.map((t, i) => (
                        <button key={t.w + '-' + t.d} ref={(b) => { etichette.current[i] = b; }} type="button" className={'v3-eti' + (t.st.state === 'done' ? ' is-fatta' : '') + (i === qui ? ' is-qui' : '')}
                            aria-current={i === qui ? 'step' : undefined} onFocus={() => scena.current?.vai(i)} onClick={() => apri(i)}>
                            {i === qui ? <em>{t.st.state === 'part' ? 'Da finire' : 'Tocca a te'}</em> : null}
                            <b>{t.day.titolo}</b><small>{sottoDi(t)}</small>
                        </button>
                    ))}
                </div>
            )}
            {id ? <header className="sc-h" ref={testa}><button type="button" className="sc-indietro" aria-label="Indietro" onClick={onBack}><Icon name="back" /></button><h1>{doc.title || 'Scheda'}</h1></header> : null}
            <div className="vp-capo" key={guardata.w}>
                <div>
                    <b>Settimana {guardata.w + 1} <small>di {weeks.length}</small></b>
                    <span>{guardata.wk.scarico ? 'Scarico. ' : ''}{settFatti} di {sett.length} fatti</span>
                </div>
                <button type="button" onClick={() => setInfo(true)}><i aria-hidden="true">i</i>Indicazioni</button>
            </div>
            <div className="vp-vuoto" />
            {!senza && Math.abs(vista - qui) > 1 && <button type="button" className="vp-oggi" onClick={() => scena.current?.vai(qui)}>Torna a oggi</button>}
            {/* fuori dalla schermata: dentro, la finestra finirebbe dietro ai tasti */}
            {info && createPortal(
                <Sheet title={`Settimana ${guardata.w + 1} di ${weeks.length}`} onClose={() => setInfo(false)}>
                    <div className="vp-info">
                        {guardata.wk.scarico ? <p><b>Settimana di scarico</b></p> : null}
                        {guardata.wk.nota ? <p>{guardata.wk.nota}</p> : null}
                        <p>Questa settimana: {settFatti} di {sett.length} allenamenti fatti.</p>
                        <p>In tutta la scheda: {fatti} di {tappe.length}.</p>
                    </div>
                </Sheet>, document.body)}
            <div className="vp-basso">
                {id ? null : <Lato icona="chart" nome="Analisi" onClick={onAnalisi} />}
                <button type="button" className="vp-cta" onClick={() => apri(Math.min(qui, tappe.length - 1))}><b>{qui < tappe.length ? 'Vedi la scheda' : 'Rivedi la scheda'}</b><small>{meta.day.titolo}, settimana {meta.w + 1}</small></button>
                {id ? null : docs.filter((x) => x.kind === 'training').length > 1 ? <Lato icona="archive" nome="Archivio" onClick={onArchivio} /> : <span className="mo-lato" aria-hidden="true" />}
            </div>
        </div>
    );
};
