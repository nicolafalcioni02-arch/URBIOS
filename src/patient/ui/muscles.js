// Da nome dell'esercizio ai muscoli lavorati, e conteggio delle serie per muscolo dal diario locale. Funzioni pure.
// Qui stanno anche i conti di Analisi (giorni, serie, fatica, forza, schede): provati in `test/analisi.test.js`.
// Le regole guardano parole comuni (italiano e inglese); la PRIMA che corrisponde vince. Esercizio sconosciuto ⇒ nessun muscolo.
import { arr, dayStatus, daySets, durataFatta, fmtDay, fmtKg, leggiReps, parseSets, prossimoAllenamento, repsOfSet } from './logic.js';

export const MUSCLES = { chest: 'Petto', shoulders: 'Spalle', biceps: 'Bicipiti', triceps: 'Tricipiti', forearms: 'Avambracci', abs: 'Addome', traps: 'Trapezio', lats: 'Dorso', lower: 'Lombari', glutes: 'Glutei', quads: 'Quadricipiti', hams: 'Femorali', calves: 'Polpacci' };
const RULES = [
    [/leg curl|femoral|curl (da )?sdraiato|nordic/i, { hams: 1, calves: 0.2 }],
    [/stacco rumeno|romanian|rdl|good ?morning/i, { hams: 1, glutes: 0.7, lower: 0.5 }],
    [/stacco/i, { hams: 0.7, glutes: 0.8, lower: 0.8, lats: 0.3, traps: 0.3 }],
    [/hip ?thrust|ponte|glute|gluteo|^(?!.*tricip).*kick ?back/i, { glutes: 1, hams: 0.4 }],
    [/abdut|abductor/i, { glutes: 1 }],
    [/calf|polpacc|gemell|soleo/i, { calves: 1 }],
    [/leg ?press|pressa|squat|goblet|hack|affond|lunge|step ?up|split|leg ?extension/i, { quads: 1, glutes: 0.6, hams: 0.2 }],
    [/hyperext|iperext|lombar|superman|bird ?dog/i, { lower: 1, glutes: 0.4 }],
    [/crunch|plank|addom|dead ?bug|sit[- ]?up|core|russian|mountain|ab wheel|leg raise|sollevamento gambe/i, { abs: 1 }],
    [/face ?pull|shrug|scrollat|trapez|alzate posteriori|rear/i, { traps: 0.8, shoulders: 0.6 }],
    [/lat |lat$|pulldown|trazion|pull[- ]?up|\bchin|rematore|row|rowing|t-bar/i, { lats: 1, biceps: 0.5, traps: 0.4 }],
    [/alzate|military|shoulder|spalle|arnold|overhead|lento|press sopra/i, { shoulders: 1, triceps: 0.4 }],
    [/tricip|french|pushdown|skull|estension\w* (al )?cavo|kickback tri|dip|parallele/i, { triceps: 1, chest: 0.3, shoulders: 0.2 }],
    [/bicip|curl|hammer|martello|preacher|scott/i, { biceps: 1, forearms: 0.4 }],
    [/panca|chest|croci|fly|pectoral|distension|piegament|push[- ]?up|cavi incrociati/i, { chest: 1, triceps: 0.5, shoulders: 0.4 }],
    [/avambrac|wrist|polso|farmer/i, { forearms: 1 }],
];
export const muscleOf = (name) => { const n = String(name || ''); for (const [re, m] of RULES) if (re.test(n)) return m; return null; };

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// il giorno `n` giorni dopo (o prima), a mezzanotte: sul calendario, non a blocchi di 24 ore, che col cambio dell'ora ne saltano uno
export const giornoPiu = (t, n) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); };
export const lunedi = (now = Date.now()) => giornoPiu(now, -((new Date(now).getDay() + 6) % 7));
export const sinceDate = (days, now = Date.now()) => iso(giornoPiu(now, 1 - days));
const quante = (h) => arr(h && h.sets).length;
const sedute = (hist) => Object.entries(hist || {}).flatMap(([name, list]) => arr(list).filter(quante).map((h) => ({ name, date: h.date, sets: h.sets })));

