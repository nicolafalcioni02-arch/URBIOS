import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import { Icon, Firma } from './bits.jsx';
import { Titolo } from './mondo/pezzi.jsx';
import { conti as conta, riepilogo, parole, diSettimana } from './universo.js';
import './universo.css';

// «Universo»: tutte le isole della scheda insieme, per vedere dove si è, cosa manca e cosa è fatto. La scena è in
// `mondo/universo3d.js`, i conti e le parole in `universo.js`; qui ci sono le scritte, i tasti, le nuvole del passaggio e
// l'elenco (per chi non ha il 3D, e nascosto per il lettore di schermo). Copre la Palestra ma non la barra dell'app.
// Momenti: entra (le nuvole si chiudono) → attesa (tutto bianco, si prepara la scena) → aperto → esce → via (sotto riappare la Palestra).

const calmoOra = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// la scena si scarica una volta sola: in anticipo, con `preparaUniverso()`, quando la Palestra è ferma, o all'apertura
let modulo = null;
const carica = () => (modulo ||= import('./mondo/universo3d.js').catch((e) => { modulo = null; throw e; }));
// e la scheda grafica si scalda a piccoli passi; se intanto si apre, i passi si fanno più fitti
let fretta = false;
export const preparaUniverso = () => { carica().then((m) => m.prepara(() => fretta)).catch(() => {}); };
const pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const STATI = { fatto: 'fatto', oggi: 'oggi', meta: 'a metà', saltato: 'saltato', dafare: 'da fare' };

// La capsula di vetro accanto al tasto nero: in Palestra apre, in Universo chiude, sempre nello stesso punto.
export const TastoUniverso = forwardRef(({ aperto, onClick }, ref) => (
    <button ref={ref} type="button" className={'un-tasto' + (aperto ? ' is-aperto' : '')} onClick={onClick}>
        {aperto ? <Icon name="close" size={24} /> : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8.4 5h7.2c-.5 2.2-1.9 3.6-3.6 3.6S8.9 7.2 8.4 5zM1.8 15.4H9c-.5 2.2-1.9 3.6-3.6 3.6s-3.1-1.4-3.6-3.6zM15 15.4h7.2c-.5 2.2-1.9 3.6-3.6 3.6s-3.1-1.4-3.6-3.6zM9.7 10.3l-2.3 3M14.3 10.3l2.3 3" />
            </svg>
        )}
        <span>{aperto ? 'Chiudi' : 'Universo'}</span>
    </button>
));

// Il segno di uno stato, uguale a quello sulle isole: si riconosce dalla forma, non solo dal colore.
const Segno = ({ s, size = 18 }) => (
    <svg className="un-segno" width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
        {s === 'fatto' ? <><circle cx="9" cy="9" r="8.5" fill="#D9FD38" stroke="#17181B" strokeOpacity=".18" /><path d="m5.3 9.3 2.5 2.5 4.9-5.2" stroke="#17181B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>
            : s === 'saltato' ? <circle cx="9" cy="9" r="7.6" fill="#fff" stroke="#17181B" strokeWidth="1.7" strokeDasharray="3 2.97" />
                : s === 'traguardo' ? <path d="M5.3 2.5h7.4v3.8a3.7 3.7 0 0 1-7.4 0zM5.3 3.8H2.8c0 2 .9 3.2 2.7 3.4M12.7 3.8h2.5c0 2-.9 3.2-2.7 3.4M9 10v3.2M5.8 15.5h6.4M7 15.5c0-1.5.8-2.3 2-2.3s2 .8 2 2.3" stroke="#17181B" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                    : <><circle cx="9" cy="9" r="8" fill="#fff" stroke="#17181B" strokeOpacity=".5" strokeWidth="1.1" />
                        {s === 'meta' ? <path d="M9 3.2a5.8 5.8 0 0 1 0 11.6z" fill="#C3E81F" stroke="#17181B" strokeOpacity=".5" strokeWidth=".8" /> : s === 'oggi' ? <circle cx="9" cy="9" r="4.2" fill="#17181B" /> : null}</>}
    </svg>
);

