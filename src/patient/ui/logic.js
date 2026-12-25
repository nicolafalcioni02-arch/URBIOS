// Funzioni pure dell'interfaccia paziente (nessun React): lettura delle prescrizioni e chiavi del diario locale.
export const arr = (x) => (Array.isArray(x) ? x : []);
export const ymd = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const mmss = (s) => { const x = Math.max(0, Math.floor(s)); return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };

// «4x10», «3×8-10», «2-3x10», «4 serie: 12 / 10 / 8 / 6» → numero di serie e ripetizioni. «20 min» da solo è una serie sola.
// Se non si capisce: 3 serie.
export const parseSets = (s) => {
    const t = String(s || '').replace(/\s*\(\+.*$/, '').replace(/\s*\+\s*\d+\s*drop.*$/i, '').trim();   // riscaldamento e drop non sono ripetizioni
    const m = /^(?:\d{1,2}\s*[-–]\s*)?(\d{1,2})\s*(?:[x×*]|serie\b:?)\s*(.*)$/i.exec(t), n = (x) => Math.max(1, Math.min(30, +x));
    if (m) return { n: n(m[1]), reps: m[2].trim() };
    if (/^\d{1,2}$/.test(t)) return { n: n(t), reps: '' };
    return { n: /^\d+([.,]\d+)?\s*(min(ut[oi])?\b|km\b|'(?!')|[’′])/i.test(t) ? 1 : 3, reps: t };
};
// «12 / 10 / 8»: ogni serie ha le sue ripetizioni
export const repsOfSet = (reps, i) => { const p = String(reps || '').split('/').map((x) => x.trim()), v = p[Math.min(i, p.length - 1)]; return v === '–' ? '' : v; };
// Un tempo scritto a parole: «40s», «30-45 s», «1'30», «1:30», «1 min 30 s», «20 min per lato» → { da, a, resto } in secondi, o null
const tempoScritto = (x) => {
    const t = String(x || '').trim().replace(/,/g, '.').replace(/[’′]/g, "'").replace(/[″”]/g, '"'), num = String.raw`(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?\s*`;
    let m = /^(\d+):(\d{2})(?!\d)\s*(.*)$/.exec(t);
    if (m) { const v = +m[1] * 60 + +m[2]; return { da: v, a: v, resto: m[3] }; }
    if ((m = new RegExp(`^${num}(?:min(?:ut[oi])?(?![a-z])\\.?|'(?!'))\\s*(?:e\\s+)?(?:(\\d+)\\s*(?:''|"|s(?:ec(?:ond[oi])?)?(?![a-z])\\.?)?(?!\\s*[-–\\d]))?\\s*(.*)$`, 'i').exec(t))) { const s = +(m[3] || 0); return { da: Math.round(+m[1] * 60) + s, a: Math.round(+(m[2] || m[1]) * 60) + s, resto: m[4] }; }
    if ((m = new RegExp(`^${num}(?:''|"|s(?:ec(?:ond[oi])?)?(?![a-z])\\.?)\\s*(.*)$`, 'i').exec(t))) return { da: Math.round(+m[1]), a: Math.round(+(m[2] || m[1])), resto: m[3] };
    return null;
};
// Una durata fatta, a parole: «40 s», «20 min», «1:30 min»
export const durataFatta = (s) => (s < 60 ? s + ' s' : (s % 60 ? fmtTempo(s) : s / 60) + ' min');
// Le ripetizioni di una serie, lette per l'allenamento: { n, dopo, tempo, chiedi }
//  n = quante (o i secondi, con `tempo`), null se non c'è un numero · dopo = quello che segue («per gamba»)
//  chiedi = il numero da solo non dice quante se ne fanno («max», «8-10»): si domanda a serie finita
export const leggiReps = (x) => {
    const t = String(x || '').trim(), q = tempoScritto(t);
    if (!t || t === '–') return { n: null, dopo: '', tempo: false, chiedi: false };
    if (q && q.da > 0) return { n: q.da, dopo: q.resto, tempo: true, chiedi: false };
    const m = /^(\d+)(.*)$/.exec(t), resto = m ? m[2].trim() : '';
    if (!m) return { n: null, dopo: '', tempo: false, chiedi: true };
    const incerto = /^([-–+]|a\s*\d|o\s)/i.test(resto);
    return { n: +m[1], dopo: incerto ? '' : resto, tempo: false, chiedi: incerto };
};
// Il carico scritto dal professionista per la serie `i`: { kg, testo }. «20 kg per mano» → 20 e «per mano»; «bilanciere vuoto» → solo testo.
// Con la sola percentuale: «75% del massimo». Zero = corpo libero.
const grande = (t) => t.charAt(0).toUpperCase() + t.slice(1), percento = (t) => (t ? t.replace(/\s*%/g, '') + '% del massimo' : '');
export const leggiCarico = (carico, pct, i = 0) => {
    const t = repsOfSet(carico, i), m = /^\+?\s*(\d+(?:[.,]\d+)?)(\s*[-–]\s*\d+(?:[.,]\d+)?)?\s*(kg\b|chili\b)?\s*(.*)$/i.exec(t);
    if (!t) return { kg: null, testo: percento(repsOfSet(pct, i)) };
    if (/^\d+(?:[.,]\d+)?(\s*[-–]\s*\d+)?\s*%/.test(t)) return { kg: null, testo: grande(/%$/.test(t) ? percento(t) : t) };
    if (!m || (m[4] && !m[3])) return { kg: null, testo: grande(t) };   // «2 manubri»: il numero non sono chili
    const kg = parseFloat(m[1].replace(',', '.'));
    if (!kg && !m[2]) return { kg: null, testo: 'Corpo libero' };
    return { kg, testo: m[2] ? `scheda: ${m[1]}${m[2]}`.replace(/\s*[-–]\s*/, '-') : m[4] };
};
const SENZA_PESI = /piegament|push.?up|plank|trazion|pull.?up|chin.?up|\bdip\b|crunch|sit.?up|addominal|burpee|jump|salt[oi]\b|corsa|camminat|mobilit|stretch|allungament|cat.?cow|dead.?bug|bird.?dog|ponte|bridge|hollow|superman|mountain|wall.?sit/i;
// Da che peso si parte: { kg, testo, da } (`da`: scheda, oggi = quello della serie prima, prima = l'ultima volta). Il numero del professionista vince sempre; senza, si parte da quello usato oggi, poi dalla stessa
// serie dell'ultima volta: mai di più, e mai in una settimana di scarico. `kg: null` = nessun numero, si mostra `testo` («–» se non c'è)
export const pesoDaCui = ({ hist, nome, carico, pct, serie = 0, fatte = [], scarico = false, oggi = ymd() }) => {
    const c = leggiCarico(carico, pct, serie), perSerie = String(carico || '').includes('/'), ora = fatte.length ? +fatte[fatte.length - 1].kg : 0;
    if (perSerie && c.kg !== null) return { ...c, da: 'scheda' };
    if (ora > 0) return { kg: ora, testo: c.kg !== null ? c.testo : '', da: ora === c.kg ? 'scheda' : 'oggi' };
    if (c.kg !== null) return { ...c, da: 'scheda' };
    if (c.testo) return c;
    const prima = scarico ? [] : arr((hist || {})[nome]).filter((h) => h.date !== oggi && arr(h.sets).length), u = prima.length ? prima[prima.length - 1].sets : [];
    const kg = u.length ? +u[Math.min(serie, u.length - 1)].kg : 0;
    return kg > 0 ? { kg, testo: '', da: 'prima' } : { kg: null, testo: SENZA_PESI.test(nome || '') ? 'Corpo libero' : '' };
};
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
// dopo la serie `r` dell'esercizio `ex`: cosa viene e se si riposa (dentro lo stesso giro di una superserie no). null = più avanti non c'è altro:
// quello rimasto indietro lo dice `mancanti`.
export const avanti = (list, fatte, ex, r) => {
    const n = daFare(list, fatte, ex, [ex, r]);
    if (n) return { ex: n[0], set: n[1], riposo: !(n[1] === r && n[0] > ex) };
    for (let i = gruppo(list, ex)[1] + 1; i < list.length; i = gruppo(list, i)[1] + 1) {
        const t = daFare(list, fatte, i);
        if (t) return { ex: t[0], set: t[1], riposo: true };
    }
    return null;
};
// gli esercizi non finiti: [{ ex, serie }], con quante serie mancano
export const mancanti = (list, fatte) => list.map((e, ex) => ({ ex, serie: e.n - fatte(ex) })).filter((x) => x.serie > 0);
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

