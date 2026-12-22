// Rotta — frasi fatte di soli fatti: differenze tra due date, dati che mancano, cosa è successo e quando.
import { isIndependent } from '../../components/patient/diet/guided/guidedLogic';
import { CAMPI, METODI, controlla, masseGrasse, misura, siti } from './corpo';
import { memoria, kcalEsterno } from './memoria';
import { nomePiano, pianiDieta, STATUSES } from './dieta';
import { nomeScheda, schedeDi } from './scheda';
import { giorniDiario } from './diario';
import { variazione, visiteMisurate } from './quadro';
import { etaAl, giornoBreve, it, ms, num, plurale, segno, sessoDi } from './base';

// la differenza tra due percentuali si legge in punti
export const uDelta = (ind) => (ind.unita === '%' ? ' punti' : ind.unita ? ` ${ind.unita}` : '');

const FRASE = ['peso', 'vita', 'fm', 'ffm', 'kcal', 'volume'];
// «peso −9,9 kg», «vita −11 cm»: al massimo tre, prima le righe del corpo, poi i carichi
export const frase = (inds, da, al, quante = 3) => {
    const ord = [...FRASE.map((k) => inds.find((x) => x.id === k)), ...inds.filter((x) => x.carico)].filter(Boolean);
    return ord.map((ind) => ({ ind, x: variazione(ind, da, al) })).filter(({ x }) => x?.a).slice(0, quante)
        .map(({ ind, x }) => ({ id: ind.id, nome: ind.nome.toLowerCase(), valore: Math.round(x.delta * 10 ** ind.dec) === 0 ? 'invariato' : `${segno(x.delta, ind.dec)}${uDelta(ind)}`, fino: x.fino ? giornoBreve(x.fino.t, false) : '', fermo: Math.round(x.delta * 10 ** ind.dec) === 0 }));
};

// Una serie che non cambia da tempo è un fatto come un altro.
export const fermo = (ind, soglia = 0.2) => {
    const p = ind?.punti.filter((x) => x.origine === 'misura') || [];
    if (p.length < 2) return null;
    const u = p[p.length - 1];
    let i = p.length - 1;
    while (i > 0 && Math.abs(p[i - 1].v - u.v) <= soglia) i--;
    return i < p.length - 1 ? { da: p[i].t, a: u.t, quante: p.length - i } : null;
};

export const osservazioni = (p, inds) => {
    const out = [], x = fermo(inds.find((i) => i.id === 'peso'));
    if (x) out.push(`Peso invariato dal ${giornoBreve(x.da)} (${x.quante} misure).`);
    // battitura: valori lontani dalla visita precedente
    const vis = visiteMisurate(p);
    vis.slice(-3).forEach(({ v }, i, l) => { const prima = i ? l[i - 1].v : vis[vis.length - l.length - 1]?.v; controlla({ peso: v.peso, ...v.dettagli }, prima ? { peso: prima.peso, ...prima.dettagli } : {}).slice(0, 2).forEach((c) => out.push(`${giornoBreve(v.data)}: ${c.testo.charAt(0).toLowerCase()}${c.testo.slice(1)}.`)); });
    const due = vis.map(({ v }) => ({ v, m: masseGrasse(v, p) })).reverse().find((y) => y.m.length > 1);
    if (due && Math.abs(due.m[0].fm - due.m[1].fm) >= 3) out.push(`${giornoBreve(due.v.data)}: due metodi per la massa grassa, ${it(due.m[0].fm, 1)}% (${due.m[0].nome}) e ${it(due.m[1].fm, 1)}% (${due.m[1].nome}).`);
    return out.slice(0, 4);
};

