import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, Sheet } from './bits.jsx';
import { giornoPiu, lunedi, giorniInPalestra, delGiorno, weekly, fatica } from './muscles.js';
import { arr, ymd, fmtKg, pastiDelGiorno, eatenKcal, dayStatus, currentWeek, dietDayToday } from './logic.js';

// Grafici: peso, kcal e pasti della settimana, e quelli di Analisi. Tutto dal diario del telefono, nessun asse.
const DAY = 86400000;
const dkey = (t) => ymd(t);

// Curva liscia (Catmull-Rom → Bézier) su punti già in coordinate
const smooth = (p) => p.reduce((s, [x, y], i) => {
    if (!i) return `M${x},${y}`;
    const [x0, y0] = p[i - 2] || p[i - 1], [x1, y1] = p[i - 1], [x3, y3] = p[i + 1] || [x, y];
    return `${s} C${x1 + (x - x0) / 6},${y1 + (y - y0) / 6} ${x - (x3 - x1) / 6},${y - (y3 - y1) / 6} ${x},${y}`;
}, '');

export const WeightTrend = ({ weights, bare }) => {
    const w = arr(weights).filter((x) => Number.isFinite(x.kg)), [sel, setSel] = useState(null);
    if (bare && w.length < 3) return null;
    if (!w.length) return <div className="pg-card"><span className="pg-k">Peso</span><p className="pg-empty">Registra il primo peso dalla Home.</p></div>;
    const last = w[w.length - 1], cur = sel !== null && w[sel] ? w[sel] : last;
    let delta = null;
    if (w.length >= 2) { const a = w[0], span = (new Date(last.date) - new Date(a.date)) / (7 * DAY); if (span > 0) delta = Math.round((last.kg - a.kg) / span * 10) / 10; }
    const W = 300, H = 84, pad = 8, kgs = w.map((x) => x.kg), lo = Math.min(...kgs), hi = Math.max(...kgs), rng = hi - lo || 1;
    const t0 = +new Date(w[0].date), tn = +new Date(last.date) || t0 + 1, sp = tn - t0 || 1;
    const pts = w.map((x) => [pad + ((+new Date(x.date) - t0) / sp) * (W - pad * 2), H - pad - ((x.kg - lo) / rng) * (H - pad * 2)]);
    const pick = (e) => { const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W; let b = 0; pts.forEach((p, i) => { if (Math.abs(p[0] - x) < Math.abs(pts[b][0] - x)) b = i; }); setSel(b); };
    return (
        <div className={'pg-card' + (bare ? ' is-bare' : '')}>
            {!bare && <span className="pg-k">Peso</span>}
            {bare ? <div className="pg-bare">{sel === null && delta !== null && <em className={delta <= 0 ? 'is-dn' : 'is-up'}>{delta > 0 ? '+' : delta < 0 ? '−' : ''}{fmtKg(Math.abs(delta))} / sett.</em>}{sel !== null && <em>{cur.date.split('-').reverse().slice(0, 2).join('/')}</em>}</div>
            : <div className="pg-big"><b>{fmtKg(cur.kg)}</b><small>kg</small>{sel === null && delta !== null && <em className={delta <= 0 ? 'is-dn' : 'is-up'}>{delta > 0 ? '+' : delta < 0 ? '−' : ''}{fmtKg(Math.abs(delta))} / sett.</em>}{sel !== null && <em>{cur.date.split('-').reverse().slice(0, 2).join('/')}</em>}</div>}
            {w.length >= 3 ? (
                <svg viewBox={`0 0 ${W} ${H}`} className="pg-svg" role="img" aria-label="Andamento del peso" onPointerMove={(e) => e.buttons || e.pointerType === 'mouse' ? pick(e) : null} onPointerDown={pick} onPointerLeave={() => setSel(null)}>
                    <path d={smooth(pts)} className="pg-line" pathLength="100" />
                    {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={sel === i || (sel === null && i === pts.length - 1) ? 4.5 : 2} className={sel === i || (sel === null && i === pts.length - 1) ? 'pg-dot is-on' : 'pg-dot'} />)}
                </svg>
            ) : <p className="pg-empty">Con tre pesi compare la linea.</p>}
        </div>
    );
};

