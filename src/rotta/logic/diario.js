// Rotta — il diario del paziente accanto a ciò che era in vigore quel giorno. Solo numeri affiancati: nessuna modifica ai piani.
import { matchFood, normalize } from '../../ai/foodMatcher';
import { indice } from '../lettori/abbina';
import { dayTotals, inVigore, kcalObiettivo, pianiDieta } from './dieta';
import { isWorkSet, normName, schedeDi } from './scheda';
import { memoria } from './memoria';
import { giornoBreve, isoDi, it, ms, num, plurale, SETTIMANA } from './base';

// bevande senza energia apprezzabile: scritte, ma non contano tra le voci «non calcolate»
const SENZA_KCAL = /^(acqua|sale|spezie|pepe|caff[eèé]|t[eèé]|tisana)(?=\s|$|,)(?!.*(?:zucchero|latte|miele))/i;

export const valoriVoce = (v) => (v.per100 && v.grammi > 0 ? { kcal: (v.per100.kcal * v.grammi) / 100, c: (v.per100.c * v.grammi) / 100, p: (v.per100.p * v.grammi) / 100, f: (v.per100.f * v.grammi) / 100 } : null);
export const totale = (voci) => {
    const cibo = voci.filter((v) => v.tipo === 'alimento' && !SENZA_KCAL.test(v.nome)), calc = cibo.map((v) => ({ v, x: valoriVoce(v) })).filter((o) => o.x);
    const t = calc.reduce((a, { x }) => ({ kcal: a.kcal + x.kcal, c: a.c + x.c, p: a.p + x.p, f: a.f + x.f }), { kcal: 0, c: 0, p: 0, f: 0 });
    return { ...t, voci: cibo.length, calcolate: calc.length, completo: cibo.length > 0 && calc.length === cibo.length, occhio: calc.filter(({ v }) => v.occhio).reduce((a, { x }) => a + x.kcal, 0) };
};
const pastiPieni = (giorni) => [...new Set((giorni || []).flatMap((d) => (d.meals || []).filter((m) => (m.items || []).length).map((m) => m.title)))];
const alimentiPiano = (giorni) => (giorni || []).flatMap((d) => (d.meals || []).flatMap((m) => (m.items || []).flatMap((i) => [i, ...(i.subs || [])]))).filter((x) => x.name);
const stessoPasto = (a, b) => { const x = normalize(a), y = normalize(b); return x === y || x.startsWith(y) || y.startsWith(x) || (/spunt|merenda/.test(x) && /spunt|merenda/.test(y) && /pomer|merenda/.test(x) === /pomer|merenda/.test(y)); };

export const volumeDi = (serie) => (serie || []).reduce((a, s) => a + (num(s.kg) > 0 && num(s.reps) > 0 ? num(s.kg) * num(s.reps) : 0), 0);
export const massimoCarico = (serie) => { const k = (serie || []).map((s) => num(s.kg)).filter((x) => x > 0); return k.length ? Math.max(...k) : null; };

export const contestoDiario = (p) => {
    const piani = pianiDieta(p), schede = schedeDi(p);
    const nomi = new Map(), es = new Map();
    const ctx = {
        piano: (iso) => inVigore(piani, ms(iso)),
        scheda: (iso) => [...schede].reverse().find((s) => !s.bozza && !s.vuota && s.t <= ms(iso)) || null,
        alimenti: (iso) => { const x = ctx.piano(iso); if (!x) return []; if (!nomi.has(x.id)) nomi.set(x.id, alimentiPiano(x.giorni)); return nomi.get(x.id); },
        esercizi: (iso) => { const x = ctx.scheda(iso); if (!x) return []; if (!es.has(x.id)) es.set(x.id, [...new Map(x.weeks.flatMap((w) => w.days.flatMap((d) => d.exercises)).filter((e) => e.name).map((e) => [normName(e.name), e])).values()]); return es.get(x.id); },
        // settimana della scheda in quella data (l'ultima, se è finita)
        settimana: (iso) => { const x = ctx.scheda(iso); if (!x) return null; const i = Math.floor((ms(iso) - x.t) / SETTIMANA); return { scheda: x, w: x.weeks[Math.min(i, x.weeks.length - 1)], finita: i >= x.weeks.length }; },
    };
    return ctx;
};

