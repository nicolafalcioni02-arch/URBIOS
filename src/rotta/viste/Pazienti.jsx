// L'insieme dei pazienti: una linea a testa, tutte sullo stesso tempo e con la stessa soglia di oggi del grafico intero.
// Si montano solo le righe visibili: con tre o con trecento lo scorrimento non cambia.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CRITERI, GIORNI, lineaDi, LINEE, nomeVista, ORDINI, uguali, VISTE } from '../logic/elenco';
import { differenza, estensione } from '../logic/livelli';
import { alGiorno, finestraLista, scala, tacche } from '../logic/tempo';
import { nomePaziente } from '../logic/comando';
import { GIORNO, giornoBreve, it, quanto, segno } from '../logic/base';
import { Menu, Sel } from '../ui/parti';
import { useMisura } from '../ui/moto';
import { Serie } from '../ui/linea';
import { Chiudi } from '../ui/icone';

const quandoApp = (t, oggi) => { const g = Math.round((alGiorno(t) - oggi) / GIORNO), d = new Date(t), h = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); return g <= 0 ? `oggi ${h}` : g === 1 ? `domani ${h}` : g < 7 ? `${d.toLocaleDateString('it-IT', { weekday: 'short' })} ${h}` : giornoBreve(t, false); };

// larghezze delle colonne: la linea prende ciò che avanza, mai più di quanto si legge in un'occhiata
const disegno = (w) => {
    const v = 92, d = 76, u = 116, a = 132, n = w > 1100 ? 216 : 184, resto = w - n - v - d - u - a, piani = resto > 640 ? Math.min(560, (resto - 260) * 0.66) : 0, linea = Math.min(460, resto - piani);
    const p = piani ? (w - n - v - d - u - a - linea) / 2 : 0, x = [0, n, n + linea, n + linea + v, n + linea + v + d, n + linea + v + d + u, n + linea + v + d + u + a, n + linea + v + d + u + a + p];
    return { n, linea: linea - 24, x, p };
};

const Riga = React.memo(({ x, dom, W, G, col, alt, oggi, quale, stretta, su, onApri, onPunta, i, gemello }) => {
    const { p, app, r } = x, l = useMemo(() => lineaDi(p, quale, oggi), [p, quale, oggi]), s = scala(dom, W || 1), X = s.x(oggi), svg = useRef(null);
    const e = l && estensione(l, dom, [], 0.1), basso = alt - (stretta ? 12 : 10), alto = stretta ? 34 : 10, Y = e && ((v) => basso - ((v - e.a) / (e.b - e.a)) * (basso - alto)), z = l && differenza(l, dom.da, oggi), fa = r.ultima ? (r.ultima >= oggi ? 'oggi' : `${quanto(r.ultima, oggi)} fa`) : 'mai';
    const delta = z?.delta !== null && z?.a && z.a.t !== z.b.t ? segno(z.delta, l.dec) : '';
    const apri = () => { const q = svg.current.getBoundingClientRect(); onApri(p.id, { x: q.left, w: q.width, y: q.top + alto, h: basso - alto }); };
    const nome = <>{nomePaziente(p)}{gemello && <small> {String(p.dataNascita || '').slice(0, 4) || 'senza data di nascita'}</small>}</>; // stesso nome: l'anno di nascita li distingue
    const linea = <svg ref={svg} width={W} height={alt} style={{ left: G }} aria-hidden="true">{l && <Serie l={l} x={s.x} y={Y} base={basso} finestra={dom} mini />}<path className="soglia" d={`M${X} 0V${alt}`} /></svg>;
    const t = { top: i * alt, height: alt }, comuni = { role: 'option', id: `rt-p-${i}`, 'aria-selected': su, className: su ? 'su' : '', style: t, onPointerMove: () => !su && onPunta(i), onClick: apri };
    if (stretta) return (
        <li {...comuni}>
            <span className="chi"><b>{nome}</b>{app ? <em>{quandoApp(app, oggi)}</em> : <small>{r.ultima ? `visto ${fa}` : 'mai visto'}</small>}</span>{linea}
            <span className="val">{z?.b ? <><b>{it(z.b.v, l.dec)}</b> {l.unita} <small>{delta}</small></> : <small>nessuna misura</small>}</span>
        </li>
    );
    const c = (n) => ({ left: col.x[n], width: (col.x[n + 1] ?? col.x[n] + col.p) - col.x[n] - 16 });
    return (
        <li {...comuni}>
            <b className="c" style={c(0)}>{nome}</b>{linea}
            <span className="c num" style={c(2)}>{z?.b ? <><b>{it(z.b.v, l.dec)}</b> {l.unita}{l.id !== quale && <small> {l.nome.toLowerCase()}</small>}</> : <small>–</small>}</span>
            <span className="c num" style={c(3)}><small>{delta}</small></span>
            <span className="c" style={c(4)}>{fa}</span>
            <span className={`c ${app ? 'app' : ''}`} style={c(5)}>{app ? quandoApp(app, oggi) : ''}</span>
            {col.p > 0 && <span className="c" style={c(6)} title={r.piano?.nome}>{r.piano ? <>{r.piano.kcal ? `${it(r.piano.kcal)} kcal` : r.piano.nome} <small>{col.p > 280 && r.piano.kcal && !/kcal/.test(r.piano.nome) ? `${r.piano.nome}, ` : ''}dal {giornoBreve(r.piano.t, false)}</small></> : ''}</span>}
            {col.p > 0 && <span className="c" style={c(7)} title={r.scheda?.nome}>{r.scheda ? <>{col.p > 280 ? r.scheda.nome : r.scheda.nome.split(' - ')[0]} <small>{r.scheda.fine < oggi ? 'finita' : 'fino al'} {giornoBreve(r.scheda.fine, false)}</small></> : ''}</span>}
        </li>
    );
});
Riga.displayName = 'Riga';

