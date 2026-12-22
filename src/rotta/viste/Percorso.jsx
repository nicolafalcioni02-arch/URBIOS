// Prima, oggi, dopo. A sinistra le misure alle due date, e quella toccata è la linea al centro; nel verde l'obiettivo con il suo conto e ciò che si può fare adesso.
import React, { useMemo, useState } from 'react';
import { corsie, differenza, GRUPPI, iniziali } from '../logic/livelli';
import { cronaca, mancanti, uDelta } from '../logic/fatti';
import { confrontaDiete, confrontaSchede } from '../logic/confronto';
import { inVigore, nomePiano, pianiDieta } from '../logic/dieta';
import { nomeScheda, schedeDi } from '../logic/scheda';
import { kcalEsterno, memoria } from '../logic/memoria';
import { cosaNasce, daKcal, MASSIMO } from '../logic/scenario';
import { FONTE_KG } from '../logic/calcoli';
import { corpi } from '../logic/visita';
import { ORIGINI } from '../logic/quadro';
import { GIORNO, giornoBreve, isoDi, it, ms, num, segno, SETTIMANA } from '../logic/base';
import { Grafico } from '../ui/Grafico';
import { DataDopo, Menu, Num, Sel } from '../ui/parti';
import { Avanti, Piu } from '../ui/icone';

const breve = (n) => String(n).split(',')[0];
const cambia = (x, l) => x.delta !== null && !(x.a && x.b.t === x.a.t && !l.gradini?.length) && Math.abs(x.delta) >= 0.5 / 10 ** l.dec;

// ---- le date che si possono scegliere: visite, inizio di piani e schede, dati esterni ----
export const tappe = (p, livs, oggi) => {
    const t = [...corpi(p).map((x) => x.t), ...pianiDieta(p).filter((x) => !x.bozza).map((x) => x.t), ...schedeDi(p).filter((x) => !x.vuota && !x.bozza).map((x) => x.t), ...memoria(p).esterni.map((e) => ms(e.da))].filter((x) => x && x < oggi - GIORNO / 2);
    return [...new Set(t.length ? t : livs.flatMap((l) => l.punti.map((x) => x.t)).filter((x) => x < oggi - GIORNO / 2))].sort((a, b) => a - b);
};

// ---- ciò che è scritto in cartella, com'è scritto: nessuna interpretazione ----
const testoDi = (x) => (Array.isArray(x) ? x.map((y) => y?.nome || y).join(', ') : String(x || '')).trim();
export const CARTELLA = [['allergie', 'Allergie e intolleranze'], ['patologie', 'Patologie'], ['farmaci', 'Farmaci e integratori'], ['obiettivo', 'Cosa chiede'], ['note', 'Note']];
export const Cartella = ({ p, quali, apri, titolo = 'In cartella' }) => {
    const l = CARTELLA.filter(([k]) => (!quali || quali.includes(k)) && testoDi(p[k]));
    if (!l.length && quali) return null;
    return (
        <section className="rt-cartella"><h2>{titolo}<button className="rt-p" onClick={apri}>{l.length ? 'Modifica' : 'Scrivi'}</button></h2>
            {l.length || p.cellulare ? <dl>{l.map(([k, n]) => <div key={k}><dt>{n}</dt><dd>{testoDi(p[k])}</dd></div>)}{!quali && p.cellulare && <div><dt>Telefono</dt><dd><a href={`tel:${String(p.cellulare).replace(/[^\d+]/g, '')}`}>{p.cellulare}</a></dd></div>}</dl> : <p className="rt-g">Allergie, patologie, farmaci e note si leggono qui e accanto al menù.</p>}
        </section>
    );
};

