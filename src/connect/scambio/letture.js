// Letture di `patient.dallApp` per le schermate del professionista. PURO: nessuna scrittura.
const valori = (m) => Object.values(m || {});
const recenteDopo = (a, b) => String(b.data).localeCompare(String(a.data));
const norm = (s) => String(s || '').trim().toLowerCase();
const giorno = (t) => new Date(t).toISOString().slice(0, 10);

export const haDati = (d) => !!d && !!(d.arrivi?.length);
export const pesi = (d) => valori(d?.pesi).sort((a, b) => a.data.localeCompare(b.data));       // dal più vecchio
export const allenamenti = (d) => valori(d?.allenamenti).sort(recenteDopo);                     // dal più recente

// → [{ data, kcal, pasti: [record], extra: [record] }] dal giorno più recente
export const giornate = (d) => {
    const m = new Map();
    const di = (data) => m.get(data) || m.set(data, { data, kcal: 0, pasti: [], extra: [] }).get(data);
    for (const p of valori(d?.pasti)) { const g = di(p.data); g.pasti.push(p); g.kcal += p.kcal || 0; }
    for (const x of valori(d?.extra)) { const g = di(x.data); g.extra.push(x); g.kcal += x.kcal || 0; }
    return [...m.values()].sort(recenteDopo);
};

// Tutto ciò che il paziente ha scritto: note, note nelle serie, messaggi. → [{ il, data, tipo, su, testo }] dal più recente
export const tutteLeNote = (d) => [
    ...valori(d?.note).map((n) => ({ il: n.il, data: giorno(n.il || 0), tipo: n.tipo, su: n.su || '', testo: n.testo })),
    ...valori(d?.allenamenti).flatMap((a) => (a.esercizi || []).flatMap((e) => (e.serie || []).flatMap((s, i) => (s.note
        ? [{ il: Date.parse(a.data), data: a.data, tipo: 'esercizio', su: e.n, testo: s.note, serie: i + 1 }] : [])))),
    ...(d?.messaggi || []).map((x) => ({ il: x.il, data: giorno(x.il || 0), tipo: 'messaggio', su: '', testo: x.testo })),
].sort((a, b) => b.il - a.il);

// Per nome di esercizio: ultima volta, carico massimo, RPE medio dell'ultima volta, note. Chiave = nome in minuscolo.
export const perEsercizio = (d) => {
    const m = new Map();
    for (const a of allenamenti(d)) for (const e of a.esercizi || []) {
        const k = norm(e.n), serie = e.serie || [];
        const v = m.get(k) || m.set(k, { nome: e.n, volte: 0, massimo: 0, ultimo: null, note: [] }).get(k);
        v.volte++;
        v.massimo = Math.max(v.massimo, ...serie.map((s) => s.kg || 0));
        if (!v.ultimo) { const r = serie.map((s) => s.rpe).filter(Boolean); v.ultimo = { data: a.data, serie, rpe: r.length ? Math.round(r.reduce((x, y) => x + y, 0) / r.length * 10) / 10 : null }; }
    }
    for (const n of tutteLeNote(d)) if (n.tipo === 'esercizio' && m.has(norm(n.su))) m.get(norm(n.su)).note.push(n);
    return m;
};

// Per nome di pasto: quante volte registrato, kcal medie, alimenti sostituiti, note. Chiave = nome in minuscolo.
export const perPasto = (d) => {
    const m = new Map();
    const di = (nome) => m.get(norm(nome)) || m.set(norm(nome), { nome, registrati: 0, kcal: 0, sostituzioni: [], note: [] }).get(norm(nome));
    for (const p of valori(d?.pasti).sort(recenteDopo)) {
        const v = di(p.pasto);
        v.kcal = Math.round((v.kcal * v.registrati + (p.kcal || 0)) / (v.registrati + 1));
        v.registrati++;
        for (const x of p.voci || []) if (x.was && v.sostituzioni.length < 20) v.sostituzioni.push({ da: x.was, a: x.n, data: p.data });
    }
    for (const n of tutteLeNote(d)) if (n.tipo === 'pasto') di(n.su).note.push(n);
    return m;
};

// Riassunto corto per un elenco: «3 allenamenti · 12 pasti · 2 pesi · 1 nota»
export const inParole = (n) => [[n.allenamenti, 'allenamento', 'allenamenti'], [n.pasti + (n.extra || 0), 'pasto', 'pasti'], [n.pesi, 'peso', 'pesi'], [n.note, 'nota', 'note']]
    .filter(([q]) => q).map(([q, uno, tanti]) => `${q} ${q === 1 ? uno : tanti}`).join(' · ');