// Il nome di ogni settimana, centrato sotto il suo arcipelago: la scena dice dove e quanto è largo il posto. Si accorcia se
// serve; accanto, se ci sta, quanti ne sono fatti. Se due nomi si toccano resta quello di oggi, poi quello scelto. Tiene il
// suo stato da sé: mentre si ingrandisce non si ridisegna tutta la schermata.
const Nomi = ({ porta, oggi, scelta, conto, su, onScegli }) => {
    const [nomi, setNomi] = useState([]);
    useEffect(() => { porta.current = setNomi; return () => { porta.current = null; }; }, [porta]);
    const { alto, basso } = su(), tenuti = [];
    const voci = nomi.filter((n) => n.largo > 0 && n.y >= alto && n.y <= basso).map((n) => {
        const { fatti, tot } = conto[n.w] || {}, numero = String(n.w + 1), cifre = numero.length * 10, tutti = fatti > 0 && fatti === tot;
        const nome = n.largo >= 82 + cifre ? 'Settimana ' + numero : n.largo >= 38 + cifre ? 'Sett. ' + numero : numero, lungo = (nome.length > 7 ? 82 : nome.length > 2 ? 38 : 4) + cifre;
        const fatto = !fatti || n.largo < lungo + (tutti ? 20 : 46) ? null : tutti ? 'segno' : `${fatti} di ${tot}`;
        return { ...n, nome, fatto, lungo: lungo + (fatto ? (tutti ? 20 : 46) : 0) };
    });
    const prova = (n) => { if (n && !tenuti.includes(n) && tenuti.every((x) => Math.abs(x.y - n.y) >= 19 || Math.abs(x.x - n.x) >= (x.lungo + n.lungo) / 2)) tenuti.push(n); };
    prova(voci.find((n) => n.w === oggi)); prova(voci.find((n) => n.w === scelta)); voci.forEach(prova);
    return (
        <div className="un-nomi" aria-hidden="true">
            {voci.map((n, i) => (tenuti.includes(n) ? (
                <button key={n.w} type="button" tabIndex={-1} className={n.w === oggi ? 'is-oggi' : ''} onClick={() => onScegli(n.w)} style={{ left: n.x, top: n.y }}>
                    <span style={{ animationDelay: `${i * .025}s` }}>{n.nome}{n.fatto === 'segno' ? <Segno s="fatto" size={15} /> : n.fatto ? <small>{n.fatto}</small> : null}</span>
                </button>
            ) : null))}
        </div>
    );
};