// Le misure: ogni riga dice prima, dopo e differenza, e toccandola diventa la linea accanto. La stessa riga serve da scelta e da risposta.
const Riga = ({ l, x, su, ultima, scegli }) => {
    const vecchia = l.gruppo === 'corpo' && x.b && x.b.t < ultima - GIORNO;
    return <li><button aria-pressed={su} onClick={() => scegli(l.id)} title={x.b ? [ORIGINI[x.b.origine], x.b.metodo, giornoBreve(x.b.t)].filter(Boolean).join(', ') : ''}><span>{l.nome}<small>{[l.unita, vecchia && giornoBreve(x.b.t, false)].filter(Boolean).join(', ')}</small></span><em>{x.a ? it(x.a.v, l.dec) : '–'}</em><b>{x.b ? it(x.b.v, l.dec) : '–'}</b><i>{cambia(x, l) ? segno(x.delta, l.dec) : ''}</i></button></li>;
};
export const Misure = ({ livs, scelta, scegli, a, b, prime, testa, stretta }) => {
    const [tutte, setTutte] = useState(false), ultima = Math.max(0, ...livs.filter((q) => q.gruppo === 'corpo').flatMap((q) => q.punti.filter((z) => z.origine !== 'paziente' && z.t <= b).map((z) => z.t)));
    const conta = livs.map((l) => ({ l, x: differenza(l, a, b) })).filter(({ x }) => x.b), davanti = conta.filter(({ l }) => prime.includes(l.id) || l.id === scelta).sort((p, q) => (prime.indexOf(p.l.id) + 99) % 99 - (prime.indexOf(q.l.id) + 99) % 99), riga = ({ l, x }) => <Riga key={l.id} l={l} x={x} su={l.id === scelta} ultima={ultima} scegli={scegli} />;
    return (
        <section className="rt-misure" aria-label="Le misure">
            {testa}
            {tutte ? GRUPPI.map(([k, n]) => [n, conta.filter(({ l }) => l.gruppo === k)]).filter(([, r]) => r.length).map(([n, r]) => <React.Fragment key={n}><h3>{n}</h3><ul>{r.map(riga)}</ul></React.Fragment>) : <ul>{davanti.slice(0, stretta ? 5 : 99).map(riga)}</ul>}
            {conta.length > davanti.length && <button className="rt-p" aria-expanded={tutte} onClick={() => setTutte(!tutte)}>{tutte ? 'Solo le principali' : `Tutte le misure (${conta.length})`}</button>}
        </section>
    );
};

// ---- piano e scheda alle due date ----
const schedaAl = (l, t) => [...l].reverse().find((s) => !s.bozza && !s.vuota && s.t <= t) || null;
const settimanaAl = (s, t) => Math.max(0, Math.min(s.weeks.length - 1, Math.floor((t - s.t) / SETTIMANA)));
const inUso = (p, a, b) => {
    const D = pianiDieta(p), S = schedeDi(p), est = (amb, t) => memoria(p).esterni.filter((e) => e.ambito === amb && ms(e.da) <= t && (!e.a || ms(e.a) >= t)).pop(), out = [];
    const piano = (t) => { const x = inVigore(D, t), e = est('dieta', t); return x && !(e && ms(e.da) > x.t) ? { id: x.id, kcal: x.kcal, testo: x.kcal ? `${it(x.kcal)} kcal` : nomePiano(x), nome: x.nome, x } : e ? { est: e.id, kcal: kcalEsterno(e).kcal, testo: kcalEsterno(e).kcal ? `${it(kcalEsterno(e).kcal)} kcal` : e.regime || 'alimentazione', nome: 'dato esterno' } : null; };
    const sala = (t) => { const x = schedaAl(S, t), e = est('allenamento', t); return x && !(e && ms(e.da) > x.t) ? { id: x.id, testo: nomeScheda(x), nome: t >= x.t + x.weeks.length * SETTIMANA ? `finita il ${giornoBreve(x.t + x.weeks.length * SETTIMANA, false)}` : `settimana ${settimanaAl(x, t) + 1} di ${x.weeks.length}`, x, w: settimanaAl(x, t) } : e ? { est: e.id, testo: `${e.tipo || 'Allenamento'}${num(e.sedute) > 0 ? `, ${it(num(e.sedute), 1)} a settimana` : ''}`, nome: 'dato esterno' } : null; };
    [['Piano alimentare', 'piano', piano], ['Allenamento', 'scheda', sala]].forEach(([nome, foglio, f]) => { const x = f(a), y = f(b); if (x || y) out.push({ nome, foglio, a: x, b: y, uguali: !!x && !!y && x.id === y.id && x.est === y.est }); });
    return out;
};
const Diverso = ({ p, r }) => {
    const c = useMemo(() => (r.foglio === 'piano' ? confrontaDiete(r.a.x, r.b.x).cibi.map((x) => [`${breve(x.nome)}`, x.pasto.toLowerCase(), x.a === null ? '–' : `${it(x.a)} g`, x.b === null ? 'tolto' : `${it(x.b)} g`]) : confrontaSchede(p, r.a.x, r.b.x, r.a.w, r.b.w).esercizi.map((e) => { const k = (y) => (y?.testo.load ? `${e && y.testo.load.replace(/\./g, ',')} kg` : 'senza kg'); return [e.nome, (e.b || e.a).testo.serie, e.a ? k(e.a) : '–', e.b ? k(e.b) : 'tolto']; })), [p, r]);
    return c.map((x) => <tr key={x.join()} className="dettaglio"><th scope="row">{x[0]}<small> {x[1]}</small></th><td>{x[2]}</td><td>{x[3]}</td></tr>);
};

