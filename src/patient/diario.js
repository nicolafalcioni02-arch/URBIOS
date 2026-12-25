// Diario del telefono ⇄ voci dello scambio. PURO. `raccogli` prepara ciò che va al professionista (nomi compresi,
// così si legge anche senza il piano); `applica` rimette nel diario ciò che il professionista ha ridato.
import { arr, toolsOf } from './ui/logic.js';

const kc = (e) => (e.b ? Math.round(e.kcal * e.g / e.b) : 0);
const giorno = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// I nomi si fissano quando si registra: un piano cambiato dopo non deve rinominare il diario già fatto.
export const etichetta = (log, documento) => {
    const visti = new Map(), doc = (id) => { if (!visti.has(id)) visti.set(id, documento(id)); return visti.get(id); };
    for (const [id, s] of Object.entries(log.sessions)) {
        const [docId, w, d] = id.split('|'), piano = doc(docId), day = arr(arr(piano?.body?.settimane)[w]?.giorni)[d];
        if (!day) continue;
        const nomi = s.nomi || (s.nomi = { scheda: piano.title, giorno: day.titolo, es: {} });
        for (const i of Object.keys(s.sets || {})) if (!nomi.es[i] && day.esercizi?.[i]?.nome) nomi.es[i] = day.esercizi[i].nome;
    }
    for (const [id, r] of Object.entries(log.meals)) {
        if (r.nomi) continue;
        const [docId, d, m] = id.split('|'), day = arr(doc(docId)?.body?.giorni)[d];
        if (day) r.nomi = { giorno: day.titolo || '', pasto: arr(day.pasti)[m]?.nome || '' };
    }
};

export const raccogli = ({ log, documento, cosa, dal = null }) => {
    const dentro = (d) => !dal || d >= dal, tl = toolsOf(log);
    const allenamenti = !cosa.allenamenti ? [] : Object.entries(log.sessions).flatMap(([id, s]) => {
        const [docId, w, d, data] = id.split('|'), serie = Object.entries(s.sets || {}).filter(([, a]) => arr(a).length);
        if (!data || !dentro(data) || !serie.length) return [];
        const doc = documento(docId), day = arr(arr(doc?.body?.settimane)[w]?.giorni)[d];
        return [{ id, data, scheda: s.nomi?.scheda || doc?.title || 'Scheda', sett: +w + 1, giorno: s.nomi?.giorno || day?.titolo || `Giorno ${+d + 1}`, min: Math.round((s.secs || 0) / 60),
            esercizi: serie.map(([i, a]) => ({ n: s.nomi?.es?.[i] || day?.esercizi?.[i]?.nome || `Esercizio ${+i + 1}`, i: +i, serie: a.map(({ il, ...x }) => x) })) }];
    });
    const pasti = !cosa.pasti ? [] : Object.entries(log.meals).flatMap(([id, r]) => {
        const [docId, d, m, data] = id.split('|');
        if (!data || !dentro(data)) return [];
        const day = arr(documento(docId)?.body?.giorni)[d];
        return [{ id, data, giorno: r.nomi?.giorno || day?.titolo || '', pasto: r.nomi?.pasto || arr(day?.pasti)[m]?.nome || `Pasto ${+m + 1}`, kcal: r.kcal,
            voci: arr(r.list).map((v) => ({ n: v.n, g: v.g, b: v.b, kcal: v.kcal, ...(v.was && v.was !== v.n ? { was: v.was } : {}),
                ...(v.p === null ? { a: true } : v.p !== v.g ? { p: v.p } : {}), ...(v.mm ? { mm: v.mm } : {}), ...(v.piano ? { piano: true } : {}) })) }];
    });
    const extra = !cosa.pasti ? [] : Object.entries(log.extras).flatMap(([data, l]) => (dentro(data) ? arr(l).map((x, i) => (
        { id: `${data}|${x.at || i}`, data, nome: x.n, g: x.g, kcal: x.kcal, quando: x.when, il: x.at, ...(x.mm ? { mm: x.mm } : {}) })) : []));
    const pesi = !cosa.pesi ? [] : arr(log.weights).filter((p) => dentro(p.date)).map((p) => ({ data: p.date, kg: p.kg }));
    const note = !cosa.note ? [] : [
        ...tl.notes.map((n) => ({ id: 'g' + n.at, il: n.at, tipo: 'generale', su: '', testo: n.t })),
        ...arr(tl.notePiano).map((n) => ({ id: n.id, il: n.il, tipo: n.tipo, su: n.su, testo: n.testo })),
    ].filter((n) => dentro(giorno(n.il)));
    return { allenamenti, pasti, extra, pesi, note, controllo: (cosa.note && tl.visit) || null };
};

