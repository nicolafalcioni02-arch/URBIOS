// Nel tempo: ogni indicatore è una colonna di tratti, tutte sulla stessa scala di date, dalla prima in alto all'ultima in basso.
// Si tocca una data e ogni differenza si misura da lì. Si tocca una colonna e compaiono i suoi valori; con due si possono sovrapporre.
import React, { useMemo, useState } from 'react';
import { barre, ORIGINI, variazione, visibili } from '../logic/quadro';
import { cronaca, osservazioni, uDelta } from '../logic/fatti';
import { memoria } from '../logic/memoria';
import { giornoBreve, it, ms, plurale, segno } from '../logic/base';
import { Menu } from '../ui/parti';
import { Tratto } from '../ui/tratti';
import { useMisura } from '../ui/moto';

// cinque colonne bastano per cominciare; le altre sono in «Colonne»
const PRIME = ['peso', 'fm', 'vita', 'kcal', 'volume', 'ffm'], posto = (x) => { const i = PRIME.indexOf(x.id); return i < 0 ? 9 : i; };
const TIPO = { paziente: 'vuoto', esterno: 'tratt' };

// le date con un evento hanno il loro posto; il resto cade fra l'una e l'altra in proporzione
const scalaDate = (date, alto, PASSO) => { // PASSO: distanza minima fra due date scritte
    const a = date[0], b = date[date.length - 1], y = [];
    const resto = Math.max(0, alto - PASSO * (date.length - 1)); // prima il posto per scriverle tutte, poi le distanze vere
    date.forEach((t, i) => y.push(i ? y[i - 1] + PASSO + ((t - date[i - 1]) / (b - a || 1)) * resto : 0));
    const tot = y[y.length - 1] || 0;
    return { tot, di: (t) => { if (t <= a) return 0; for (let i = 1; i < date.length; i++) if (t <= date[i]) return y[i - 1] + ((t - date[i - 1]) / (date[i] - date[i - 1])) * (y[i] - y[i - 1]); return tot; } };
};

const Colonna = ({ ind, sopra, di, tot, da, oggi, attiva, onTocca, obiettivo }) => {
    // in testa vale ciò che è misurato o scritto; il riportato dal paziente resta nella colonna, col tratto vuoto
    const veri = ind.punti.filter((q) => q.origine !== 'paziente'), x = variazione(veri.length ? { ...ind, punti: veri } : ind, da, oggi);
    const ultimo = veri[veri.length - 1] || ind.punti[ind.punti.length - 1], max = Math.max(...ind.punti.map((q) => q.v), obiettivo?.valore || 0), altro = sopra ? Math.max(...sopra.punti.map((q) => q.v)) : 0, pari = sopra?.unita === ind.unita, M = pari ? Math.max(max, altro) : max, maxS = pari ? M : altro;
    const rif = x?.a?.v, scritti = [];
    // i numeri non si accavallano mai: quelli troppo vicini restano nel tratto
    [...ind.punti].reverse().forEach((q) => { const y = di(q.t); if (!scritti.some((s) => Math.abs(s - y) < 22)) scritti.push(y); });
    const u = ind.punti[ind.punti.length - 1];
    return (
        <button className={`rt-col ${attiva ? 'attiva' : ''}`} aria-pressed={attiva} onClick={onTocca} aria-label={`${ind.nome}: ${it(u.v, ind.dec)} ${ind.unita}`}>
            <span className="capo"><small>{ind.nome}{sopra ? <i> e {sopra.nome.toLowerCase()}</i> : ''}</small><b>{it((x?.fino || x?.b || u).v, ind.dec)}<small> {ind.unita}</small></b><em>{x?.a && Math.abs(x.delta) >= 0.5 * 10 ** -ind.dec ? `${segno(x.delta, ind.dec)}${uDelta(ind)}${x.fino ? ` al ${giornoBreve(x.fino.t, false)}` : ''}` : ''}</em></span>
            <span className="campo" style={{ height: tot + 24 }}>
                {ind.punti.map((q, i) => { const y = di(q.t); return <span key={i} className="p" style={{ top: y }}><Tratto v={q.v} max={M} meta={q === ultimo ? obiettivo?.valore : 0} rif={!sopra && q.t > da && q.origine !== 'paziente' ? rif : 0} tipo={TIPO[q.origine] || ''} fino={ind.punti.length > 24} />{attiva && scritti.includes(y) && <i>{it(q.v, ind.dec)}</i>}</span>; })}
                {sopra?.punti.map((q, i) => <span key={`s${i}`} className="p sopra" style={{ top: di(q.t) + 6 }}><Tratto v={q.v} max={maxS} fino /></span>)}
            </span>
        </button>
    );
};

