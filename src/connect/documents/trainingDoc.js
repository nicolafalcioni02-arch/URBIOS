// Scheda di allenamento di URBIOS → corpo del documento. PURO: `summarizeSets` viene passata dal chiamante
// (è la funzione già usata per la stampa), così qui non si importa codice dell'interfaccia.
// `sesso` ('M' o 'F', solo se scritto in anagrafica) serve al telefono per scegliere la figura dei muscoli (D-25).
// Non si inviano: nome/obiettivo del cliente (`cliente`, `obiettivo`), massimali, foto.
const txt = (x, max = 200) => String(x ?? '').trim().slice(0, max);

// Drop set: «dopo quale serie di lavoro | ripetizioni | carico», separati da «;». Un testo solo perché il messaggio
// ha un limite di profondità e di nodi. Se l'esercizio è fatto di soli drop, sono le sue serie normali.
const dropDi = (sets) => {
    let k = -1; const out = [];
    for (const x of sets) {
        if (x.tipo === 'drop') out.push([Math.max(0, k), txt(x.reps, 20), txt(x.load, 20)]);
        else if (x.tipo !== 'riscaldamento' && x.tipo !== 'defaticamento') k++;
    }
    return k < 0 ? '' : out.map((v) => v.map((c) => String(c).replace(/[;|]/g, ' ')).join('|')).join(';').slice(0, 500);
};

// Recupero: `summarizeSets` dà solo i valori diversi; al telefono, se sono più d'uno, ne serve uno per serie di lavoro.
const recDi = (sets, unico) => {
    const lavoro = sets.filter((x) => x.tipo !== 'riscaldamento' && x.tipo !== 'defaticamento'), soli = lavoro.every((x) => x.tipo === 'drop');
    const v = lavoro.filter((x) => soli || x.tipo !== 'drop').map((x) => String(x.rec || '').trim());
    return new Set(v.filter(Boolean)).size > 1 ? v.map((x) => x || '–').join(' / ') : unico;
};

// `caricoDi(nome, pct)`: il carico che il professionista vede calcolato da percentuale e massimale ma non ha scritto.
// Si invia solo il numero del carico, mai il massimale.
// Riscaldamento e defaticamento: «ripetizioni | carico | esercizio, se è un altro», separati da «;» (come i drop).
// `minuti(nome)`: per gli esercizi cardio il numero scritto sono minuti.
const extraDi = (sets, tipo, minuti) => sets.filter((x) => x.tipo === tipo)
    .map((x) => [minuti(x.ex) && /^\d+([.,]\d+)?$/.test(String(x.reps ?? '').trim()) ? `${String(x.reps).trim()} min` : txt(x.reps, 20), txt(x.load, 20), txt(x.ex, 80)].map((c) => c.replace(/[;|]/g, ' ')).join('|'))
    .filter((v) => v !== '||').join(';').slice(0, 500);

export const trainingToDocument = ({ scheda, summarizeSets, sesso, caricoDi = () => null, minuti = () => false }) => {
    const conCarico = (e) => (e.sets || []).map((x) => (x.pct && !String(x.load ?? '').trim() ? { ...x, load: String(caricoDi(e.name, x.pct) ?? '') } : x));
    const settimane = (scheda?.weeks || []).map((w, wi) => ({
        titolo: txt(w.title) || `Settimana ${wi + 1}`,
        scarico: w.kind === 'deload',
        nota: txt(w.note, 500),
        giorni: (w.days || []).map((d, di) => ({
            titolo: txt(d.title) || `Giorno ${di + 1}`,
            nota: txt(d.note, 500),
            esercizi: (d.exercises || []).filter((e) => txt(e.name)).map((e) => {
                const sets = conCarico(e), s = summarizeSets(sets), drop = dropDi(sets), risc = extraDi(sets, 'riscaldamento', minuti), defat = extraDi(sets, 'defaticamento', minuti);
                return { ...(drop ? { drop } : {}), ...(risc ? { risc } : {}), ...(defat ? { defat } : {}), nome: txt(e.name), ss: txt(e.ss, 8), serie: txt(s.serie), carico: txt(s.load, 60), pct: txt(s.pct, 60), rpe: txt(s.rpe, 60), tempo: txt(s.tempo, 60), rec: txt(recDi(sets, s.rec)), note: txt([e.note, ...(s.notes || [])].filter(Boolean).join(' · '), 500) };
            }),
        })).filter((d) => d.esercizi.length),
    })).filter((w) => w.giorni.length);
    if (!settimane.length) throw new Error('La scheda è vuota: compila almeno un esercizio.');
    return { kind: 'training', title: txt(scheda.titolo, 120) || 'Scheda di allenamento', body: { settimane, ...(sesso === 'M' || sesso === 'F' ? { sesso } : {}) } };
};
