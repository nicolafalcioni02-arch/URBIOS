import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, Sheet, Firma } from './bits.jsx';
import { Figure } from './BodyMap.jsx';
import BODY from './bodyData.js';
import { muscoliDi } from './Disegni.jsx';
import { donna } from './mondo/pezzi.jsx';
import { Palco, useMondo } from './mondo/Mondo.jsx';
import { corpo, chiaveCorpo } from './mondo/forme.js';
import { parole } from './mondo/figure/index.js';
import { serieFatte } from './muscles.js';
import { useRetro } from '../aspetto.js';
import { RetroScheda } from './retro/RetroScheda.jsx';
import { TempoBar, parseTempo } from './Tempo.jsx';
import { TastoFigura, useFigure } from './Figura.jsx';
import { NotaPiano, noteSu } from './NotaPiano.jsx';
import { arr, estMinutes, parseSets, parseRest, repsOfSet, leggiReps, leggiCarico, sessionKey, daySets, pesoDaCui, fmtKg, fmtDay, ymd, dayStatus, sessionDate, parseDrop, gruppo, testoDrop, tempoOfSet, testoExtra, durataFatta } from './logic.js';


// Cosa c'è sotto un esercizio aperto (lo usa anche l'aspetto retrò)
const Dettagli = ({ e, sug, past }) => (
    <div className="pt-det">
        {e.note && <p className="pt-xc-note"><Icon name="info" size={16} />{e.note}</p>}
        <TastoFigura nome={e.nome} />
        <div className="pt-kv">
            {e.rpe ? <span><small>RPE</small><b>{e.rpe}</b></span> : null}
            {e.tempo && !parseTempo(e.tempo) ? <span><small>Tempo</small><b>{e.tempo}</b></span> : null}
            {e.pct ? <span><small>% 1RM</small><b>{e.pct}</b></span> : null}
            {sug.kg ? <span><small>Suggerito</small><b>{fmtKg(sug.kg)} kg</b></span> : null}
        </div>
        {e.tempo && parseTempo(e.tempo) ? <TempoBar tempo={parseTempo(e.tempo)} /> : null}
        {past && <p className="pt-xc-past"><b>{fmtDay(past.date)}:</b> {past.sets.map((x) => fmtKg(x.kg) + ' kg' + (x.rpe ? ' (RPE ' + x.rpe + ')' : '')).join(', ')}</p>}
    </div>
);

// Un esercizio per scheda: la foto che si muove (cosa fare), poi serie, ripetizioni e peso scritti grandi (quanto).
// Toccandola si apre in grande, con tutto scritto a parole, il ritmo e l'ultima volta.
const NUMERI = /^[\d\s.,/–-]+$/;
const durata = (s) => (!s ? 'nessuna' : s < 60 ? `${s} s` : s % 60 ? `${Math.floor(s / 60)} min ${s % 60}` : `${s / 60} min`);
// le ripetizioni in poco posto: [numero, che cosa sono]. «12 per gamba» → 12 e «per gamba»; «12 / 10 / 8» → «12-10-8»
const volte = (reps) => {
    if (!reps) return null;
    if (reps.includes('/')) return [reps.split('/').map((x) => x.trim()).filter(Boolean).join('-'), ''];
    const p = leggiReps(reps), min = p.tempo && p.n >= 60 && p.n % 60 === 0;
    return p.tempo ? [min ? p.n / 60 : p.n, (min ? 'min' : 's') + (p.dopo ? ' ' + p.dopo : '')] : p.chiedi || p.n === null ? [reps, ''] : [p.n, p.dopo];
};
const quanto = (carico, pct) => {
    const v = String(carico || '').split('/').map((x) => leggiCarico(x, ''));
    if (v.length > 1 && v.every((x) => x.kg !== null)) return [v.map((x) => fmtKg(x.kg)).join('-'), 'kg'];
    const u = leggiCarico(carico, pct); return u.kg !== null ? [fmtKg(u.kg), u.testo ? 'kg ' + u.testo.replace('scheda: ', '') : 'kg'] : u.testo ? [u.testo, ''] : null;
};