export const Tempo = ({ p, oggi, inds, v, setV, vai, apri, togliAppunto }) => {
    const [box, m] = useMisura(), [attive, setAttive] = useState([]), [scelte, setScelte] = useState({}), [insieme, setInsieme] = useState(false);
    const righe = useMemo(() => {
        const per = new Map(), giorni = [];
        cronaca(p).forEach((x) => { if (x.tipo === 'diario') giorni.push(x.t); else per.set(x.t, [...(per.get(x.t) || []), x]); });
        if (giorni.length) { const t = Math.min(...giorni); per.set(t, [...(per.get(t) || []), { id: 'diario', tipo: 'diario', titolo: 'Diario', testo: plurale(giorni.length, 'giorno', 'giorni') }]); }
        return [...per.entries()].map(([t, l]) => ({ t, l })).sort((a, b) => a.t - b.t);
    }, [p]);
    const ob = memoria(p).obiettivi, prime = visibili(inds).sort((a, b) => posto(a) - posto(b)).slice(0, m.w < 720 ? 5 : Math.max(3, Math.min(5, Math.floor((m.w - 330) / 170)))), viste = inds.filter((x) => scelte[x.id] ?? prime.includes(x)), gradini = barre(p, oggi).length;
    if (!righe.length) return <div className="rt-tempo vuota"><p className="rt-invito">La storia comincia con la prima cosa scritta qui sotto.</p></div>;
    const date = [...new Set([...righe.map((r) => r.t), Math.max(...inds.flatMap((x) => x.punti.map((q) => q.t)), righe[righe.length - 1].t)])].sort((a, b) => a - b), { di, tot } = scalaDate(date, Math.max(0, (m.h || 600) - (m.w < 720 ? 320 : 236)), m.w < 720 ? 58 : 40);
    const primo = Math.min(...inds.flatMap((x) => x.punti.map((q) => q.t)), Infinity), da = v.da || (Number.isFinite(primo) ? primo : righe[0].t);
    const tocca = (id) => { setInsieme(false); setAttive((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id].slice(-2))); };
    const due = insieme && attive.length === 2, sopra = due ? inds.find((x) => x.id === attive[1]) : null, col = viste.filter((x) => !(due && x.id === attive[1]));
    const una = attive.length ? inds.find((x) => x.id === attive[attive.length - 1]) : null, fatti = osservazioni(p, inds), origini = una ? [...new Set(una.punti.map((q) => ORIGINI[q.origine]))] : [], metodi = una ? [...new Set(una.punti.map((q) => q.metodo).filter(Boolean))] : [], obU = una && ob.find((o) => o.ind === una.id);
    const apriEvento = (x) => ({ visita: () => vai('misure', x.rif), dieta: () => vai('cibo', x.rif), scheda: () => vai('lavoro', x.rif), esterno: () => apri('esterno', { id: x.rif }), diario: () => vai('diario'), appunto: () => setScelte((s) => ({ ...s, __nota: s.__nota === x.id ? null : x.id })) }[x.tipo] || (() => {}))();
    return (
        <div className="rt-tempo" ref={box}>
            <div className="scorre">
                <div className="date" style={{ height: tot + 24 }}>
                    {righe.map((r) => (
                        <div key={r.t} style={{ top: di(r.t) }} className={r.t === da ? 'da' : ''}>
                            <button className="g" aria-pressed={r.t === da} title="Misura le differenze da qui" onClick={() => setV({ da: r.t })}>{giornoBreve(r.t, true)}</button>
                            <span>{r.l.slice(0, 2).map((x) => <button key={x.id} onClick={() => apriEvento(x)} title={[x.testo, x.nota].filter(Boolean).join('. ')}>{x.tipo === 'appunto' ? x.nota : x.tipo === 'visita' ? 'Visita' : x.titolo}{scelte.__nota === x.id && <i>{x.testo}</i>}</button>)}{r.l.some((x) => x.id === scelte.__nota) && <button className="rt-p" onClick={() => togliAppunto(r.l.find((x) => x.id === scelte.__nota).rif)}>Togli la nota</button>}</span>
                        </div>
                    ))}
                </div>
                <div className="colonne">{col.map((x) => <Colonna key={x.id} ind={x} sopra={due && x.id === attive[0] ? sopra : null} di={di} tot={tot} da={da} oggi={oggi} attiva={attive.includes(x.id)} onTocca={() => tocca(x.id)} obiettivo={ob.find((o) => o.ind === x.id)} />)}</div>
            </div>
            <div className="piede">
                <p className="rt-g">{una ? <>{una.nome}: {origini.join('; ')}{metodi.length ? `. ${metodi.join('; ')}` : ''}{una.formula ? `. ${una.formula}` : ''}{una.tacche ? `. Riferimenti ${una.tacche.v.map((x) => it(x, 2)).join(', ')}, ${una.tacche.fonte}` : ''}{obU ? `. Obiettivo scritto da te: ${it(obU.valore, una.dec)} ${una.unita}${obU.entro ? ` entro il ${giornoBreve(ms(obU.entro))}` : ''}` : ''}. {plurale(una.punti.length, 'dato', 'dati')}.</> : fatti[0] || (gradini ? 'Tocca una data: le differenze si misurano da lì.' : '')}</p>
                {attive.length === 2 && <button className="rt-p" aria-pressed={insieme} onClick={() => setInsieme(!insieme)}>{insieme ? 'Affianca' : 'Sovrapponi'}</button>}
                {una && <button className="rt-p" onClick={() => apri('obiettivo', { ind: una.id })}>Obiettivo</button>}
                <Menu destra su classe="rt-p" titolo="Scegli le colonne" etichetta="Colonne" voci={inds.map((x) => { const c = viste.some((y) => y.id === x.id); return { nome: `${x.nome}${x.unita ? `, ${x.unita}` : ''}`, spunta: c, resta: true, fai: () => setScelte((s) => ({ ...s, [x.id]: !c })) }; })} />
            </div>
        </div>
    );
};
