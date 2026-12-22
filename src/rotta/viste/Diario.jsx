// Il diario del paziente: per ogni giorno ciò che ha riportato accanto a ciò che era in uso. Solo fatti affiancati; le sue parole restano com'erano.
import React, { useMemo } from 'react';
import { descriviSerie, fattiDiario, giorniDiario, valoriVoce } from '../logic/diario';
import { memoria } from '../logic/memoria';
import { dayTotals, nomePiano } from '../logic/dieta';
import { nomeScheda } from '../logic/scheda';
import { giornoBreve, giornoLungo, it, ms, plurale } from '../logic/base';
import { Tappe } from '../ui/Tappe';
import { Chiudi } from '../ui/icone';

const vicino = (a, b) => { const n = (x) => String(x).toLowerCase(); return n(a) === n(b) || n(a).startsWith(n(b)) || n(b).startsWith(n(a)); };
const Via = ({ nome, fai }) => <button className="rt-ic" aria-label={`Togli ${nome}`} title="Togli" onClick={fai}><Chiudi size={15} /></button>;

const Cibo = ({ a, togli }) => {
    const c = a.confronto, fuori = c ? c.fuori.map((v) => v.nome) : [], piano = c && c.piano.giorni.length === 1 ? c.piano.giorni[0].meals.map((m) => ({ n: m.title, k: dayTotals({ meals: [m] }).kcal })) : [], scritto = (n) => piano.find((m) => vicino(m.n, n))?.k || 0;
    return (
        <>
            <table className="rt-pasti diario"><thead><tr><th>Riportato dal paziente</th><th>quantità</th><th>kcal</th><th>{piano.length ? 'nel piano' : ''}</th><th /></tr></thead>
                {a.pasti.map((x) => (
                    <tbody key={x.nome}>
                        <tr className="pasto"><th scope="rowgroup">{x.nome}{x.ora && <small>{x.ora}</small>}</th><td /><td>{x.saltato && !x.voci.length ? 'saltato' : x.tot.calcolate ? it(x.tot.kcal) : '–'}{x.tot.calcolate && !x.tot.completo ? <small>{x.tot.calcolate} voci su {x.tot.voci}</small> : null}</td><td>{scritto(x.nome) > 0 ? it(scritto(x.nome)) : ''}</td><td /></tr>
                        {x.saltato?.nota && <tr><td colSpan={5}><small>{x.saltato.nota}</small></td></tr>}
                        {x.voci.map((v) => { const k = valoriVoce(v); return <tr key={v.id}><th scope="row"><span title={v.nota_testo}>{v.nome}</span>{(v.nota || fuori.includes(v.nome)) && <small>{[v.nota, fuori.includes(v.nome) && 'non è nel piano'].filter(Boolean).join(', ')}</small>}</th><td>{v.grammi ? `${v.occhio ? 'circa ' : ''}${it(v.grammi)} g` : ''}</td><td>{k ? it(k.kcal) : <small>non calcolata</small>}</td><td /><td><Via nome={v.nome} fai={() => togli(v.id)} /></td></tr>; })}
                    </tbody>
                ))}
            </table>
            {c && <p className="rt-g">Piano in uso: {nomePiano(c.piano)}{c.media ? ' (media delle giornate)' : ''}.{c.nonRiportati.length > 0 ? ` Pasti del piano non riportati: ${c.nonRiportati.join(', ').toLowerCase()}.` : ''}{a.tot.occhio > 0 ? ` ${it(a.tot.occhio)} kcal vengono da quantità a occhio.` : ''}</p>}
        </>
    );
};
const Sala = ({ a, togli }) => (
    <>
        <table className="rt-pasti diario"><thead><tr><th>{a.nome}{a.saltato ? ', segnata come non fatta' : ''}</th><th>riportato</th><th>{a.scheda ? 'nella scheda' : ''}</th><th /></tr></thead>
            <tbody>{a.esercizi.map(({ v, scritto }) => <tr key={v.id}><th scope="row"><span title={v.nota_testo}>{v.nome}</span>{(v.nota || !v.riconosciuto) && <small>{[v.nota, !v.riconosciuto && 'non abbinato'].filter(Boolean).join(', ')}</small>}</th><td>{descriviSerie(v.serie) || (v.km ? `${it(v.km, 1)} km` : <small>serie non lette</small>)}</td><td>{a.scheda && (scritto ? descriviSerie(scritto.serie.map((s) => ({ reps: s.reps, kg: s.load }))) : <small>non è nella settimana</small>)}</td><td><Via nome={v.nome} fai={() => togli(v.id)} /></td></tr>)}</tbody>
        </table>
        <p className="rt-g">{[a.minuti && `${a.minuti} min`, a.rpe && `RPE ${it(a.rpe, 1)}`, a.volume > 0 && `volume ${it(a.volume)} kg`, a.saltato?.nota, a.scheda && `scheda in uso: ${nomeScheda(a.scheda)}${a.finita ? ' (settimane finite: confronto con l’ultima)' : ''}`].filter(Boolean).join(', ')}</p>
    </>
);