export const Universo = ({ tappe, qui, scelta: prima, vecchia, senza, onCoperto, onScegli, onChiudi, onFine }) => {
    const oggi = vecchia ? -1 : qui, n = tappe.length;   // nella scheda vecchia «oggi» non esiste
    const conti = useMemo(() => conta(tappe, oggi), [tappe, oggi]);
    const [fase, setFase] = useState('entra'), [scritte, setScritte] = useState(false), [elenco, setElenco] = useState(!!senza);
    const [vista, setVista] = useState({ i: Math.max(0, Math.min(prima, n)), giro: 0, dito: false });
    const radice = useRef(null), cielo = useRef(null), testa = useRef(null), piede = useRef(null), chiudi = useRef(null), lista = useRef(null), porta = useRef(null), scena = useRef(null), momento = useRef('entra');
    const passa = (f) => { momento.current = f; setFase(f); };

    const scegli = (i, dito = false) => setVista((v) => (v.i === i && !(v.dito && !dito) ? v : { i, giro: v.giro + (dito ? 0 : 1), dito }));
    const prendi = (i) => { scegli(i); scena.current?.scegli(i); };   // scelta da qui: lo si dice anche alla scena
    // quanto della scena coprono le scritte, sopra e sotto
    const spazio = () => {
        const r = cielo.current?.getBoundingClientRect(); if (!r || !testa.current || !piede.current) return { su: 0, giu: 0 };
        return { su: Math.max(0, testa.current.getBoundingClientRect().bottom - r.top) + 8, giu: Math.max(0, r.bottom - piede.current.getBoundingClientRect().top) + 8 };
    };
    const fascia = () => { const s = spazio(); return { alto: s.su, basso: (cielo.current?.clientHeight || 0) - s.giu }; };
    const spegni = () => { const s = scena.current; scena.current = null; try { s?.chiudi(); } catch (e) { console.error(e); cielo.current?.querySelector('canvas')?.remove(); } };

    // uscita: ci si tuffa sull'isola, le nuvole si chiudono, sotto torna la Palestra e si riaprono
    const via = async (i, dopo) => {
        if (momento.current !== 'aperto') return;
        const calmo = calmoOra(); passa('esce'); setScritte(false);
        let tuffo; try { tuffo = scena.current?.esci(i); } catch (e) { console.error(e); }
        await Promise.all([pausa(calmo ? 200 : 800), Promise.race([Promise.resolve(tuffo).catch(() => {}), pausa(1200)])]);
        if (momento.current !== 'esce') return;   // smontato nel frattempo
        spegni(); passa('via'); dopo();
        await pausa(calmo ? 220 : 560);
        if (momento.current !== 'via') return;
        radice.current?.parentElement?.querySelector('.un-tasto:not(.is-aperto)')?.focus({ preventScroll: true });
        onFine?.();
    };
    const vai = (i) => via(i, () => onScegli(i)), torna = () => via(Math.max(0, Math.min(prima, n)), () => onChiudi());
    const mani = useRef({}); mani.current = { scegli, vai, torna, onCoperto, conti };

    useEffect(() => {
        let finito = false; const tempi = [], tra = (ms, f) => tempi.push(setTimeout(f, ms)), calmo = calmoOra(), el = cielo.current;
        momento.current = 'entra';
        const mostra = () => { if (finito || momento.current !== 'attesa') return; passa('aperto'); tra(calmo ? 0 : 850, () => { if (momento.current === 'aperto') setScritte(true); }); };
        // se il 3D non parte o si perde, resta l'elenco: mai una schermata rotta
        const guasto = (e) => { if (finito) return; if (e) console.error(e); spegni(); setElenco(true); mostra(); };
        const perso = () => { if (scena.current) guasto(); };
        el.addEventListener('webglcontextlost', perso, true);
        if (!senza) { fretta = true; preparaUniverso(); }
        tra(calmo ? 200 : 550, async () => {
            passa('attesa'); mani.current.onCoperto?.();   // la Palestra spegne la sua scena, poi se ne accende un'altra: mai due insieme
            await pausa(34); if (finito) return;
            if (senza) { mostra(); return; }
            try {
                const { universo } = await carica(); if (finito) return;
                tra(8000, () => { if (momento.current === 'attesa') guasto(new Error('Universo: la scena non risponde')); });
                const c = mani.current.conti;
                scena.current = universo(el, {
                    tappe: tappe.map((t, i) => ({ w: t.w, n: t.d + 1, stato: c.stati[i], parte: t.st.tot ? t.st.done / t.st.tot : 0 })),
                    qui: oggi, scelta: Math.max(0, Math.min(prima, n)), finito: c.fatti === c.tot, calmo, spazio, onPronta: mostra,
                    onScelta: (i, come) => mani.current.scegli(i, !!(come && come.scorre)), onVai: (i) => mani.current.vai(i), onNomi: (l) => porta.current?.(l),
                });
            } catch (e) { guasto(e); }
        });
        const tasti = (e) => { if (e.key === 'Escape' && momento.current === 'aperto') { e.preventDefault(); mani.current.torna(); } };
        window.addEventListener('keydown', tasti);
        return () => { finito = true; momento.current = 'chiuso'; tempi.forEach(clearTimeout); window.removeEventListener('keydown', tasti); el.removeEventListener('webglcontextlost', perso, true); spegni(); };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => { if (scritte) chiudi.current?.focus({ preventScroll: true }); }, [scritte]);
    // nell'elenco si parte da oggi
    useEffect(() => { if (elenco && scritte) lista.current?.querySelector(oggi >= 0 && oggi < n ? '[aria-current]' : '[aria-pressed="true"]')?.scrollIntoView({ block: 'center' }); }, [elenco, scritte]); // eslint-disable-line react-hooks/exhaustive-deps

    const { i } = vista, detto = parole(tappe, i, conti), settimane = [...new Set(tappe.map((t) => t.w))], coperto = fase !== 'entra' && fase !== 'via';
    const voce = (t, j) => `Settimana ${t.w + 1}, allenamento ${t.d + 1}, ${t.day.titolo}, ${STATI[conti.stati[j]]}`;
    const meta = conti.fatti === conti.tot ? 'raggiunto' : conti.daFare + conti.saltati === 1 ? 'manca 1 allenamento' : `mancano ${conti.daFare + conti.saltati} allenamenti`;
    const conto = {}; tappe.forEach((t, j) => { const c = conto[t.w] ||= { fatti: 0, tot: 0 }; c.tot++; if (conti.stati[j] === 'fatto') c.fatti++; });
    const riga = (j, dentro, etichetta) => (
        <button key={j} type="button" className={'sc-riga un-riga' + (j === i ? ' is-scelta' : '')} aria-label={etichetta} aria-pressed={j === i} aria-current={j === oggi ? 'step' : undefined}
            onClick={() => (j === i ? vai(j) : scegli(j))}>{dentro}{j === i ? <Icon name="chev" size={18} /> : null}</button>
    );
    return (
        <div ref={radice} className={`mo un is-${fase}` + (scritte ? ' is-scritte' : '') + (coperto ? ' is-coperto' : '')} role="group" aria-label="Universo, tutte le settimane">
            <div className="un-cielo" ref={cielo} aria-hidden="true" />
            <div className="un-testa" ref={testa}>
                <Firma />
                <div key={scritte ? 'si' : 'no'}>
                    <Titolo t="Universo" sotto={<span className="un-conti">{riepilogo(conti).map((v) => <span key={v.segno}><Segno s={v.segno} />{v.testo}</span>)}</span>} />
                </div>
            </div>
            {elenco ? (
                <div className="un-elenco sc-righe" ref={lista}>
                    {settimane.map((w) => (
                        <section key={w}>
                            <h2>Settimana {w + 1}</h2>
                            {tappe.map((t, j) => (t.w === w ? riga(j, <><Segno s={conti.stati[j]} size={26} /><span><b>{t.day.titolo}</b><small>{STATI[conti.stati[j]].replace(/^./, (c) => c.toUpperCase())}</small></span></>, voce(t, j)) : null))}
                        </section>
                    ))}
                    <section>{riga(n, <><Segno s="traguardo" size={26} /><span><b>Traguardo</b><small>{meta.replace(/^./, (c) => c.toUpperCase())}</small></span></>, 'Traguardo, ' + meta)}</section>
                </div>
            ) : <>
                <Nomi porta={porta} oggi={oggi >= 0 && oggi < n ? tappe[oggi].w : -1} scelta={i < n ? tappe[i].w : -1} conto={conto} su={fascia} onScegli={(w) => prendi(diSettimana(tappe, w, oggi))} />
                {/* le stesse isole per chi usa il lettore di schermo o la tastiera */}
                <div className="un-lettore">
                    {[...tappe.keys(), n].map((j) => <button key={j} type="button" aria-current={j === oggi ? 'step' : undefined} onFocus={() => { if (momento.current === 'aperto') prendi(j); }} onClick={() => vai(j)}>{j < n ? voce(tappe[j], j) : 'Traguardo, ' + meta}</button>)}
                </div>
                <div className="un-vuoto" />
            </>}
            <div className="vp-basso un-basso" ref={piede}>
                <div aria-live={vista.dito || !scritte ? 'off' : 'polite'}>
                    <div className={'vp-nome un-nome' + (detto.nome.length > 18 ? ' is-long' : '')} key={vista.giro + (scritte ? '' : 'no')}><b>{detto.nome}</b><span>{detto.sotto}</span></div>
                </div>
                <div className="un-tasti">
                    <button type="button" className="ag-cta" onClick={() => vai(i)}>{detto.azione}</button>
                    <TastoUniverso ref={chiudi} aperto onClick={torna} />
                </div>
                <p className="un-aiuto">{elenco ? 'Tocca un allenamento per sceglierlo' : 'Tocca un’isola per sceglierla'}</p>
            </div>
            <div className="un-nubi" aria-hidden="true"><b />{[0, 1, 2, 3, 4, 5, 6, 7].map((k) => <i key={k}><span /></i>)}</div>
        </div>
    );
};
