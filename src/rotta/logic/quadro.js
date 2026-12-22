// Rotta — il quadro: ogni numero del paziente come punti nel tempo { t, v, origine, metodo }, i piani come barre.
// Un indicatore esiste solo se ha almeno un punto. Qui si legge e si affianca, non si interpreta.
import { isIndependent } from '../../components/patient/diet/guided/guidedLogic';
import { campo, indici, masseGrasse, misura, tacche } from './corpo';
import { carichiRiportati, giorniDiario, perSettimana } from './diario';
import { analisi, getMassimali, isWorkSet, nomeScheda, normName, schedeDi } from './scheda';
import { kcalEsterno, memoria } from './memoria';
import { nomePiano, pianiDieta } from './dieta';
import { GIORNO, it, ms, num, plurale, sessoDi, SETTIMANA } from './base';

export const ORIGINI = {
    misura: 'misurato', calcolo: 'calcolato dalle misure', scheda: 'scritto nella scheda', piano: 'scritto nel piano',
    esterno: 'inserito da te, da professionista esterno', paziente: 'riportato dal paziente',
};

export const visiteMisurate = (p) => (p?.visite || []).filter((v) => !isIndependent(v) && ms(v.data)).map((v) => ({ v, t: ms(v.data) })).sort((a, b) => a.t - b.t || String(a.v.id).localeCompare(String(b.v.id), 'it', { numeric: true }));
const pesoDi = (v) => { const x = num(v.dettagli?.peso) || num(v.peso); return x > 0 ? x : null; };
// l'altezza vale anche per le visite in cui non è stata ripresa
const altezzaAl = (visite, i) => { for (let j = i; j >= 0; j--) { const h = misura(visite[j].v.dettagli, 'altezza'); if (h) return h; } for (const x of visite.slice(i)) { const h = misura(x.v.dettagli, 'altezza'); if (h) return h; } return null; };

const memo = new WeakMap(); // le settimane di una scheda non cambiano finché non si scrivono: l'analisi si fa una volta
const analisiDi = (p, s) => { if (!memo.has(s.weeks)) memo.set(s.weeks, analisi(p, s)); return memo.get(s.weeks); };

// ---- barre: ciò che era in uso e quando ----
export const barre = (p, oggi = Date.now()) => {
    const chiudi = (lista) => lista.map((x, i) => { const dopo = lista.slice(i + 1).find((y) => y.t > x.t); return { ...x, a: Math.min(...[x.fine, dopo?.t, Math.max(oggi, x.t + GIORNO)].filter((y) => y > 0)) }; });
    const dieta = chiudi(pianiDieta(p).filter((x) => !x.bozza).map((x) => ({ id: `d-${x.id}`, rif: x.id, t: x.t, fine: null, nome: nomePiano(x), sotto: x.kcal ? `${it(x.kcal)} kcal` : '', kcal: x.kcal })));
    const schede = chiudi(schedeDi(p).filter((x) => !x.bozza && !x.vuota).map((x) => ({ id: `s-${x.id}`, rif: x.id, t: x.t, fine: x.t + x.weeks.length * SETTIMANA, nome: nomeScheda(x), sotto: plurale(x.weeks.length, 'settimana', 'settimane') })));
    const est = (ambito) => memoria(p).esterni.filter((e) => e.ambito === ambito && ms(e.da)).map((e) => {
        const k = ambito === 'dieta' ? kcalEsterno(e).kcal : null;
        return { id: `e-${e.id}`, rif: e.id, t: ms(e.da), a: e.a ? Math.max(ms(e.a), ms(e.da) + GIORNO) : Math.max(oggi, ms(e.da) + GIORNO), aperto: !e.a, kcal: k, nome: ambito === 'dieta' ? e.regime || 'Alimentazione esterna' : e.tipo || 'Allenamento esterno', sotto: ambito === 'dieta' ? (k ? `${it(k)} kcal` : '') : [num(e.sedute) > 0 && `${it(num(e.sedute), 1)} a settimana`, num(e.minuti) > 0 && `${it(num(e.minuti))} min`].filter(Boolean).join(', ') };
    });
    return [
        { id: 'dieta', nome: 'Piano alimentare', ambito: 'dieta', voci: dieta },
        { id: 'dieta-est', nome: 'Alimentazione, dato esterno', ambito: 'dieta', esterno: true, voci: est('dieta') },
        { id: 'scheda', nome: 'Scheda', ambito: 'allenamento', voci: schede },
        { id: 'scheda-est', nome: 'Allenamento, dato esterno', ambito: 'allenamento', esterno: true, voci: est('allenamento') },
    ].filter((x) => x.voci.length);
};

