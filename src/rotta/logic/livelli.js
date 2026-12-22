// Rotta — i livelli del grafico: indicatori come linee, energia e macro dei piani come gradini, volume come barre; sotto, le corsie di ciò che era in uso e gli eventi.
// Un livello esiste solo se ha dati. Qui si legge, non si interpreta.
import { barre, indicatori, punto, variazione } from './quadro';
import { grammiDi, nomePiano, pianiDieta } from './dieta';
import { nomeScheda, schedeDi } from './scheda';
import { giorniDiario } from './diario';
import { memoria } from './memoria';
import { cronaca } from './fatti';
import { GIORNO, it, ms, num, SETTIMANA } from './base';

export const GRUPPI = [['corpo', 'Corpo'], ['alimentazione', 'Alimentazione'], ['allenamento', 'Allenamento']];
const BARRE = ['volume', 'serie', 'sedute'];

const costruisci = (p, oggi) => {
    const inds = indicatori(p, oggi).filter((x) => x.id !== 'kcal').map((x) => ({ ...x, forma: BARRE.includes(x.id) ? 'barre' : 'linea' }));
    const piani = new Map(pianiDieta(p).map((x) => [x.id, x])), est = new Map(memoria(p).esterni.map((x) => [x.id, x]));
    const giorni = giorniDiario(p).filter((g) => g.alimenti?.tot.completo), bs = barre(p, oggi).filter((b) => b.ambito === 'dieta');
    const grammi = (b, x, k) => { if (b.esterno) return num(est.get(x.rif)?.[k]); const y = piani.get(x.rif); return y?.kcal && y.macro ? grammiDi(y.kcal, y.macro)[k] : null; };
    const cibo = [['kcal', 'Energia', 'kcal'], ['p', 'Proteine', 'g'], ['c', 'Carboidrati', 'g'], ['f', 'Grassi', 'g']].map(([k, nome, unita]) => ({
        id: k, nome, unita, dec: 0, gruppo: 'alimentazione', forma: 'gradini',
        gradini: bs.flatMap((b) => b.voci.map((x) => ({ da: x.t, a: x.a, v: k === 'kcal' ? x.kcal : grammi(b, x, k), esterno: !!b.esterno, rif: x.rif }))).filter((x) => x.v > 0).sort((a, b) => a.da - b.da),
        punti: giorni.map((g) => ({ t: ms(g.data), v: g.alimenti.tot[k], origine: 'paziente' })).sort((a, b) => a.t - b.t),
    })).filter((x) => x.gradini.length || x.punti.length);
    return [...inds.filter((x) => x.gruppo === 'corpo'), ...cibo, ...inds.filter((x) => x.gruppo === 'allenamento')];
};
const memo = new WeakMap();
export const livelli = (p, oggi) => { if (!p) return []; const m = memo.get(p); if (m?.oggi === oggi) return m.l; const l = costruisci(p, oggi); memo.set(p, { oggi, l }); return l; };

// ciò che si vede aprendo: il corpo, poi un livello per ogni ambito che ha dati
export const iniziali = (livs, max = 7) => {
    const id = (k) => livs.find((x) => x.id === k)?.id, carico = livs.find((x) => x.carico && x.punti.length > 1)?.id || livs.find((x) => x.carico)?.id;
    const out = [id('peso'), id('kcal'), carico || id('volume') || id('sedute'), id('vita'), id('fm'), id('ffm'), id('volume'), id('sedute'), id('p'), id('fianchi'), id('torace')].filter(Boolean);
    return [...new Set(out.length ? out : livs.map((x) => x.id))].slice(0, max);
};

// ---- letture a una data ----
const gradino = (l, t) => { const x = (l.gradini || []).filter((g) => g.da <= t && t <= g.a + GIORNO / 2); return x.filter((g) => !g.esterno).pop() || x.pop() || null; };
// i numeri vengono da ciò che hai misurato o scritto tu; ciò che riporta il paziente resta visibile come punto vuoto e fa da valore solo se non c'è altro
const mia = (l) => { const p = l.punti.filter((x) => x.origine !== 'paziente'); return p.length ? { ...l, punti: p } : l; };
export const riportato = (l, t) => l.punti.find((x) => x.origine === 'paziente' && Math.abs(x.t - t) < GIORNO / 2) || null;
export const leggi = (l, t) => {
    if (l.gradini?.length) { const g = gradino(l, t); return g ? { v: g.v, t: g.da, origine: g.esterno ? 'esterno' : 'piano', rif: g.rif } : null; }
    return punto(mia(l), t);
};
export const differenza = (l, a, b) => {
    if (l.gradini?.length) { const x = leggi(l, a), y = leggi(l, b); return { a: x, b: y, delta: x && y ? y.v - x.v : null }; }
    return variazione(mia(l), a, b) || { a: null, b: null, delta: null };
};

