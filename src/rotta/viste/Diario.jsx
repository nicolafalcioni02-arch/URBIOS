// Diario del paziente: ciò che ha riportato, accanto a ciò che era in vigore quel giorno. Le note come le ha scritte.
import React, { useMemo, useState } from 'react';
import { descriviSerie, fattiDiario, giorniDiario, valoriVoce } from '../logic/diario';
import { memoria } from '../logic/memoria';
import { nomePiano } from '../logic/dieta';
import { nomeScheda } from '../logic/scheda';
import { giornoBreve, giornoLungo, it, plurale } from '../logic/base';
import { Scelta } from '../ui/parti';
import { Chiudi, Piu } from '../ui/icone';

const NOMI = { p: 'proteine', c: 'carboidrati', f: 'grassi' };
const Cibo = ({ a, togli }) => {
    const c = a.confronto, t = a.tot, fuori = c ? c.fuori.map((v) => v.nome) : [];
    return (
        <div className="rt-d-col">
            <p className="rt-d-tot">{t.calcolate ? <><b>{it(t.kcal)} kcal</b><span>{t.completo ? c?.kcal ? ` riportate, contro ${it(c.kcal)} del piano` : ' riportate' : `, somma parziale: ${t.calcolate} voci su ${t.voci}${c?.kcal ? `. Il piano ne scrive ${it(c.kcal)}` : ''}`}</span></> : <span>Nessuna voce calcolata.</span>}</p>
            {t.calcolate > 0 && <p className="rt-fonte">{['p', 'c', 'f'].map((k) => `${NOMI[k]} ${it(t[k])}${t.completo && c?.macro ? ` di ${it(c.macro[k])}` : ''} g`).join(', ')}.{t.occhio > 0 ? ` ${it(t.occhio)} kcal vengono da quantità a occhio.` : ''}</p>}
            {a.pasti.map((x) => (
                <div className="rt-pasto" key={x.nome}><h4>{x.nome}{x.ora && <small> {x.ora}</small>}{x.tot.calcolate > 0 && <span>{it(x.tot.kcal)} kcal</span>}</h4>
                    {x.saltato && <p>Segnato come saltato{x.saltato.nota ? `: ${x.saltato.nota}` : ''}.</p>}
                    <ul>{x.voci.map((v) => { const k = valoriVoce(v); return <li key={v.id}><span title={v.nota_testo}>{v.nome}{v.nota ? <small> {v.nota}</small> : ''}{fuori.includes(v.nome) && <small> non è nel piano</small>}</span><span className="n">{v.grammi ? `${v.occhio ? 'circa ' : ''}${it(v.grammi)} g` : ''}</span><span className="n">{k ? it(k.kcal) : <small>non calcolata</small>}</span><button className="rt-ic" aria-label={`Togli ${v.nome}`} onClick={() => togli(v.id)}><Chiudi size={13} /></button></li>; })}</ul>
                </div>
            ))}
            {c && <p className="rt-fonte">Piano in uso: {nomePiano(c.piano)}{c.media ? ' (media delle giornate)' : ''}.{c.nonRiportati.length > 0 ? ` Pasti del piano non riportati: ${c.nonRiportati.join(', ').toLowerCase()}.` : ''}</p>}
        </div>
    );
};
const Sala = ({ a, togli }) => (
    <div className="rt-d-col">
        <p className="rt-d-tot"><b>{a.nome}</b>{a.saltato ? <span> segnata come non fatta{a.saltato.nota ? `: ${a.saltato.nota}` : ''}</span> : <span> {[a.minuti && `${a.minuti} min`, a.rpe && `RPE ${it(a.rpe, 1)}`, a.volume > 0 && `volume ${it(a.volume)} kg`].filter(Boolean).join(', ')}</span>}</p>
        {a.esercizi.length > 0 && <table className="rt-d-sala"><thead><tr><th>Esercizio</th><th>Riportato</th>{a.scheda && <th>Scritto nella scheda</th>}<th /></tr></thead><tbody>{a.esercizi.map(({ v, scritto }) => <tr key={v.id}><td title={v.nota_testo}>{v.nome}{v.nota && <small>{v.nota}</small>}{!v.riconosciuto && <small>non abbinato</small>}</td><td>{descriviSerie(v.serie) || (v.km ? `${it(v.km, 1)} km` : 'serie non lette')}</td>{a.scheda && <td>{scritto ? descriviSerie(scritto.serie.map((s) => ({ reps: s.reps, kg: s.load }))) : <small>non è nella settimana</small>}</td>}<td><button className="rt-ic" aria-label={`Togli ${v.nome}`} onClick={() => togli(v.id)}><Chiudi size={13} /></button></td></tr>)}</tbody></table>}
        {a.scheda && <p className="rt-fonte">Scheda in uso: {nomeScheda(a.scheda)}{a.finita ? ' (settimane finite: confronto con l’ultima)' : ''}.</p>}
    </div>
);

