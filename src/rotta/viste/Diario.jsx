// Il diario del paziente: ciò che ha riportato (tratto vuoto) sopra ciò che era scritto quel giorno (tratto pieno, chiaro). Le note come le ha scritte.
import React, { useMemo, useState } from 'react';
import { descriviSerie, fattiDiario, giorniDiario, massimoCarico, valoriVoce } from '../logic/diario';
import { memoria } from '../logic/memoria';
import { dayTotals, nomePiano } from '../logic/dieta';
import { nomeScheda } from '../logic/scheda';
import { giornoBreve, giornoLungo, it, plurale } from '../logic/base';
import { Lato, RigaT, Tratto } from '../ui/tratti';
import { Chiudi } from '../ui/icone';

const vicino = (a, b) => { const n = (x) => String(x).toLowerCase(); return n(a) === n(b) || n(a).startsWith(n(b)) || n(b).startsWith(n(a)); };

const Cibo = ({ a, togli }) => {
    const [su, setSu] = useState(null), c = a.confronto, fuori = c ? c.fuori.map((v) => v.nome) : [], piano = c && c.piano.giorni.length === 1 ? c.piano.giorni[0].meals.map((m) => ({ n: m.title, k: dayTotals({ meals: [m] }).kcal })) : [];
    const scritto = (n) => piano.find((m) => vicino(m.n, n))?.k || 0, max = Math.max(...a.pasti.map((x) => x.tot.kcal), ...piano.map((x) => x.k), 1);
    return (
        <div className="rt-pasti">
            {a.pasti.map((x) => (
                <section key={x.nome} className={su === x.nome ? 'su' : ''}>
                    <RigaT className="testa" onClick={() => setSu(su === x.nome ? null : x.nome)} aperta={su === x.nome} sinistra={<>{x.nome}{x.ora && <small>{x.ora}</small>}</>} destra={<><b>{x.saltato && !x.voci.length ? 'saltato' : x.tot.calcolate ? `${it(x.tot.kcal)} kcal` : 'non calcolato'}</b>{su !== x.nome && <small>{x.saltato?.nota || x.voci.map((v) => v.nome.split(',')[0].toLowerCase()).join(', ')}{x.tot.calcolate && !x.tot.completo ? ` (${x.tot.calcolate} voci calcolate su ${x.tot.voci})` : ''}</small>}</>}>
                        <span className="rt-sopra">{scritto(x.nome) > 0 && <span className="sotto"><Tratto v={scritto(x.nome)} max={max} /></span>}<Tratto v={x.tot.kcal} max={max} tipo="vuoto" /></span>
                    </RigaT>
                    {su === x.nome && x.voci.map((v) => { const k = valoriVoce(v); return <RigaT key={v.id} className="voce" sinistra={<><span title={v.nota_testo}>{v.nome}</span>{(v.nota || fuori.includes(v.nome)) && <small>{[v.nota, fuori.includes(v.nome) && 'non è nel piano'].filter(Boolean).join(', ')}</small>}</>} destra={<><b>{v.grammi ? `${v.occhio ? 'circa ' : ''}${it(v.grammi)} g` : ''}</b><small>{k ? `${it(k.kcal)} kcal` : 'non calcolata'}</small><button className="rt-ic" aria-label={`Togli ${v.nome}`} onClick={() => togli(v.id)}><Chiudi size={16} /></button></>}>{k && <Tratto v={k.kcal} max={max} tipo="vuoto" fino />}</RigaT>; })}
                </section>
            ))}
            {c && <p className="rt-g">Piano in uso: {nomePiano(c.piano)}{c.media ? ' (media delle giornate)' : ''}.{c.nonRiportati.length > 0 ? ` Pasti del piano non riportati: ${c.nonRiportati.join(', ').toLowerCase()}.` : ''}{a.tot.occhio > 0 ? ` ${it(a.tot.occhio)} kcal vengono da quantità a occhio.` : ''}</p>}
        </div>
    );
};
const Sala = ({ a, togli }) => {
    const max = Math.max(...a.esercizi.flatMap(({ v, scritto }) => [massimoCarico(v.serie) || 0, scritto?.carico || 0]), 1);
    return (
        <div className="rt-pasti">
            <h2>{a.nome}{a.saltato ? <small> segnata come non fatta{a.saltato.nota ? `: ${a.saltato.nota}` : ''}</small> : <small> {[a.minuti && `${a.minuti} min`, a.rpe && `RPE ${it(a.rpe, 1)}`, a.volume > 0 && `volume ${it(a.volume)} kg`].filter(Boolean).join(', ')}</small>}</h2>
            {a.esercizi.map(({ v, scritto }) => { const k = massimoCarico(v.serie); return <RigaT key={v.id} className="voce es" sinistra={<><span title={v.nota_testo}>{v.nome}</span>{(v.nota || !v.riconosciuto) && <small>{[v.nota, !v.riconosciuto && 'non abbinato'].filter(Boolean).join(', ')}</small>}</>} destra={<><b>{descriviSerie(v.serie) || (v.km ? `${it(v.km, 1)} km` : 'serie non lette')}</b>{a.scheda && <small>{scritto ? `nella scheda ${descriviSerie(scritto.serie.map((s) => ({ reps: s.reps, kg: s.load })))}` : 'non è nella settimana'}</small>}<button className="rt-ic" aria-label={`Togli ${v.nome}`} onClick={() => togli(v.id)}><Chiudi size={16} /></button></>}><span className="rt-sopra">{scritto?.carico > 0 && <span className="sotto"><Tratto v={scritto.carico} max={max} /></span>}{k ? <Tratto v={k} max={max} tipo="vuoto" /> : null}</span></RigaT>; })}
            {a.scheda && <p className="rt-g">Scheda in uso: {nomeScheda(a.scheda)}{a.finita ? ' (settimane finite: confronto con l’ultima)' : ''}.</p>}
        </div>
    );
};