export const Pazienti = ({ righe, totale, oggi, stretta, stato, setStato, salvate, salva, togli, testo, scelta, setScelta, onApri, periodo, comandi, nuovo, memoria }) => {
    const [box, m] = useMisura(), [cima, setCima] = useState(memoria.current || 0), scorri = useRef(null), alt = stretta ? 82 : 44, col = useMemo(() => disegno(m.w), [m.w]), G = stretta ? 0 : col.x[1];
    const W = Math.max(0, stretta ? m.w * 0.62 : m.w ? col.linea : 0), dom = useMemo(() => finestraLista(oggi, periodo || 730), [oggi, periodo]), s = scala(dom, W || 1), X = s.x(oggi), k = Math.max(0, Math.min(scelta, righe.length - 1));
    const da = Math.max(0, Math.floor(cima / alt) - 4), a = Math.min(righe.length, Math.ceil((cima + (m.h || 800)) / alt) + 4);
    useLayoutEffect(() => { if (scorri.current) scorri.current.scrollTop = memoria.current || 0; }, []); // eslint-disable-line react-hooks/exhaustive-deps
    const mosso = useRef(false);
    useEffect(() => { if (!mosso.current) { mosso.current = true; return; } const el = scorri.current; if (!el) return; const t = k * alt; if (t < el.scrollTop) el.scrollTop = t; else if (t + alt > el.scrollTop + el.clientHeight) el.scrollTop = t + alt - el.clientHeight; }, [k, alt]);
    const nomi = useMemo(() => { const n = new Map(); righe.forEach((x) => { const t = nomePaziente(x.p).toLowerCase(); n.set(t, (n.get(t) || 0) + 1); }); return n; }, [righe]);
    const viste = [...VISTE, ...salvate], qui = viste.find((v) => uguali(v, stato)), nf = Object.keys(stato.filtri || {}).length;
    const filtra = (c, n) => { const f = { ...stato.filtri }; if (n === undefined || n === null) delete f[c]; else f[c] = n; setStato({ ...stato, filtri: f }); };
    return (
        <section className="rt-lista">
            <div className="rt-viste">
                <nav aria-label="Viste">{viste.map((v) => <span key={v.id}><button aria-current={qui?.id === v.id ? 'true' : undefined} onClick={() => setStato({ ...stato, filtri: { ...v.filtri }, ordine: v.ordine || 'appuntamento' })}>{v.nome || nomeVista(v)}</button>{qui?.id === v.id && v.mia && <button className="x" aria-label="Togli questa vista" title="Togli questa vista" onClick={() => togli(v.id)}><Chiudi size={14} /></button>}</span>)}{!qui && <button className="salva" onClick={salva}>Salva questa vista</button>}</nav>
                <div className="reg">
                    <Menu destra classe="rt-b chiaro" etichetta={nf ? `Filtri (${nf})` : 'Filtri'} titolo="Filtri" voci={Object.entries(CRITERI).map(([c, y]) => ({ nome: y.nome(stato.filtri?.[c] || y.giorni), sotto: y.sotto, spunta: c in (stato.filtri || {}), resta: true, fai: () => filtra(c, c in (stato.filtri || {}) ? null : y.giorni || 1) }))} />
                    {Object.entries(stato.filtri || {}).filter(([c]) => CRITERI[c]?.giorni).slice(0, 1).map(([c, n]) => <Sel key={c} nome={`Giorni per: ${CRITERI[c].nome(n)}`} value={String(n)} onChange={(x) => filtra(c, +x)} voci={[...new Set([...GIORNI, n])].sort((x, y) => x - y).map((x) => [String(x), `${x} giorni`])} />)}
                    {!stretta && comandi}
                    {stretta && <Sel nome="Ordine" value={stato.ordine || 'appuntamento'} onChange={(x) => setStato({ ...stato, ordine: x })} voci={ORDINI} />}
                    {stretta && <Sel nome="Misura mostrata" value={stato.linea || 'peso'} onChange={(x) => setStato({ ...stato, linea: x })} voci={LINEE} />}
                </div>
            </div>
            <div className="rt-asse">
                {stretta ? <div className="gr-com">{comandi}</div> : W > 0 && [['Nome', 'nome', 0], ['Ultima visita', stato.ordine === 'lontana' ? 'visita' : stato.ordine === 'visita' ? 'lontana' : 'visita', 4], ['Appuntamento', 'appuntamento', 5], ...(col.p ? [['Piano in uso', null, 6], ['Scheda', 'fine', 7]] : [])].map(([n, o, k]) => { const qui = o && (stato.ordine === o || (k === 4 && ['visita', 'lontana'].includes(stato.ordine))); return o ? <button key={n} className={`capo ${qui ? 'qui' : ''}`} style={{ left: col.x[k] }} title={k === 4 && qui ? 'Inverti l’ordine' : `Ordina per ${n.toLowerCase()}`} onClick={() => setStato({ ...stato, ordine: o })}>{n}{qui && <i className={stato.ordine === 'lontana' ? 'giu' : ''} />}</button> : <span key={n} className="capo" style={{ left: col.x[k] }}>{n}</span>; })}
                {!stretta && W > 0 && <div className="quale" style={{ left: col.x[2] - 24, width: 92 + 76 + 8 }}><Sel nome="Misura mostrata" value={stato.linea || 'peso'} onChange={(x) => setStato({ ...stato, linea: x })} voci={LINEE} /></div>}
                <svg style={{ left: G }} width={W} height={34}>{tacche(dom, W, 52).filter((t) => s.x(t.t) > 16 && X - s.x(t.t) > 34).map((t) => <text key={t.t} x={s.x(t.t)} y={22}>{t.testo}</text>)}{W > 0 && <text className="oggi" x={X} y={22}>oggi</text>}</svg>
            </div>
            <div className="rt-righe" ref={box}>
                <div className="scorri" ref={scorri} onScroll={(e) => { memoria.current = e.currentTarget.scrollTop; setCima(e.currentTarget.scrollTop); }}>
                    {righe.length ? <ul role="listbox" id="rt-pazienti" aria-label={`Pazienti, ${righe.length}`} style={{ height: righe.length * alt }}>{W > 0 && righe.slice(da, a).map((x, j) => <Riga key={x.p.id} gemello={nomi.get(nomePaziente(x.p).toLowerCase()) > 1} x={x} i={da + j} dom={dom} W={W} G={G} col={col} alt={alt} oggi={oggi} quale={stato.linea || 'peso'} stretta={stretta} su={k === da + j} onApri={onApri} onPunta={setScelta} />)}</ul>
                        : <div className="rt-vuoto"><p>{totale ? (testo.trim() ? `Nessun nome somiglia a «${testo.trim()}».` : 'Nessun paziente con questi criteri.') : 'L’archivio è vuoto.'}</p><button className="rt-b" onClick={totale && !testo.trim() ? () => setStato({ ...stato, filtri: {} }) : nuovo}>{totale && !testo.trim() ? 'Mostra tutti' : 'Nuovo paziente'}</button></div>}
                </div>
            </div>
        </section>
    );
};
