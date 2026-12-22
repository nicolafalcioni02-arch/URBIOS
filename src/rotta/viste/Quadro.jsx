// Quadro d'insieme: una frase di soli fatti (le sue date sono i comandi), la partitura, oppure lo storico in elenco.
import React, { useMemo, useState } from 'react';
import { barre, dateDi, estremi, indicatori, note, ORIGINI, visibili } from '../logic/quadro';
import { cronaca, frase, mancanti, osservazioni } from '../logic/fatti';
import { memoria } from '../logic/memoria';
import { giornoBreve, GIORNO, it, meseBreve, segno } from '../logic/base';
import { Partitura } from '../ui/Partitura';
import { Scelta, Sel } from '../ui/parti';
import { Chiudi, Piu } from '../ui/icone';

const INTERVALLI = [['tutto', 'Tutto', 'Tutto'], ['365', '12 mesi', '12 mesi'], ['92', '3 mesi', '3 mesi'], ['31', '1 mese', '1 mese']];

const Vuoto = ({ p, apri }) => (
    <div className="rt-vuoto">
        <h1>{p.nome}, da dove si comincia?</h1>
        <div className="rt-inizi">
            {[['Una visita', 'peso, circonferenze, pliche o BIA', 'visita'], ['Un piano alimentare', 'kcal, macro e menù', 'dieta'], ['Una scheda di allenamento', 'settimane, sedute, esercizi', 'scheda'], ['Un dato di un altro professionista', 'cosa mangia o come si allena, in poche righe', 'esterno'], ['Il diario del paziente', 'incolla il testo o apri il file', 'importa']].map(([a, b, k]) => (
                <button key={k} onClick={() => apri(k)}><b>{a}</b><span>{b}</span><Piu /></button>
            ))}
        </div>
    </div>
);

const Tabella = ({ ind, p, onChiudi, apri }) => (
    <section className="rt-tab" aria-label={`Valori di ${ind.nome}`}>
        <header><h2>{ind.nome}{ind.unita && <small> {ind.unita}</small>}</h2><button className="rt-ic" aria-label="Chiudi la tabella" onClick={onChiudi}><Chiudi /></button></header>
        <table>
            <thead><tr><th>Data</th><th className="n">Valore</th><th className="n">Differenza</th><th>Origine e metodo</th></tr></thead>
            <tbody>
                {[...ind.punti.map((q, i, l) => { const a = l.slice(0, i).reverse().find((y) => y.origine === q.origine && y.metodo === q.metodo); return { ...q, d: a ? q.v - a.v : null }; }), ...(ind.altre || []).map((q) => ({ ...q, d: null, origine: 'calcolo' }))].sort((a, b) => b.t - a.t).map((q, i) => (
                    <tr key={i}><td>{giornoBreve(q.t)}</td><td className="n"><b>{it(q.v, ind.dec)}</b></td><td className="n">{q.d === null ? '' : segno(q.d, ind.dec)}</td><td>{[ORIGINI[q.origine], q.metodo].filter(Boolean).join(', ')}{q.id && ind.gruppo === 'corpo' && p.visite.some((v) => v.id === q.id) && <button className="rt-t" onClick={() => apri('visita', { visita: q.id })}>Apri la visita</button>}</td></tr>
                ))}
            </tbody>
        </table>
    </section>
);

