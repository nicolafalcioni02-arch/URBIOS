// Rotta — schede di allenamento, nello stesso formato del modulo Allenamento (paziente.allenamento).
import { blankDay, blankSet, blankWeek, cloneWeeks, defaultHeader, genId, getMassimali, getProfile, getSchede, isWorkSet, summarizeSets } from '../../components/patient/training/logic/trainingModel';
import { analyzeScheda, isCardio } from '../../components/patient/training/logic/analysis';
import { generateWeeks } from '../../components/patient/training/logic/periodization';
import { warmupSets } from '../../components/patient/training/logic/science/oneRm';
import { findCatalogEntry, normName } from '../../components/patient/training/logic/exerciseMedia';
import { defaultDB } from '../../components/patient/training/data/defaultExerciseDB';
import { leggiEsercizio } from '../lettori/esercizi';
import { buildIndex, matchFood, searchFoods } from '../../ai/foodMatcher';
import { ms, num, oggiIso } from './base';

export { blankDay, blankSet, genId, getMassimali, isCardio, isWorkSet, normName, summarizeSets };
export const archivioEsercizi = (db) => (db?.training_exercise_db?.length ? db.training_exercise_db : defaultDB);
const indici = new WeakMap();
export const indiceEsercizi = (lista) => { if (!indici.has(lista)) indici.set(lista, buildIndex(lista)); return indici.get(lista); };
// a parità, prima il nome che è proprio quello, poi la versione con bilanciere: «panca piana» è quasi sempre quella
export const cercaEsercizi = (q, lista, n = 7) => {
    const k = normName(q), voto = (x) => (normName(x.name) === k ? 0 : normName(x.name) === `${k} bilanciere` ? 1 : normName(x.name).startsWith(k) && /bilanciere/i.test(x.name) ? 2 : normName(x.name).startsWith(k) ? 3 : 4);
    return searchFoods(q, indiceEsercizi(lista), n * 4).map((x, i) => [x, voto(x), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).slice(0, n).map(([x]) => x);
};
// nome scritto a mano → voce dell'archivio, se è netta (nome, alias del catalogo o abbinamento senza dubbi)
export const trovaEsercizio = (nome, lista) => {
    const c = findCatalogEntry(nome);
    if (c) return { name: c.name, group: c.group };
    const m = matchFood(nome, indiceEsercizi(lista));
    return m.status === 'ok' ? m.best : null;
};

const piena = (w) => (w.days || []).some((d) => (d.exercises || []).some((e) => String(e.name || '').trim()));
export const schedeDi = (p) =>
    getSchede(p)
        .map((s) => { const iso = String(s.data || s.updatedAt || oggiIso()).slice(0, 10); return { ...s, iso, t: ms(iso), bozza: s.stato === 'draft' || s.stato === 'todo', vuota: !(s.weeks || []).some(piena) }; })
        .filter((s) => s.t)
        .sort((a, b) => a.t - b.t);
export const nomeScheda = (s) => String(s.titolo || '').trim() || 'Scheda senza nome';
// la scheda aperta: quella scelta, altrimenti quella in uso, altrimenti l'ultima
export const schedaScelta = (p, id) => { const l = schedeDi(p); return l.find((s) => s.id === id) || l.find((s) => s.id === p.allenamento?.attiva) || l[l.length - 1] || null; };

const conSchede = (p, fn, attiva) => { const a = p.allenamento || {}; return { ...p, allenamento: { ...a, schede: fn(getSchede(p)), ...(attiva !== undefined ? { attiva } : {}) } }; };
export const nuovaScheda = (p, sedute = 1) => {
    const s = { ...defaultHeader(p), id: genId(), data: oggiIso(), updatedAt: new Date().toISOString(), weeks: [{ ...blankWeek(1), days: Array.from({ length: sedute }, (_, i) => ({ ...blankDay(), title: `Seduta ${'ABCDEFG'[i]}`, exercises: [] })) }] };
    return [conSchede(p, (l) => [...l, s], s.id), s.id];
};
export const versioneScheda = (p, id) => {
    const o = getSchede(p).find((s) => s.id === id);
    const s = { ...o, id: genId(), data: oggiIso(), stato: 'draft', updatedAt: new Date().toISOString(), weeks: cloneWeeks(o.weeks) };
    return [conSchede(p, (l) => [...l, s], s.id), s.id];
};
export const aggiornaScheda = (p, id, fn) => conSchede(p, (l) => l.map((s) => (s.id === id ? { ...(typeof fn === 'function' ? fn(s) : { ...s, ...fn }), updatedAt: new Date().toISOString() } : s)));
export const togliScheda = (p, id) => { const resto = getSchede(p).filter((s) => s.id !== id); return conSchede(p, () => resto, p.allenamento?.attiva === id ? resto[resto.length - 1]?.id : p.allenamento?.attiva); };
export const salvaMassimale = (p, nome, kg, metodo = 'inserito da te') => {
    const m = { ...getMassimali(p) }, k = normName(nome);
    if (kg > 0) m[k] = { name: nome, kg, date: oggiIso(), method: metodo }; else delete m[k];
    return { ...p, allenamento: { schede: [], ...(p.allenamento || {}), massimali: m } };
};

export const analisi = (p, s) => analyzeScheda({ weeks: s.weeks || [], header: { ...s, livello: String(s.livello || '').toLowerCase() }, massimali: getMassimali(p), profile: getProfile(p) });

// riga letta da lettori/esercizi.js → esercizio della scheda
export const esercizioDa = (letto, lista) => {
    const voce = trovaEsercizio(letto.nome, lista);
    const testo = (s) => (s.sec ? (s.sec >= 60 && s.sec % 60 === 0 ? `${s.sec / 60} min` : `${s.sec}''`) : String(s.reps ?? ''));
    const serie = (letto.serie.length ? letto.serie : [{}, {}, {}]).map((s) => ({ ...blankSet(), reps: testo(s), load: s.kg ? String(s.kg) : '', pct: s.pct ? String(s.pct) : '', rpe: s.rpe ? String(s.rpe) : letto.rpe ? String(letto.rpe) : '', rec: letto.rec ? `${letto.rec}''` : '' }));
    return { id: genId(), name: voce?.name || letto.nome, group: voce?.group || '', ss: '', note: letto.nota || '', sets: serie };
};
export const conRiscaldamento = (e) => {
    const lavoro = e.sets.filter(isWorkSet), kg = num(lavoro[0]?.load), reps = parseInt(lavoro[0]?.reps, 10) || 8;
    if (e.sets.some((s) => s.tipo === 'riscaldamento')) return { ...e, sets: e.sets.filter((s) => s.tipo !== 'riscaldamento') };
    return { ...e, sets: [...warmupSets(kg, reps).map((w) => ({ ...blankSet(), reps: String(w.reps), load: String(w.load), tipo: 'riscaldamento' })), ...e.sets] };
};
// valore comune delle serie di lavoro ('' se vuoto, null se diverso da serie a serie)
export const comune = (e, k) => { const v = [...new Set(e.sets.filter(isWorkSet).map((s) => String(s[k] ?? '')))]; return v.length <= 1 ? v[0] ?? '' : null; };
export const scriviSerie = (e, k, v) => ({ ...e, sets: e.sets.map((s) => (isWorkSet(s) ? { ...s, [k]: v } : s)) });
export const quanteSerie = (e, n) => {
    const lavoro = e.sets.filter(isWorkSet), altre = e.sets.filter((s) => !isWorkSet(s));
    const nuove = lavoro.slice(0, n);
    while (nuove.length < n) nuove.push({ ...(lavoro[lavoro.length - 1] || blankSet()), id: genId() });
    return { ...e, sets: [...altre.filter((s) => s.tipo === 'riscaldamento'), ...nuove, ...altre.filter((s) => s.tipo !== 'riscaldamento')] };
};
// Le settimane successive secondo il modello e i valori scritti dal professionista: solo aritmetica (generatore dell'app).
export const progressione = (s, settimanaId, { modello = 'lineare', settimane, aumento, unita = 'pct', scarico }, massimali) => {
    const i = s.weeks.findIndex((w) => w.id === settimanaId);
    const nuove = generateWeeks(s.weeks[i], { model: modello, total: settimane, increment: aumento, unit: unita, deload: scarico, massimali, startNumber: i + 1 });
    return { ...s, weeks: [...s.weeks.slice(0, i), ...nuove] };
};
export const duplicaSettimana = (s, id) => {
    const i = s.weeks.findIndex((w) => w.id === id);
    const [c] = cloneWeeks([s.weeks[i]]);
    c.title = `Settimana ${s.weeks.length + 1}`;
    return { ...s, weeks: [...s.weeks, c] };
};

// Le serie di un esercizio come una riga di testo che si legge e si riscrive: «4 × 8  60 kg  rec 90». null = troppo varie per una riga sola.
export const testoSerie = (e) => {
    const l = e.sets.filter(isWorkSet), tutti = (k) => l.map((s) => String(s[k] ?? '').trim()), uno = (k) => { const v = [...new Set(tutti(k))]; return v.length === 1 ? v[0] : null; };
    if (!l.length) return '';
    const r = uno('reps'), lista = r === null && tutti('reps').every((x) => /^\d+$/.test(x)) ? tutti('reps').join('/') : null, k = uno('load'), kg = k === null && tutti('load').every((x) => num(x) > 0) ? tutti('load').join('/') : null;
    if ((r === null && !lista) || (k === null && !kg) || ['pct', 'rpe', 'rec'].some((x) => uno(x) === null)) return null;
    const rec = uno('rec').replace(/''$/, '');
    return [r === '' ? `${l.length} serie` : `${l.length} × ${lista || r}`, (kg || k) && `${(kg || k).replace(/\./g, ',')} kg`, uno('pct') && `${uno('pct').replace('.', ',')}%`, uno('rpe') && `rpe ${uno('rpe').replace('.', ',')}`, rec && `rec ${rec}`].filter(Boolean).join('  ');
};
// → esercizio con le serie riscritte, oppure null se il testo non si capisce. Riscaldamento, tempo e note restano.
export const leggiSerie = (e, testo) => {
    const t = testo.trim(), solo = t.match(/^(\d{1,2})\s*(?:serie)?$/i);
    if (solo) return +solo[1] > 0 && +solo[1] <= 20 ? quanteSerie(e, +solo[1]) : null;
    const x = leggiEsercizio(`esercizio ${t}`, { scheda: true });
    if (!x?.serie.length) return null;
    const y = quanteSerie(e, x.serie.length), modi = x.serie.map((s) => ({ reps: s.sec ? (s.sec >= 60 && s.sec % 60 === 0 ? `${s.sec / 60} min` : `${s.sec}''`) : String(s.reps ?? ''), load: s.kg ? String(s.kg) : '', pct: s.pct ? String(s.pct) : '', rpe: s.rpe ? String(s.rpe) : x.rpe ? String(x.rpe) : '', rec: x.rec ? `${x.rec}''` : '' }));
    let i = 0;
    return { ...y, sets: y.sets.map((s) => (isWorkSet(s) ? { ...s, ...modi[i++] } : s)) };
};
