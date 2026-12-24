// Funzioni pure dell'interfaccia paziente (nessun React): lettura delle prescrizioni e chiavi del diario locale.
export const arr = (x) => (Array.isArray(x) ? x : []);
export const ymd = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const mmss = (s) => { const x = Math.max(0, Math.floor(s)); return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };

// «4x10», «3×8-10», «4 serie: 12 / 10 / 8 / 6» → numero di serie e ripetizioni. Se non si capisce: 3 serie.
export const parseSets = (s) => {
    const t = String(s || '').replace(/\s*\(\+.*$/, '').replace(/\s*\+\s*\d+\s*drop.*$/i, '').trim();   // riscaldamento e drop non sono ripetizioni
    const m = /^(\d{1,2})\s*(?:[x×*]|serie\b:?)\s*(.*)$/i.exec(t);
    if (m) return { n: Math.max(1, Math.min(12, +m[1])), reps: m[2].trim() };
    if (/^\d{1,2}$/.test(t)) return { n: Math.max(1, +t), reps: '' };
    return { n: 3, reps: t };
};
// «12 / 10 / 8»: ogni serie ha le sue ripetizioni
export const repsOfSet = (reps, i) => { const p = String(reps || '').split('/').map((x) => x.trim()), v = p[Math.min(i, p.length - 1)]; return v === '–' ? '' : v; };
// Drop set ricevuti dal professionista (vedi connect/documents/trainingDoc.js)
export const parseDrop = (s) => String(s || '').split(';').map((x) => x.split('|')).filter((v) => v.length === 3).map(([dopo, reps, carico]) => ({ dopo: +dopo || 0, reps: reps.trim(), carico: carico.trim() }));
// Riscaldamento e defaticamento ricevuti: «10 × 20 kg» oppure «Cyclette, 10 min», una voce per serie
export const testoExtra = (s) => String(s || '').split(';').map((x) => x.split('|')).filter((v) => v.length === 3).map(([reps, carico, ex]) => {
    const kg = carico && (/^\d+([.,]\d+)?$/.test(carico) ? carico + ' kg' : carico);
    return [ex, [kg, reps].filter(Boolean).join(' × ')].filter(Boolean).join(', ');
}).filter(Boolean).join(', poi ');
// Superserie: esercizi di fila con la stessa sigla, si alternano una serie a testa. `list` = [{ n, ss }], `fatte(j)` = serie già fatte
export const gruppo = (list, i) => {
    const s = list[i] && list[i].ss; let a = i, b = i;
    if (s) { while (a > 0 && list[a - 1].ss === s) a--; while (b < list.length - 1 && list[b + 1].ss === s) b++; }
    return [a, b];
};
export const ordine = (list, i) => {
    const [a, b] = gruppo(list, i), giri = Math.max(...list.slice(a, b + 1).map((e) => e.n)), out = [];
    for (let r = 0; r < giri; r++) for (let j = a; j <= b; j++) if (r < list[j].n) out.push([j, r]);
    return out;
};
// prima serie da fare del blocco (da `dopo` in avanti, se indicata): [esercizio, serie] o null
export const daFare = (list, fatte, i, dopo) => {
    const o = ordine(list, i), manca = ([j, r]) => r >= fatte(j);
    if (dopo) { const n = o.slice(o.findIndex(([j, r]) => j === dopo[0] && r === dopo[1]) + 1).find(manca); if (n) return n; }
    return o.find(manca) || null;
};
export const frontiera = (list, fatte) => {
    for (let i = 0; i < list.length; i = gruppo(list, i)[1] + 1) { const t = daFare(list, fatte, i); if (t) return { ex: t[0], set: t[1] }; }
    return null;
};
// dopo la serie `r` dell'esercizio `ex`: cosa viene e se si riposa (dentro lo stesso giro di una superserie no). null = finito
export const avanti = (list, fatte, ex, r) => {
    const n = daFare(list, fatte, ex, [ex, r]);
    if (n) return { ex: n[0], set: n[1], riposo: !(n[1] === r && n[0] > ex) };
    const i = gruppo(list, ex)[1] + 1;
    if (i >= list.length) return null;
    const t = daFare(list, fatte, i) || [i, list[i].n - 1];
    return { ex: t[0], set: t[1], riposo: true };
};
// «Drop set dopo la 3ª serie: 40 kg × 8, poi 30 kg × 8»
export const testoDrop = (drops, n) => {
    const per = new Map();
    drops.forEach((d) => { const k = Math.min(d.dopo, n - 1); per.set(k, [...(per.get(k) || []), d]); });
    const uno = (d) => [d.carico && (/^\d+([.,]\d+)?$/.test(d.carico) ? d.carico + ' kg' : d.carico), d.reps].filter(Boolean).join(' × ') || 'meno peso';
    return [...per].map(([k, l]) => `Drop set dopo la ${k + 1}ª serie: ${l.map(uno).join(', poi ')}`).join('. ');
};

// Tempo della serie `i`. Tempi diversi per serie arrivano uniti da « / » (con gli spazi): «3/1/1/0» invece è un tempo solo
export const tempoOfSet = (tempo, i) => {
    const t = String(tempo || ''), p = t.split(' / '), v = p.length > 1 && p.some((x) => x.length > 2) ? p[Math.min(i, p.length - 1)] : t;
    return v === '–' ? '' : v;
};

// «90''», «90s», «1'30», «2'», «1,5 min», «90» → secondi di recupero (10–600). Non indicato: 60.
export const parseRest = (r) => {
    const t = String(r || '').toLowerCase().replace(/,/g, '.').replace(/[’′]/g, "'").replace(/[″”]/g, '"');
    let m = /(\d+)\s*'\s*(\d+)/.exec(t), sec;
    if (m) sec = +m[1] * 60 + +m[2];
    else if ((m = /(\d+(?:\.\d+)?)\s*(?:''|"|s)/.exec(t))) sec = +m[1];
    else if ((m = /(\d+(?:\.\d+)?)\s*(?:'|m)/.exec(t))) sec = +m[1] * 60;
    else if ((m = /\d+(?:\.\d+)?/.exec(t))) sec = +m[0] <= 10 ? +m[0] * 60 : +m[0];   // un numero piccolo da solo = minuti
    else return 60;
    return Math.max(10, Math.min(600, Math.round(sec)));
};
export const estMinutes = (day) => Math.max(5, Math.round(arr(day && day.esercizi).reduce((t, e) => t + parseSets(e.serie).n * (40 + parseRest(e.rec)), 0) / 60));
export const mealKcal = (m) => arr(m && m.voci).reduce((t, v) => t + (v.kcal || 0), 0);

// Chiavi del diario (tutto resta sul telefono)
export const sessionKey = (docId, w, d, date = ymd()) => `${docId}|${w}|${d}|${date}`;
export const mealKey = (docId, d, m, date = ymd()) => `${docId}|${d}|${m}|${date}`;
export const setsDone = (log, key) => Object.values((log.sessions[key] && log.sessions[key].sets) || {}).reduce((t, a) => t + a.length, 0);
export const daySets = (day) => arr(day && day.esercizi).reduce((t, e) => t + parseSets(e.serie).n, 0);
export const eatenKcal = (log, date, docId, dayIdx, meals) => arr(meals).reduce((t, m, i) => { const r = log.meals[mealKey(docId, dayIdx, i, date)]; return t + (r ? r.kcal : 0); }, 0) + arr(log.extras[date]).reduce((t, x) => t + (x.kcal || 0), 0);

export const todayLabel = (t = Date.now()) => { const s = new Date(t).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }); return s.charAt(0).toUpperCase() + s.slice(1); };
export const lastWeight = (log) => (log.weights.length ? log.weights[log.weights.length - 1] : null);
export const fmtKg = (x) => String(x).replace('.', ',');
// I giorni di dieta non hanno il giorno della settimana: l'indice di oggi lo sceglie il paziente (e si ricorda), altrimenti lo si deduce.
// Ordine: scelta di oggi, giorno con più pasti già registrati, nome del giorno nel titolo, 7 giorni = lunedì…domenica, il primo.
export const dietDayToday = (log, docId, days, date = ymd()) => {
    const list = arr(days), c = log && log.tools && log.tools.dietDay;
    if (c && c.date === date && c.docId === docId && list[c.d]) return c.d;
    const cnt = {};
    Object.keys((log && log.meals) || {}).forEach((k) => { const p = k.split('|'); if (p.length === 4 && p[0] === docId && p[3] === date) cnt[p[1]] = (cnt[p[1]] || 0) + 1; });
    let best = -1, n = 0;
    list.forEach((_, i) => { if ((cnt[i] || 0) > n) { n = cnt[i]; best = i; } });
    if (best >= 0) return best;
    const name = ['domenica', 'lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato'][new Date(date + 'T00:00:00').getDay()];
    const byName = list.findIndex((x) => String((x && x.titolo) || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(name));
    if (byName >= 0) return byName;
    return list.length === 7 ? (new Date(date + 'T00:00:00').getDay() + 6) % 7 : 0;
};
// Primo pasto di oggi non ancora registrato (prima dieta, giorno di oggi): serve a «Cosa mangiamo?»
export const nextMeal = (docs, getDoc, log, date = ymd()) => {
    for (const meta of docs.filter((d) => d.kind === 'diet').slice(0, 1)) {   // solo la dieta in corso (la più recente)
        const giorni = arr(getDoc(meta.docId) && getDoc(meta.docId).body && getDoc(meta.docId).body.giorni), d = dietDayToday(log, meta.docId, giorni, date);
        const i = arr(giorni[d] && giorni[d].pasti).findIndex((_, k) => !log.meals[mealKey(meta.docId, d, k, date)]);
        if (i >= 0) return { docId: meta.docId, d, m: i };
    }
    return null;
};

export const fmtDay = (d) => String(d || '').split('-').reverse().slice(0, 2).join('/');
// Peso suggerito per oggi: semplice e prudente, parte da ciò che hai fatto l'ultima volta. Il carico indicato dal professionista prevale.
export const suggestLoad = (hist, name, prescribed, today = ymd()) => {
    const past = arr(hist[name]).filter((h) => h.date !== today && arr(h.sets).length);
    const last = past[past.length - 1];
    if (!last) return prescribed ? { kg: prescribed, why: 'Carico indicato dal professionista.' } : null;
    const kgs = last.sets.map((s) => s.kg).filter((x) => Number.isFinite(x)), rp = last.sets.map((s) => s.rpe).filter((x) => Number.isFinite(x));
    if (!kgs.length) return prescribed ? { kg: prescribed, why: 'Carico indicato dal professionista.' } : null;
    const top = Math.max(...kgs), r = rp.length ? Math.max(...rp) : null;
    const base = r !== null && r <= 7 ? { kg: +(top + 2.5).toFixed(1), why: `L'ultima volta ${top} kg con RPE ${r}: puoi salire un po'.` }
        : r !== null && r >= 9 ? { kg: top, why: `L'ultima volta RPE ${r}: tieni ${top} kg.` } : { kg: top, why: `Come l'ultima volta (${top} kg).` };
    return prescribed && prescribed !== base.kg ? { ...base, why: base.why + ` Il professionista indica ${prescribed} kg: se hai dubbi segui lui.` } : base;
};

// Stato di un allenamento (doc + settimana + giorno): fatto (tutte le serie, in una qualsiasi data), iniziato o da fare.
export const dayStatus = (log, docId, w, d, day) => {
    const tot = daySets(day), pre = `${docId}|${w}|${d}|`;
    let best = null, part = 0, partDate = null;
    const cut = ymd(Date.now() - 2 * 86400000); // un allenamento iniziato e lasciato lì scade dopo 2 giorni
    for (const k of Object.keys(log.sessions)) {
        if (!k.startsWith(pre)) continue;
        const date = k.slice(pre.length), n = setsDone(log, k);
        if (tot && n >= tot) { if (!best || date > best) best = date; }
        else if (date >= cut && (n > part || (n === part && n > 0 && date > (partDate || '')))) { part = n; partDate = date; }
    }
    if (best) return { state: 'done', date: best, done: tot, tot };
    if (part) return { state: 'part', date: partDate, done: part, tot };
    return { state: 'todo', done: 0, tot };
};
// Data della seduta da usare: se l'allenamento è iniziato (ieri o l'altro ieri) si riprende quella, altrimenti oggi.
export const sessionDate = (log, docId, w, d, day) => { const st = dayStatus(log, docId, w, d, day); return st.state === 'part' ? st.date : ymd(); };
// Settimana da mostrare: la prima con almeno un allenamento non fatto (altrimenti l'ultima).
export const currentWeek = (log, docId, weeks) => {
    for (let w = 0; w < weeks.length; w++) if (arr(weeks[w].giorni).some((day, d) => dayStatus(log, docId, w, d, day).state !== 'done')) return w;
    return Math.max(0, weeks.length - 1);
};
// Il PROSSIMO allenamento da fare (prima uno iniziato, poi il primo non fatto); se è tutto fatto, l'ultimo.
export const prossimoAllenamento = (docs, getDoc, log) => {
    let todo = null, part = null, last = null;
    for (const meta of docs.filter((d) => d.kind === 'training')) {
        const doc = getDoc(meta.docId), weeks = arr(doc && doc.body && doc.body.settimane);
        weeks.forEach((wk, w) => arr(wk.giorni).forEach((day, di) => {
            const st = dayStatus(log, meta.docId, w, di, day), h = { meta, day, di, w, st };
            if (st.state === 'part' && !part) part = h; else if (st.state === 'todo' && !todo) todo = h; else if (st.state === 'done') last = h;
        }));
    }
    return part || todo || last;
};
// Kcal segnate in un giorno (pasti e fuori piano)
export const kcalDelGiorno = (log, date) => Object.entries(log.meals).filter(([k]) => k.endsWith('|' + date)).reduce((t, [, r]) => t + (r.kcal || 0), 0) + arr(log.extras[date]).reduce((t, x) => t + (x.kcal || 0), 0);
// Obiettivo kcal della dieta in corso nel giorno scelto oggi (null se non c'è una dieta)
export const obiettivoKcal = (docs, getDoc, log, date = ymd()) => {
    const m = docs.find((d) => d.kind === 'diet'), doc = m && getDoc(m.docId), gg = arr(doc && doc.body && doc.body.giorni); if (!gg.length) return null;
    const g = gg[Math.min(dietDayToday(log, m.docId, gg, date), gg.length - 1)], o = g.obiettivo || doc.body.obiettivo;
    return (o && o.kcal) || arr(g.pasti).reduce((t, p) => t + mealKcal(p), 0);
};
// Quanto è piena la sfera (0..1): pasti segnati sull'obiettivo e serie fatte oggi nell'allenamento più avanti
export const pienezza = (docs, getDoc, log, date = ymd()) => {
    const target = obiettivoKcal(docs, getDoc, log, date), pasti = target ? Math.min(1, kcalDelGiorno(log, date) / target) : 0;
    let palestra = 0;
    Object.keys(log.sessions).filter((k) => k.endsWith('|' + date)).forEach((k) => {
        const [docId, w, d] = k.split('|'), doc = getDoc(docId), day = arr(arr(doc && doc.body && doc.body.settimane)[w] && doc.body.settimane[w].giorni)[d], tot = day ? daySets(day) : 0;
        if (tot) palestra = Math.max(palestra, Math.min(1, setsDone(log, k) / tot));
    });
    const scheda = docs.some((d) => d.kind === 'training');
    return target && scheda ? .12 + .68 * pasti + .2 * palestra : target ? .12 + .88 * pasti : scheda ? .12 + .88 * palestra : .3;
};

// Strumenti del paziente nel diario (visita, appunti, spesa): crea i campi se mancano (anche nella modalità prova)
export const toolsOf = (log) => { const x = log.tools || (log.tools = {}); if (!Array.isArray(x.notes)) x.notes = []; if (!x.shop) x.shop = {}; if (x.visit === undefined) x.visit = null; if (x.dietDay === undefined) x.dietDay = null; if (!x.cfg) x.cfg = { days: 7, people: 1 }; if (!x.prods) x.prods = {}; if (!x.links) x.links = {}; if (!Array.isArray(x.notePiano)) x.notePiano = []; return x; };

// Riepilogo di fine allenamento: kg sollevati (kg × ripetizioni prescritte, 10 se non indicate), confronto con l'ultima volta e nuovi record
export const repsNum = (s) => { const m = /\d+/.exec(String(s || '')); return m ? +m[0] : 10; };
const volOf = (sess, list) => Object.entries((sess && sess.sets) || {}).reduce((t, [i, a]) => t + arr(a).reduce((s, r) => s + (Number.isFinite(r.kg) ? r.kg * (r.reps || repsNum(list[i] && list[i].reps)) : 0) + arr(r.drop).reduce((q, x) => q + (x.kg || 0) * (x.reps || 0), 0), 0), 0);
export const workoutSummary = (log, docId, w, d, list, date = ymd()) => {
    const pre = `${docId}|${w}|${d}|`, cur = log.sessions[pre + date], vol = Math.round(volOf(cur, list));
    const olds = Object.keys(log.sessions).filter((k) => k.startsWith(pre) && k !== pre + date && k.slice(pre.length) < date).sort();
    const prevVol = olds.length ? Math.round(volOf(log.sessions[olds[olds.length - 1]], list)) : null;
    const records = [];
    list.forEach((e) => {
        // una seduta ripresa ha serie in due giorni (quello d'inizio e oggi): contano entrambi come «questa seduta»
        const h = arr(log.hist[e.name]), mine = (x) => x.date === date || x.date === ymd(), prev = h.filter((x) => !mine(x)).flatMap((x) => arr(x.sets).map((s) => s.kg)).filter(Number.isFinite);
        const top = Math.max(0, ...h.filter(mine).flatMap((x) => arr(x.sets).map((s) => s.kg)).filter(Number.isFinite));
        if (prev.length && top > Math.max(...prev)) records.push({ name: e.name, kg: top });
    });
    return { vol, prevVol, records, sets: Object.values((cur && cur.sets) || {}).reduce((t, a) => t + arr(a).length, 0) };
};
export const HYPE_START = ['Spingi al massimo e divertiti!', 'Oggi si va forte: dai che ci siamo!', 'Un esercizio alla volta. Tu ce la fai!', 'Scalda i muscoli: si parte!'];
export const HYPE_BACK = ['Si riparte da dove eri: ottimo!', 'Bentrovati in palestra: continuiamo!'];
export const HYPE_END = ['Grande lavoro, oggi hai fatto la differenza!', 'Un allenamento in più nel tuo diario: bravissimo!', 'Costanza e impegno: i risultati arrivano così!', 'Ce l\'hai fatta. Ora riposa e recupera!'];

// Macro (proteine, carboidrati, grassi) delle voci che arrivano da un prodotto scansionato: `mm` è per 100 g, `g` i grammi mangiati.
export const macrosOf = (list) => arr(list).reduce((t, e) => (e && e.mm ? { p: t.p + (e.mm.p || 0) * e.g / 100, c: t.c + (e.mm.c || 0) * e.g / 100, f: t.f + (e.mm.f || 0) * e.g / 100, n: t.n + 1 } : t), { p: 0, c: 0, f: 0, n: 0 });
export const dayMacros = (log, date) => {
    const l = []; Object.entries(log.meals || {}).forEach(([k, r]) => { if (k.endsWith('|' + date)) l.push(...arr(r.list)); });
    l.push(...arr((log.extras || {})[date])); return macrosOf(l.filter((e) => !(e && e.piano)));
};

// Un prodotto letto dal codice entra tra gli alimenti dell'app (al massimo 200, i più vecchi escono)
export const addProd = (log, prod) => { const t = toolsOf(log); t.prods[prod.ean] = prod; const k = Object.keys(t.prods); if (k.length > 200) delete t.prods[k[0]]; };