const TIPI = [['tutto', 'Tutto'], ['visita', 'Visite'], ['dieta', 'Piani'], ['scheda', 'Schede'], ['diario', 'Diario'], ['esterno', 'Dati esterni'], ['appunto', 'Appunti']];
const Storico = ({ p, apri, vai, togliAppunto }) => {
    const [tipo, setTipo] = useState('tutto');
    const voci = useMemo(() => cronaca(p), [p]);
    const ci = TIPI.filter(([id]) => id === 'tutto' || voci.some((v) => v.tipo === id));
    const apriVoce = (v) => (v.tipo === 'visita' ? apri('visita', { visita: v.rif }) : v.tipo === 'esterno' ? apri('esterno', { id: v.rif }) : v.tipo === 'dieta' ? vai('alimentazione', v.rif) : v.tipo === 'scheda' ? vai('allenamento', v.rif) : v.tipo === 'diario' ? vai('diario', v.rif) : null);
    const lista = voci.filter((v) => tipo === 'tutto' || v.tipo === tipo);
    return (
        <div className="rt-storico">
            {ci.length > 2 && <Scelta nome="Filtra lo storico" voci={ci} value={tipo} onChange={setTipo} />}
            <ol>
                {lista.map((v, i) => (
                    <li key={v.id}>
                        <time>{(i === 0 || new Date(lista[i - 1].t).getFullYear() !== new Date(v.t).getFullYear()) && <small>{new Date(v.t).getFullYear()}</small>}{new Date(v.t).getDate()} {meseBreve(v.t)}</time>
                        <div>
                            {v.tipo === 'appunto' ? <b>{v.titolo}</b> : <button className="rt-voce" onClick={() => apriVoce(v)}><b>{v.titolo}</b></button>}
                            {v.testo && <span>{v.testo}</span>}
                            {v.nota && <p>{v.nota}{v.chi && <cite> {v.chi}</cite>}</p>}
                            {v.origine && <small>{v.origine}</small>}
                            {v.tipo === 'appunto' && <button className="rt-t" onClick={() => togliAppunto(v.rif)}>Togli</button>}
                        </div>
                    </li>
                ))}
            </ol>
        </div>
    );
};