// Cosa serve per calcolare ciò che non c'è. Una riga sola, con il pannello che la completa.
export const mancanti = (p) => {
    const out = [], vis = visiteMisurate(p), u = vis[vis.length - 1]?.v;
    if (!p) return out;
    if (etaAl(p) === null) out.push({ cosa: 'data di nascita', per: 'fabbisogno e massa grassa da pliche', apri: 'paziente' });
    if (vis.length && !vis.some((x) => misura(x.v.dettagli, 'altezza'))) out.push({ cosa: 'altezza', per: 'IMC, FFMI e fabbisogno', apri: 'visita' });
    if (u && !masseGrasse(u, p).length) {
        const s = sessoDi(p), meno = Object.keys(METODI).map((m) => siti(m, s).filter((k) => !(num(u.dettagli?.[k]) > 0))).sort((a, b) => a.length - b.length)[0];
        out.push({ cosa: meno.length <= 3 ? `plic${meno.length === 1 ? 'a' : 'he'} ${meno.map((k) => CAMPI.find((c) => c.k === k).nome.toLowerCase()).join(', ')} o una BIA` : 'pliche o una BIA', per: 'massa grassa e massa magra', apri: 'visita' });
    }
    return out;
};

const stato = (id) => STATUSES.find((s) => s.id === (id === 'created' ? 'active' : id))?.label || '';
// Tutto ciò che è successo, in ordine di data. È lo storico della cartella.
export const cronaca = (p) => {
    const m = memoria(p), out = [];
    visiteMisurate(p).forEach(({ v, t }) => {
        const d = v.dettagli || {}, n = CAMPI.filter((c) => misura(d, c.k)).length;
        const mg = masseGrasse(v, p)[0];
        out.push({ id: `v-${v.id}`, t, tipo: 'visita', titolo: 'Visita', testo: [num(v.peso) > 0 && `${it(num(v.peso), 1)} kg`, misura(d, 'cm_vita_min') && `vita ${it(misura(d, 'cm_vita_min'), 1)} cm`, mg && `massa grassa ${it(mg.fm, 1)}%`, n > 3 && `${n} misure`].filter(Boolean).join(', '), nota: isIndependent(v) ? '' : v.note || '', rif: v.id });
    });
    pianiDieta(p).forEach((x) => out.push({ id: `d-${x.id}`, t: x.t, tipo: 'dieta', titolo: nomePiano(x), testo: [x.kcal && `${it(x.kcal)} kcal`, plurale(x.giorni.length, 'giornata', 'giornate'), stato(x.stato).toLowerCase()].filter(Boolean).join(', '), rif: x.id }));
    schedeDi(p).filter((s) => !s.vuota).forEach((s) => out.push({ id: `s-${s.id}`, t: s.t, tipo: 'scheda', titolo: nomeScheda(s), testo: [plurale(s.weeks.length, 'settimana', 'settimane'), stato(s.stato).toLowerCase()].filter(Boolean).join(', '), rif: s.id }));
    m.esterni.filter((e) => ms(e.da)).forEach((e) => { const k = kcalEsterno(e).kcal; out.push({ id: `e-${e.id}`, t: ms(e.da), tipo: 'esterno', titolo: e.ambito === 'dieta' ? 'Alimentazione, dato esterno' : 'Allenamento, dato esterno', testo: [e.regime || e.tipo, k && `${it(k)} kcal`, num(e.sedute) > 0 && `${e.sedute} sedute a settimana`, e.a ? `fino al ${giornoBreve(e.a)}` : ''].filter(Boolean).join(', '), nota: e.nota, origine: `inserito da te il ${giornoBreve(e.inserito)}, da professionista esterno`, rif: e.id }); });
    giorniDiario(p).forEach((g) => out.push({ id: `g-${g.data}`, t: ms(g.data), tipo: 'diario', titolo: 'Diario del paziente', testo: [g.alimenti && plurale(g.alimenti.tot.voci, 'alimento', 'alimenti'), g.allenamento && (g.allenamento.saltato ? 'seduta segnata come non fatta' : plurale(g.allenamento.esercizi.length, 'esercizio', 'esercizi')), g.peso && `peso ${it(g.peso, 1)} kg`].filter(Boolean).join(', '), nota: g.note.map((n) => n.nota || n.nota_testo).join(' · '), chi: 'scritto dal paziente', rif: g.data }));
    m.appunti.forEach((a) => out.push({ id: `a-${a.id}`, t: ms(a.quando), tipo: 'appunto', titolo: 'Appunto', testo: a.origine, nota: a.nota, rif: a.id }));
    return out.sort((a, b) => b.t - a.t);
};