// La foto passa da sola dalla posizione iniziale a quella finale; se non c'è, si vedono i muscoli che lavorano
const Mossa = ({ e, figure }) => {
    if (figure && figure.length) return <span className={'sch-foto' + (figure[1] ? ' is-mossa' : '')}>{figure.map((src, k) => <img key={k} src={src} alt="" />)}</span>;
    const lavoro = muscoliDi({ esercizi: [e] }), f = donna() ? 'f' : 'm';
    return <span className="sch-foto is-muscoli" aria-hidden="true">{figure && ['f', 'b'].map((lato) => <Figure key={lato} fig={BODY[f + lato]} sets={lavoro} colore={(v) => (v ? '#9DC400' : '#C9CDD8')} />)}</span>;
};

// una riga sola sotto il nome: che cosa c'è oltre alle serie normali
const Extra = ({ voci }) => { const t = voci.filter(Boolean).join(', '); return t ? <em>Con {t.charAt(0).toLowerCase() + t.slice(1)}</em> : null; };

const Esercizio = ({ rt, e, i, svolte, data, log, compagni, lega, segue, scarico }) => {
    const [aperto, setAperto] = useState(false), figure = useFigure(e.nome), fatte = svolte.length;
    const { n, reps } = parseSets(e.serie), finito = fatte >= n, quante = volte(reps), carico = quanto(e.carico, e.pct);
    // degli esercizi a tempo il diario tiene i secondi: vanno scritti come durata, non come ripetizioni
    const fatteScritte = () => serieFatte(svolte.map((r, k) => (r.reps && leggiReps(repsOfSet(reps, k)).tempo ? { ...r, reps: durataFatta(r.reps) } : r)), e.serie);
    const pausa = e.rec && !lega ? [...new Set(String(e.rec).split('/').map((_, k) => durata(parseRest(e.rec, k, n))))].join(', ') : null;   // dentro una superserie non si riposa
    const drops = parseDrop(e.drop), drop = drops.length ? testoDrop(drops, n) : null;
    const risc = testoExtra(e.risc), defat = testoExtra(e.defat);
    const insieme = compagni.length ? `Superserie con ${compagni.join(' e ')}: una serie a testa, senza pausa` : e.ss ? `In superserie: ${e.ss}` : null;
    // l'ultima volta prima di questa, e da che peso si parte oggi: il numero del professionista, se c'è
    const past = arr(log.hist[e.nome]).filter((h) => h.date !== data && h.date < data).slice(-1)[0], ultimo = past ? Math.max(0, ...arr(past.sets).map((x) => x.kg || 0)) : 0;
    const oggi = pesoDaCui({ hist: log.hist, nome: e.nome, carico: e.carico, pct: e.pct, scarico });
    const ritmoT = tempoOfSet(e.tempo, Math.min(fatte, n - 1)), tempo = parseTempo(ritmoT);
    const grandi = [[n, 'serie'], quante ? [quante[0], quante[1] || (NUMERI.test(String(quante[0])) ? 'ripetizioni' : '')] : null, carico || (oggi.testo === 'Corpo libero' ? ['Corpo libero', ''] : null), pausa ? [pausa, 'pausa'] : null, e.rpe ? [NUMERI.test(String(e.rpe)) ? e.rpe + '/10' : e.rpe, 'fatica'] : null].filter(Boolean);
    return (
        <li className={(finito ? 'is-fatto' : '') + (lega ? ' is-lega' : '') + (segue ? ' is-segue' : '')}>
            {/* in vista solo l'essenziale: che cosa, quante volte, con quanto. Il resto è dietro la «i» */}
            <button type="button" className="sch-r" onClick={() => setAperto(true)}>
                <span className="sch-quadro">
                    <Mossa e={e} figure={figure} />
                    <i aria-label={finito ? 'Fatto' : 'Esercizio ' + (i + 1)}>{finito ? <Icon name="check" size={14} /> : i + 1}</i>
                </span>
                <span className="sch-testo">
                    <span className="sch-nome"><b>{e.nome}</b><Icon name="info" size={19} />{noteSu(log, 'esercizio', e.nome).length > 0 && <Icon name="note" size={17} />}</span>
                    {finito ? <em className="is-svolto">{fatteScritte()}</em> : fatte > 0 ? <em>Fatte {fatte} di {n}</em> : <Extra voci={[risc && 'Riscaldamento', drop && 'drop set', defat && 'defaticamento']} />}
                </span>
                {/* serie × ripetizioni; il carico sta dietro la «i» */}
                <span className={'sch-volte' + (quante && String(quante[0]).length > 5 ? ' is-lungo' : '')}><span>{quante ? <><strong>{n}</strong><small>×</small><strong>{quante[0]}</strong></> : <><strong>{n}</strong><small>serie</small></>}</span>{quante && quante[1] ? <small>{quante[1]}</small> : null}</span>
            </button>
            {aperto && createPortal(
                <Sheet title={e.nome} onClose={() => setAperto(false)}>
                    <div className="sch-foglio">
                        <Mossa e={e} figure={figure} />
                        {/* pochi numeri grandi e il ritmo che si muove: le parole servono solo per ciò che ha scritto il professionista */}
                        <div className="sch-grandi">{grandi.map(([v, l]) => <span key={l + v}><strong className={String(v).length > 9 ? 'is-testo' : ''}>{v}</strong><small>{l}</small></span>)}</div>
                        {tempo ? <TempoBar tempo={tempo} run /> : ritmoT ? <p>Ritmo: {ritmoT}</p> : null}
                        {risc ? <p><b>Prima, riscaldamento:</b> {risc}</p> : null}
                        {e.note ? <p className="sch-detto">{e.note}</p> : null}
                        {insieme ? <p>{insieme}</p> : null}
                        {drop ? <p>{drop}</p> : null}
                        {defat ? <p><b>Alla fine, defaticamento:</b> {defat}</p> : null}
                        {finito ? <p><b>Fatto:</b> {fatteScritte()}</p> : null}
                        {ultimo ? <p className="sch-ultima">{finito ? 'La volta prima' : 'L’ultima volta'} <b>{fmtKg(ultimo)} kg</b>{!finito && oggi.kg && oggi.kg !== ultimo ? <>, oggi <b>{fmtKg(oggi.kg)} kg</b></> : null}</p> : null}
                        <NotaPiano rt={rt} tipo="esercizio" su={e.nome} />
                        <button type="button" className="sch-chiudi" onClick={() => setAperto(false)}>Ho capito</button>
                    </div>
                </Sheet>, document.body)}
        </li>
    );
};