// «90''», «90s», «1'30», «1:30», «1 min 30 s», «2'», «1,5 min», «90» → secondi di recupero (10–600; 0 = senza pausa) dopo la serie `i`
// («90 / 120»: ogni serie il suo). Non indicato: 60. Se i valori non sono tanti quante le `serie` (piani già consegnati: solo quelli
// diversi), vale il primo per tutte.
export const parseRest = (r, i = 0, serie) => {
    const t = repsOfSet(r, serie && String(r || '').split('/').length !== serie ? 0 : i).toLowerCase(), v = t.replace(/^\D+/, '').replace(/^([\d.,\s–-]+)m$/, '$1 min'), q = tempoScritto(v), m = /^\d+(?:[.,]\d+)?/.exec(v);
    if (/^(nessun|senza|no\b)/.test(t)) return 0;
    if (!q && !m) return 60;
    const n = m ? parseFloat(m[0].replace(',', '.')) : 0, sec = q ? q.a : n <= 10 ? n * 60 : n;   // un numero piccolo da solo = minuti
    return sec ? Math.max(10, Math.min(600, Math.round(sec))) : 0;
};
export const estMinutes = (day) => Math.max(5, Math.round(arr(day && day.esercizi).reduce((t, e) => {
    const { n, reps } = parseSets(e.serie);
    return t + Array.from({ length: n }, (_, i) => { const r = leggiReps(repsOfSet(reps, i)); return (r.tempo ? r.n : 40) + parseRest(e.rec, i, n); }).reduce((a, b) => a + b, 0);
}, 0) / 60));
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
export const fmtTempo = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, Math.floor(s)) % 60).padStart(2, '0')}`;   // «0:35»
// I giorni della settimana scritti nel titolo di un giorno di dieta («Lunedì», «Lun e Gio», «Lun-Ven», «Weekend»): 0 = domenica
const SETTIMANA = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
const giorniNel = (titolo) => {
    const t = String(titolo || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), G = '(dom(?:enica)?|lun(?:edi)?|mar(?:tedi)?|mer(?:coledi)?|gio(?:vedi)?|ven(?:erdi)?|sab(?:ato)?)', num = (x) => SETTIMANA.indexOf(x.slice(0, 3));
    const nomi = [...t.matchAll(new RegExp(`\\b${G}\\b`, 'g'))].map((m) => num(m[1])), tra = nomi.length === 2 && new RegExp(`\\b${G}\\s*(?:-|–|al?|alla)\\s*${G}\\b`).test(t) ? nomi : /\bferial/.test(t) ? [1, 5] : /week ?-?end|fine settimana/.test(t) ? [6, 0] : null;
    return { nomi, tra: tra ? Array.from({ length: (tra[1] - tra[0] + 7) % 7 + 1 }, (_, i) => (tra[0] + i) % 7) : [] };
};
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
    const oggi = new Date(date + 'T00:00:00').getDay(), scritti = list.map((x) => giorniNel(x && x.titolo));
    for (const come of ['nomi', 'tra']) { const i = scritti.findIndex((x) => x[come].includes(oggi)); if (i >= 0) return i; }   // chi lo nomina vince su chi lo comprende
    return list.length === 7 ? (oggi + 6) % 7 : 0;
};
// Il pasto `i` del giorno di dieta `di`, se è già segnato in quella data: anche sull'altro giorno di dieta, se ha lo stesso nome
// (chi segna la Colazione e poi passa a «Riposo» non la ritrova da fare). → { d, m, key, rec } di dove sta davvero, o null
const nomeP = (p) => String((p && p.nome) || '').trim().toLowerCase();
export const pastoSegnato = (log, docId, days, di, i, date = ymd()) => {
    const qui = mealKey(docId, di, i, date), meals = (log && log.meals) || {};
    if (meals[qui]) return { d: di, m: i, key: qui, rec: meals[qui] };
    const list = arr(days), mio = arr(list[di] && list[di].pasti), nome = nomeP(mio[i]);
    if (!nome) return null;
    const volta = mio.slice(0, i).filter((p) => nomeP(p) === nome).length;   // due «Spuntino» nello stesso giorno: il primo col primo
    for (let d = 0; d < list.length; d++) {
        if (d === di) continue;
        const m = arr(list[d] && list[d].pasti).map((p, k) => (nomeP(p) === nome ? k : -1)).filter((k) => k >= 0)[volta], key = mealKey(docId, d, m, date);
        if (m !== undefined && meals[key]) return { d, m, key, rec: meals[key] };
    }
    return null;
};
// Tutti i pasti di un giorno di dieta in quella data: per ognuno dov'è segnato, o null
export const pastiDelGiorno = (log, docId, days, di, date = ymd()) => arr(arr(days)[di] && arr(days)[di].pasti).map((_, i) => pastoSegnato(log, docId, days, di, i, date));

// Le voci di un pasto come le dà il piano. Se per un alimento hai collegato un prodotto (dalla Spesa), parte già quello.
export const vociBase = (meal, tl) => arr(meal && meal.voci).map((v) => { const pr = tl.prods[tl.links[v.n]]; return pr ? { n: pr.br ? pr.n + ' · ' + pr.br : pr.n, kcal: Math.round((pr.kcal || 0) * v.g / 100), b: v.g, g: v.g, p: v.g, was: v.n, mm: { p: pr.p || 0, c: pr.c || 0, f: pr.f || 0 } } : { n: v.n, kcal: v.kcal, b: v.g, g: v.g, p: v.g, ...(v.mm ? { mm: v.mm, piano: true } : {}) }; });
export const kcalVoce = (e) => (e.b ? Math.round(e.kcal * e.g / e.b) : 0);
// Aggiunta dal paziente (non sta nel piano), oppure cambiata rispetto al piano
export const aggiunta = (e) => e.p === null && !e.was;
export const ritoccata = (lista) => arr(lista).some((e) => aggiunta(e) || e.was || (e.p && e.g !== e.p));
// Il pasto cambiato ma non ancora segnato (`tools.bozze`): vale finché il piano ha le stesse voci. Altrimenti, il piano
export const vociPasto = (log, key, meal) => {
    const tl = toolsOf(log), b = tl.bozze && tl.bozze[key], voci = arr(meal && meal.voci);
    const mie = arr(b).filter((e) => !aggiunta(e));
    return mie.length && mie.length === voci.length && mie.every((e, i) => (e.was || e.n) === voci[i].n) ? b : vociBase(meal, tl);
};
// Scrivono nel diario: vanno passate a rt.log.update. Restano solo le bozze della stessa data
export const metti = (log, key, lista) => { const list = lista.map(({ pari, ...e }) => e); log.meals[key] = { items: list.map((e) => e.g), list, kcal: list.reduce((t, e) => t + kcalVoce(e), 0), at: Date.now() }; bozza(log, key, null); };   // `pari` serve solo a chi sta scegliendo
export const bozza = (log, key, lista) => {
    const t = toolsOf(log), data = key.split('|').pop();
    t.bozze = Object.fromEntries(Object.entries(t.bozze || {}).filter(([k]) => k !== key && k.endsWith('|' + data)));
    if (lista && ritoccata(lista)) t.bozze[key] = lista;
};
export const togliPasto = (log, key) => { const r = log.meals[key]; delete log.meals[key]; if (r) bozza(log, key, r.list); };   // i cambi fatti restano, si toglie solo il segno
// Al posto di un alimento: i grammi con le stesse calorie, ma con un tetto (200 g, o il doppio di prima se è di più).
// → { g, pari }: `pari` c'è solo quando il tetto ha tagliato
export const grammiAlPosto = (kcal, per100, prima) => {
    if (!kcal || !per100) return { g: 100 };
    const pari = Math.max(10, Math.round(kcal / per100 * 10) * 10), tetto = Math.max(200, 2 * (prima || 0));
    return pari > tetto ? { g: tetto, pari } : { g: pari };
};

// Primo pasto di oggi non ancora registrato (prima dieta, giorno di oggi): serve a «Cosa mangiamo?»
export const nextMeal = (docs, getDoc, log, date = ymd()) => {
    for (const meta of docs.filter((d) => d.kind === 'diet').slice(0, 1)) {   // solo la dieta in corso (la più recente)
        const giorni = arr(getDoc(meta.docId) && getDoc(meta.docId).body && getDoc(meta.docId).body.giorni), d = dietDayToday(log, meta.docId, giorni, date);
        const i = pastiDelGiorno(log, meta.docId, giorni, d, date).findIndex((x) => !x);
        if (i >= 0) return { docId: meta.docId, d, m: i };
    }
    return null;
};

export const fmtDay = (d) => String(d || '').split('-').reverse().slice(0, 2).join('/');
// Stato di un allenamento (doc + settimana + giorno): fatto (tutte le serie, in una qualsiasi data), iniziato o da fare.
export const dayStatus = (log, docId, w, d, day) => {
    const tot = daySets(day), pre = `${docId}|${w}|${d}|`, es = arr(day && day.esercizi).map((e) => parseSets(e.serie).n);
    // una serie in più in un esercizio non copre quella che manca in un altro. Le sedute di prima (senza `v`) si fermavano a 12 serie per esercizio
    const conta = (s) => es.reduce((t, n, i) => { const f = arr(((s && s.sets) || {})[i]).length; return t + (!(s && s.v) && f >= 12 ? n : Math.min(f, n)); }, 0);
    let best = null, part = 0, partDate = null;
    const cut = ymd(new Date().setDate(new Date().getDate() - 2)); // un allenamento iniziato e lasciato lì scade dopo 2 giorni
    for (const k of Object.keys(log.sessions)) {
        if (!k.startsWith(pre)) continue;
        const date = k.slice(pre.length), n = conta(log.sessions[k]);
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
            if (st.state === 'part' && !part) part = h; else if (st.state === 'todo' && !todo) todo = h; else if (st.state === 'done' && (!last || String(st.date) >= String(last.st.date))) last = h;   // tutto finito: l'ultima fatta
        }));
    }
    return part || todo || last;
};
// Quanto è piena la sfera (0..1): i pasti segnati sui pasti del giorno, tutti = piena; le serie fatte oggi aggiungono il loro.
// Le calorie e il fuori piano non contano: né riempiono né svuotano
export const pienezza = (docs, getDoc, log, date = ymd()) => {
    const dieta = docs.find((d) => d.kind === 'diet'), doc = dieta && getDoc(dieta.docId), giorni = arr(doc && doc.body && doc.body.giorni);
    const segni = giorni.length ? pastiDelGiorno(log, dieta.docId, giorni, dietDayToday(log, dieta.docId, giorni, date), date) : [];
    const pasti = segni.length ? segni.filter(Boolean).length / segni.length : null;
    let palestra = 0;
    Object.keys(log.sessions).filter((k) => k.endsWith('|' + date)).forEach((k) => {
        const [docId, w, d] = k.split('|'), doc = getDoc(docId), day = arr(arr(doc && doc.body && doc.body.settimane)[w] && doc.body.settimane[w].giorni)[d], tot = day ? daySets(day) : 0;
        if (tot) palestra = Math.max(palestra, arr(day.esercizi).reduce((t, e, i) => t + Math.min(arr((log.sessions[k].sets || {})[i]).length, parseSets(e.serie).n), 0) / tot);   // le serie in più non coprono quelle che mancano
    });
    const scheda = docs.some((d) => d.kind === 'training');
    return pasti !== null ? Math.min(1, .12 + .88 * pasti + (scheda ? .2 * palestra : 0)) : scheda ? .12 + .88 * palestra : .3;
};

// Strumenti del paziente nel diario (visita, appunti, spesa): crea i campi se mancano (anche nella modalità prova)
export const toolsOf = (log) => { const x = log.tools || (log.tools = {}); if (!Array.isArray(x.notes)) x.notes = []; if (!x.shop) x.shop = {}; if (x.visit === undefined) x.visit = null; if (x.dietDay === undefined) x.dietDay = null; if (!x.cfg) x.cfg = { days: 7, people: 1 }; if (!x.prods) x.prods = {}; if (!x.links) x.links = {}; if (!x.info) x.info = {}; if (!Array.isArray(x.notePiano)) x.notePiano = []; return x; };

// --- Scrivere le serie nel diario: ogni serie sta nella seduta (`sessions`) e nello storico dell'esercizio (`hist`), con lo stesso `il`.
// Vanno chiamate dentro rt.log.update; `q` = { key, ex, nome, date }.
const gemella = (log, key, ex, nome, idx) => {   // la stessa serie nello storico: { lista, i }, o null
    const a = arr(((log.sessions[key] || {}).sets || {})[ex]), r = a[idx], giorni = arr(log.hist[nome]);
    if (!r) return null;
    if (r.il) { for (const h of giorni) { const i = arr(h.sets).findIndex((x) => x.il === r.il); if (i >= 0) return { h, i }; } return null; }
    // serie scritte prima che ci fosse `il`: sono le ultime di quel giorno
    const h = giorni.find((x) => x.date === key.split('|').pop()), i = h ? arr(h.sets).length - a.length + idx : -1;
    return i >= 0 && h.sets[i] && !h.sets[i].il ? { h, i } : null;
};
export const segnaSerie = (log, { key, ex, nome, date = ymd() }, rec, secs) => {
    const s = log.sessions[key] || (log.sessions[key] = { sets: {}, started: Date.now(), v: 2 }), r = { ...rec, il: Date.now() };
    if (!s.sets) s.sets = {};
    const a = s.sets[ex] || (s.sets[ex] = []), h = log.hist[nome] || (log.hist[nome] = []);
    a.push(r); if (secs !== undefined) s.secs = secs; if (rec.kg > 0) log.last[nome] = rec.kg;
    let t = h.find((x) => x.date === date); if (!t) { t = { date, sets: [] }; h.push(t); }
    r.il = Math.max(r.il, ...[...a, ...t.sets].filter((x) => x !== r && x.il).map((x) => x.il + 1));   // mai uguale a un'altra serie, neanche toccando due volte di fila
    t.sets.push({ ...r }); if (h.length > 400) h.splice(0, h.length - 400);
};
// `fn` cambia la serie nei due posti
export const cambiaSerie = (log, { key, ex, nome }, idx, fn) => {
    const g = gemella(log, key, ex, nome, idx), r = arr(((log.sessions[key] || {}).sets || {})[ex])[idx];
    if (r) fn(r); if (g) fn(g.h.sets[g.i]);
};
export const togliSerie = (log, { key, ex, nome }, idx) => {
    const s = log.sessions[key], a = arr(((s || {}).sets || {})[ex]); if (!a[idx]) return;
    const g = gemella(log, key, ex, nome, idx);
    if (g) { g.h.sets.splice(g.i, 1); if (!g.h.sets.length) log.hist[nome] = log.hist[nome].filter((x) => x !== g.h); if (!log.hist[nome].length) delete log.hist[nome]; }
    a.splice(idx, 1); if (!a.length) delete s.sets[ex];
    if (!Object.keys(s.sets).length) delete log.sessions[key];   // nessuna serie: la seduta non c'è mai stata
};
// Si rifà un allenamento già finito oggi: la seduta vecchia si toglie tutta, storico compreso
export const togliSeduta = (log, key, nomi) => {
    const s = log.sessions[key]; if (!s) return;
    Object.keys(s.sets || {}).forEach((ex) => { for (let i = arr(s.sets[ex]).length - 1; i >= 0; i--) togliSerie(log, { key, ex, nome: nomi[ex] }, i); });
    delete log.sessions[key];
};

// Fine allenamento: quante serie, su quante, quanti esercizi toccati, e i carichi mai usati prima. Gli esercizi a tempo non hanno record di carico
export const workoutSummary = (log, docId, w, d, list, date = ymd()) => {
    const key = `${docId}|${w}|${d}|${date}`, sets = (log.sessions[key] || {}).sets || {}, kgDi = (l) => arr(l).map((s) => +s.kg).filter((x) => x > 0), records = [];
    list.forEach((e, i) => {
        if (leggiReps(repsOfSet(e.reps, 0)).tempo) return;
        const mie = new Set(arr(sets[i]).map((s) => s.il)), top = Math.max(0, ...kgDi(sets[i]));
        const prima = [
            ...arr(log.hist[e.name]).filter((h) => h.date !== date).flatMap((h) => kgDi(arr(h.sets).filter((s) => !s.il || !mie.has(s.il)))),
            ...Object.entries(log.sessions).filter(([k]) => k !== key).flatMap(([, s]) => Object.entries((s.nomi && s.nomi.es) || {}).filter(([, n]) => n === e.name).flatMap(([j]) => kgDi((s.sets || {})[j]))),
        ];
        if (top && prima.length && top > Math.max(...prima)) records.push({ name: e.name, kg: top });
    });
    const f = (i) => arr(sets[i]).length;
    return { sets: list.reduce((t, _, i) => t + f(i), 0), tot: list.reduce((t, e) => t + e.n, 0), esercizi: list.filter((_, i) => f(i)).length, finito: list.every((e, i) => f(i) >= e.n), records };
};
export const HYPE_END = ['Grande lavoro, oggi hai fatto la differenza!', 'Un allenamento in più nel tuo diario: grande!', 'Un passo alla volta, e questo è fatto!', 'Ce l\'hai fatta. Ora riposa e recupera!'];

// Macro (proteine, carboidrati, grassi) delle voci che arrivano da un prodotto scansionato: `mm` è per 100 g, `g` i grammi mangiati.
export const macrosOf = (list) => arr(list).reduce((t, e) => (e && e.mm ? { p: t.p + (e.mm.p || 0) * e.g / 100, c: t.c + (e.mm.c || 0) * e.g / 100, f: t.f + (e.mm.f || 0) * e.g / 100, n: t.n + 1 } : t), { p: 0, c: 0, f: 0, n: 0 });
export const dayMacros = (log, date) => {
    const l = []; Object.entries(log.meals || {}).forEach(([k, r]) => { if (k.endsWith('|' + date)) l.push(...arr(r.list)); });
    l.push(...arr((log.extras || {})[date])); return macrosOf(l.filter((e) => !(e && e.piano)));
};

// Cosa si è fatto in un giorno: { pasti: [{nome, voci|null, kcal}], extra, kcal, macro: {p,c,f}|null }. `voci` null = pasto non segnato.
// I macro ci sono solo se li ha ogni alimento: una somma a metà sarebbe un numero falso
export const riepilogo = (log, docId, days, di, date) => {
    const tl = toolsOf(log), extra = arr((log.extras || {})[date]);
    const pasti = pastiDelGiorno(log, docId, days, di, date).map((s, i) => {
        const nome = days[di].pasti[i].nome; if (!s) return { nome, voci: null, kcal: 0 };
        const l = arr(s.rec.list).length ? s.rec.list : vociBase(days[s.d].pasti[s.m], tl).map((e, j) => ({ ...e, g: arr(s.rec.items)[j] ?? e.g }));
        return { nome, voci: l.filter((e) => e.g > 0), kcal: s.rec.kcal || 0 };
    });
    const tutte = [...pasti.flatMap((p) => p.voci || []), ...extra], macro = tutte.length && tutte.every((e) => e.mm && e.g) ? tutte.reduce((t, e) => ({ p: t.p + e.mm.p * e.g / 100, c: t.c + e.mm.c * e.g / 100, f: t.f + e.mm.f * e.g / 100 }), { p: 0, c: 0, f: 0 }) : null;
    return { pasti, extra, kcal: pasti.reduce((t, p) => t + p.kcal, 0) + extra.reduce((t, x) => t + (x.kcal || 0), 0), macro };
};

// Un prodotto letto dal codice entra tra gli alimenti dell'app (al massimo 200, i più vecchi escono)
export const addProd = (log, prod) => { const t = toolsOf(log); t.prods[prod.ean] = prod; const k = Object.keys(t.prods); if (k.length > 200) delete t.prods[k.find((x) => x !== prod.ean)]; };   // i codici a 8 cifre stanno sempre in testa: mai togliere quello appena messo