// ---- righe ----
const riga = (id, nome, unita, dec, gruppo, punti, altro = {}) => ({ id, nome, unita, dec, gruppo, punti: punti.filter((x) => x && Number.isFinite(x.v) && x.t).sort((a, b) => a.t - b.t), ...altro });

export const indicatori = (p, oggi = Date.now()) => {
    if (!p) return [];
    const sesso = sessoDi(p), vis = visiteMisurate(p), giorni = giorniDiario(p);
    const corpo = vis.map(({ v, t }, i) => {
        const d = v.dettagli || {}, peso = pesoDi(v), altezza = altezzaAl(vis, i), mg = masseGrasse(v, p);
        return { v, t, d, peso, mg, altezza, vita: misura(d, 'cm_vita_min'), fianchi: misura(d, 'cm_fianchi_max') };
    });
    // più metodi nello stesso archivio: la riga segue quello usato più spesso; le altre letture restano nella tabella
    const conta = {};
    corpo.forEach((c) => c.mg.forEach((m) => { conta[m.nome] = (conta[m.nome] || 0) + 1; }));
    const primo = Object.entries(conta).sort((a, b) => b[1] - a[1])[0]?.[0];
    corpo.forEach((c) => { c.m = c.mg.find((m) => m.nome === primo) || c.mg[0]; c.x = indici({ peso: c.peso, altezza: c.altezza, fm: c.m?.fm, vita: c.vita, fianchi: c.fianchi }); });

    const mis = (f) => corpo.map((c) => ({ t: c.t, v: f(c), origine: 'misura', id: c.v.id }));
    const calc = (f, metodo = () => undefined) => corpo.map((c) => ({ t: c.t, v: f(c), origine: 'calcolo', metodo: metodo(c), id: c.v.id }));
    const conMetodo = (c) => c.m?.nome;
    const out = [
        riga('peso', 'Peso', 'kg', 1, 'corpo', [...mis((c) => c.peso), ...giorni.filter((g) => g.peso).map((g) => ({ t: ms(g.data), v: g.peso, origine: 'paziente' }))]),
        riga('fm', 'Massa grassa', '%', 1, 'corpo', corpo.map((c) => ({ t: c.t, v: c.m?.fm, origine: 'calcolo', metodo: c.m?.nome, id: c.v.id })), { altre: corpo.flatMap((c) => c.mg.filter((m) => m !== c.m).map((m) => ({ t: c.t, v: m.fm, metodo: m.nome, id: c.v.id }))) }),
        riga('fmkg', 'Massa grassa', 'kg', 1, 'corpo', calc((c) => c.x.fmkg, conMetodo)),
        riga('ffm', 'Massa magra', 'kg', 1, 'corpo', calc((c) => c.x.ffm, conMetodo)),
        ...['cm_vita_min', 'cm_fianchi_max', 'cm_collo', 'cm_torace', 'circ_braccio', 'circ_avambr', 'circ_coscia', 'circ_polpaccio'].map((k) => riga({ cm_vita_min: 'vita', cm_fianchi_max: 'fianchi' }[k] || k, campo(k).nome, 'cm', 1, 'corpo', mis((c) => misura(c.d, k)))),
        riga('imc', 'IMC', 'kg/m²', 1, 'corpo', calc((c) => c.x.imc), { formula: 'peso ÷ altezza² (Quetelet)' }),
        riga('whtr', 'Vita/altezza', '', 2, 'corpo', calc((c) => c.x.whtr), { formula: 'vita ÷ altezza' }),
        riga('whr', 'Vita/fianchi', '', 2, 'corpo', calc((c) => c.x.whr), { formula: 'vita ÷ fianchi' }),
        riga('ffmi', 'FFMI', 'kg/m²', 1, 'corpo', calc((c) => c.x.ffmi, conMetodo), { formula: 'massa magra ÷ altezza² (VanItallie, 1990)' }),
        riga('fmi', 'FMI', 'kg/m²', 1, 'corpo', calc((c) => c.x.fmi, conMetodo), { formula: 'massa grassa ÷ altezza² (VanItallie, 1990)' }),
    ];
    out.forEach((x) => { const y = tacche(x.id, sesso); if (y) x.tacche = y; });

    // allenamento: ciò che la scheda scrive, settimana per settimana, e ciò che il paziente ha riportato
    const schede = schedeDi(p).filter((s) => !s.bozza && !s.vuota), scritti = new Map(), vol = [], ser = [];
    schede.forEach((s, i) => {
        const fine = schede.slice(i + 1).find((x) => x.t > s.t)?.t ?? Infinity;
        const an = analisiDi(p, s);
        s.weeks.forEach((w, k) => {
            const t = s.t + k * SETTIMANA;
            if (t >= fine || t > oggi) return;
            vol.push({ t, v: an.weeks[k]?.volumeLoad || null, origine: 'scheda', id: s.id });
            ser.push({ t, v: an.weeks[k]?.workSets || null, origine: 'scheda', id: s.id });
            w.days.forEach((d) => d.exercises.forEach((e) => {
                const kg = e.sets.filter(isWorkSet).map((x) => num(x.load)).filter((x) => x > 0), key = normName(e.name);
                if (!kg.length || !key) return;
                const x = scritti.get(key) || { nome: e.name, punti: [] }, v = Math.max(...kg), u = x.punti.find((q) => q.t === t);
                if (u) u.v = Math.max(u.v, v); else x.punti.push({ t, v, origine: 'scheda', id: s.id });
                scritti.set(key, x);
            }));
        });
    });
    const carichi = new Map([...scritti].map(([k, x]) => [k, { nome: x.nome, punti: [...x.punti] }]));
    const metti = (nome, punti) => { const k = normName(nome), x = carichi.get(k) || { nome, punti: [] }; x.punti.push(...punti); carichi.set(k, x); };
    carichiRiportati(p).forEach((x) => metti(x.nome, x.punti.map((q) => ({ ...q, origine: 'paziente' }))));
    memoria(p).esterni.filter((e) => e.ambito === 'allenamento').forEach((e) => (e.carichi || []).forEach((c) => metti(c.nome, [{ t: ms(e.da), v: num(c.kg), origine: 'esterno' }])));
    const sett = perSettimana(p), est = memoria(p).esterni.filter((e) => e.ambito === 'allenamento');
    out.push(
        riga('volume', 'Volume', 'kg/sett.', 0, 'allenamento', [...vol, ...sett.filter((x) => x.volume > 0).map((x) => ({ t: x.t, v: x.volume, origine: 'paziente' })), ...est.filter((e) => num(e.volume) > 0).map((e) => ({ t: ms(e.da), v: num(e.volume), origine: 'esterno' }))], { formula: 'serie × ripetizioni × carico, somma della settimana' }),
        riga('serie', 'Serie di lavoro', 'a sett.', 0, 'allenamento', ser),
        riga('sedute', 'Sedute', 'a sett.', 1, 'allenamento', [...sett.map((x) => ({ t: x.t, v: x.sedute, origine: 'paziente' })), ...est.filter((e) => num(e.sedute) > 0).map((e) => ({ t: ms(e.da), v: num(e.sedute), origine: 'esterno' }))]),
        ...[...carichi.entries()].sort((a, b) => b[1].punti.length - a[1].punti.length).map(([k, x]) => riga(`carico:${k}`, x.nome, 'kg', 1, 'allenamento', x.punti, { carico: true })),
        ...Object.entries(getMassimali(p)).map(([k, m]) => riga(`rm:${k}`, `Massimale ${m.name}`, 'kg', 1, 'allenamento', [{ t: ms(m.date), v: num(m.kg), origine: 'misura', metodo: m.method }], { massimale: true })),
    );
    // alimentazione riportata: solo i giorni in cui ogni voce è calcolata diventano un punto
    out.push(riga('kcal', 'Energia riportata', 'kcal', 0, 'alimentazione', giorni.filter((g) => g.alimenti?.tot.completo).map((g) => ({ t: ms(g.data), v: g.alimenti.tot.kcal, origine: 'paziente' })), {
        gradini: barre(p, oggi).filter((b) => b.ambito === 'dieta').flatMap((b) => b.voci.filter((x) => x.kcal).map((x) => ({ da: x.t, a: x.a, v: x.kcal, esterno: !!b.esterno }))),
    }));
    return out.filter((x) => x.punti.length);
};