const Storia = ({ p, a, b, apri, togliNota }) => {
    const [tutto, setTutto] = useState(false), l = useMemo(() => cronaca(p), [p]), dentro = l.filter((x) => x.t >= a - GIORNO && x.t <= b + GIORNO), mostra = tutto ? l : dentro.slice(0, 4), meno = mancanti(p);
    if (!l.length) return null;
    return (
        <section className="rt-storia"><h2>Cosa è successo{l.length > mostra.length || tutto ? <button className="rt-p" onClick={() => setTutto(!tutto)}>{tutto ? 'Mostra meno' : `Tutto (${l.length})`}</button> : null}</h2>
            <ol>{mostra.map((x) => <li key={x.id}><time>{giornoBreve(x.t, tutto)}</time><div>{x.tipo === 'appunto' ? <p>{x.nota}</p> : <button onClick={() => apri(x.tipo, x.rif, x.t)}>{[x.titolo, x.testo].filter(Boolean).join(', ')}</button>}{x.nota && x.tipo !== 'appunto' && <q>{x.nota.slice(0, 120)}</q>}{x.origine && <small>{x.origine}</small>}{x.tipo === 'appunto' && tutto && <button className="rt-p" onClick={() => togliNota(x.rif)}>Togli</button>}</div></li>)}</ol>
            {!mostra.length && <p className="rt-g">Niente tra queste due date.</p>}
            {meno.map((x) => <p key={x.cosa} className="rt-g"><button className="rt-p" onClick={() => apri(x.apri === 'paziente' ? 'paziente' : 'misure')}>Manca: {x.cosa}</button> Serve per {x.per}.</p>)}
        </section>
    );
};