// intervallo verticale: ciò che si vede, più un margine. Mai meno del 4% del valore: una variazione minuscola resta minuscola.
export const estensione = (l, d, altri = [], margine = 0.16) => {
    const v = [...l.punti.filter((x) => x.t >= d.da - 60 * GIORNO && x.t <= d.a).map((x) => x.v), ...(l.gradini || []).filter((g) => g.a >= d.da && g.da <= d.a).map((g) => g.v), ...altri].filter(Number.isFinite);
    if (!v.length) v.push(...l.punti.map((x) => x.v), ...(l.gradini || []).map((g) => g.v));
    let a = Math.min(...v), b = Math.max(...v);
    if (l.forma === 'barre') return { a: 0, b: (b || 1) * 1.12 };
    const m = (a + b) / 2, min = Math.max(Math.abs(m) * 0.04, 4 / 10 ** l.dec);
    if (b - a < min) { a = m - min / 2; b = m + min / 2; }
    const g = (b - a) * margine;
    return { a: a - g, b: b + g };
};
export const passi = ({ a, b }, quanti = 3) => {
    const g = (b - a) / quanti, p = 10 ** Math.floor(Math.log10(g)), s = [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x >= g) || g, out = [];
    for (let v = Math.ceil(a / s) * s; v <= b; v += s) out.push(Math.round(v * 1e6) / 1e6);
    return out;
};

// ---- corsie: cosa era in uso, e quando ----
export const corsie = (p, oggi) => {
    const lista = (voci) => voci.sort((a, b) => a.t - b.t);
    const chiudi = (l) => l.map((x, i) => { const dopo = l.slice(i + 1).find((y) => y.t > x.t); return { ...x, a: Math.min(x.fine ?? Math.max(oggi, x.t + GIORNO), dopo?.t ?? Infinity), aperta: !x.fine && !dopo }; });
    const piani = pianiDieta(p), schede = schedeDi(p).filter((s) => !s.vuota || s.bozza);
    const nome = (x) => (x.nome ? `${x.nome}${x.kcal ? `, ${it(x.kcal)} kcal` : ''}` : nomePiano(x));
    const dieta = [...chiudi(piani.filter((x) => !x.bozza).map((x) => ({ id: x.id, t: x.t, nome: nome(x), tipo: 'piano' }))), ...piani.filter((x) => x.bozza).map((x) => ({ id: x.id, t: x.t, nome: nome(x), tipo: 'piano', bozza: true }))];
    const alle = [...chiudi(schede.filter((x) => !x.bozza).map((x) => ({ id: x.id, t: x.t, fine: x.t + x.weeks.length * SETTIMANA, nome: nomeScheda(x), tipo: 'scheda', settimane: x.weeks.length }))), ...schede.filter((x) => x.bozza).map((x) => ({ id: x.id, t: x.t, fine: x.t + x.weeks.length * SETTIMANA, nome: nomeScheda(x), tipo: 'scheda', bozza: true, settimane: x.weeks.length }))];
    const est = barre(p, oggi).filter((b) => b.esterno).flatMap((b) => b.voci.map((x) => ({ id: x.rif, t: x.t, a: x.a, aperta: x.aperto, nome: [x.nome, x.sotto].filter(Boolean).join(', '), tipo: 'esterno', ambito: b.ambito })));
    const out = [];
    [['dieta', 'Piano alimentare', dieta], ['allenamento', 'Allenamento', alle]].forEach(([id, titolo, mie]) => {
        const e = est.filter((x) => x.ambito === id), sopra = e.some((x) => mie.some((y) => x.t < (y.a ?? oggi) && y.t < x.a));
        if (mie.length || (e.length && !sopra)) out.push({ id, nome: titolo, voci: lista([...mie, ...(sopra ? [] : e)]) });
        if (sopra) out.push({ id: `${id}-est`, nome: id === 'dieta' ? 'Alimentazione esterna' : 'Allenamento esterno', voci: lista(e) });
    });
    return out;
};
export const eventi = (p) => cronaca(p).filter((x) => ['visita', 'diario', 'appunto'].includes(x.tipo));
export const primoGiorno = (p, livs, oggi) => Math.min(oggi, ...livs.flatMap((l) => [...l.punti.map((x) => x.t), ...(l.gradini || []).map((g) => g.da)]), ...cronaca(p).map((x) => x.t));