// quali righe si vedono subito: le altre restano a un tocco («+ Collo»)
const SUBITO = ['peso', 'fm', 'ffm', 'vita', 'kcal', 'volume'];
export const visibili = (inds, scelte = {}) => {
    const carichi = inds.filter((x) => x.carico && x.punti.length > 1).slice(0, 3).map((x) => x.id);
    const base = new Set([...SUBITO, ...carichi]);
    if (inds.filter((x) => base.has(x.id)).length < 4) ['fianchi', 'imc', 'serie', 'sedute'].forEach((k) => base.add(k));
    return inds.filter((x) => scelte[x.id] ?? base.has(x.id));
};

// Note del paziente e del professionista sulla linea del tempo.
export const note = (p) => [
    ...memoria(p).diario.voci.filter((v) => v.tipo === 'nota' || v.tipo === 'grezzo' || (v.nota && v.tipo !== 'alimento')).map((v) => ({ id: v.id, t: ms(v.data), testo: v.nota || v.nota_testo, dove: v.pasto || v.seduta || '', chi: 'paziente' })),
].filter((x) => x.t && x.testo).sort((a, b) => a.t - b.t);

// ---- letture a una data ----
// Per ogni riga e data: l'ultimo punto fino a quel giorno. All'inizio dell'intervallo, se non c'è, il primo dopo.
const ordine = { misura: 0, calcolo: 0, scheda: 0, esterno: 1, paziente: 2 };
export const punto = (ind, t, { avanti = false } = {}) => {
    const fino = ind.punti.filter((x) => x.t <= t);
    if (fino.length) { const u = fino[fino.length - 1].t; return fino.filter((x) => x.t === u).sort((a, b) => ordine[a.origine] - ordine[b.origine])[0]; }
    return avanti ? ind.punti[0] : null;
};
export const variazione = (ind, da, al) => {
    const b = punto(ind, al);
    if (!b) return null;
    // si confronta con un punto della stessa origine e dello stesso metodo, se esiste
    const pari = { ...ind, punti: ind.punti.filter((x) => x.origine === b.origine && x.metodo === b.metodo) };
    const a = punto(pari, da, { avanti: true });
    if (!a || a.t >= b.t) {
        // niente di pari all'ultimo dato: la differenza è quella della serie misurata, con la data a cui si ferma
        const mis = { ...ind, punti: ind.punti.filter((x) => x.origine !== 'paziente') }, c = b.origine === 'paziente' ? punto(mis, al) : null, d = c && punto({ ...ind, punti: mis.punti.filter((x) => x.metodo === c.metodo && x.origine === c.origine) }, da, { avanti: true });
        if (d && d.t < c.t) return { a: d, b, fino: c, delta: c.v - d.v };
        return { a: null, b, delta: null, nonConfrontabile: ind.punti.some((x) => x.t < b.t && x.t >= da) };
    }
    return { a, b, delta: b.v - a.v };
};
export const dateDi = (inds) => [...new Set(inds.flatMap((x) => x.punti.map((q) => q.t)))].sort((a, b) => a - b);
export const estremi = (inds, bs, oggi = Date.now()) => {
    const t = [...dateDi(inds), ...bs.flatMap((b) => b.voci.map((x) => x.t))];
    return t.length ? { da: Math.min(...t), a: Math.max(oggi, ...dateDi(inds)) } : null;
};
