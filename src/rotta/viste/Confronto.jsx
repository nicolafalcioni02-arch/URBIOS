// Ciò che sta accanto al grafico: la cartella, il piano e la scheda delle due date scelte, ciò che è successo in mezzo. Le differenze voce per voce si aprono qui.
import React, { useMemo, useState } from 'react';
import { differenza, GRUPPI } from '../logic/livelli';
import { cronaca, mancanti, osservazioni, uDelta } from '../logic/fatti';
import { confrontaDiete, confrontaSchede } from '../logic/confronto';
import { grammiDi, inVigore, nomePiano, pianiDieta } from '../logic/dieta';
import { nomeScheda, schedeDi } from '../logic/scheda';
import { kcalEsterno, memoria } from '../logic/memoria';
import { ORIGINI } from '../logic/quadro';
import { GIORNO, giornoBreve, it, ms, num, plurale, segno, SETTIMANA } from '../logic/base';

const breve = (n) => String(n).split(',')[0];
export const Tabella = ({ livs, a, b, date, ultima }) => {
    const righe = livs.map((l) => ({ l, x: differenza(l, a, b) })).filter(({ x }) => x.b), g = GRUPPI.map(([k, n]) => [n, righe.filter(({ l }) => l.gruppo === k)]).filter(([, r]) => r.length);
    return (
        <section className="rt-col misure" aria-label="Tutte le misure">
            <table><thead><tr><th>Misure</th><th>{date[0]}</th><th>{date[1]}</th><th>differenza</th></tr></thead>
                {g.map(([nome, r]) => <tbody key={nome}>{r.map(({ l, x }) => { const stesso = x.a && x.b.t === x.a.t && !l.gradini; return <tr key={l.id}><th scope="row">{l.nome}{l.unita === '%' ? ', %' : ''}</th><td>{x.a ? it(x.a.v, l.dec) : '–'}</td><td title={`${ORIGINI[x.b.origine] || ''}${x.b.metodo ? `, ${x.b.metodo}` : ''}, ${giornoBreve(x.b.t)}`}>{l.gruppo === 'corpo' && x.b.t < ultima - GIORNO ? <><small>{giornoBreve(x.b.t, false)} </small>{it(x.b.v, l.dec)}</> : <b>{it(x.b.v, l.dec)}</b>}{x.b.origine === 'paziente' || x.b.origine === 'esterno' ? <small> {x.b.origine === 'paziente' ? 'rip.' : 'est.'}</small> : null}</td><td>{x.delta !== null && !stesso && Math.abs(x.delta) >= 0.5 / 10 ** l.dec ? `${segno(x.delta, l.dec)}${uDelta(l)}` : x.a && x.delta !== null ? '=' : ''}</td></tr>; })}</tbody>)}
            </table>
        </section>
    );
};

const Testa = ({ nome, sotto, apri }) => <button className="rt-capovoce" onClick={apri}><b>{nome}</b><small>{sotto}</small></button>;
const Macro = ({ k, m, prima }) => { if (!k || !m) return null; const g = grammiDi(k, m), q = prima?.kcal && prima.macro ? grammiDi(prima.kcal, prima.macro) : null; return <p className="rt-g">{[['p', 'proteine'], ['c', 'carboidrati'], ['f', 'grassi']].map(([x, n]) => `${n} ${it(g[x])} g${q && Math.round(g[x] - q[x]) ? ` (${segno(g[x] - q[x], 0)})` : ''}`).join(', ')}</p>; };

