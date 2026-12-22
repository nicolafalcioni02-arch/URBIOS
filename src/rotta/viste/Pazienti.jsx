// I pazienti: una riga a testa. Sul bianco com'è andata, fino al bordo di oggi; nel verde la prossima visita.
// Si montano solo le righe visibili: con tre o con trecento lo scorrimento non cambia.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CRITERI, GIORNI, lineaDi, LINEE, nomeVista, ORDINI, uguali, VISTE } from '../logic/elenco';
import { differenza, estensione } from '../logic/livelli';
import { alGiorno, scala } from '../logic/tempo';
import { nomePaziente } from '../logic/comando';
import { GIORNO, giornoBreve, it, quanto, segno } from '../logic/base';
import { Menu, Sel } from '../ui/parti';
import { useMisura } from '../ui/moto';
import { Serie } from '../ui/linea';

const ANNO = 365;
const quandoApp = (t, oggi) => { const g = Math.round((alGiorno(t) - oggi) / GIORNO), d = new Date(t), h = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); return g <= 0 ? ['Oggi', h] : g === 1 ? ['Domani', h] : g < 7 ? [`${d.toLocaleDateString('it-IT', { weekday: 'long' }).replace(/^./, (c) => c.toUpperCase())}`, h] : [giornoBreve(t, false), h]; };

const Riga = React.memo(({ x, W, alt, oggi, quale, stretta, su, onApri, onPunta, i, gemello }) => {
    const { p, app, r } = x, l = useMemo(() => lineaDi(p, quale, oggi), [p, quale, oggi]), dom = { da: oggi - ANNO * GIORNO, a: oggi }, s = scala(dom, W || 1), svg = useRef(null), H = stretta ? 34 : alt;
    const e = l && estensione(l, dom, [], 0.1), basso = H - (stretta ? 6 : 16), alto = stretta ? 6 : 16, Y = e && ((v) => basso - ((v - e.a) / (e.b - e.a)) * (basso - alto)), z = l && differenza(l, dom.da, oggi), q = app && quandoApp(app, oggi);
    const delta = z?.delta !== null && z?.a && z.a.t !== z.b.t && Math.abs(z.delta) >= 0.5 / 10 ** l.dec ? segno(z.delta, l.dec) : '';
    const apri = () => { const b = svg.current.getBoundingClientRect(); onApri(p.id, { x: b.left, w: b.width, y: b.top + alto, h: basso - alto }); };
    return (
        <li role="option" id={`rt-p-${i}`} aria-selected={su} className={su ? 'su' : ''} style={{ top: i * alt, height: alt }} onPointerMove={() => !su && onPunta(i)} onClick={apri}>
            {/* stesso nome: l'anno di nascita li distingue */}
            <span className="chi"><b>{nomePaziente(p)}{gemello && <em> {String(p.dataNascita || '').slice(0, 4) || 'senza data di nascita'}</em>}</b><small>{r.ultima ? (r.ultima >= oggi ? 'visto oggi' : `visto ${quanto(r.ultima, oggi)} fa`) : 'mai visto'}</small></span>
            <span className="val">{z?.b ? <><b>{it(z.b.v, l.dec)} <em>{l.unita}</em></b><small>{l.id !== quale ? l.nome.toLowerCase() : delta}</small></> : <small title="nessuna misura">–</small>}</span>
            <svg ref={svg} width={W} height={H} aria-hidden="true">{l && <Serie l={l} x={s.x} y={Y} base={basso} finestra={dom} mini />}{l && z?.b && l.forma === 'linea' && <path className="resta" d={`M${Math.max(0, s.x(z.b.t))} ${Y(z.b.v)}H${W}`} />}</svg>
            <span className="app">{q && <><b>{q[0]}</b><small>{q[1]}</small></>}</span>
        </li>
    );
});
Riga.displayName = 'Riga';

// Con tre colonne i filtri sono sempre in vista, a sinistra: non c'è un menu da aprire.
const Scelte = ({ viste, qui, stato, setStato, filtra, salva, togli, ordine, misura, quanti }) => (
    <aside className="rt-scelte" aria-label="Quali pazienti si vedono">
        <div className="gruppo">{viste.filter((v) => v.mia || !Object.keys(v.filtri || {}).length).map((v) => <button key={v.id} className="scelta-riga" aria-pressed={v === qui} onClick={() => setStato({ ...stato, filtri: { ...v.filtri }, ordine: v.ordine || 'appuntamento' })}>{v.nome || nomeVista(v)}</button>)}
            {!qui && <button className="rt-p" onClick={salva}>Salva questa vista</button>}{qui?.mia && <button className="rt-p" onClick={() => togli(qui.id)}>Togli questa vista</button>}</div>
        <h2>Filtra</h2>
        <div className="gruppo">{Object.entries(CRITERI).map(([c, y]) => { const n = stato.filtri?.[c], su = c in (stato.filtri || {}); return <React.Fragment key={c}><label className="rt-spunta"><input type="checkbox" checked={su} onChange={() => filtra(c, su ? null : y.giorni || 1)} /><span>{y.nome(n || y.giorni)}</span></label>{su && y.giorni && quanti(c, n)}</React.Fragment>; })}</div>
        <h2>Mostra</h2>
        <label className="coppia"><span>In ordine di</span>{ordine}</label>
        <label className="coppia"><span>Misura</span>{misura}</label>
    </aside>
);