// ---- l'obiettivo: una frase con due campi, e sotto il risultato ----
export const Conto = ({ p, traccia, scelto, oggi, scegli, scrivi, togli, conferma, nuovo }) => {
    const [grammi, setGrammi] = useState(true), [no, setNo] = useState(null), x = traccia.find((y) => y.sc.id === scelto) || traccia[0];
    if (!x) return null;
    const { sc, r } = x, u = r.l.unita ? ` ${r.l.unita}` : '', menu = r.kcal > 0 && r.base.piano?.giorni.some((g) => g.meals.some((m) => m.items.length)), zero = r.kcal !== undefined && r.kcal <= 0; // sotto zero non è un numero di kcal: non si mostra
    return (
        <section className="rt-conto" aria-label="Obiettivo">
            <h2>Obiettivo{traccia.length > 1 && <span className="rt-strade" role="group" aria-label="Strade a confronto">{traccia.map((y) => <button key={y.sc.id} aria-pressed={y.sc.id === sc.id} onClick={() => scegli(y.sc.id)}>{y.sc.nome}</button>)}</span>}</h2>
            <p className="frase">{r.l.nome}, da {it(r.da.v, r.l.dec)} a <Num alFondo key={`v${sc.id}`} nome="Valore dell’obiettivo" u={r.l.unita} value={Number(r.valore.toFixed(Math.max(1, r.l.dec)))} onChange={(v) => v > 0 && scrivi({ ...sc, valore: v })} /> entro il <DataDopo key={`d${sc.id}`} nome="Data dell’obiettivo" value={sc.entro} dopo={isoDi(oggi)} onChange={(entro) => scrivi({ ...sc, entro })} /></p>
            {zero ? <p role="alert"><b>Il conto va sotto zero kcal.</b> La differenza è troppa per il tempo che manca: sposta la data più avanti o cambia il valore.</p>
                : r.kcal !== undefined ? <><p className="grande">{sc.ind === 'peso' ? <Num alFondo largo key={`k${sc.id}`} nome="Energia del piano" value={r.kcal} onChange={(v) => { if (!(v > 0)) return; const n = daKcal(p, sc, v, oggi); setNo(n === sc ? sc.id : null); if (n !== sc) scrivi(n); }} /> : <b>{it(r.kcal)}</b>}<span>kcal al giorno</span></p>{no === sc.id && <p role="alert">Con quelle kcal, a questa data il peso andrebbe sotto zero: resta il valore di prima.</p>}<p>{segno(r.kcal - r.base.kcal, 0)} rispetto al piano in uso</p></>
                : r.energia !== undefined ? <><p className="grande">{segno(r.energia, 0)}<span>kcal al giorno</span></p><p>rispetto a ora. Senza un piano con le kcal si vede solo la differenza.</p></>
                    : <><p className="grande">{segno(r.aSettimana, 1)}<span>{r.l.unita} a settimana</span></p>{r.carichi && <p>{r.carichi.map((z) => it(z, 1)).join(', ')} kg</p>}</>}
            {r.grammi && <p>proteine {it(r.grammi.p)} g, carboidrati {it(r.grammi.c)} g, grassi {it(r.grammi.f)} g</p>}
            <div className="az"><button className="rt-b" onClick={() => conferma(sc, { grammi })}>{r.kcal > 0 ? 'Crea il piano' : r.scheda ? 'Crea la scheda' : 'Salva l’obiettivo'}</button><button className="rt-p" onClick={() => togli(sc.id)}>Togli</button></div>
            <p className="piccolo">{r.kcal > 0 || r.scheda ? 'Nasce una bozza. Ciò che è in uso non cambia. ' : ''}Risultato aritmetico. Non è una previsione.</p>
            <details><summary>Come si calcola</summary>
                <dl>
                    <div><dt>Differenza</dt><dd>{segno(r.delta, r.l.dec)}{uDelta(r.l)} in {it(r.settimane, 0)} settimane</dd></div>
                    <div><dt>A settimana</dt><dd>{segno(r.aSettimana, 2)}{uDelta(r.l)}</dd></div>
                    {r.energia !== undefined && !zero && <div><dt>Al giorno</dt><dd>{segno(r.energia, 0)} kcal</dd></div>}
                    {r.grammi && <div><dt>Ripartizione</dt><dd><Sel nome="Come si ripartiscono i macro" value={sc.macro || 'pct'} onChange={(v) => scrivi({ ...sc, macro: v })} voci={[['pct', 'stesse percentuali'], ['proteine', 'proteine ferme']]} /></dd></div>}
                </dl>
                {menu && <label className="rt-spunta"><input type="checkbox" checked={grammi} onChange={(e) => setGrammi(e.target.checked)} /><span>Porta in proporzione anche i grammi del menù</span></label>}
                <p className="piccolo">Si parte da {it(r.da.v, r.l.dec)}{u} del {giornoBreve(r.da.t)}{r.base?.kcal ? ` e da «${r.base.nome}»` : ''}.{r.energia !== undefined && ` Conto: ${FONTE_KG}${r.ipotesi ? `, ${r.ipotesi}` : ''}.`}{r.carichi && ' Carichi arrotondati a 2,5 kg.'} Creando, nasce: {cosaNasce(r)}.</p>
            </details>
            {traccia.length < MASSIMO && <button className="rt-p" onClick={nuovo}>Prova un’altra strada</button>}
        </section>
    );
};