export const Quadro = ({ p, oggi, stato, setStato, apri, vai, togliAppunto }) => {
    const [tabella, setTabella] = useState(null);
    const inds = useMemo(() => indicatori(p, oggi), [p, oggi]);
    const bs = useMemo(() => barre(p, oggi), [p, oggi]);
    const ns = useMemo(() => note(p), [p]);
    const est = useMemo(() => estremi(inds, bs, oggi), [inds, bs, oggi]);
    const oss = useMemo(() => osservazioni(p, inds), [p, inds]);
    const appunti = memoria(p).appunti.length;
    if (!est && !ns.length && !appunti) return <Vuoto p={p} apri={apri} />;

    const modo = stato.modo || 'andamento';
    const e = est || { da: oggi - 30 * GIORNO, a: oggi };
    const date = dateDi(inds);
    // intervallo mostrato: un po' di aria ai lati, così il primo e l'ultimo punto non toccano il bordo
    const inizio = stato.intervallo && stato.intervallo !== 'tutto' ? e.a - Number(stato.intervallo) * GIORNO : e.da, aria = Math.max(2 * GIORNO, (e.a - inizio) * 0.015);
    const range = { da: inizio - (inizio === e.da ? aria : 0), a: e.a + aria };
    const nelle = date.filter((t) => t >= range.da);
    const al = date.includes(stato.al) ? stato.al : date[date.length - 1];
    const da = date.includes(stato.da) && stato.da <= al ? stato.da : (nelle.find((t) => t <= al) ?? date[0]);
    const viste = visibili(inds, stato.scelte), nascoste = inds.filter((x) => !viste.includes(x));
    const aperta = stato.aperta === undefined ? viste[0]?.id : stato.aperta;
    const pezzi = frase(inds, da, al), m = mancanti(p);
    const anniDiversi = new Date(date[0]).getFullYear() !== new Date(al).getFullYear();
    const voceData = (t) => [String(t), giornoBreve(t, anniDiversi || new Date(t).getFullYear() !== new Date(oggi).getFullYear())];
    const prima = viste[0]?.punti.find((q) => q.t === al) ? viste[0] : null;
    const ob = memoria(p).obiettivi;

    return (
        <div className="rt-quadro">
            {date.length > 0 && (
                <h1 className="rt-frase">
                    {date.length > 1 ? (
                        <>Dal <Sel nome="Data di partenza" value={String(da)} onChange={(v) => setStato({ da: Number(v) })} voci={date.filter((t) => t <= al).map(voceData)} /> al <Sel nome="Data di arrivo" value={String(al)} onChange={(v) => setStato({ al: Number(v) })} voci={date.map(voceData)} />: </>
                    ) : <>Il {voceData(al)[1]}: </>}
                    {pezzi.length ? pezzi.map((x, i) => <span key={x.id} className="pz">{x.nome} <b>{x.valore}</b>{x.fino && ` al ${x.fino}`}{i < pezzi.length - 1 ? ', ' : '.'}</span>) : prima ? <span className="pz">{prima.nome.toLowerCase()} <b>{it(prima.punti.find((q) => q.t === al).v, prima.dec)} {prima.unita}</b>.</span> : <span className="pz">una sola data, ancora niente da confrontare.</span>}
                </h1>
            )}
            {!date.length && <h1 className="rt-frase">{bs[0]?.voci.length ? <>In uso dal {giornoBreve(bs[0].voci[bs[0].voci.length - 1].t)}: <span className="pz"><b>{bs[0].voci[bs[0].voci.length - 1].nome}</b>.</span></> : 'Note e appunti.'}</h1>}
            {ob.length > 0 && <p className="rt-obiettivi">{ob.map((o) => { const x = inds.find((i) => i.id === o.ind), u = x?.punti[x.punti.length - 1]; return <button key={o.id} className="rt-t" onClick={() => apri('obiettivo', { ind: o.ind })}>Obiettivo scritto da te: {(x?.nome || o.ind).toLowerCase()} {it(o.valore, x?.dec ?? 1)} {x?.unita}{o.entro ? ` entro il ${giornoBreve(o.entro)}` : ''}{u ? `, differenza ${segno(o.valore - u.v, x.dec)} ${x.unita}` : ''}</button>; })}</p>}

            <div className="rt-barra-comandi">
                <Scelta nome="Vista" voci={[['andamento', 'Andamento'], ['storico', 'Storico']]} value={modo} onChange={(v) => setStato({ modo: v })} />
                {modo === 'andamento' && e.a - e.da > 31 * GIORNO && <Scelta nome="Periodo" voci={INTERVALLI.filter(([k]) => k === 'tutto' || Number(k) * GIORNO < e.a - e.da)} value={stato.intervallo || 'tutto'} onChange={(v) => setStato({ intervallo: v, da: undefined })} />}
                {modo === 'andamento' && <p className="rt-legenda">{inds.some((i) => i.punti.some((q) => q.origine === 'paziente')) && <span><i className="paziente" />riportato dal paziente</span>}{(bs.some((b) => b.esterno) || inds.some((i) => i.punti.some((q) => q.origine === 'esterno'))) && <span><i className="esterno" />dato esterno</span>}</p>}
            </div>

            {modo === 'storico' ? <Storico p={p} apri={apri} vai={vai} togliAppunto={togliAppunto} /> : (
                <>
                    <Partitura
                        inds={viste} tutte={inds} barre={bs} note={ns} range={range} da={date.length > 1 ? da : null} al={al ?? e.a} setAl={(t) => setStato({ al: t, ...(da > t ? { da: undefined } : {}) })}
                        aperta={aperta} setAperta={(id) => setStato({ aperta: id, sopra: null })} sopra={stato.sopra} setSopra={(id) => setStato({ sopra: id })} onTabella={setTabella}
                        onBarra={(b, x) => (b.esterno ? apri('esterno', { id: x.rif }) : vai(b.ambito === 'dieta' ? 'alimentazione' : 'allenamento', x.rif))}
                    />
                    {(nascoste.length > 0 || Object.values(stato.scelte || {}).some((x) => x)) && (
                        <div className="rt-piurighe">
                            {nascoste.slice(0, stato.tutteRighe ? 99 : 8).map((x) => <button key={x.id} onClick={() => setStato({ scelte: { ...stato.scelte, [x.id]: true } })}><Piu size={14} />{x.nome}{inds.some((i) => i !== x && i.nome === x.nome) ? ` ${x.unita}` : ''}</button>)}
                            {nascoste.length > 8 && <button onClick={() => setStato({ tutteRighe: !stato.tutteRighe })}>{stato.tutteRighe ? 'Meno righe' : `Altre ${nascoste.length - 8}`}</button>}
                            {Object.values(stato.scelte || {}).some((x) => x) && <button onClick={() => setStato({ scelte: {} })}>Torna alle righe iniziali</button>}
                        </div>
                    )}
                    {tabella && inds.find((x) => x.id === tabella) && <Tabella ind={inds.find((x) => x.id === tabella)} p={p} apri={apri} onChiudi={() => setTabella(null)} />}
                    {(oss.length > 0 || m.length > 0) && (
                        <div className="rt-fatti">
                            {oss.map((o) => <p key={o}>{o}</p>)}
                            {m.map((x) => <p key={x.cosa}>Manca {x.cosa}: serve per {x.per}. <button className="rt-t" onClick={() => apri(x.apri, x.apri === 'visita' ? { visita: 'ultima' } : {})}>Inserisci</button></p>)}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};
