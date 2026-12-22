// Le misure di una visita accanto a quelle di un'altra data. Ciò che si scrive compare subito sulla linea.
import React, { useEffect, useState } from 'react';
import { biaDi, corpi, metodoDi, plicheDi, scriviVisita, togliVisita } from '../logic/visita';
import { campo, CAMPI, controlla, indici, METODI, misura, siti, tacche } from '../logic/corpo';
import { etaAl, giornoBreve, it, num, oggiIso, segno, sessoDi } from '../logic/base';
import { Area, Menu, Num, Sel } from '../ui/parti';
import { Altro } from '../ui/icone';

const CIRC = ['peso', 'altezza', 'cm_vita_min', 'cm_fianchi_max', 'cm_torace', 'cm_collo'], ARTI = ['circ_braccio', 'circ_avambr', 'circ_coscia', 'circ_polpaccio'], PLICHE = CAMPI.filter((c) => c.gruppo === 'pliche').map((c) => c.k);
const INDICI = [['imc', 'IMC', 1, 'peso ÷ altezza²'], ['whtr', 'Vita/altezza', 2, 'vita ÷ altezza'], ['whr', 'Vita/fianchi', 2, 'vita ÷ fianchi'], ['ffm', 'Massa magra, kg', 1, 'peso × (1 − massa grassa)'], ['ffmi', 'FFMI', 1, 'massa magra ÷ altezza²'], ['fmi', 'FMI', 1, 'massa grassa ÷ altezza²']];
const ind = (c) => (c ? indici({ peso: c.peso, altezza: c.statura, fm: c.mg?.fm, vita: c.sue.cm_vita_min, fianchi: c.sue.cm_fianchi_max }) : {});