export const Pazienti = ({ righe, totale, oggi, stretta, tre, stato, setStato, salvate, salva, togli, testo, scelta, setScelta, onApri, lato = 0, nuovo, memoria }) => {
    const [box, m] = useMisura(), [cima, setCima] = useState(memoria.current || 0), scorri = useRef(null), alt = stretta ? 96 : 68, L = m.w || 1180;
    const W = Math.round(stretta ? L - 40 : Math.min(420, (L - lato) * (tre ? 0.44 : 0.36))), k = Math.max(0, Math.min(scelta, righe.length - 1));
    const da = Math.max(0, Math.floor(cima / alt) - 4), a = Math.min(righe.length, Math.ceil((cima + (m.h || 800)) / alt) + 4);
    useLayoutEffect(() => { if (scorri.current) scorri.current.scrollTop = memoria.current || 0; }, []); // eslint-disable-line react-hooks/exhaustive-deps
    const mosso = useRef(false);
    useEffect(() => { if (!mosso.current) { mosso.current = true; return; } const el = scorri.current; if (!el) return; const t = k * alt; if (t < el.scrollTop) el.scrollTop = t; else if (t + alt > el.scrollTop + el.clientHeight) el.scrollTop = t + alt - el.clientHeight; }, [k, alt]);
    const nomi = useMemo(() => { const n = new Map(); righe.forEach((x) => { const t = nomePaziente(x.p).toLowerCase(); n.set(t, (n.get(t) || 0) + 1); }); return n; }, [righe]);
    const viste = [...VISTE, ...salvate], qui = viste.find((v) => uguali(v, stato)), filtri = Object.entries(stato.filtri || {}).filter(([c]) => CRITERI[c]), nome = qui?.nome || (filtri.length ? nomeVista({ filtri: stato.filtri, ordine: 'appuntamento' }) : 'Tutti');
    const filtra = (c, n) => { const f = { ...stato.filtri }; if (n === undefined || n === null) delete f[c]; else f[c] = n; setStato({ ...stato, filtri: f }); };
    const giorni = filtri.filter(([c]) => CRITERI[c].giorni);
    const ordine = <Sel nome="Ordine" value={stato.ordine || 'appuntamento'} onChange={(x) => setStato({ ...stato, ordine: x })} voci={ORDINI.map(([o, n]) => [o, n.toLowerCase()])} />, misura = <Sel nome="Misura mostrata" value={stato.linea || 'peso'} onChange={(x) => setStato({ ...stato, linea: x })} voci={LINEE} />;
    const quanti = (c, n) => <Sel key={c} nome={`Giorni per: ${CRITERI[c].nome(n)}`} value={String(n)} onChange={(x) => filtra(c, +x)} voci={[...new Set([...GIORNI, n])].sort((x, y) => x - y).map((x) => [String(x), `${x} giorni`])} />;
    return (
        <section className="rt-lista" style={{ '--linea': `${W}px` }}>
            {tre ? <Scelte {...{ viste, qui, stato, setStato, filtra, salva, togli, ordine, misura, quanti }} /> : (
            <div className="rt-mostra">
                <div className="quali"><Menu classe="rt-scritta" etichetta={nome} titolo="Quali pazienti si vedono" voci={[
                    ...viste.map((v) => ({ nome: v.nome || nomeVista(v), fai: () => setStato({ ...stato, filtri: { ...v.filtri }, ordine: v.ordine || 'appuntamento' }) })),
                    { titolo: 'Combina' }, ...Object.entries(CRITERI).map(([c, y]) => ({ nome: y.nome(stato.filtri?.[c] || y.giorni), chiave: c, sotto: y.sotto, spunta: c in (stato.filtri || {}), resta: true, fai: () => filtra(c, c in (stato.filtri || {}) ? null : y.giorni || 1) })),
                    !qui && { nome: 'Salva questa vista', fai: salva }, qui?.mia && { nome: 'Togli questa vista', fai: () => togli(qui.id) },
                ]} />
                {giorni.map(([c, n]) => quanti(c, n))}
                <span>per</span>{ordine}</div>
                {misura}
            </div>
            )}
            <div className="rt-tavola">
            {!stretta && <div className="rt-capi" aria-hidden="true"><span>Paziente</span><span>{(LINEE.find(([k]) => k === (stato.linea || 'peso')) || LINEE[0])[1]}</span><span>ultimo anno</span><span>Prossima visita</span></div>}
            <div className="rt-righe" ref={box}>
                <div className="scorri" ref={scorri} onScroll={(e) => { memoria.current = e.currentTarget.scrollTop; setCima(e.currentTarget.scrollTop); }}>
                    {righe.length ? <ul role="listbox" id="rt-pazienti" aria-label={`Pazienti, ${righe.length}`} style={{ height: righe.length * alt }}>{righe.slice(da, a).map((x, j) => <Riga key={x.p.id} gemello={nomi.get(nomePaziente(x.p).toLowerCase()) > 1} x={x} i={da + j} W={W} alt={alt} oggi={oggi} quale={stato.linea || 'peso'} stretta={stretta} su={k === da + j} onApri={onApri} onPunta={setScelta} />)}</ul>
                        : <div className="rt-vuoto"><h2>{totale ? (testo.trim() ? `Nessun nome somiglia a «${testo.trim()}»` : 'Nessun paziente con questi criteri') : 'Qui ci saranno i tuoi pazienti'}</h2><button className="rt-b" onClick={totale && !testo.trim() ? () => setStato({ ...stato, filtri: {} }) : nuovo}>{totale && !testo.trim() ? 'Mostra tutti' : totale ? 'Nuovo paziente' : 'Aggiungi il primo'}</button></div>}
                </div>
            </div>
            </div>
        </section>
    );
};
