// Visita e misure. Scrive gli stessi campi di sempre; la visita in sospeso (paziente.bozza) si riprende da dove era.
import React, { useMemo, useState } from 'react';
import { fotografia } from '../../logic/womenStatus';
import { CAMPI, controlla, daPliche, indici, METODI, misura, siti } from '../logic/corpo';
import { visiteMisurate } from '../logic/quadro';
import { etaAl, giornoBreve, it, num, oggiIso, sessoDi } from '../logic/base';
import { Area, Campo, Num, Pannello, Scelta } from '../ui/parti';

const f2 = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : '--');
const risultato = (fm, peso, densita, nome, conv) => ({ formula_densita: nome, formula_conv: conv, densita: densita ? densita.toFixed(4) : '--', fm_percent: f2(fm), fm_kg: f2((peso * fm) / 100), ffm_kg: f2(peso - (peso * fm) / 100) });
const eBia = (r) => /BIA/i.test(r?.formula_densita || '');

export const Visita = ({ p, visitaId, inizio, onChiudi, onSalva, onElimina, onBozza }) => {
    const vis = useMemo(() => visiteMisurate(p), [p]);
    const [v] = useState(() => (visitaId === 'ultima' ? vis[vis.length - 1]?.v : vis.find((x) => x.v.id === visitaId)?.v) || null);
    const altra = v ? [...vis].reverse().find((x) => x.v.id !== v.id && x.v.data <= v.data)?.v : vis[vis.length - 1]?.v;
    const prima = altra ? { peso: altra.peso, ...altra.dettagli } : {};
    const [data, setData] = useState(v?.data?.slice(0, 10) || oggiIso());
    const [nota, setNota] = useState(v?.note || '');
    const [d, setD] = useState(() => { const x = v ? { peso: v.peso, ...v.dettagli } : { ...(p.bozza || {}), ...(inizio || {}) }; if (!num(x.altezza)) x.altezza = prima.altezza || ''; return x; });
    const biaV = [v?.dettagli?.risultati_metodo_A, v?.dettagli?.risultati_metodo_B].find(eBia);
    const [bia, setBia] = useState(biaV ? num(biaV.fm_percent) : null);
    const [lati, setLati] = useState(() => CAMPI.some((c) => c.lati && (d[`${c.k}_sx`] || d[`${c.k}_dx`])));
    const [metodo, setMetodo] = useState(() => { const s = sessoDi(p); return ['jp7', 'jp3', 'dw4'].find((m) => siti(m, s).every((k) => num(d[k]) > 0 || num(prima[k]) > 0)) || 'jp3'; });
    const [tutte, setTutte] = useState(false);
    const [chiedi, setChiedi] = useState(false);
    const set = (k) => (x) => { const n = { ...d, [k]: x === null ? '' : String(x) }; setD(n); if (!v) onBozza(n); };

    const sesso = sessoDi(p), eta = etaAl(p, data);
    const plic = Object.keys(METODI).map((m) => daPliche(m, d, sesso, eta)).filter(Boolean);
    const scelto = plic.find((x) => x.metodo === metodo) || plic[0];
    const peso = num(d.peso), fm = scelto?.fm ?? bia;
    const I = indici({ peso, altezza: num(d.altezza), fm, vita: misura(d, 'cm_vita_min'), fianchi: misura(d, 'cm_fianchi_max') });
    const strani = controlla(d, prima);
    const pieno = CAMPI.some((c) => c.k !== 'altezza' && misura(d, c.k)) || bia > 0;
    const riga = (c, suf = '') => { const k = c.k + suf; return <Num key={k} nome={`${c.nome}${suf ? (suf === '_sx' ? ' sinistro' : ' destro') : ''}`} u={c.u} value={d[k]} onChange={set(k)} placeholder={misura(prima, c.k) ? it(misura(prima, c.k), 1) : ''} aria-invalid={strani.some((x) => x.k === k) || undefined} data-inizio={k === 'peso' ? '' : undefined} />; };

    const salva = (e) => {
        e?.preventDefault();
        if (!pieno) return;
        const { peso: _, note: __, ...resto } = d;
        // stessi risultati e stessa forma della Nuova visita: archivio, stampe e grafici li leggono già
        const senza = Object.fromEntries(Object.entries(resto).filter(([k]) => !k.startsWith('risultati_metodo_')));
        const conPliche = scelto && peso > 0 ? risultato(scelto.fm, peso, scelto.densita, scelto.nome, 'Siri') : null;
        const conBia = bia > 0 && peso > 0 ? risultato(bia, peso, null, 'BIA', 'N/A') : null;
        const altre = plic.filter((x) => x !== scelto)[0];
        const vecchi = v ? { a: v.dettagli?.risultati_metodo_A, b: v.dettagli?.risultati_metodo_B } : {};
        const toccate = !v || ['peso', ...CAMPI.filter((c) => c.gruppo === 'pliche').map((c) => c.k)].some((k) => String(d[k] ?? '') !== String((k === 'peso' ? v.peso : v.dettagli?.[k]) ?? '')) || bia !== (biaV ? num(biaV.fm_percent) : null);
        const A = toccate ? conPliche || conBia : vecchi.a, B = toccate ? (conPliche && conBia) || (altre && peso > 0 && !conBia ? risultato(altre.fm, peso, altre.densita, altre.nome, 'Siri') : null) : vecchi.b;
        onSalva({
            ...(v || { id: Date.now(), dietStatus: 'todo' }), data, note: nota, peso: peso || (v ? v.peso : ''),
            dettagli: { ...(v ? {} : fotografia(p)), ...senza, ...(peso ? { peso: String(peso) } : {}), ...(A ? { risultati_metodo_A: A } : {}), ...(B ? { risultati_metodo_B: B } : {}) },
        }, !v);
    };
    const servono = siti(metodo, sesso);

    return (
        <Pannello
            titolo={v ? `Visita del ${giornoBreve(v.data)}` : 'Nuova visita'} sotto={altra ? `In grigio i valori del ${giornoBreve(altra.data)}.` : 'Si riempie solo ciò che si misura.'} onChiudi={onChiudi}
            piede={<><button className="rt-b pieno" onClick={salva} disabled={!pieno}>Salva la visita</button>{v && (chiedi ? <button className="rt-b grave" onClick={() => onElimina(v)}>Sì, elimina la visita</button> : <button className="rt-b" onClick={() => setChiedi(true)}>Elimina</button>)}</>}
        >
            <form className="rt-modulo" onSubmit={salva}>
                <button type="submit" hidden />
                <Campo nome="Data"><input type="date" value={data} max={oggiIso()} onChange={(e) => e.target.value && setData(e.target.value)} /></Campo>
                <div className="rt-due"><Campo nome="Peso">{riga(CAMPI[0])}</Campo><Campo nome="Altezza">{riga(CAMPI[1])}</Campo></div>

                <h3>Circonferenze <button type="button" className="rt-t" aria-pressed={lati} onClick={() => setLati(!lati)}>{lati ? 'Un valore solo' : 'Destra e sinistra'}</button></h3>
                <div className="rt-due">{CAMPI.filter((c) => c.gruppo === 'circ').map((c) => <Campo key={c.k} nome={c.nome} className={c.lati && lati ? 'doppio' : ''}>{c.lati && lati ? <span className="rt-lati">{riga(c, '_sx')}{riga(c, '_dx')}</span> : riga(c)}</Campo>)}</div>

                <h3>Pliche</h3>
                <Scelta nome="Metodo" voci={[['jp3', 'Jackson–Pollock 3'], ['jp7', 'Jackson–Pollock 7'], ['dw4', 'Durnin–Womersley']]} value={metodo} onChange={setMetodo} />
                <div className="rt-due">{CAMPI.filter((c) => c.gruppo === 'pliche' && (tutte || servono.includes(c.k) || num(d[c.k]) > 0)).map((c) => <Campo key={c.k} nome={c.nome}>{riga(c)}</Campo>)}</div>
                <p className="rt-fonte">{METODI[metodo].fonte}. {!tutte && <button type="button" className="rt-t" onClick={() => setTutte(true)}>Mostra tutti i siti</button>}</p>
                {!eta && <p className="rt-fonte">Senza data di nascita la massa grassa da pliche non si calcola.</p>}

                <h3>BIA</h3>
                <div className="rt-due"><Campo nome="Massa grassa dall’apparecchio"><Num nome="Massa grassa da BIA" u="%" value={bia} onChange={setBia} /></Campo></div>

                {(fm > 0 || I.imc) && (
                    <dl className="rt-esito">
                        {plic.map((x) => <div key={x.metodo}><dt>Massa grassa, {x.nome}</dt><dd>{it(x.fm, 1)} %</dd></div>)}
                        {bia > 0 && <div><dt>Massa grassa, BIA</dt><dd>{it(bia, 1)} %</dd></div>}
                        {I.fmkg && <><div><dt>Massa grassa{plic.length ? `, ${scelto.nome}` : ''}</dt><dd>{it(I.fmkg, 1)} kg</dd></div><div><dt>Massa magra</dt><dd>{it(I.ffm, 1)} kg</dd></div></>}
                        {I.imc && <div><dt>IMC</dt><dd>{it(I.imc, 1)} kg/m²</dd></div>}
                        {I.ffmi && <div><dt>FFMI e FMI</dt><dd>{it(I.ffmi, 1)} e {it(I.fmi, 1)} kg/m²</dd></div>}
                        {I.whr && <div><dt>Vita/fianchi</dt><dd>{it(I.whr, 2)}</dd></div>}
                        {I.whtr && <div><dt>Vita/altezza</dt><dd>{it(I.whtr, 2)}</dd></div>}
                    </dl>
                )}
                {strani.length > 0 && <ul className="rt-strani">{strani.map((x) => <li key={x.k}>{x.testo}</li>)}</ul>}
                <Campo nome="Nota"><Area value={nota} onChange={setNota} righe={2} /></Campo>
            </form>
        </Pannello>
    );
};