// ciò che è scritto in cartella, com'è scritto: nessuna interpretazione
const testoDi = (x) => (Array.isArray(x) ? x.map((y) => y?.nome || y).join(', ') : String(x || '')).trim();
export const CARTELLA = [['allergie', 'Allergie e intolleranze'], ['patologie', 'Patologie'], ['farmaci', 'Farmaci e integratori'], ['obiettivo', 'Cosa chiede'], ['note', 'Note']];
export const Cartella = ({ p, quali, apri }) => {
    const [tutto, setTutto] = useState(false), l = CARTELLA.filter(([k]) => (!quali || quali.includes(k)) && testoDi(p[k])), mostra = quali || tutto ? l : l.slice(0, 2);
    if (!l.length && (quali || !p.cellulare)) return quali ? null : <section className="rt-col"><h2>In cartella</h2><button className="rt-p" onClick={apri}>Scrivi allergie, patologie, note</button></section>;
    return (
        <section className="rt-col cartella"><h2>In cartella<button className="rt-p" onClick={apri}>Modifica</button></h2>
            <dl>{!quali && p.cellulare && <div><dt>Telefono</dt><dd><a href={`tel:${String(p.cellulare).replace(/[^\d+]/g, '')}`}>{p.cellulare}</a></dd></div>}{mostra.map(([k, n]) => <div key={k}><dt>{n}</dt><dd>{testoDi(p[k])}</dd></div>)}</dl>
            {l.length > mostra.length && <button className="rt-p" onClick={() => setTutto(true)}>Leggi anche {l.slice(2).map(([, n]) => n.toLowerCase()).join(', ')}</button>}
        </section>
    );
};
const Aperto = ({ nome, children }) => { const [su, setSu] = useState(false); return <><button className="rt-p" aria-expanded={su} onClick={() => setSu(!su)}>{su ? 'Chiudi il confronto' : nome}</button>{su && children}</>; };

const Dieta = ({ p, a, b, apri, date }) => {
    const l = pianiDieta(p), x = inVigore(l, a), y = inVigore(l, b), est = memoria(p).esterni.filter((e) => e.ambito === 'dieta' && ms(e.da) <= b && (!e.a || ms(e.a) >= b)).pop(), diff = useMemo(() => (x && y && x !== y ? confrontaDiete(x, y) : null), [x, y]);
    if (!x && !y && !est) return null;
    const v = y || x;
    return (
        <section className="rt-col">
            <h2>Piano alimentare</h2>
            {diff && <Testa nome={nomePiano(x)} sotto={`dal ${giornoBreve(x.t)}${x.kcal && x.nome ? `, ${it(x.kcal)} kcal` : ''}`} apri={() => apri('piano', x.id)} />}
            {v && <Testa nome={nomePiano(v)} sotto={`${y ? 'dal' : 'del'} ${giornoBreve(v.t)}${v.kcal && v.nome ? `, ${it(v.kcal)} kcal` : ''}${diff && x.kcal && y.kcal ? `, ${segno(y.kcal - x.kcal, 0)}` : ''}`} apri={() => apri('piano', v.id)} />}
            {v && <Macro k={v.kcal} m={v.macro} prima={diff ? x : null} />}
            {est && <Testa nome={kcalEsterno(est).kcal ? `${it(kcalEsterno(est).kcal)} kcal` : est.regime || 'Alimentazione'} sotto={`dato esterno, dal ${giornoBreve(est.da)}`} apri={() => apri('esterno', est.id)} />}
            {diff && diff.cibi.length > 0 && <Aperto nome={`Cosa cambia nel menù (${diff.cibi.length})`}><ul className="rt-voci"><li className="capo"><span /><span>{date[0]}</span><span>{date[1]}</span></li>{diff.cibi.map((c) => <li key={c.pasto + c.nome}><span>{breve(c.nome)}<small>{c.pasto.toLowerCase()}</small></span><span>{c.a === null ? '–' : `${it(c.a)} g`}</span><span>{c.b === null ? 'tolto' : `${it(c.b)} g`}</span></li>)}</ul></Aperto>}
        </section>
    );
};
const schedaAl = (l, t) => [...l].reverse().find((s) => !s.bozza && !s.vuota && s.t <= t) || null;
const settimanaAl = (s, t) => Math.max(0, Math.min(s.weeks.length - 1, Math.floor((t - s.t) / SETTIMANA)));
const Sala = ({ p, a, b, apri, date }) => {
    const l = schedeDi(p), x = schedaAl(l, a), y = schedaAl(l, b), est = memoria(p).esterni.filter((e) => e.ambito === 'allenamento' && ms(e.da) <= b && (!e.a || ms(e.a) >= b)).pop();
    const v = y || x, ia = x && settimanaAl(x, a), ib = v && settimanaAl(v, b), c = useMemo(() => (v ? confrontaSchede(p, x || v, v, x ? ia : ib, ib) : null), [p, x, v, ia, ib]);
    if (!v && !est) return null;
    const due = x && (x !== v || ia !== ib), kg = (e) => (e?.testo.load ? `${e.testo.load.replace(/\./g, ',')} kg` : e ? 'senza kg' : ''), serie = (e) => (e.a && e.b && due && e.a.testo.serie !== e.b.testo.serie ? `${e.a.testo.serie}, poi ${e.b.testo.serie}` : (e.b || e.a).testo.serie);
    const quando = (s, t) => { const fine = s.t + s.weeks.length * SETTIMANA; return `dal ${giornoBreve(s.t)}, ${t >= fine ? `${plurale(s.weeks.length, 'settimana', 'settimane')}, fino al ${giornoBreve(fine, false)}` : `settimana ${settimanaAl(s, t) + 1} di ${s.weeks.length}`}`; };
    return (
        <section className="rt-col">
            <h2>Allenamento</h2>
            {x && x !== v && <Testa nome={nomeScheda(x)} sotto={quando(x, a)} apri={() => apri('scheda', x.id)} />}
            {v && <Testa nome={nomeScheda(v)} sotto={quando(v, b)} apri={() => apri('scheda', v.id)} />}
            {est && <Testa nome={`${est.tipo || 'Allenamento'}${num(est.sedute) > 0 ? `, ${it(num(est.sedute), 1)} a settimana` : ''}`} sotto={`dato esterno, dal ${giornoBreve(est.da)}`} apri={() => apri('esterno', est.id)} />}
            {c && due && c.esercizi.length > 0 && <Aperto nome={`Carichi a confronto (${c.esercizi.length})`}><ul className="rt-voci es"><li className="capo"><span /><span>{date[0]}</span><span>{date[1]}</span></li>{c.esercizi.map((e) => <li key={e.nome}><span>{e.nome}<small>{serie(e)}</small></span><span>{e.a ? kg(e.a) : '–'}</span><span>{e.b ? kg(e.b) : 'tolto'}</span></li>)}</ul></Aperto>}
        </section>
    );
};

