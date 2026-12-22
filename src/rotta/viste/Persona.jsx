// La persona: la figura fatta con le sue misure, il peso come suolo, la giornata e la seduta ai lati se esistono.
// Toccando la figura si aprono i valori accanto ai tratti: si legge, si corregge e si misura nello stesso posto.
import React, { useMemo, useState } from 'react';
import { Figura, STATURA } from '../ui/Figura';
import { Lato, macro, Tratto } from '../ui/tratti';
import { Area, Menu, Num } from '../ui/parti';
import { Altro } from '../ui/icone';
import { useMisura } from '../ui/moto';
import { useCompact } from '../../hooks/useCompact';
import { biaDi, corpi, metodoDi, plicheDi, scriviVisita, togliVisita, visitaDiOggi } from '../logic/visita';
import { campo, controlla, indici, METODI, misura, siti, tacche } from '../logic/corpo';
import { variazione } from '../logic/quadro';
import { dayTotals, inVigore, pianiDieta } from '../logic/dieta';
import { isWorkSet, nomeScheda, schedaScelta } from '../logic/scheda';
import { kcalEsterno, memoria } from '../logic/memoria';
import { etaAl, giornoBreve, it, ms, num, oggiIso, segno, sessoDi, SETTIMANA } from '../logic/base';

const Giornata = ({ p, oggi, vai }) => {
    const l = pianiDieta(p), x = inVigore(l, oggi) || l[l.length - 1], est = memoria(p).esterni.filter((e) => e.ambito === 'dieta').pop();
    if (!x && !est) return null;
    if (!x || (est && ms(est.da) > x.t)) {
        const k = kcalEsterno(est).kcal;
        return <button className="rt-mini sx" onClick={() => vai('esterno', est.id)}><span className="d"><Tratto v={1} max={1} tipo="tratt" /></span><b>{k ? <>{it(k)} <small>kcal</small></> : est.regime || 'Alimentazione'}</b><small>dato esterno, dal {giornoBreve(est.da, false)}</small></button>;
    }
    const pasti = (x.giorni[0]?.meals || []).map((m) => dayTotals({ meals: [m] })).filter((t) => t.kcal > 0), max = Math.max(...pasti.map((t) => t.kcal), 1);
    return (
        <button className="rt-mini sx" onClick={() => vai('cibo', x.id)}>
            <span className="d">{pasti.length ? pasti.map((t, i) => <Tratto key={i} parti={macro(t)} max={max} />) : <Tratto parti={x.macro ? [{ v: x.macro.p, tono: 'p' }, { v: x.macro.c, tono: 'c' }, { v: x.macro.f, tono: 'f' }] : [{ v: 1 }]} max={100} />}</span>
            <b>{x.kcal ? <>{it(x.kcal)} <small>kcal</small></> : 'Piano'}</b><small>{x.nome || 'Piano alimentare'}</small><small>{x.bozza ? 'da finire' : `dal ${giornoBreve(x.t, false)}`}</small>
        </button>
    );
};
const Seduta = ({ p, oggi, vai }) => {
    const x = schedaScelta(p), est = memoria(p).esterni.filter((e) => e.ambito === 'allenamento').pop();
    if ((!x || (x.vuota && !x.bozza)) && !est) return null;
    if (!x || (est && ms(est.da) > x.t)) {
        const n = Math.min(7, Math.round(num(est.sedute) || 1));
        return <button className="rt-mini dx" onClick={() => vai('esterno', est.id)}><span className="d">{Array.from({ length: n }, (_, i) => <Tratto key={i} v={1} max={1} tipo="tratt" />)}</span><b>{num(est.sedute) > 0 ? <>{it(num(est.sedute), 1)} <small>{num(est.sedute) === 1 ? 'seduta' : 'sedute'}</small></> : est.tipo || 'Allenamento'}</b><small>dato esterno, dal {giornoBreve(est.da, false)}</small></button>;
    }
    const qui = Math.floor((oggi - x.t) / SETTIMANA), i = Math.max(0, Math.min(x.weeks.length - 1, qui)), w = x.weeks[i], g = w.days.find((d) => d.exercises.some((e) => e.name)) || w.days[0];
    const serie = (g?.exercises || []).flatMap((e, j) => e.sets.filter(isWorkSet).map((s) => ({ j, kg: num(s.load) || 0 }))).slice(0, 18), max = Math.max(...serie.map((s) => s.kg), 1);
    return (
        <button className="rt-mini dx" onClick={() => vai('lavoro', x.id)}>
            <span className="d serie">{serie.map((s, k) => <span key={k} className={k && serie[k - 1].j !== s.j ? 'stacco' : ''}><Tratto v={s.kg || max * 0.16} max={max} fino={!s.kg} /></span>)}</span>
            <b>{w.days.length} <small>{w.days.length === 1 ? 'seduta' : 'sedute'}</small></b><small>{nomeScheda(x)}</small><small>{x.weeks.length > 1 && qui === i ? `settimana ${i + 1} di ${x.weeks.length}` : `dal ${giornoBreve(x.t, false)}`}</small>
        </button>
    );
};