export const Diario = ({ p, scelto, scegli, importa, togliImportazione, togliVoce }) => {
    const giorni = useMemo(() => giorniDiario(p), [p]), fatti = useMemo(() => fattiDiario(p, giorni), [p, giorni]), imp = memoria(p).diario.importazioni;
    if (!giorni.length) return <div className="sx rt-vuoto"><h2>Il diario è vuoto</h2><p>Incolla il testo del paziente così com’è: si controlla riga per riga prima di salvarlo.</p><button className="rt-b" onClick={importa}>Leggi un diario</button></div>;
    const g = giorni.find((x) => x.data === scelto) || giorni[0], t = g.alimenti?.tot, c = g.alimenti?.confronto;
    return (
        <>
            <Tappe nome="Giorni di diario" voci={[...giorni].reverse().map((x) => ({ id: x.data, t: ms(x.data), nota: x.alimenti?.tot.calcolate ? `${it(x.alimenti.tot.kcal)} kcal` : x.allenamento ? 'allenamento' : x.peso ? `${it(x.peso, 1)} kg` : 'nota' }))} scelta={g.data} scegli={scegli} nuovo={{ nome: 'Altri giorni', sotto: 'leggi un diario', fai: importa }} />
            <div className="sx rt-piano">
                <header className="rt-testa"><h1>{giornoLungo(g.data).replace(/^./, (x) => x.toUpperCase())}</h1></header>
                {g.note.map((n) => <blockquote key={n.id}>«{n.nota || n.nota_testo}»<cite>{[n.pasto || n.seduta, 'scritto dal paziente', n.tipo === 'grezzo' && 'riga non capita'].filter(Boolean).join(', ').toLowerCase()}</cite></blockquote>)}
                {g.alimenti && <Cibo key={g.data} a={g.alimenti} togli={togliVoce} />}
                {g.allenamento && <Sala a={g.allenamento} togli={togliVoce} />}
            </div>
            <aside className="dx rt-lato">
                <section className="rt-dafare"><button className="rt-b largo" onClick={importa}>Leggi altri giorni</button></section>
                {(t?.calcolate > 0 || g.peso) && <section>
                    {t?.calcolate > 0 ? <><h2>Energia riportata</h2><p className="grande">{it(t.kcal)}<span>kcal</span></p><p>{c?.kcal ? `Il piano ne scrive ${it(c.kcal)}. ` : ''}{t.completo ? 'Tutte le voci sono calcolate.' : `Somma parziale: ${t.calcolate} voci su ${t.voci}.`}</p></> : null}
                    {g.peso && <p>Peso riportato {it(g.peso, 1)} kg</p>}
                </section>}
                <section><details><summary>Tutto il diario, {plurale(giorni.length, 'giorno', 'giorni')}</summary>{fatti.slice(0, 6).map((f) => <p key={f}>{f}</p>)}</details>
                    <details><summary>Importazioni ({imp.length})</summary>{imp.map((x) => <p key={x.id}>{giornoBreve(x.quando)}, da {x.formato}{x.file ? ` («${x.file}»)` : ''}, {plurale(x.voci, 'voce', 'voci')}. <button className="rt-p" onClick={() => togliImportazione(x)}>Annulla in blocco</button></p>)}</details></section>
            </aside>
        </>
    );
};