// Aggiunge senza sovrascrivere ciò che sul telefono c'è già. → quante voci sono tornate
export const applica = (log, d) => {
    const tl = toolsOf(log);
    let n = 0;
    for (const a of d.allenamenti) {
        if (log.sessions[a.id]) continue;
        log.sessions[a.id] = { sets: Object.fromEntries(a.esercizi.map((e) => [e.i, e.serie])), started: Date.parse(a.data), secs: (a.min || 0) * 60,
            nomi: { scheda: a.scheda, giorno: a.giorno, es: Object.fromEntries(a.esercizi.map((e) => [e.i, e.n])) } };
        n++;
        for (const e of a.esercizi) {
            const h = log.hist[e.n] || (log.hist[e.n] = []);
            // copie, mai le stesse serie della seduta: chi le cambia dopo tocca tutti e due i posti. Due sedute lo stesso giorno si sommano
            const t = h.find((x) => x.date === a.data), sets = structuredClone(e.serie);
            if (t) t.sets.push(...sets); else { h.push({ date: a.data, sets }); h.sort((x, y) => x.date.localeCompare(y.date)); h.splice(0, h.length - 400); }
            const ultima = h[h.length - 1].sets.at(-1);
            if (ultima?.kg !== undefined) log.last[e.n] = ultima.kg;
        }
    }
    for (const p of d.pasti) {
        if (log.meals[p.id]) continue;
        const list = arr(p.voci).map((v) => ({ n: v.n, g: v.g || 0, b: v.b || 0, kcal: v.kcal || 0, p: v.a ? null : (v.p ?? v.g ?? 0), ...(v.was ? { was: v.was } : {}), ...(v.mm ? { mm: v.mm } : {}), ...(v.piano ? { piano: true } : {}) }));
        log.meals[p.id] = { items: list.map((v) => v.g), list, kcal: p.kcal ?? list.reduce((s, v) => s + kc(v), 0), at: Date.parse(p.data), nomi: { giorno: p.giorno || '', pasto: p.pasto || '' } };
        n++;
    }
    for (const x of d.extra) {
        const l = log.extras[x.data] || (log.extras[x.data] = []);
        if (l.some((y) => `${x.data}|${y.at}` === x.id)) continue;
        l.push({ n: x.nome, g: x.g, kcal: x.kcal, when: x.quando, at: x.il || Date.parse(x.data), ...(x.mm ? { mm: x.mm } : {}) });
        n++;
    }
    for (const p of d.pesi) if (!log.weights.some((w) => w.date === p.data)) { log.weights.push({ date: p.data, kg: p.kg, at: Date.parse(p.data) }); n++; }
    log.weights.sort((a, b) => a.date.localeCompare(b.date));
    for (const x of d.note) {
        if (x.tipo === 'generale') { if (!tl.notes.some((y) => 'g' + y.at === x.id)) { tl.notes.push({ t: x.testo, at: x.il }); n++; } continue; }
        tl.notePiano = arr(tl.notePiano);
        if (!tl.notePiano.some((y) => y.id === x.id)) { tl.notePiano.push({ id: x.id, il: x.il, tipo: x.tipo, su: x.su, testo: x.testo }); n++; }
    }
    return n;
};