const Successo = ({ p, a, b, apri, togliNota, livs }) => {
    const [tutto, setTutto] = useState(false), l = useMemo(() => cronaca(p), [p]), dentro = l.filter((x) => x.t >= a && x.t <= b + GIORNO), mostra = tutto ? l : dentro.slice(0, 5), oss = osservazioni(p, livs), meno = mancanti(p);
    return (
        <section className="rt-col">
            <h2>{tutto ? 'Tutta la storia' : 'In questo periodo'}</h2>
            <ol className="rt-storia">{mostra.map((x) => <li key={x.id}><button onClick={() => apri(x.tipo, x.rif, x.t)} disabled={x.tipo === 'appunto'}><time>{giornoBreve(x.t, tutto)}</time><span>{x.tipo === 'appunto' ? x.nota : [x.titolo, x.testo].filter(Boolean).join(', ')}{x.nota && x.tipo !== 'appunto' && <q>{x.nota.slice(0, 140)}</q>}{x.chi && <small>{x.chi}</small>}{x.tipo === 'esterno' && <small>{x.origine}</small>}</span></button>{x.tipo === 'appunto' && tutto && <button className="rt-p" onClick={() => togliNota(x.rif)}>Togli</button>}</li>)}</ol>
            {!mostra.length && <p className="rt-g">Niente tra queste due date.</p>}
            {l.length > mostra.length || tutto ? <button className="rt-p" onClick={() => setTutto(!tutto)}>{tutto ? 'Solo questo periodo' : `Tutta la storia (${l.length})`}</button> : null}
            {(oss.length > 0 || meno.length > 0) && <div className="rt-fatti">{oss.map((x) => <p key={x}>{x}</p>)}{meno.map((x) => <p key={x.cosa}><button className="rt-p" onClick={() => apri(x.apri === 'paziente' ? 'paziente' : 'misure')}>Manca: {x.cosa}</button> <small>serve per {x.per}</small></p>)}</div>}
        </section>
    );
};

export const Accanto = ({ p, livs, date, a, b, apri, togliNota }) => (
    <>
        <Cartella p={p} apri={() => apri('paziente')} />
        <Dieta p={p} a={a} b={b} apri={apri} date={date} />
        <Sala p={p} a={a} b={b} apri={apri} date={date} />
        <Successo p={p} a={a} b={b} apri={apri} togliNota={togliNota} livs={livs} />
    </>
);
