// Una visita: a sinistra le misure di prima, nel verde quelle che si stanno scrivendo, sulla stessa riga. In fondo ciò che se ne calcola.
import React, { useEffect, useState } from 'react';
import { biaDi, corpi, metodoDi, plicheDi, scriviVisita, togliVisita } from '../logic/visita';
import { campo, CAMPI, controlla, indici, METODI, misura, siti, tacche } from '../logic/corpo';
import { etaAl, giornoBreve, it, num, oggiIso, segno, sessoDi } from '../logic/base';
import { Area, Menu, Num, Sel } from '../ui/parti';
import { Tappe } from '../ui/Tappe';
import { Altro } from '../ui/icone';

const PRIME = ['peso', 'altezza', 'cm_vita_min', 'cm_fianchi_max', 'cm_torace', 'cm_collo'], ARTI = ['circ_braccio', 'circ_avambr', 'circ_coscia', 'circ_polpaccio'], PLICHE = CAMPI.filter((c) => c.gruppo === 'pliche').map((c) => c.k);
const INDICI = [['imc', 'IMC', 1, 'peso ÷ altezza²'], ['whtr', 'Vita/altezza', 2, 'vita ÷ altezza'], ['whr', 'Vita/fianchi', 2, 'vita ÷ fianchi'], ['ffm', 'Massa magra, kg', 1, 'peso × (1 − massa grassa)'], ['ffmi', 'FFMI', 1, 'massa magra ÷ altezza²'], ['fmi', 'FMI', 1, 'massa grassa ÷ altezza²']];
const ind = (c) => (c ? indici({ peso: c.peso, altezza: c.statura, fm: c.mg?.fm, vita: c.sue.cm_vita_min, fianchi: c.sue.cm_fianchi_max }) : {});