// Tutto il diario, un giorno per volta, dal più recente.
export const giorniDiario = (p, ctx = contestoDiario(p)) => {
    const per = new Map();
    memoria(p).diario.voci.forEach((v) => per.set(v.data, [...(per.get(v.data) || []), v]));
    return [...per.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([data, voci]) => {
        const cibo = voci.filter((v) => v.tipo === 'alimento' || (v.tipo === 'saltato' && v.pasto));
        const sport = voci.filter((v) => ['esercizio', 'seduta'].includes(v.tipo) || (v.tipo === 'saltato' && !v.pasto));
        const out = { data, voci, note: voci.filter((v) => v.tipo === 'nota' || v.tipo === 'grezzo'), peso: voci.find((v) => v.tipo === 'peso')?.kg ?? null, alimenti: null, allenamento: null };
        if (cibo.length) {
            const pasti = [];
            cibo.forEach((v) => { let x = pasti.find((y) => y.nome === (v.pasto || 'Pasto non indicato')); if (!x) pasti.push((x = { nome: v.pasto || 'Pasto non indicato', ora: v.ora || '', voci: [], saltato: null })); if (v.tipo === 'saltato') x.saltato = v; else x.voci.push(v); });
            const piano = ctx.piano(data), delPiano = ctx.alimenti(data);
            const conf = piano && {
                piano,
                // più giorni nel piano: il confronto è con la media, e lo dice
                kcal: piano.kcal || null, media: piano.giorni.length > 1,
                macro: piano.kcal ? { c: (piano.kcal * piano.macro.c) / 400, p: (piano.kcal * piano.macro.p) / 400, f: (piano.kcal * piano.macro.f) / 900 } : null,
                nonRiportati: pastiPieni(piano.giorni).filter((t) => !pasti.some((x) => stessoPasto(x.nome, t))),
                fuori: delPiano.length ? cibo.filter((v) => v.tipo === 'alimento' && v.riconosciuto && !SENZA_KCAL.test(v.nome) && !(matchFood(v.nome, indice(delPiano)).score >= 0.5 && matchFood(v.nome, indice(delPiano)).coverage >= 0.5)) : [],
            };
            out.alimenti = { pasti: pasti.map((x) => ({ ...x, tot: totale(x.voci) })), tot: totale(cibo), confronto: conf || null };
        }
        if (sport.length) {
            const es = sport.filter((v) => v.tipo === 'esercizio'), sw = ctx.settimana(data);
            const scritti = sw ? sw.w.days.flatMap((d) => d.exercises) : [];
            out.allenamento = {
                nome: sport.find((v) => v.seduta)?.seduta || 'Allenamento', saltato: sport.find((v) => v.tipo === 'saltato') || null, scheda: sw?.scheda || null, finita: !!sw?.finita,
                minuti: sport.map((v) => (v.tipo === 'seduta' ? v.minuti : null)).find((x) => x) || null, rpe: sport.map((v) => (v.tipo === 'seduta' ? v.rpe : null)).find((x) => x) || null,
                volume: es.reduce((a, v) => a + volumeDi(v.serie), 0),
                esercizi: es.map((v) => { const x = scritti.find((e) => normName(e.name) === normName(v.nome)); return { v, scritto: x ? { serie: x.sets.filter(isWorkSet), carico: massimoCarico(x.sets.filter(isWorkSet).map((s) => ({ kg: s.load }))) } : null }; }),
            };
        }
        return out;
    });
};

export const descriviSerie = (serie) => {
    if (!serie?.length) return '';
    const una = (s) => (s.sec ? (s.sec >= 60 && s.sec % 60 === 0 ? `${s.sec / 60} min` : `${s.sec}″`) : `${s.reps ?? ''}`);
    const u = [...new Set(serie.map(una))], k = [...new Set(serie.map((s) => num(s.kg)).filter((x) => x > 0))];
    const q = serie.length === 1 && (serie[0].sec >= 60 || !u[0]) ? u[0] : u.length === 1 ? (u[0] ? `${serie.length} × ${u[0]}` : `${serie.length} serie`) : serie.map(una).join(' / ');
    return [q, k.length === 1 ? `${it(k[0], 2)} kg` : k.length ? `${serie.map((s) => it(num(s.kg), 2)).join(' / ')} kg` : ''].filter(Boolean).join(' · ');
};

