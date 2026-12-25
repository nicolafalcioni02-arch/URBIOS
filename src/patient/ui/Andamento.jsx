import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, Firma } from './bits.jsx';
import { Titolo } from './mondo/pezzi.jsx';
import { Palco } from './mondo/Mondo.jsx';
import { lei } from './mondo/figure/lei.js';
import { Linea } from './Progress.jsx';
import { arr, fmtKg } from './logic.js';
import './analisi.css';
import './profilo.css';

// «Il tuo peso»: la stessa linea di Analisi, Forza. Toccandola si leggono peso e data di quel giorno. Tono neutro: né colori né parole
// che giudicano. «Tutti i pesi» è l'elenco, dove se ne può togliere uno.

/* ---- i conti (puri, provati in test/peso.test.js) ---- */
const GIORNO = 86400000, quando = (d) => Date.parse(d + 'T12:00:00');
// i pesi buoni, uno per data, dal più vecchio
export const ordinati = (pesi) => [...new Map(arr(pesi).filter((x) => x && Number.isFinite(x.kg) && Number.isFinite(quando(x.date))).map((x) => [x.date, x])).values()].sort((a, b) => a.date.localeCompare(b.date));
// quelli che stonano con i vicini (8,5 al posto di 85): restano nell'elenco ma non piegano il filo. Con meno di tre non si può dire
export const strani = (v) => {
    const lontani = (a, b, q) => Math.abs(a.kg - b.kg) > q * Math.min(a.kg, b.kg), n = v.length;
    return n < 3 ? [] : v.filter((x, i) => {
        const [a, b] = i === 0 ? [v[1], v[2]] : i === n - 1 ? [v[n - 2], v[n - 3]] : [v[i - 1], v[i + 1]];
        return !lontani(a, b, .12) && lontani(x, a, .2) && lontani(x, b, .2);
    });
};
// i pesi da disegnare, con il posto nel tempo (x da -1 a 1), e quelli da ricontrollare
export const strada = (pesi) => {
    const v = ordinati(pesi), via = new Set(strani(v)), buoni = v.filter((x) => !via.has(x)), t = buoni.map((x) => quando(x.date)), lungo = t[t.length - 1] - t[0] || 1;
    return { punti: buoni.map((x, i) => ({ ...x, x: buoni.length > 1 ? (t[i] - t[0]) / lungo * 2 - 1 : -1 })), dubbi: [...via] };
};
export const giorno = (d, oggi = Date.now()) => { const x = new Date(quando(d)); return x.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', ...(x.getFullYear() === new Date(oggi).getFullYear() ? {} : { year: 'numeric' }) }); };
// la frase sotto il titolo, e quella piccola
export const parole = (punti, oggi = Date.now()) => {
    if (!punti.length) return ['Si parte quando vuoi'];
    if (punti.length === 1) return ['Qui comincia la tua strada'];
    const a = punti[0], b = punti[punti.length - 1], x = new Date(quando(a.date)), y = new Date(oggi), anno = x.getFullYear() === y.getFullYear(), qui = anno && x.getMonth() === y.getMonth();
    const da = qui ? 'questo mese' : 'da ' + x.toLocaleDateString('it-IT', { month: 'long', ...(anno ? {} : { year: 'numeric' }) });
    return [Math.round(Math.abs(b.kg - a.kg) * 100) <= 50 ? 'Stabile ' + da : 'La tua strada' + (qui ? ' di ' : ' ') + da, `da ${fmtKg(a.kg)} a ${fmtKg(b.kg)} kg`];
};

/* ---- la schermata ---- */
export const Andamento = ({ rt, onBack }) => {
    const pesi = rt.log.get().weights, firma = arr(pesi).map((x) => x.date + x.kg).join('|');
    const tutti = useMemo(() => ordinati(pesi).reverse(), [firma]), { punti, dubbi } = useMemo(() => strada(pesi), [firma]); // eslint-disable-line react-hooks/exhaustive-deps
    const [scelto, setScelto] = useState(null), [elenco, setElenco] = useState(false), [sicuro, setSicuro] = useState(null), [cerca, setCerca] = useState(null);
    const scena = useRef(null), righe = useRef(null), n = punti.length, i = scelto === null ? n - 1 : Math.min(scelto, n - 1), p = punti[i];
    const lista = elenco && tutti.length > 0;
    // dal dubbio si arriva dritti alla sua riga
    const controlla = () => { setElenco(true); setCerca(dubbi[0].date); };
    useEffect(() => { const u = righe.current, el = cerca && u?.querySelector(`[data-g="${cerca}"]`); if (el) u.scrollTop = el.offsetTop - u.offsetTop - 90; }, [cerca]);
    const [frase, piccolo] = parole(punti);
    // il punto più vicino al dito, sulla larghezza del disegno (Linea: 340, con 34 di margine)
    const tocca = (e) => { const r = scena.current.querySelector('svg').getBoundingClientRect(), x = ((e.clientX - r.left) / r.width * 340 - 170) / 136; let b = 0; punti.forEach((q, j) => { if (Math.abs(q.x - x) < Math.abs(punti[b].x - x)) b = j; }); setScelto(b); };
    const tasti = (e) => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) { e.preventDefault(); setScelto(Math.max(0, Math.min(n - 1, i + d))); } };
    const chiedi = (x) => { setSicuro(x.date); const k = punti.findIndex((q) => q.date === x.date); if (k >= 0) setScelto(k); };
    const togli = async (x) => { setSicuro(null); setScelto(null); await rt.log.update((l) => { l.weights = l.weights.filter((w) => w.date !== x.date); }); };
    const indietro = () => { if (lista) { setElenco(false); setSicuro(null); setScelto(null); setCerca(null); } else onBack(); };
    return (
        <div className={'mo an' + (lista ? ' is-lista' : '')} role="region" aria-label="Andamento del peso">
            <div className="ag-riga">
                <button type="button" className="sc-indietro" aria-label="Indietro" onClick={indietro}><Icon name="back" /></button>
                <Firma />
            </div>
            <Titolo t={lista ? 'Tutti i pesi' : 'Il tuo peso'} sotto={lista ? undefined : frase} piccolo={lista ? undefined : piccolo} />
            <div className="an-scena" ref={scena}>
                {!n ? <Palco {...lei} /> : lista ? null : <Linea x={{ name: 'Peso', pts: punti }} minimo={3} scelto={i} />}
                {n > 1 && !lista ? <div className="an-dito" role="slider" tabIndex={0} aria-label="Scegli un peso" aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={i} aria-valuetext={`${fmtKg(p.kg)} chili, ${giorno(p.date)}`}
                    onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); tocca(e); }} onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') tocca(e); }} onKeyDown={tasti} /> : null}
            </div>
            {lista ? (
                <ul className="an-lista" ref={righe}>
                    {tutti.map((x) => (sicuro === x.date ? (
                        <li key={x.date} className="is-sicuro" role="alertdialog" aria-label="Cancella il peso">
                            <span>Cancello {fmtKg(x.kg)} kg?<small>{giorno(x.date)}</small></span>
                            <button type="button" className="an-si" onClick={() => togli(x)}>Cancella</button><button type="button" onClick={() => setSicuro(null)}>No</button>
                        </li>
                    ) : (
                        <li key={x.date} data-g={x.date}>
                            <span>{giorno(x.date)}{dubbi.some((d) => d.date === x.date) ? <small>È giusto?</small> : null}</span><b>{fmtKg(x.kg)} kg</b>
                            <button type="button" aria-label={`Cancella ${fmtKg(x.kg)} chili, ${giorno(x.date)}`} onClick={() => chiedi(x)}>Cancella</button>
                        </li>
                    )))}
                </ul>
            ) : (
                <>
                    {p ? <p className="an-letto" aria-live="polite"><b>{fmtKg(p.kg)} kg</b><span>{giorno(p.date)}</span></p> : null}
                    <div className="mo-basso an-basso">
                        {dubbi.length ? <button type="button" className="an-dubbio" onClick={controlla}>{fmtKg(dubbi[0].kg)} kg è giusto? Controlla</button> : null}
                        <button type="button" className="ag-cta" onClick={onBack}><Icon name="balance" size={24} />Segna il peso</button>
                        {tutti.length ? <button type="button" className="an-voce" onClick={() => setElenco(true)}>Tutti i pesi</button> : null}
                    </div>
                </>
            )}
        </div>
    );
};