export const Visite = ({ p, scelta, scegli, modifica, avvisa, nasce, stretta }) => {
    const l = corpi(p), nuova = scelta === 'nuova' || !l.length, c = nuova ? null : l.find((x) => x.id === scelta) || l[l.length - 1], v = c?.v || null, d = v?.dettagli || {}, i = c ? l.indexOf(c) : l.length, [con, setCon] = useState(null);
    const prec = l.find((x) => String(x.id) === con && x !== c) || l[i - 1] || null, altre = l.filter((x) => x !== c), [lati, setLati] = useState(false), [corr, setCorr] = useState(false), [aperti, setAperti] = useState({}), sesso = sessoDi(p);
    useEffect(() => { setCorr(false); setCon(null); }, [c?.id]);
    const conLati = lati || ARTI.some((k) => num(d[`${k}_sx`]) || num(d[`${k}_dx`]));
    const scrivi = (patch, chiave) => { let id; modifica((q) => { const r = scriviVisita(q, v?.id ?? null, patch, nasce); id = r[1]; return r[0]; }, v ? 'Visita modificata' : 'Visita di oggi', chiave && `v${v?.id ?? 'n'}-${chiave}`); if (!v && id !== undefined) scegli(id); };
    const strani = v ? controlla({ ...d, peso: v.peso }, prec ? { ...prec.v.dettagli, peso: prec.v.peso } : {}) : [], cp = (k) => (k === 'peso' ? prec?.peso : prec && misura(prec.v.dettagli, k)), mio = (k) => (k === 'peso' ? num(d.peso) || num(v?.peso) : misura(d, k));
    const casella = (k, nome, u) => <Num nome={nome} u={u} data-inizio={k === 'peso' || undefined} autoFocus={k === 'peso' && nuova && !stretta} value={k === 'peso' ? num(d.peso) || num(v?.peso) : d[k]} aria-invalid={strani.some((x) => x.k === k) || undefined} onChange={(x) => scrivi({ [k]: x }, k)} />;
    const riga = (k) => { const f = campo(k), a = cp(k), b = mio(k), due = conLati && f.lati, strano = strani.find((x) => x.k === k); return <tr key={k}><th scope="row">{f.nome}{due ? <small> sinistro, destro</small> : null}</th><td>{a ? it(a, 1) : '–'}</td><td className="ora">{due ? <>{casella(`${k}_sx`, `${f.nome} sinistro`)}{casella(`${k}_dx`, `${f.nome} destro`)}</> : casella(k, `${f.gruppo === 'pliche' ? 'Plica ' : ''}${f.nome}`, f.u)}<span className="diff">{a && b && Math.abs(b - a) > 0.04 ? segno(b - a, 1) : ''}</span>{strano && <small className="strano">{strano.testo}</small>}</td></tr>; };
    const Gruppo = (id, nome, chiavi, extra) => { const su = id === 'prime' || aperti[id] || chiavi.some((k) => mio(k)) || (extra && biaDi(v)); return <tbody key={id}>{id !== 'prime' && <tr className="capo"><th colSpan={2}><h2>{nome}</h2></th><td className="ora">{!su && <button className="rt-p" onClick={() => setAperti({ ...aperti, [id]: true })}>Aggiungi</button>}</td></tr>}{su && chiavi.map(riga)}{su && extra}</tbody>; };
    const pl = v ? plicheDi(p, v) : [], metodo = metodoDi(v) || pl[0]?.metodo, I = ind(c), J = ind(prec), manca = Object.keys(METODI).map((k) => ({ k, via: siti(k, sesso).filter((s) => !(num(d[s]) > 0)) })).sort((a, b) => a.via.length - b.via.length)[0], qualcuna = PLICHE.some((k) => mio(k));
    const elimina = () => { if (!togliVisita(p, v)) return avvisa('Questa visita contiene un piano alimentare: prima si elimina il piano'); modifica((q) => togliVisita(q, v) || q, 'Visita eliminata'); return scegli(undefined); };
    const fonti = [...new Set(INDICI.map(([k]) => I[k] && tacche(k, sesso)?.fonte).filter(Boolean))], diOggi = c && String(v.data).slice(0, 10) === oggiIso();
    return (
        <>
            <Tappe nome="Visite" voci={l.filter((x) => !(diOggi && x === c)).map((x) => ({ id: x.id, t: x.t, nota: x.peso ? `${it(x.peso, 1)} kg` : '' }))} scelta={c?.id} scegli={scegli} nuovo={{ nome: 'Oggi', sotto: nuova || diOggi ? 'la stai scrivendo' : 'nuova visita', qui: nuova || diOggi, fai: () => scegli('nuova') }} />
            <div className="tutta rt-visita">
                <table>
                    <thead><tr><th><h1>{nuova || diOggi ? 'Visita di oggi' : `Visita del ${giornoBreve(c.t)}`}</h1></th><th>{prec ? altre.length > 1 ? <Sel nome="Confronta con" value={String(prec.id)} onChange={setCon} voci={altre.map((x) => [String(x.id), giornoBreve(x.t, false)])} /> : giornoBreve(prec.t, false) : ''}</th>
                        <th className="ora">{v && corr ? <input type="date" aria-label="Data della visita" value={String(v.data).slice(0, 10)} max={oggiIso()} onChange={(e) => e.target.value && scrivi({ data: e.target.value })} /> : <b>{c ? giornoBreve(c.t, false) : 'oggi'}</b>}{v && <Menu destra classe="rt-ic" titolo="Altro su questa visita" voci={[{ nome: 'Cambia la data', fai: () => setCorr(true) }, { nome: conLati ? 'Un valore solo per gli arti' : 'Destro e sinistro separati', fai: () => { setLati(!lati); setAperti({ ...aperti, arti: true }); } }, { nome: 'Elimina la visita', fai: elimina }]}><Altro /></Menu>}</th></tr></thead>
                    {Gruppo('prime', '', PRIME)}
                    {Gruppo('arti', 'Braccia e gambe', ARTI)}
                    {Gruppo('pliche', 'Pliche e bilancia', PLICHE, <tr key="bia"><th scope="row">Massa grassa da BIA</th><td>{biaDi(prec?.v) ? it(biaDi(prec.v), 1) : '–'}</td><td className="ora"><Num nome="Massa grassa da BIA" u="%" value={biaDi(v)} onChange={(x) => scrivi({ bia: x }, 'bia')} /></td></tr>)}
                    <tbody>
                        <tr className="capo"><th colSpan={2}><h2>Nota</h2></th><td className="ora"><Area aria-label="Nota della visita" placeholder={v ? 'Scrivi qui' : 'Prima una misura'} disabled={!v} value={v?.note || ''} righe={2} onChange={(t) => scrivi({ note: t }, 'nota')} /></td></tr>
                    </tbody>
                    {(pl.length > 0 || INDICI.some(([k]) => I[k])) && (
                        <tbody className="esiti">
                            <tr className="capo"><th colSpan={2}><h2>Calcolato</h2></th><td className="ora" /></tr>
                            {pl.map((x) => { const y = prec && plicheDi(p, prec.v).find((q) => q.metodo === x.metodo); return <tr key={x.metodo}><th scope="row">Massa grassa, {x.nome}</th><td>{y ? it(y.fm, 1) : ''}</td><td className="ora"><b>{it(x.fm, 1)}%</b>{pl.length > 1 && <button className="rt-p" aria-pressed={metodo === x.metodo} title={METODI[x.metodo].fonte} onClick={() => scrivi({ metodo: x.metodo })}>{metodo === x.metodo ? 'in uso' : 'usa questo'}</button>}</td></tr>; })}
                            {INDICI.filter(([k]) => I[k]).map(([k, n, dec, f]) => { const t = tacche(k, sesso); return <tr key={k}><th scope="row" title={f}>{n}{t && <small> riferimenti {t.v.map((x) => it(x, 2)).join(' e ')}</small>}</th><td>{J[k] ? it(J[k], dec) : ''}</td><td className="ora"><b>{it(I[k], dec)}</b><span className="diff">{J[k] && Math.abs(I[k] - J[k]) >= 0.5 / 10 ** dec ? segno(I[k] - J[k], dec) : ''}</span></td></tr>; })}
                        </tbody>
                    )}
                </table>
                <div className="note">
                    {qualcuna && !pl.length && <p>{etaAl(p) === null ? 'Senza data di nascita la massa grassa da pliche non si calcola.' : `Per ${METODI[manca.k].nome} ${manca.via.length === 1 ? 'manca' : 'mancano'}: ${manca.via.map((k) => campo(k).nome.toLowerCase()).join(', ')}.`}</p>}
                    {(fonti.length > 0 || pl.length > 0) && <p>{[pl.length && METODI[metodo]?.fonte, fonti.length && `Riferimenti: ${fonti.join('; ')}`].filter(Boolean).join('. ')}.</p>}
                </div>
            </div>
        </>
    );
};