// kcal registrate per giorno (pasti + fuori piano)
const kcalOn = (log, date) => {
    let t = 0;
    for (const [k, r] of Object.entries(log.meals || {})) if (k.endsWith('|' + date)) t += r.kcal || 0;
    for (const x of arr((log.extras || {})[date])) t += x.kcal || 0;
    return Math.round(t);
};

export const KcalWeek = ({ log, goal, now = Date.now() }) => {
    const days = Array.from({ length: 7 }, (_, i) => { const d = dkey(giornoPiu(lunedi(now), i)); return { d, k: kcalOn(log, d), fut: d > dkey(now), lab: ['L', 'M', 'M', 'G', 'V', 'S', 'D'][i], today: d === dkey(now) }; });
    const logged = days.filter((x) => x.k > 0);
    if (!logged.length) return null;
    const top = Math.max(goal || 0, ...days.map((x) => x.k)) * 1.12, H = 80, avg = Math.round(logged.reduce((t, x) => t + x.k, 0) / logged.length);
    return (
        <div className="pg-card">
            <div className="pg-big"><b>{avg.toLocaleString('it-IT')}</b><small>media</small></div>
            <div className="pg-bars" style={{ height: H + 20 }}>
                {goal > 0 && <i className="pg-goal" style={{ bottom: 20 + (goal / top) * H }} />}
                {days.map((x) => <div key={x.d} className={'pg-bar' + (x.today ? ' is-today' : '')}><u className={goal && x.k > goal * 1.15 ? 'is-over' : ''} style={{ height: x.k ? Math.max(4, (x.k / top) * H) : 0 }} /><span>{x.lab}</span></div>)}
            </div>
        </div>
    );
};

// «Oggi» (Home): tre anelli concentrici come un solo oggetto, a destra una riga per anello. Un solo colore, anelli distinti da raggio e intensità.
const SHADE = [1, .55, .28];
const Concentric = ({ rows, big }) => (
    <svg viewBox="0 0 96 96" width="76" height="76" aria-hidden="true">
        {rows.map((r, i) => { const R = big ? 45 - i * 7.5 : 42 - i * 12, C = 2 * Math.PI * R; return (
            <g key={r.k}><circle cx="48" cy="48" r={R} className="pg-rg-bg" /><circle cx="48" cy="48" r={R} className="pg-rg-fg" style={{ opacity: SHADE[i] * (big ? .6 : 1), '--c': C }} strokeDasharray={C} strokeDashoffset={C * (1 - Math.max(0, Math.min(1, r.pct)))} transform="rotate(-90 48 48)" />{false && <g className="pg-rg-ic"><circle cx="48" cy={48 - R - .4} r="3" fill="#fff" fillOpacity=".55" /><g transform={`translate(${48 - 2.3} ${48 - R - 2.7})`} style={{ color: '#0B0C0E' }}><Icon name={r.ic} size={4.6} /></g></g>}</g>
        ); })}
    </svg>
);

const Day = () => { const d = new Date(), cap = (x) => x.charAt(0).toUpperCase() + x.slice(1); return (
    <div className="pg-day"><b>{d.getDate()}</b><span>{cap(d.toLocaleDateString('it-IT', { weekday: 'long' }))}</span><small>{cap(d.toLocaleDateString('it-IT', { month: 'long' }))}</small></div>
); };