// Riassunto neutro di un intervallo: quante giornate, medie, sedute, carichi cambiati. Solo conteggi e differenze.
export const fattiDiario = (p, giorni = giorniDiario(p)) => {
    const out = [], ord = [...giorni].reverse();
    // la media usa solo i giorni in cui ogni voce è calcolata: un giorno letto a metà non abbassa il numero
    const cibo = ord.filter((g) => g.alimenti), interi = cibo.filter((g) => g.alimenti.tot.completo);
    if (interi.length) {
        const m = interi.reduce((a, g) => a + g.alimenti.tot.kcal, 0) / interi.length, conPiano = interi.filter((g) => g.alimenti.confronto?.kcal);
        const pm = conPiano.length === interi.length ? conPiano.reduce((a, g) => a + g.alimenti.confronto.kcal, 0) / conPiano.length : null;
        out.push(`Ha riportato ${interi.length > 1 ? 'in media ' : ''}${it(m)} kcal${pm ? ` contro ${it(pm)} del piano` : ''} (${plurale(interi.length, 'giorno calcolato per intero', 'giorni calcolati per intero')} su ${cibo.length}).`);
    } else if (cibo.length) out.push(`${plurale(cibo.length, 'giorno riportato', 'giorni riportati')}: in nessuno tutte le voci hanno grammi e abbinamento, quindi la media non si calcola.`);
    const sedute = ord.filter((g) => g.allenamento && !g.allenamento.saltato).length, saltate = ord.filter((g) => g.allenamento?.saltato).length;
    if (sedute || saltate) out.push(`${plurale(sedute, 'seduta riportata', 'sedute riportate')}${saltate ? `, ${plurale(saltate, 'segnata come non fatta', 'segnate come non fatte')}` : ''}.`);
    carichiRiportati(p).filter((x) => x.punti.length > 1 && x.punti[0].v !== x.punti[x.punti.length - 1].v).slice(0, 4).forEach((x) => {
        const a = x.punti[0], b = [...x.punti].reverse().find((q, i, l) => i === l.length - 1 || l[i + 1].v !== q.v);
        out.push(`Carico di ${x.nome.toLowerCase()}: ${it(a.v, 2)} → ${it(x.punti[x.punti.length - 1].v, 2)} kg dal ${giornoBreve(b.t, false)}.`);
    });
    return out;
};

export const carichiRiportati = (p) => {
    const per = new Map();
    memoria(p).diario.voci.filter((v) => v.tipo === 'esercizio' && massimoCarico(v.serie)).forEach((v) => {
        const k = normName(v.nome), x = per.get(k) || { k, nome: v.nome, punti: [] }, t = ms(v.data), kg = massimoCarico(v.serie), u = x.punti.find((q) => q.t === t);
        if (u) u.v = Math.max(u.v, kg); else x.punti.push({ t, v: kg });
        per.set(k, x);
    });
    return [...per.values()].map((x) => ({ ...x, punti: x.punti.sort((a, b) => a.t - b.t) })).sort((a, b) => b.punti.length - a.punti.length);
};

export const lunedi = (t) => { const d = new Date(t); return t - ((d.getDay() + 6) % 7) * 86400000; };
export const perSettimana = (p) => {
    const per = new Map();
    giorniDiario(p).filter((g) => g.allenamento && !g.allenamento.saltato).forEach((g) => { const t = lunedi(ms(g.data)), x = per.get(t) || { t, sedute: 0, volume: 0 }; x.sedute += 1; x.volume += g.allenamento.volume; per.set(t, x); });
    return [...per.values()].sort((a, b) => a.t - b.t);
};
export const isoLunedi = (t) => isoDi(lunedi(t));
export { dayTotals, kcalObiettivo };