export const Diario = ({ p, scelto, setScelto, importa, togliImportazione, togliVoce }) => {
    const giorni = useMemo(() => giorniDiario(p), [p]), fatti = useMemo(() => fattiDiario(p, giorni), [p, giorni]), imp = memoria(p).diario.importazioni, [tutto, setTutto] = useState(false);
    if (!giorni.length) return <div className="rt-tre"><div className="sx" /><div className="centro"><p className="rt-invito">Il diario di {p.nome || 'questa persona'} è vuoto.<br />Incolla il testo nella riga qui sotto, così com’è scritto.</p><p className="rt-centra"><button className="rt-b" onClick={importa}>Apri un file o guarda il modello</button></p></div><div className="dx" /></div>;
    const g = giorni.find((x) => x.data === scelto) || giorni[0], t = g.alimenti?.tot, c = g.alimenti?.confronto;
    return (
        <div className="rt-tre">
            <div className="sx"><Lato nome="Giorni" voci={[...giorni].reverse().map((x) => ({ id: x.data, nome: giornoBreve(x.data, false), sotto: [x.alimenti && !x.alimenti.tot.completo && x.alimenti.tot.voci > 0 && 'parziale', x.allenamento && !x.allenamento.saltato && 'seduta', x.note.length > 0 && 'nota'].filter(Boolean).join(', '), v: x.alimenti?.tot.kcal || 0, tipo: 'vuoto' }))} scelto={g.data} onScegli={setScelto} /></div>
            <div className="centro">
                <header className="rt-capo">
                    <p className="rt-nome">{giornoLungo(g.data)}</p>
                    {t?.calcolate > 0 && <><p className="rt-grande">{it(t.kcal)}<small>kcal</small></p><p className="rt-g">{t.completo ? 'riportate dal paziente' : `somma parziale, ${t.calcolate} voci su ${t.voci}`}{c?.kcal ? `; il piano ne scrive ${it(c.kcal)}` : ''}</p></>}
                    {g.peso && <p className="rt-g">peso riportato {it(g.peso, 1)} kg</p>}
                </header>
                {g.note.map((n) => <blockquote key={n.id}>«{n.nota || n.nota_testo}»<cite>{[n.pasto || n.seduta, 'scritto dal paziente', n.tipo === 'grezzo' && 'riga non capita'].filter(Boolean).join(', ').toLowerCase()}</cite></blockquote>)}
                {g.alimenti && <Cibo key={g.data} a={g.alimenti} togli={togliVoce} />}
                {g.allenamento && <Sala a={g.allenamento} togli={togliVoce} />}
            </div>
            <div className="dx">
                <div className="rt-lato dx"><div className="rt-lato-az">
                    {fatti.slice(0, tutto ? 9 : 1).map((f) => <p key={f} className="rt-g">{f}</p>)}
                    <button className="rt-p" onClick={importa}>Importa altri giorni</button>
                    <button className="rt-p" aria-expanded={tutto} onClick={() => setTutto(!tutto)}>{tutto ? 'Meno' : 'Fatti e importazioni'}</button>
                    {tutto && imp.map((i) => <p key={i.id} className="rt-g">{giornoBreve(i.quando)}, da {i.formato}{i.file ? ` («${i.file}»)` : ''}, {plurale(i.voci, 'voce', 'voci')} <button className="rt-p" onClick={() => togliImportazione(i)}>Annulla in blocco</button></p>)}
                </div></div>
            </div>
        </div>
    );
};