export const Rings = ({ rt, big }) => {
    const log = rt.log.get(), docs = rt.docs.list(), today = ymd(), out = [];
    const tr = docs.filter((d) => d.kind === 'training').map((d) => ({ d, doc: rt.docs.get(d.docId) })).find((x) => x.doc && arr(x.doc.body && x.doc.body.settimane).length);
    if (tr) {
        const weeks = arr(tr.doc.body.settimane), w = currentWeek(log, tr.d.docId, weeks), days = arr(weeks[w].giorni), done = days.filter((day, i) => dayStatus(log, tr.d.docId, w, i, day).state === 'done').length;
        if (days.length) out.push({ k: 't', label: 'Allenamenti', pct: done / days.length, val: `${done}/${days.length}`, unit: 'giorni', ic: 'dumbbell' });
    }
    const dt = docs.filter((d) => d.kind === 'diet').map((d) => ({ d, doc: rt.docs.get(d.docId) })).find((x) => x.doc && x.doc.body && arr(x.doc.body.giorni).length);
    if (dt) {
        const gg = arr(dt.doc.body.giorni), di = dietDayToday(log, dt.d.docId, gg, today), day = gg[di], pasti = arr(day && day.pasti), n = pastiDelGiorno(log, dt.d.docId, gg, di, today).filter(Boolean).length, goal = dt.doc.body.obiettivo && dt.doc.body.obiettivo.kcal;
        if (pasti.length) out.push({ k: 'p', label: 'Pasti', pct: n / pasti.length, val: `${n}/${pasti.length}`, unit: 'pasti', ic: 'fork' });
        if (goal > 0) { const e = eatenKcal(log, today, dt.d.docId, di, pasti); out.push({ k: 'k', label: 'Kcal', pct: e / goal, val: Math.round(e).toLocaleString('it-IT') + '/' + Math.round(goal).toLocaleString('it-IT'), unit: 'kcal', ic: 'bolt' }); }
    }
    if (big) {
        return (
            <div>
                <div className="hm2-ring" role="img" aria-label="Il tuo giorno">
                    <Concentric big rows={[{ k: 'a', pct: .34 }, { k: 'b', pct: .74 }, { k: 'c', pct: .7 }]} />
                    <div className="hm2-day"><b>{new Date().getDate()}</b><span>{new Date().toLocaleDateString('it-IT', { weekday: 'long' }).replace(/^./, (c) => c.toUpperCase())}</span></div>
                </div>
            </div>
        );
    }
    return out.length ? (
        <div className="pg-rgs" role="group" aria-label="Oggi">
            <Concentric rows={out} />
            <ul>{out.map((r, i) => <li key={r.k}><u style={{ opacity: SHADE[i] }} /><span>{r.label}</span></li>)}</ul>
            <Day />
        </div>
    ) : null;
};