export const Misure = ({ p, scelta, scegli, da, modifica, avvisa, nasce, stretta }) => {
    const l = corpi(p), nuova = scelta === 'nuova' || !l.length, c = nuova ? null : l.find((x) => x.id === scelta) || l[l.length - 1], v = c?.v || null, d = v?.dettagli || {};
    const i = c ? l.indexOf(c) : l.length, prec = l.find((x) => da && x.t === da && x !== c) || l[i - 1] || null, [lati, setLati] = useState(false), [corr, setCorr] = useState(false), sesso = sessoDi(p);
    useEffect(() => setCorr(false), [c?.id]);
    const conLati = lati || ARTI.some((k) => num(d[`${k}_sx`]) || num(d[`${k}_dx`]));
    const scrivi = (patch, chiave) => { let id; modifica((q) => { const r = scriviVisita(q, v?.id ?? null, patch, nasce); id = r[1]; return r[0]; }, v ? 'Visita modificata' : 'Visita di oggi', chiave && `v${v?.id ?? 'n'}-${chiave}`); if (!v && id !== undefined) scegli(id); };
    const strani = v ? controlla({ ...d, peso: v.peso }, prec ? { ...prec.v.dettagli, peso: prec.v.peso } : {}) : [], cp = (k) => (k === 'peso' ? prec?.peso : prec && misura(prec.v.dettagli, k)), mio = (k) => (k === 'peso' ? num(d.peso) || num(v?.peso) : misura(d, k));
    const casella = (k, nome) => <Num nome={nome} autoFocus={k === 'peso' && nuova && !stretta} value={k === 'peso' ? num(d.peso) || num(v?.peso) : d[k]} aria-invalid={strani.some((x) => x.k === k) || undefined} onChange={(x) => scrivi({ [k]: x }, k)} />;
    const riga = (k) => { const f = campo(k), a = cp(k), b = mio(k), due = conLati && f.lati; return <tr key={k}><th scope="row">{f.nome}<small>{f.u}</small></th><td>{a ? it(a, 1) : '–'}</td><td className={due ? 'due' : ''}>{due ? <>{casella(`${k}_sx`, `${f.nome} sinistro`)}{casella(`${k}_dx`, `${f.nome} destro`)}</> : casella(k, `${f.gruppo === 'pliche' ? 'Plica ' : ''}${f.nome}`)}</td><td>{a && b && Math.abs(b - a) > 0.04 ? segno(b - a, 1) : ''}</td></tr>; };
    const Testa = ({ nome }) => <thead><tr><th>{nome}</th><th>{prec ? giornoBreve(prec.t, false) : 'prima'}</th><th>{c ? giornoBreve(c.t, false) : 'oggi'}</th><th /></tr></thead>;
    const pl = v ? plicheDi(p, v) : [], metodo = metodoDi(v) || pl[0]?.metodo, I = ind(c), J = ind(prec), manca = Object.keys(METODI).map((k) => ({ k, via: siti(k, sesso).filter((s) => !(num(d[s]) > 0)) })).sort((a, b) => a.via.length - b.via.length)[0];
    const elimina = () => { if (!togliVisita(p, v)) return avvisa('Questa visita contiene un piano alimentare: prima si elimina il piano'); modifica((q) => togliVisita(q, v) || q, 'Visita eliminata'); return scegli(undefined); };
    const fonti = [...new Set(INDICI.map(([k]) => I[k] && tacche(k, sesso)?.fonte).filter(Boolean))];
    return (
        <div className="rt-misura">
            <header className="rt-testa">
                <Sel nome="Visita" value={nuova ? 'nuova' : String(c.id)} onChange={(x) => scegli(x === 'nuova' ? 'nuova' : l.find((y) => String(y.id) === x)?.id)} voci={[...[...l].reverse().map((x) => [String(x.id), `Visita del ${giornoBreve(x.t)}`]), ...(nuova ? [['nuova', 'Visita di oggi']] : [])]} />
                {v && corr && <input type="date" aria-label="Data della visita" value={String(v.data).slice(0, 10)} max={oggiIso()} onChange={(e) => e.target.value && scrivi({ data: e.target.value })} />}
                {!nuova && <button className="rt-p" onClick={() => scegli('nuova')}>Nuova visita</button>}
                {v && <Menu destra classe="rt-ic" titolo="Azioni sulla visita" voci={[{ nome: 'Cambia la data', fai: () => setCorr(true) }, { nome: conLati ? 'Un valore solo per gli arti' : 'Destro e sinistro separati', fai: () => setLati(!lati) }, { nome: 'Elimina la visita', grave: true, fai: elimina }]}><Altro /></Menu>}
                {strani.length > 0 && <p className="rt-g">{strani.slice(0, 2).map((x) => x.testo).join('. ')}.</p>}
            </header>
            <div className="rt-tavole">
                <table><Testa nome="Corpo" /><tbody>{CIRC.map(riga)}{ARTI.map(riga)}</tbody></table>
                <table><Testa nome="Pliche" /><tbody>{PLICHE.map(riga)}<tr><th scope="row">BIA<small>% grasso</small></th><td>{biaDi(prec?.v) ? it(biaDi(prec.v), 1) : '–'}</td><td><Num nome="Massa grassa da BIA" value={biaDi(v)} onChange={(x) => scrivi({ bia: x }, 'bia')} /></td><td /></tr></tbody></table>
                <div className="esiti">
                    <h2>Calcolato</h2>
                    <dl>
                        {pl.map((x) => <div key={x.metodo}><dt><button className="rt-metodo" aria-pressed={metodo === x.metodo} title={METODI[x.metodo].fonte} onClick={() => scrivi({ metodo: x.metodo })}>{x.nome}</button></dt><dd>{it(x.fm, 1)}%</dd></div>)}
                        {INDICI.filter(([k]) => I[k]).map(([k, n, dec, f]) => { const t = tacche(k, sesso); return <div key={k}><dt title={f}>{n}{t && <small>riferimenti {t.v.map((x) => it(x, 2)).join(', ')}</small>}</dt><dd>{it(I[k], dec)}{J[k] && Math.abs(I[k] - J[k]) >= 0.5 / 10 ** dec ? <small>{segno(I[k] - J[k], dec)}</small> : null}</dd></div>; })}
                    </dl>
                    {!pl.length && <p className="rt-g">{etaAl(p) === null ? 'Senza data di nascita la massa grassa da pliche non si calcola.' : `Per ${METODI[manca.k].nome} ${manca.via.length === 1 ? 'manca' : 'mancano'}: ${manca.via.map((k) => campo(k).nome.toLowerCase()).join(', ')}.`}</p>}
                    {(fonti.length > 0 || pl.length > 0) && <p className="rt-g">{[pl.length && METODI[metodo]?.fonte, fonti.length && `Riferimenti: ${fonti.join('; ')}`].filter(Boolean).join('. ')}.</p>}
                    <h2>Nota della visita</h2>
                    <Area aria-label="Nota della visita" placeholder={v ? 'Scrivi qui' : 'Prima una misura, poi la nota'} disabled={!v} value={v?.note || ''} righe={2} onChange={(t) => scrivi({ note: t }, 'nota')} />
                </div>
            </div>
        </div>
    );
};
