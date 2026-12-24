import React, { useState } from 'react';
import { conSegno, giornoLungo, num, quando, serieInParole } from './formati';
import { PesoGrafico } from './PesoGrafico';

// Le quattro linguette di «Dall'app»: peso, allenamenti, diario, note.
const PASSO = 10;
const Vuoto = ({ children }) => <p className="da-vuoto">{children}</p>;
const Altri = ({ quanti, onClick }) => (quanti > 0 ? <button type="button" className="vw-chip da-altri" onClick={onClick}>Mostra di più ({quanti})</button> : null);
const usePagina = (lista) => {
    const [n, setN] = useState(PASSO);
    return [lista.slice(0, n), <Altri key="altri" quanti={lista.length - n} onClick={() => setN(n + PASSO * 3)} />];
};

export const Peso = ({ dati, onUsaPeso }) => {
    const [visti, altri] = usePagina([...dati].reverse());
    if (!dati.length) return <Vuoto>Nessun peso ancora.</Vuoto>;
    const ultimo = dati[dati.length - 1], delta = Math.round((ultimo.kg - dati[0].kg) * 10) / 10;
    return (
        <>
            <div className="panel da-peso">
                <div className="da-peso-testa">
                    <div>
                        <p className="da-cifra">{num(ultimo.kg)} <small>kg</small></p>
                        <p className="da-sotto">{giornoLungo(ultimo.data)}{dati.length > 1 && ` · ${conSegno(delta)} kg dal primo`}</p>
                    </div>
                    {onUsaPeso && <button type="button" className="vw-chip" onClick={() => onUsaPeso(ultimo.kg)}><i className="ph ph-plus"></i>Usa nella nuova visita</button>}
                </div>
                <PesoGrafico dati={dati} />
            </div>
            <ul className="panel da-righe">
                {visti.map((p) => <li key={p.data}><span className="da-prima">{giornoLungo(p.data)}</span><b>{num(p.kg)} kg</b></li>)}
            </ul>
            {altri}
        </>
    );
};

export const Allenamenti = ({ dati }) => {
    const [visti, altri] = usePagina(dati);
    if (!dati.length) return <Vuoto>Nessun allenamento ancora.</Vuoto>;
    return (
        <>
            {visti.map((a, i) => (
                <details key={a.id} className="panel da-voce" open={i === 0}>
                    <summary>
                        <span><b>{a.giorno || 'Allenamento'}</b><small>{[giornoLungo(a.data), a.scheda].filter(Boolean).join(' · ')}</small></span>
                        <em>{[a.sett && `sett. ${a.sett}`, a.min ? `${a.min} min` : ''].filter(Boolean).join(' · ')}</em>
                        <i className="ph ph-caret-down"></i>
                    </summary>
                    {(a.esercizi || []).map((e, k) => (
                        <div key={k} className="da-esercizio">
                            <p>{e.n}</p>
                            <ol>
                                {(e.serie || []).map((s, j) => (
                                    <li key={j}><span>{serieInParole(s)}</span>{s.note && <q>{s.note}</q>}</li>
                                ))}
                            </ol>
                        </div>
                    ))}
                </details>
            ))}
            {altri}
        </>
    );
};

export const Diario = ({ giorni }) => {
    const [visti, altri] = usePagina(giorni);
    if (!giorni.length) return <Vuoto>Il diario alimentare è ancora vuoto.</Vuoto>;
    return (
        <>
            {visti.map((g, i) => (
                <details key={g.data} className="panel da-voce" open={i === 0}>
                    <summary>
                        <span><b>{giornoLungo(g.data)}</b><small>{[g.pasti.length && `${g.pasti.length} ${g.pasti.length === 1 ? 'pasto' : 'pasti'}`, g.extra.length && `${g.extra.length} fuori piano`].filter(Boolean).join(' · ')}</small></span>
                        <em>{g.kcal ? `${Math.round(g.kcal)} kcal` : ''}</em>
                        <i className="ph ph-caret-down"></i>
                    </summary>
                    {g.pasti.map((p) => (
                        <div key={p.id} className="da-pasto">
                            <p>{p.pasto}{p.kcal ? <small>{Math.round(p.kcal)} kcal</small> : null}</p>
                            <ul>{(p.voci || []).map((v, k) => <li key={k}><span>{v.n}{v.was && <small>al posto di {v.was}</small>}</span><b>{v.g ? `${num(v.g)} g` : ''}</b></li>)}</ul>
                        </div>
                    ))}
                    {g.extra.length > 0 && (
                        <div className="da-pasto">
                            <p>Fuori piano</p>
                            <ul>{g.extra.map((x) => <li key={x.id}><span>{x.nome}{(x.quando || x.kcal) ? <small>{[x.quando, x.kcal && `${Math.round(x.kcal)} kcal`].filter(Boolean).join(' · ')}</small> : null}</span><b>{x.g ? `${num(x.g)} g` : ''}</b></li>)}</ul>
                        </div>
                    )}
                </details>
            ))}
            {altri}
        </>
    );
};

const TIPI = { esercizio: 'Allenamento', pasto: 'Pasto', generale: 'Nota', messaggio: 'Messaggio' };
export const Note = ({ dati }) => {
    const [visti, altri] = usePagina(dati);
    if (!dati.length) return <Vuoto>Nessuna nota ancora.</Vuoto>;
    return (
        <>
            <ul className="panel da-note">
                {visti.map((n, i) => (
                    <li key={i}>
                        <small>{[TIPI[n.tipo] || 'Nota', n.su, n.serie && `serie ${n.serie}`, quando(n.il)].filter(Boolean).join(' · ')}</small>
                        <p>{n.testo}</p>
                    </li>
                ))}
            </ul>
            {altri}
        </>
    );
};