// ---- Analisi (Schede.jsx): una frase e un grafico per volta. I conti sono in muscles.js, gli stili in analisi.css ----
const lungo = (d) => new Date(d + 'T00:00:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
const maiuscola = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const corto = (d) => d.split('-').reverse().slice(0, 2).map(Number).join('/');
const daA = (da, a) => {
    const [x, y] = [da, a].map((d) => new Date(d + 'T00:00:00')), mese = (d) => ' ' + d.toLocaleDateString('it-IT', { month: 'long' });
    const con = (prep, d) => ([8, 11].includes(d.getDate()) ? `${prep}l’` : `${prep} `) + d.getDate();   // «dall’8 al 14»
    return con('dal', x) + (mese(x) === mese(y) ? '' : mese(x)) + ' ' + con('al', y) + mese(y);
};

export const Frase = ({ t, sotto, due }) => <div className={'ana-frase' + (due ? ' is-due' : '')} aria-live="polite"><h2>{t}</h2>{sotto ? <p>{sotto}</p> : null}</div>;

// Il calendario delle ultime 4 settimane: i giorni in palestra sono accesi, toccandone uno si legge che cosa si è fatto
export const Giorni = ({ log }) => {
    const { celle, quanti, tutte } = giorniInPalestra(log), [tocco, setTocco] = useState(null);
    const ultimo = celle.filter((c) => c.si).pop(), c = celle.find((x) => x.d === tocco) || ultimo || celle.find((x) => x.oggi), fatto = delGiorno(log, c.d);
    return <>
        <Frase t={quanti ? `${quanti} ${quanti === 1 ? 'giorno' : 'giorni'} in palestra` : 'Si riparte da qui'} sotto={!quanti ? 'un giorno alla volta' : tutte ? 'in 4 settimane di fila' : 'nelle ultime 4 settimane'} />
        <div className="ana-cal">
            {['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((x, i) => <span key={i} aria-hidden="true">{x}</span>)}
            {celle.map((x) => <button key={x.d} type="button" disabled={x.dopo} aria-pressed={x.d === c.d} aria-label={`${lungo(x.d)}${x.si ? ', in palestra' : ''}`} className={(x.si ? 'si ' : '') + (x.oggi ? 'oggi' : '')} onClick={() => setTocco(x.d)}><i>{x.n}</i></button>)}
        </div>
        <div className="ana-giorno" aria-live="polite" key={c.d}>
            <b>{c.oggi ? 'Oggi' : maiuscola(lungo(c.d))}</b>
            <p>{fatto.serie ? `${fatto.serie} serie` + (fatto.esercizi.length ? ': ' + fatto.esercizi.join(', ') : '') : c.oggi ? 'Se ti alleni, si accende' : 'Giorno di riposo'}</p>
        </div>
    </>;
};

// Serie per settimana: una barra per settimana, si tocca per leggerla. La frase parla sempre della barra nera
export const Serie = ({ hist }) => {
    const l = weekly(hist, 6), fine = l.length - 1, max = Math.max(1, ...l.map((x) => x.sets)), [tocco, setTocco] = useState(null);
    const piena = l.map((x) => x.sets > 0).lastIndexOf(true), i = tocco ?? (piena < 0 ? fine : piena), w = l[i];
    const t = w.sets ? `${w.sets} serie` : i < fine ? 'Settimana di riposo' : piena < 0 ? 'Si riparte da qui' : 'Settimana nuova';
    return <>
        <Frase t={t} sotto={i < fine ? daA(w.from, w.to) : !w.sets ? 'La prossima serie la fa partire' : 'questa settimana, fino a oggi'} />
        <div className="ana-barre">{l.map((x, k) => (
            <button key={x.from} type="button" aria-pressed={k === i} aria-label={`Settimana ${daA(x.from, x.to)}, ${x.sets} serie`} onClick={() => setTocco(k)}>
                <span><u style={{ height: x.sets ? Math.max(5, x.sets / max * 100) + '%' : 0 }}>{x.sets ? <b>{x.sets}</b> : null}</u></span><small>{k === fine ? 'Questa' : x.label}</small>
            </button>
        ))}</div>
    </>;
};

// Fatica segnata serie per serie, a parole: il conto delle serie, non la percentuale
export const Fatica = ({ hist }) => {
    const c = fatica(hist, 30);
    if (!c) return <Frase t="Ancora poche serie" sotto="Quando segni la fatica, qui vedi com’è andata" />;
    const tot = c[0] + c[1] + c[2], top = c.findIndex((n) => n * 2 > tot), max = Math.max(...c);
    return <>
        <Frase t={top < 0 ? 'Un po’ di tutto' : ['Quasi sempre leggere', 'Quasi sempre medie', 'Quasi sempre dure'][top].replace('Quasi sempre', c[top] / tot >= .8 ? 'Quasi sempre' : 'Più spesso')} sotto="le tue serie negli ultimi 30 giorni" />
        <div className="ana-fatica">{[['Leggere', 'fatica fino a 7'], ['Medie', 'fatica 8'], ['Dure', 'fatica 9 e 10']].map(([n, s], i) => (
            <div key={n}><p><b>{n}</b><small>{s}</small></p><em>{c[i]}</em><i><u style={{ width: c[i] / max * 100 + '%' }} /></i></div>
        ))}</div>
    </>;
};

// Forza e peso del corpo: una linea, con i numeri scritti sui punti che contano (primo, massimo, ultimo).
// `minimo`: quanti kg almeno da cima a fondo, così un passo piccolo non sembra un salto; `scelto`: il punto acceso
export const Linea = ({ x, minimo, scelto }) => {
    const p = x.pts, W = 340, H = 190, su = 40, giu = 34, lato = 34, kgs = p.map((q) => q.kg), hi = Math.max(...kgs), lo = Math.min(...kgs), rg = Math.max(hi - lo, minimo || hi * .12);
    const g = p.map((q) => +new Date(q.date + 'T12:00')), sp = g[g.length - 1] - g[0];
    const xy = p.map((q, i) => [sp ? lato + (g[i] - g[0]) / sp * (W - 2 * lato) : W / 2, su + (H - su - giu) * (.5 - (q.kg - (hi + lo) / 2) / rg)]);
    const fine = p.length - 1, qui = scelto ?? fine, alto = kgs.indexOf(hi), scritti = [...new Set([0, alto, fine])].filter((i) => i === 0 || i === fine || (xy[i][0] - xy[0][0] > 62 && xy[fine][0] - xy[i][0] > 62));
    return (
        <svg className="ana-linea" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${x.name}: ${p.map((q) => `${fmtKg(q.kg)} kg il ${corto(q.date)}`).join(', ')}`}>
            {fine > 0 && <path d={'M' + xy.join('L')} pathLength="100" />}
            {xy.map((q, i) => (p.length > 24 && i !== qui ? null : <circle key={i} cx={q[0]} cy={q[1]} r={i === qui ? 7 : 4} className={i === qui ? 'on' : ''} />))}
            {scritti.map((i) => <g key={i} className={i === fine ? 'on' : ''}><text x={xy[i][0]} y={xy[i][1] - 16}>{fmtKg(p[i].kg)} kg</text>{i === 0 || i === fine ? <text className="d" x={xy[i][0]} y={H - 6}>{corto(p[i].date)}</text> : null}</g>)}
        </svg>
    );
};
export const Forza = ({ righe }) => {
    const [scelto, setScelto] = useState(null), [apri, setApri] = useState(false), x = righe.find((r) => r.name === scelto) || righe[0], su = righe.filter((r) => r.sale).length;
    return <>
        <Frase t={su ? `${su} ${su === 1 ? 'esercizio' : 'esercizi'} in salita` : 'I tuoi pesi'} sotto={su ? 'sollevi più kg di prima' : 'esercizio per esercizio'} />
        <button type="button" className="ana-es" aria-haspopup="dialog" aria-label={`${x.name}. Cambia esercizio`} disabled={righe.length < 2} onClick={() => setApri(true)}><span>{x.name}</span>{righe.length > 1 ? <Icon name="chev" size={18} /> : null}</button>
        <div className="ana-grafico" key={x.name}><Linea x={x} /></div>
        {x.pts.length < 2 ? <p className="ana-nota">Dalla prossima volta parte la linea</p> : null}
        {apri && createPortal(
            <Sheet title="Quale esercizio?" onClose={() => setApri(false)}>
                <div className="ana-scegli">{righe.map((r) => <button key={r.name} type="button" aria-pressed={r === x} onClick={() => { setScelto(r.name); setApri(false); }}><span>{r.name}</span><b>{fmtKg(r.ultimo.kg)} kg</b></button>)}</div>
            </Sheet>, document.body)}
    </>;
};
// Il peso più alto mai segnato, una riga per esercizio: i cinque più recenti
export const Massimi = ({ righe }) => <>
    <Frase t="I tuoi massimi" sotto={righe.length > 5 ? 'i 5 più recenti' : null} />
    <ul className="ana-massimi">{[...righe].sort((a, b) => b.max.date.localeCompare(a.max.date)).slice(0, 5).map((r) => <li key={r.name}><span><b>{r.name}</b><small>{corto(r.max.date)}</small></span><b>{fmtKg(r.max.kg)} kg</b></li>)}</ul>
</>;

// Pasti registrati di ogni giorno della settimana: capsule che si riempiono
export const MealsWeek = ({ log, docId, total, now = Date.now() }) => {
    if (!total) return null;
    const days = Array.from({ length: 7 }, (_, i) => { const d = dkey(giornoPiu(lunedi(now), i)); let n = 0; for (const k of Object.keys(log.meals || {})) if (k.startsWith(docId + '|') && k.endsWith('|' + d)) n++; return { d, n: Math.min(total, n), today: d === dkey(now), lab: ['L', 'M', 'M', 'G', 'V', 'S', 'D'][i] }; });
    if (!days.some((x) => x.n)) return null;
    const done = days.reduce((t, x) => t + x.n, 0);
    return (
        <div className="pg-card">
            <div className="pg-big"><Icon name="fork" size={18} /><b>{done}</b><small>/ {total * 7}</small></div>
            <div className="pg-caps">{days.map((x) => <div key={x.d} className={x.today ? 'is-today' : ''}><i><u style={{ height: (x.n / total) * 100 + '%' }} /></i><span>{x.lab}</span></div>)}</div>
        </div>
    );
};