// dove stanno le etichette: lato e altezza (frazione della statura); per le pliche anche il punto sulla figura
const POSTI = {
    circ: { cm_collo: ['dx', 0.14], cm_torace: ['dx', 0.25], cm_vita_min: ['dx', 0.375], cm_fianchi_max: ['dx', 0.485], circ_braccio: ['sx', 0.25], circ_avambr: ['sx', 0.375], circ_coscia: ['sx', 0.575], circ_polpaccio: ['sx', 0.765] },
    pliche: { pl_pettorale: ['dx', 0.2, 0.05, 0.235], pl_ascellare: ['dx', 0.29, 0.082, 0.28], pl_addome: ['dx', 0.38, 0.025, 0.42], pl_sovrailiaca: ['dx', 0.47, 0.066, 0.45], pl_coscia: ['dx', 0.6, 0.052, 0.6], pl_sottoscap: ['sx', 0.2, -0.05, 0.25], pl_bicipite: ['sx', 0.29, -0.128, 0.26], pl_tricipite: ['sx', 0.38, -0.136, 0.29], pl_polpaccio: ['sx', 0.765, -0.052, 0.765] },
};

const Indici = ({ c, p }) => {
    const d = c.v?.dettagli || {}, I = indici({ peso: c.peso, altezza: c.statura, fm: c.mg?.fm, vita: misura(d, 'cm_vita_min'), fianchi: misura(d, 'cm_fianchi_max') });
    const righe = [['imc', 'IMC', 1, 40, 'peso ÷ altezza²'], ['whtr', 'Vita/altezza', 2, 0.8, 'vita ÷ altezza'], ['whr', 'Vita/fianchi', 2, 1.3, 'vita ÷ fianchi'], ['ffmi', 'FFMI', 1, 40, 'massa magra ÷ altezza²'], ['fmi', 'FMI', 1, 40, 'massa grassa ÷ altezza²']].filter(([k]) => I[k]);
    if (!righe.length) return <p className="rt-g">Servono peso e altezza.</p>;
    const fonti = [...new Set(righe.map(([k]) => tacche(k, sessoDi(p))?.fonte).filter(Boolean))];
    return (
        <div className="rt-indici">
            {righe.map(([k, n, dec, max, f]) => { const t = tacche(k, sessoDi(p)); return <div key={k} title={f}><span>{n}</span><b>{it(I[k], dec)}</b><span className="rt-tacche"><Tratto v={I[k]} max={max} fino />{t?.v.map((x) => <React.Fragment key={x}><i style={{ left: `${50 - (x / max) * 50}%` }} /><i style={{ left: `${50 + (x / max) * 50}%` }} /></React.Fragment>)}</span>{t && <small>{t.v.map((x) => it(x, 2)).join('  ')}</small>}</div>; })}
            {fonti.length > 0 && <p className="rt-g">Le tacche sono riferimenti pubblicati: {fonti.join('; ')}.</p>}
        </div>
    );
};