// ---- cosa si può fare: verbi, uno sotto l'altro ----
export const DaFare = ({ voci, altre = [], titolo = 'Dopo', sotto }) => (
    <section className="rt-dafare"><h2>{titolo}</h2>{sotto}
        {voci.map((x, i) => (i === 0 && x.primo ? <button key={x.id} className="rt-b largo" onClick={x.fai}>{x.nome}</button> : <button key={x.id} className="voce" onClick={x.fai}>{x.apre ? <Avanti size={18} /> : <Piu size={18} />}<span>{x.nome}{x.sotto && <small>{x.sotto}</small>}</span></button>))}
        {altre.length > 0 && <Menu classe="voce" etichetta="Altro" titolo="Altre cose da fare" voci={altre} sotto><Piu size={18} /><span>Altro</span></Menu>}
    </section>
);

export const Percorso = ({ p, livs, oggi, v, setV, stretta, lato, periodo, scelteP, app, traccia, scelto, on, conto, daFare, altre, partenza }) => {
    const [aperta, setAperta] = useState(null), date = useMemo(() => tappe(p, livs, oggi), [p, livs, oggi]), m = memoria(p);
    const prime = iniziali(livs, 8).filter((id) => id !== 'kcal'), l = livs.find((x) => x.id === v.mis) || livs.find((x) => x.id === prime[0]) || livs[0], due = v.due && v.due !== l?.id ? livs.find((x) => x.id === v.due) : null;
    const A = v.da && date.includes(v.da) ? v.da : date[0] || oggi, B = v.al && date.includes(v.al) && v.al > A ? v.al : null, al = B || oggi, nome = (t) => giornoBreve(t, new Date(t).getFullYear() !== new Date(oggi).getFullYear());
    const limite = periodo ? oggi - periodo * GIORNO : 0, primo = Math.max(limite, Math.min(date[0] || oggi, ...(l?.punti.length ? [l.punti[0].t] : []))), fino = Math.max(0, ...traccia.map((x) => x.r.t), ...m.obiettivi.map((x) => ms(x.entro) || 0), app || 0);
    const uso = useMemo(() => inUso(p, A, al), [p, A, al]), strisce = useMemo(() => { const c = corsie(p, oggi); return { dieta: c.find((x) => x.id === 'dieta') || c.find((x) => x.id === 'dieta-est'), sala: c.find((x) => x.id === 'allenamento') || c.find((x) => x.id === 'allenamento-est') }; }, [p, oggi]);
    const striscia = l && ((l.gruppo === 'allenamento' ? strisce.sala : strisce.dieta || strisce.sala)?.voci || []).filter((x) => !x.bozza && x.t < oggi), tocca = (t) => { const d = date.reduce((a, b) => (a === null || Math.abs(b - t) < Math.abs(a - t) ? b : a), null); if (d) setV({ da: d, ...(B && d >= B ? { al: null } : {}) }); };
    const comune = { oggi, inizio: primo, fino, da: date.length > 1 ? A : null, al: B, lato, stretta, obiettivi: m.obiettivi, on: { ...on, punto: tocca } };
    const testa = date.length > 0 ? (
        <p className="rt-date">Dal <Sel nome="Prima data del confronto" value={String(A)} onChange={(x) => setV({ da: +x, ...(B && +x >= B ? { al: null } : {}) })} voci={date.map((t) => [String(t), nome(t)])} />
            a <Sel nome="Seconda data del confronto" value={B ? String(B) : 'oggi'} onChange={(x) => setV({ al: x === 'oggi' ? null : +x })} voci={[...date.filter((t) => t > A).map((t) => [String(t), nome(t)]), ['oggi', 'oggi']]} /></p>
    ) : <p className="rt-date">Oggi</p>;
    return (
        <>
            {!l ? <section className="rt-misure"><p className="rt-g">Qui, una riga per ogni misura.</p></section> : <Misure livs={livs} scelta={l.id} scegli={(id) => setV({ mis: id })} a={A} b={al} prime={prime} testa={testa} stretta={stretta} />}
            <div className={`rt-destra ${l ? '' : 'sola'}`}>
                {l && (
                    <section className="rt-linea" aria-label="La linea del paziente">
                        <header><h2>{l.nome}{l.unita ? <small> {l.unita}</small> : null}</h2>
                            {livs.length > 1 && !due && <Menu classe="rt-p" etichetta="Confronta con" titolo="Metti sotto un’altra misura" voci={livs.filter((q) => q.id !== l.id).slice(0, 14).map((q) => ({ nome: q.nome, sotto: q.unita, fai: () => setV({ due: q.id }) }))} />}
                            {scelteP}</header>
                        <Grafico key={`${p.id}-1`} l={l} {...comune} alto={due ? 170 : 0} striscia={due ? [] : striscia} pause={m.pause} traccia={traccia} scelto={scelto} app={app} date={!due} partenza={partenza} />
                        {due ? <><header><h2>{due.nome}<small> {due.unita}</small></h2><button className="rt-p" onClick={() => setV({ due: null })}>Togli</button></header><Grafico key={`${p.id}-2`} l={due} {...comune} alto={170} striscia={striscia} traccia={traccia} scelto={scelto} app={app} /></> : null}
                    </section>
                )}
                <div className="sx">
                    {uso.length > 0 && (
                        <table className="rt-prima"><thead><tr><th><h2>In uso</h2></th><th>{date.length > 0 && nome(A)}</th><th>{B ? nome(B) : 'oggi'}</th></tr></thead>
                            <tbody>
                                {uso.map((r) => { const vai = (z) => (z.est ? on.apri('esterno', z.est) : on.apri(r.foglio, z.id)), puo = r.a?.x && r.b?.x && !r.uguali, cella = (z, forte) => <button onClick={() => vai(z)}>{forte ? <b>{z.testo}</b> : z.testo}{z.nome && <small>{z.nome}</small>}</button>; return (
                                    <React.Fragment key={r.nome}>
                                        <tr><th scope="row">{r.nome}{puo && <button className="rt-p" aria-expanded={aperta === r.foglio} onClick={() => setAperta(aperta === r.foglio ? null : r.foglio)}>{aperta === r.foglio ? 'chiudi' : 'cosa cambia'}</button>}</th><td>{r.a ? cella(r.a) : '–'}</td><td>{r.uguali ? <>uguale<small>{r.b.nome}</small></> : r.b ? cella(r.b, true) : '–'}</td></tr>
                                        {puo && aperta === r.foglio && <Diverso p={p} r={r} />}
                                    </React.Fragment>
                                ); })}
                            </tbody>
                        </table>
                    )}
                    <div className="rt-sotto"><Cartella p={p} apri={() => on.apri('paziente')} /><Storia p={p} a={A} b={al} apri={on.apri} togliNota={on.togliNota} /></div>
                </div>
                <aside className="dx">
                    {traccia.length > 0 && <Conto p={p} traccia={traccia} scelto={scelto} oggi={oggi} {...conto} />}
                    <DaFare titolo={traccia.length ? 'Altro da fare' : 'Da fare'} voci={traccia.length ? daFare.filter((x) => x.id !== 'scenario').map((x) => ({ ...x, primo: false })) : daFare} altre={altre} sotto={m.obiettivi.length > 0 && !traccia.length ? <p className="rt-meta">{m.obiettivi.map((o) => { const q = livs.find((y) => y.id === o.ind); return <span key={o.ind}>Obiettivo: {q ? q.nome.toLowerCase() : o.ind} <b>{it(+o.valore, 1)}{q?.unita ? ` ${q.unita}` : ''}</b>{o.entro ? ` entro il ${giornoBreve(o.entro, false)}` : ''}. <button className="rt-p" onClick={() => on.obiettivo(o.ind)}>Cambia</button></span>; })}</p> : null} />
                </aside>
            </div>
        </>
    );
};