export const Diario = ({ p, scelto, importa, togliImportazione, togliVoce }) => {
    const giorni = useMemo(() => giorniDiario(p), [p]), fatti = useMemo(() => fattiDiario(p, giorni), [p, giorni]), imp = memoria(p).diario.importazioni;
    const [cosa, setCosa] = useState('tutto'), [quanti, setQuanti] = useState(14);
    const c = { cibo: giorni.some((g) => g.alimenti), sala: giorni.some((g) => g.allenamento), note: giorni.some((g) => g.note.length) };
    const voci = [['tutto', 'Tutto'], c.cibo && ['cibo', 'Alimentazione'], c.sala && ['sala', 'Allenamento'], c.note && ['note', 'Note']].filter(Boolean);
    const lista = giorni.filter((g) => cosa === 'tutto' || (cosa === 'cibo' && g.alimenti) || (cosa === 'sala' && g.allenamento) || (cosa === 'note' && g.note.length));
    React.useEffect(() => { if (scelto) document.getElementById(`g-${scelto}`)?.scrollIntoView({ block: 'start' }); }, [scelto]);
    const fine = scelto ? Math.max(quanti, lista.findIndex((g) => g.data === scelto) + 1) : quanti;
    if (!giorni.length) return <div className="rt-diario"><h1 className="rt-frase">Il diario di {p.nome} è vuoto.</h1><p className="rt-sottof">Si incolla il testo così come l’ha scritto, oppure si apre un file.</p><button className="rt-b pieno" onClick={importa}>Importa il diario</button></div>;
    return (
        <div className="rt-diario">
            <h1 className="rt-frase"><b>{plurale(giorni.length, 'giorno riportato', 'giorni riportati')}</b>, <span className="pz">dal {giornoBreve(giorni[giorni.length - 1].data)} al {giornoBreve(giorni[0].data)}.</span></h1>
            <div className="rt-fatti">{fatti.map((f) => <p key={f}>{f}</p>)}</div>
            <div className="rt-barra-comandi">{voci.length > 2 && <Scelta nome="Mostra" voci={voci} value={cosa} onChange={setCosa} />}<button className="rt-b" onClick={importa}><Piu size={16} />Importa altri giorni</button></div>
            {lista.slice(0, fine).map((g) => (
                <section key={g.data} id={`g-${g.data}`} className="rt-giornata">
                    <header><h2>{giornoLungo(g.data)}</h2>{g.peso && <span>peso riportato {it(g.peso, 1)} kg</span>}</header>
                    <div className={`rt-d ${g.alimenti && g.allenamento && cosa === 'tutto' ? 'due' : ''}`}>
                        {g.alimenti && (cosa === 'tutto' || cosa === 'cibo') && <Cibo a={g.alimenti} togli={togliVoce} />}
                        {g.allenamento && (cosa === 'tutto' || cosa === 'sala') && <Sala a={g.allenamento} togli={togliVoce} />}
                    </div>
                    {g.note.map((n) => <blockquote key={n.id}>{n.nota || n.nota_testo}<cite>{[n.pasto || n.seduta, 'scritto dal paziente', n.tipo === 'grezzo' && 'riga non capita'].filter(Boolean).join(', ').toLowerCase()}</cite></blockquote>)}
                </section>
            ))}
            {lista.length > fine && <button className="rt-b" onClick={() => setQuanti(fine + 21)}>Altri giorni ({lista.length - fine})</button>}
            <section className="rt-importazioni"><h2>Importazioni</h2>{imp.map((i) => <p key={i.id}><span>{giornoBreve(i.quando)}, da {i.formato}{i.file ? ` («${i.file}»)` : ''}, {plurale(i.voci, 'voce', 'voci')}</span><button className="rt-t" onClick={() => togliImportazione(i)}>Annulla in blocco</button></p>)}</section>
        </div>
    );
};