export const TrainDetail = ({ rt, id, w0 = 0, d0 = 0, onBack, onStart, azioni }) => {
    const doc = rt.docs.get(id), [w, setW] = useState(w0), [d, setD] = useState(d0), [info, setInfo] = useState(false), retro = useRetro(), mondo = useMondo();
    useEffect(() => mondo.prepara([parole('Si parte!')]), [mondo]);   // il saluto dell'allenamento, pronto quando si tocca «Inizia»
    if (!doc || !doc.body) return null;
    const weeks = arr(doc.body.settimane), wk = weeks[Math.min(w, weeks.length - 1)], days = arr(wk && wk.giorni), day = days[Math.min(d, days.length - 1)];
    if (!day) return null;
    const log = rt.log.get(), st = dayStatus(log, id, w, d, day), data = st.state === 'done' ? st.date : sessionDate(log, id, w, d, day), key = sessionKey(id, w, d, data), sess = (log.sessions[key] || {}).sets || {};
    const exs = arr(day.esercizi), tot = daySets(day), done = st.done, pct = tot ? Math.min(1, done / tot) : 0;
    const pick = (fn) => (n) => fn(n);
    const azione = st.state === 'part' ? 'Riprendi' : st.state === 'done' ? 'Rifai' : 'Inizia', parti = () => onStart({ id, w, d, rifai: st.state === 'done' });
    if (retro) return (
        <RetroScheda titolo={doc.title || 'Scheda'} weeks={weeks} w={Math.min(w, weeks.length - 1)} setW={pick((n) => { setW(n); setD(0); })}
            days={days} d={Math.min(d, days.length - 1)} setD={pick(setD)} stati={days.map((dy, k) => dayStatus(log, id, w, k, dy))}
            min={estMinutes(day)} done={done} tot={tot} azione={azione} onBack={onBack} azioni={azioni} onStart={parti}
            righe={exs.map((e, i) => {
                const n = parseSets(e.serie).n, kg0 = parseFloat(String(e.carico).replace(',', '.')) || 0;
                return {
                    nome: e.nome, ss: e.ss, n, fatte: arr(sess[i]).length,
                    info: [e.serie ? e.serie.replace(/\s*[xX]\s*/, ' × ') : n + ' serie', e.carico ? e.carico + ' kg' : null, 'riposo ' + parseRest(e.rec) + '″'].filter(Boolean),
                    dettagli: <Dettagli e={e} sug={pesoDaCui({ hist: log.hist, nome: e.nome, carico: e.carico, pct: e.pct })} past={arr(log.hist[e.nome]).filter((h) => h.date !== ymd()).slice(-1)[0]} />,
                };
            })} />
    );
    const serie = muscoliDi(day), f = donna(), note = [wk.nota, day.nota].filter(Boolean);
    return (
        <div className="mo sc sch">
            <Firma />
            <header className="sch-h">
                {onBack && <button type="button" className="sc-indietro" aria-label="Indietro" onClick={onBack}><Icon name="back" /></button>}
                <div>
                    <h1>{day.titolo}</h1>
                    <p>{st.state === 'done' ? (st.date === ymd() ? 'Fatto oggi' : `Fatto il ${fmtDay(st.date)}`) : done ? `${done} di ${tot} serie fatte` : `Settimana ${w + 1}, circa ${estMinutes(day)} minuti`}
                        {note.length > 0 && <button type="button" className="sch-i" aria-label="Indicazioni del professionista" onClick={() => setInfo(true)}><Icon name="info" size={20} /></button>}</p>
                </div>
                <div className="sch-fig"><Palco chiave={chiaveCorpo(serie, f)} crea={(n) => corpo(n, serie, f)} etichetta="Il corpo con i muscoli di questo giorno accesi" /></div>
            </header>
            <div className="sc-corpo">
                <ol className="sch-es">
                    {exs.map((e, i) => { const [a, b] = gruppo(exs, i); return (
                        <Esercizio key={w + '-' + d + '-' + i} rt={rt} e={e} i={i} svolte={arr(sess[i])} data={data} scarico={!!wk.scarico} log={log}
                            compagni={exs.slice(a, b + 1).filter((x) => x !== e).map((x) => x.nome)} lega={i < b} segue={i > a} />
                    ); })}
                </ol>
            </div>
            {info && createPortal(
                <Sheet title="Indicazioni" onClose={() => setInfo(false)}>
                    <div className="sch-foglio">
                        {note.map((t, k) => <p key={k} className="sch-detto">{t}</p>)}
                        <button type="button" className="sch-chiudi" onClick={() => setInfo(false)}>Ho capito</button>
                    </div>
                </Sheet>, document.body)}
            <div className="sc-piede is-solo sch-piede">
                {st.state === 'done' && onBack ? <><button type="button" className="ag-cta" onClick={onBack}>Fatto</button><button type="button" className="ch-scrivi" onClick={parti}>Rifai</button></>
                    : <button type="button" className="ag-cta" onClick={parti}><Icon name="play" size={20} />{azione} allenamento</button>}
            </div>
        </div>
    );
};