// serie (pesate) per muscolo negli ultimi `days` giorni, oggi compreso
export const setsByMuscle = (hist, days, now = Date.now()) => {
    const from = sinceDate(days, now), out = {};
    for (const h of sedute(hist)) { const m = h.date >= from && muscleOf(h.name); if (m) for (const [k, w] of Object.entries(m)) out[k] = (out[k] || 0) + h.sets.length * w; }
    return out;
};
export const setsSince = (hist, days, now = Date.now()) => sedute(hist).filter((h) => h.date >= sinceDate(days, now)).reduce((t, h) => t + h.sets.length, 0);
// i muscoli dal più allenato: { primi: quelli alla pari in testa (al massimo due), poi: i due dopo }. Le serie sono pesate, quindi si confrontano arrotondate
export const muscoliTop = (sets) => {
    const l = Object.entries(sets).map(([k, v]) => [k, Math.round(v)]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const pari = l.length > 1 && l[0][1] === l[1][1] ? 2 : 1;
    return { primi: l.slice(0, pari).map(([k]) => k), poi: l.slice(pari, pari + 2).map(([k]) => k), tutti: l };
};

// i nomi degli esercizi a tempo (plank, camminate): lì il numero segnato sono secondi, non ripetizioni
export const aTempo = (docs, getDoc) => new Set(docs.filter((d) => d.kind === 'training').flatMap((m) => arr(((getDoc(m.docId) || {}).body || {}).settimane)).flatMap((w) => arr(w.giorni)).flatMap((g) => arr(g.esercizi))
    .filter((e) => parseSets(e.serie).reps.split('/').some((r) => leggiReps(r).tempo)).map((e) => e.nome));
// i kg spostati in una serie, scalate comprese: peso × ripetizioni, zero se manca uno dei due
const kgDi = (s) => [s, ...arr(s.drop)].reduce((t, x) => t + (x.kg > 0 && x.reps > 0 ? x.kg * x.reps : 0), 0);

// serie e kg totali per settimana (lunedì-domenica), ultime `n` settimane, dalla più vecchia. `tempo`: gli esercizi a tempo, senza kg
export const weekly = (hist, n = 6, now = Date.now(), tempo = new Set()) => {
    const lun = lunedi(now), l = sedute(hist);
    return Array.from({ length: n }, (_, i) => {
        const s = giornoPiu(lun, (i - n + 1) * 7), from = iso(s), to = iso(giornoPiu(s, 6));
        const sue = l.filter((h) => h.date >= from && h.date <= to);
        return { from, to, label: `${s.getDate()}/${s.getMonth() + 1}`, sets: sue.reduce((t, h) => t + h.sets.length, 0), kg: Math.round(sue.reduce((t, h) => t + (tempo.has(h.name) ? 0 : h.sets.reduce((q, x) => q + kgDi(x), 0)), 0)) };
    });
};

// I giorni in palestra delle ultime 4 settimane (da lunedì): un giorno conta anche con poche serie, per questo non si chiamano «allenamenti»
export const giorniInPalestra = (log, now = Date.now(), indietro = 0) => {   // `indietro`: quante pagine da 4 settimane prima di adesso
    const si = new Set(sedute(log.hist).map((h) => h.date)), oggi = iso(new Date(now)), inizio = giornoPiu(lunedi(now), -21 - 28 * indietro);
    for (const [k, x] of Object.entries(log.sessions || {})) if (Object.values((x && x.sets) || {}).some((a) => arr(a).length)) si.add(k.split('|').pop());
    const celle = Array.from({ length: 28 }, (_, i) => { const g = giornoPiu(inizio, i), d = iso(g); return { d, n: g.getDate(), si: si.has(d), oggi: d === oggi, dopo: d > oggi }; });
    return { celle, quanti: celle.filter((c) => c.si).length, tutte: [0, 7, 14, 21].every((w) => celle.slice(w, w + 7).some((c) => c.si)), mai: !si.size, prima: [...si].some((d) => d < iso(inizio)) };
};
// che cosa si è fatto un giorno: quante serie e quali esercizi
export const delGiorno = (log, date) => {
    const l = sedute(log.hist).filter((h) => h.date === date), n = l.reduce((t, h) => t + h.sets.length, 0);
    return { serie: n || Object.entries(log.sessions || {}).filter(([k]) => k.endsWith('|' + date)).reduce((t, [, x]) => t + Object.values((x && x.sets) || {}).reduce((s, a) => s + arr(a).length, 0), 0), esercizi: l.map((h) => h.name) };
};

// quante serie leggere (fatica fino a 7), medie (8) e dure (9 e 10); null se quelle segnate sono troppo poche per dire qualcosa
export const fatica = (hist, days = 30, now = Date.now()) => {
    const from = sinceDate(days, now), c = [0, 0, 0];
    for (const h of sedute(hist)) if (h.date >= from) for (const s of h.sets) { const r = +s.rpe; if (Number.isFinite(r) && r > 0) c[r <= 7 ? 0 : r < 9 ? 1 : 2]++; }
    return c[0] + c[1] + c[2] < 5 ? null : c;
};

// Forza: per ogni esercizio il peso più alto di ogni volta (le ultime 10). `sale` = l'ultima volta più della prima che si vede.
// Prima quelli in salita, poi i più recenti
const topKg = (sets) => Math.max(0, ...sets.map((s) => +s.kg).filter(Number.isFinite));
export const carichi = (hist) => {
    const per = new Map();
    for (const h of sedute(hist)) { const kg = topKg(h.sets); if (kg > 0) per.set(h.name, [...(per.get(h.name) || []), { date: h.date, kg }]); }
    return [...per].map(([name, tutti]) => {
        tutti.sort((a, b) => a.date.localeCompare(b.date));
        const pts = tutti.slice(-10), ultimo = pts[pts.length - 1], max = tutti.reduce((m, p) => (p.kg > m.kg ? p : m));   // il massimo, la prima volta che c'è riuscito
        return { name, pts, ultimo, max, sale: ultimo.kg > pts[0].kg };
    }).sort((a, b) => b.sale - a.sale || b.ultimo.date.localeCompare(a.ultimo.date));
};

// Ripetizioni: per ogni esercizio, con lo stesso peso, il numero più alto di ogni volta (le ultime 10). Il peso è l'ultimo usato in almeno
// due giorni, così c'è qualcosa da confrontare; se non c'è, l'ultimo usato. `kg` zero = senza peso
export const ripetizioni = (hist, tempo = new Set()) => {
    const per = new Map();
    for (const h of sedute(hist)) if (!tempo.has(h.name)) for (const s of h.sets) {
        if (!(s.reps > 0)) continue;
        const pesi = per.get(h.name) || per.set(h.name, new Map()).get(h.name), kg = s.kg > 0 ? +s.kg : 0, giorni = pesi.get(kg) || pesi.set(kg, {}).get(kg);
        giorni[h.date] = Math.max(giorni[h.date] || 0, +s.reps);
    }
    return [...per].map(([name, pesi]) => {
        const l = [...pesi].map(([kg, g]) => ({ name, kg, pts: Object.keys(g).sort().slice(-10).map((date) => ({ date, reps: g[date] })) })).map((x) => ({ ...x, ultimo: x.pts[x.pts.length - 1] }));
        const x = l.sort((a, b) => (b.pts.length > 1) - (a.pts.length > 1) || b.ultimo.date.localeCompare(a.ultimo.date) || b.kg - a.kg)[0];
        return { ...x, sale: x.ultimo.reps > x.pts[0].reps };
    }).sort((a, b) => b.sale - a.sale || b.ultimo.date.localeCompare(a.ultimo.date));
};

// Le schede: quella in corso (la stessa della Palestra) e tutte le altre, finite o no: nessuna resta irraggiungibile
export const schedeDi = (docs, getDoc, log) => {
    const p = prossimoAllenamento(docs, getDoc, log), altre = []; let attiva = null;
    for (const meta of docs.filter((d) => d.kind === 'training')) {
        const doc = getDoc(meta.docId), weeks = arr(doc && doc.body && doc.body.settimane), st = weeks.flatMap((wk, w) => arr(wk.giorni).map((day, d) => dayStatus(log, meta.docId, w, d, day)));
        if (!st.length) continue;
        const fatto = weeks.flatMap((wk, w) => arr(wk.giorni).map((day, d) => fattoDi(log, meta.docId, w, d, day))).filter(Boolean);   // anche gli allenamenti lasciati a metà
        const x = { meta, weeks, tot: st.length, fatti: st.filter((s) => s.state === 'done').length, iniziata: fatto.length > 0, last: fatto.map((f) => f.date).sort().pop() || null };
        if (p && p.meta.docId === meta.docId) attiva = { ...x, open: { name: 'train', id: meta.docId, w: p.w, d: p.di } }; else altre.push(x);
    }
    return { attiva, altre: altre.sort((a, b) => String(b.last || '').localeCompare(String(a.last || ''))) };
};

// Tabella: che cosa si è fatto di un giorno della scheda. Finito → { testo: 'fatto il 25/12', sets }; a metà → '2 di 13 serie, il 25/12'
// le serie di una seduta che sono ancora di questi esercizi: se la scheda è cambiata, quelle di un altro esercizio non contano
const sueSerie = (s, day) => Object.fromEntries(Object.entries((s && s.sets) || {}).filter(([i]) => { const n = s.nomi && s.nomi.es && s.nomi.es[i]; return !n || n === (arr(day.esercizi)[i] || {}).nome; }));
export const fattoDi = (log, docId, w, d, day) => {
    const pre = `${docId}|${w}|${d}|`, st = dayStatus(log, docId, w, d, day);
    if (st.state === 'done') return { testo: 'fatto il ' + fmtDay(st.date), date: st.date, sets: sueSerie(log.sessions[pre + st.date], day) };
    const k = Object.keys(log.sessions || {}).filter((x) => x.startsWith(pre) && Object.values(log.sessions[x].sets || {}).some((s) => arr(s).length)).sort().pop();
    if (!k) return null;
    const date = k.slice(pre.length), sets = sueSerie(log.sessions[k], day), n = arr(day.esercizi).reduce((t, e, i) => t + Math.min(arr(sets[i]).length, parseSets(e.serie).n), 0);
    return n ? { testo: `${n} di ${daySets(day)} serie, il ${fmtDay(date)}`, date, sets } : null;
};
// le serie fatte a parole, quelle uguali di fila insieme: «2 volte 70 kg × 10; 65 kg × 8». Con «max» o «8-10» in scheda, se non è segnato
// quante se ne sono fatte si scrive solo il peso
const uno = (kg, rip) => (kg > 0 || !/^\d+$/.test(rip) ? [Number.isFinite(kg) && kg > 0 ? `${fmtKg(kg)} kg` : '', rip].filter(Boolean).join(' × ') : `${rip} ripetizioni`);
export const serieFatte = (svolte, serie) => {
    const { reps } = parseSets(serie), out = [];
    arr(svolte).forEach((r, i) => {
        const scritte = repsOfSet(reps, i), sicure = /^\d/.test(scritte) && !/^\d+\s*[-–]\s*\d/.test(scritte) ? scritte : '';
        const t = [uno(r.kg, r.reps && leggiReps(scritte).tempo ? durataFatta(r.reps) : r.reps || sicure) || 'fatta', ...arr(r.drop).map((x) => uno(x.kg, x.reps) || 'meno peso')].join(', poi ');
        if (out.length && out[out.length - 1].t === t) out[out.length - 1].n++; else out.push({ t, n: 1 });
    });
    return out.length === 1 && out[0].t === 'fatta' ? `${out[0].n} serie` : out.map(({ t, n }) => (n > 1 ? `${n} volte ${t}` : t)).join('; ');
};

// Un giorno aperto dal calendario: gli allenamenti di quel giorno, ognuno con i suoi esercizi e le serie fatte a parole. I nomi sono quelli
// scritti nel diario quel giorno; la scheda serve solo per le ripetizioni non segnate, e solo se l'esercizio è ancora lo stesso
export const giornata = (log, date, getDoc) => {
    const voce = (nome, svolte, serie) => {
        const f = svolte.map((r) => +r.rpe).filter((x) => x > 0), da = Math.min(...f), a = Math.max(...f);
        return { nome, testo: serieFatte(svolte, serie), fatica: !f.length ? '' : da === a ? fmtKg(a) : `da ${fmtKg(da)} a ${fmtKg(a)}` };
    };
    const visti = new Set(), out = [];
    for (const [k, s] of Object.entries(log.sessions || {}).filter(([k]) => k.endsWith('|' + date)).sort(([, x], [, y]) => (x.started || 0) - (y.started || 0))) {
        const [docId, w, d] = k.split('|'), doc = getDoc(docId), day = arr((arr(doc && doc.body && doc.body.settimane)[w] || {}).giorni)[d], nomi = s.nomi || {};
        const fatti = Object.entries(s.sets || {}).filter(([, x]) => arr(x).length).map(([i, x]) => {
            const e = arr(day && day.esercizi)[i] || {}, nome = (nomi.es && nomi.es[i]) || e.nome || 'Esercizio';
            visti.add(nome);
            return { n: x.length, ...voce(nome, x, nome === e.nome ? e.serie : '') };
        });
        if (fatti.length) out.push({ titolo: nomi.giorno || (day && day.titolo) || '', serie: fatti.reduce((t, x) => t + x.n, 0), min: Math.round((s.secs || 0) / 60), esercizi: fatti });
    }
    const soli = sedute(log.hist).filter((h) => h.date === date && !visti.has(h.name));   // nello storico ma in nessuna seduta: si vedono lo stesso
    if (soli.length) out.push({ titolo: '', serie: soli.reduce((t, h) => t + h.sets.length, 0), min: 0, esercizi: soli.map((h) => ({ n: h.sets.length, ...voce(h.name, h.sets, '') })) });
    return out;
};