export const Persona = ({ p, oggi, inds, v, setV, bozza, modifica, vai, avvisa }) => {
    const stretta = useCompact(767), [box, m] = useMisura(), sesso = sessoDi(p), l = corpi(p), ult = l[l.length - 1] || null, vuoto = { id: null, v: null, sue: {}, note: ult?.note || {}, statura: ult?.statura || null, peso: null, mg: null };
    const aperta = !!v.aperta, scelta = aperta && v.visita ? (v.visita === 'nuova' ? null : l.find((x) => x.id === v.visita) || ult) : aperta && !l.length ? null : ult;
    const base = scelta || vuoto, set = v.set || 'circ', [corr, setCorr] = useState(false);
    // ciò che si sta scrivendo nella riga si vede subito sulla figura
    const live = bozza && Object.keys(bozza).length ? (() => {
        const lati = Object.fromEntries(Object.entries(bozza).map(([k, x]) => [k.replace(/_(dx|sx)$/, ''), x]));
        const sue = Object.fromEntries(Object.entries(lati).filter(([k]) => POSTI.circ[k])), da = visitaDiOggi(p) ? ult : vuoto;
        return { ...da, sue: { ...da.sue, ...sue }, note: { ...da.note, ...sue }, statura: lati.altezza || da.statura, peso: lati.peso || da.peso || ult?.peso || null, mg: lati.peso ? null : da.mg || ult?.mg };
    })() : null;
    const c = live || base, i = l.indexOf(scelta), rif = l.find((x) => x.t === v.da) || l[0] || null, conRif = rif && (rif.t < (c.t ?? Infinity)) ? rif : null;
    const h = stretta && aperta ? 380 : Math.max(200, Math.min(m.h || 520, stretta ? 420 : 720, stretta ? 420 : (m.w || 620) * 1.45)), su = Math.max(0, (m.h || h) - h), W = Math.max(150, h * 0.4);

    const peso = inds.find((x) => x.id === 'peso'), mis = peso && { ...peso, punti: peso.punti.filter((x) => x.origine !== 'paziente') }, soloRip = !c.peso && peso?.punti[peso.punti.length - 1];
    const vp = mis?.punti.length && c.t ? variazione(mis, conRif?.t ?? c.t, c.t) : null, delta = live ? (ult?.peso && c.peso ? c.peso - ult.peso : null) : vp?.delta ?? null;
    const vita = !aperta && c.note.cm_vita_min, prima = live ? ult : conRif, dv = vita && prima?.note.cm_vita_min ? vita - prima.note.cm_vita_min : null;

    // ---- scrivere: la visita di oggi nasce con il primo valore ----
    const visita = scelta?.v || null, d = visita?.dettagli || {};
    const scrivi = (patch, chiave) => { let id; modifica((q) => { const r = scriviVisita(q, visita?.id ?? null, patch, v.nasce); id = r[1]; return r[0]; }, visita ? 'Visita modificata' : 'Visita di oggi', chiave && `v${visita?.id ?? 'n'}-${chiave}`); if (!visita && id !== undefined) setV({ visita: id }); };
    const prec = i > 0 ? l[i - 1] : scelta ? null : ult, strani = aperta && visita ? controlla({ ...d, peso: visita.peso }, prec ? { ...prec.v.dettagli, peso: prec.v.peso } : {}) : [];
    const casella = (k, nome, extra = {}) => <Num nome={nome} value={k === 'peso' ? num(d.peso) || num(visita?.peso) : d[k]} placeholder={prec ? it(k === 'peso' ? prec.peso : misura(prec.v.dettagli, k), 1).replace('—', '') : ''} aria-invalid={strani.some((x) => x.k === k) || undefined} onChange={(x) => scrivi({ [k]: x }, k)} {...extra} />;
    const diff = (k) => { const a = misura(d, k), b = conRif && misura(conRif.v.dettagli, k); return a && b && conRif !== scelta && Math.abs(a - b) > 0.04 ? <em>{segno(a - b, 1)}</em> : null; };
    const metodo = metodoDi(visita), pl = aperta && set === 'pliche' ? plicheDi(p, visita) : [];
    const manca = Object.keys(METODI).map((k) => ({ k, via: siti(k, sesso).filter((s) => !(num(d[s]) > 0)) })).sort((a, b) => a.via.length - b.via.length)[0];
    const elimina = () => { if (!togliVisita(p, visita)) { avvisa('Questa visita contiene un piano alimentare: prima si elimina il piano'); return; } modifica((q) => togliVisita(q, visita) || q, 'Visita eliminata'); setV({ visita: undefined }); };
    const nuova = () => { const o = visitaDiOggi(p); setV({ visita: o && l.some((x) => x.id === o.id) ? o.id : 'nuova', nasce: Date.now() }); };
    const magra = c.mg && c.peso ? (c.peso * (100 - c.mg.fm)) / 100 : null;

    return (
        <div className={`rt-tre persona ${aperta ? 'aperta' : ''}`}>
            <div className="sx">
                {aperta ? (
                    <Lato nome="Visite" voci={[...l.map((x) => ({ id: x.id, nome: giornoBreve(x.t), sotto: x.peso ? `${it(x.peso, 1)} kg` : '', v: x.peso })), ...(scelta ? [] : [{ id: 'nuova', nome: 'Oggi', sotto: 'nuova visita' }])]} scelto={scelta?.id ?? 'nuova'} onScegli={(id) => setV({ visita: id })}>
                        {scelta && <button className="rt-p" onClick={nuova}>Nuova visita</button>}
                    </Lato>
                ) : <Giornata p={p} oggi={oggi} vai={vai} />}
            </div>

            <div className="centro">
                <div className="rt-corpo-figura" ref={box}>
                    <button className="rt-tocca" onClick={() => setV({ aperta: !aperta, visita: undefined })} aria-expanded={aperta} aria-label={aperta ? 'Chiudi le misure' : `Apri le misure di ${p.nome || 'questa persona'}`} style={{ width: W, height: h }}>
                        <Figura corpo={c} rif={live ? ult : conRif} sesso={sesso} h={h} segni={!(aperta && set === 'pliche')}>
                            {aperta && set === 'pliche' && Object.entries(POSTI.pliche).map(([k, [, , x, y]]) => num(d[k]) > 0 && <path key={k} className="plica" d={`M${x * h - (num(d[k]) / 20 / (c.statura || STATURA)) * h} ${y * h}h${(num(d[k]) / 10 / (c.statura || STATURA)) * h}`} />)}
                        </Figura>
                    </button>
                    {vita && <p className="rt-voce" style={{ top: su + h * 0.385, left: `calc(50% + ${h * 0.215}px)` }}><b>{it(vita, 1)}</b> vita{dv && Math.abs(dv) > 0.04 ? <em>{segno(dv, 1)}</em> : ''}</p>}
                    {aperta && POSTI[set] && Object.entries(POSTI[set]).map(([k, [lato, y]]) => { const f = campo(k), lati = f.lati && (num(d[`${k}_sx`]) || num(d[`${k}_dx`])); return (
                        <label key={k} className={`rt-eti ${lato}`} style={{ top: su + h * y, [lato === 'dx' ? 'left' : 'right']: `calc(50% + ${h * 0.2}px)` }}>
                            {lati ? <span className="due">{casella(`${k}_sx`, `${f.nome} sinistro`)}{casella(`${k}_dx`, `${f.nome} destro`)}</span> : casella(k, `${set === 'pliche' ? 'Plica ' : ''}${f.nome}`)}<span>{f.nome.replace('Sottoscapolare', 'Sottoscap.').replace(stretta ? 'Avambraccio' : '~', 'Avambr.').replace(stretta ? ' media' : '~', '').toLowerCase()}{diff(k)}</span>
                        </label>
                    ); })}
                    {aperta && <label className="rt-eti alto" style={{ top: su + 6, left: `calc(50% + ${h * 0.09}px)` }}>{casella('altezza', 'Altezza')}<span>altezza</span></label>}
                </div>
                <div className="rt-suolo">
                    {c.peso ? <Tratto parti={magra ? [{ v: magra }, { v: c.peso - magra, tono: 'f' }] : null} v={c.peso} max={Math.max(c.peso, conRif?.peso || 0)} rif={magra ? null : conRif?.peso} /> : <span className="rt-attesa" />}
                    {magra && <p className="rt-capi"><span>{it(magra, 1)} magra</span><span>{it(c.peso - magra, 1)} grassa</span></p>}
                    {aperta && !live ? <span className="rt-grande">{casella('peso', 'Peso', { largo: true, autoFocus: !scelta })}<small>kg</small></span>
                        : c.peso ? <p className="rt-grande">{it(c.peso, 1)}<small>kg</small></p>
                            : soloRip ? <p className="rt-grande">{it(soloRip.v, 1)}<small>kg</small></p> : <p className="rt-invito">Scrivi qui sotto la prima misura, per esempio<br /><b>peso 72,5 altezza 168 vita 80</b></p>}
                    {soloRip && !c.peso && <p className="rt-g">riportato dal paziente il {giornoBreve(soloRip.t, false)}</p>}
                    {delta !== null && c.peso && (live || conRif) ? <button className="rt-delta" onClick={() => vai('tempo')}>{Math.abs(delta) < 0.05 ? 'invariato' : `${segno(delta, 1)} kg`} dal {giornoBreve(live ? ult.t : (vp?.a?.t ?? conRif.t))}</button> : null}
                </div>
            </div>

            <div className="dx">
                {aperta ? (
                    <div className="rt-lato dx">
                        <ol>{[['circ', 'Circonferenze', 'cm'], ['pliche', 'Pliche', 'mm'], ['indici', 'Indici', '']].map(([k, n, u]) => <li key={k}><button aria-current={set === k ? 'true' : undefined} onClick={() => setV({ set: k })}><span><b>{n}</b>{u && <small>{u}</small>}</span></button></li>)}</ol>
                        {set === 'pliche' && (
                            <div className="rt-lato-az">
                                {pl.map((x) => <button key={x.metodo} className="rt-metodo" aria-pressed={(metodo || pl[0].metodo) === x.metodo} onClick={() => scrivi({ metodo: x.metodo })} title={METODI[x.metodo].fonte}><b>{it(x.fm, 1)}%</b><small>{x.nome}</small></button>)}
                                {!pl.length && <p className="rt-g">{etaAl(p) === null ? 'Senza data di nascita la massa grassa da pliche non si calcola.' : `${METODI[manca.k].nome}: ${manca.via.length === 1 ? 'manca' : 'mancano'} ${manca.via.map((k) => campo(k).nome.toLowerCase()).join(', ')}.`}</p>}
                                <label className="rt-inriga"><span>BIA</span><Num nome="Massa grassa da BIA" u="%" value={biaDi(visita)} onChange={(x) => scrivi({ bia: x }, 'bia')} /></label>
                                {pl.length > 0 && <p className="rt-g">{METODI[metodo || pl[0].metodo]?.fonte}.</p>}
                            </div>
                        )}
                        {set === 'indici' && <Indici c={c} p={p} />}
                        {set === 'circ' && visita && <Area aria-label="Nota della visita" placeholder="Nota della visita" value={visita.note} onChange={(t) => scrivi({ note: t }, 'nota')} />}
                        {strani.length > 0 && <div className="rt-g">{strani.slice(0, 3).map((x) => <p key={x.k}>{x.testo}</p>)}</div>}
                        {visita && <div className="rt-lato-az">{corr && <input type="date" aria-label="Data della visita" value={String(visita.data).slice(0, 10)} max={oggiIso()} onChange={(e) => e.target.value && scrivi({ data: e.target.value })} />}<Menu destra={false} classe="rt-ic" titolo="Azioni sulla visita" voci={[{ nome: 'Cambia la data', fai: () => setCorr(true) }, { nome: 'Confronta le altre con questa', fai: () => setV({ da: scelta.t }) }, { nome: 'Elimina la visita', grave: true, fai: elimina }]}><Altro /></Menu></div>}
                    </div>
                ) : <Seduta p={p} oggi={oggi} vai={vai} />}
            </div>
        </div>
    );
};
