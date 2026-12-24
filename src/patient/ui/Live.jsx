import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, Step, Lst, Attrezzi } from './bits.jsx';
import { TempoBar, parseTempo } from './Tempo.jsx';
import { Clamp } from './Clamp.jsx';
import { useRetro } from '../aspetto.js';
import { Cifre } from './retro/Cifre.jsx';
import { TastoFigura, useFigure } from './Figura.jsx';
import { arr, mmss, parseSets, parseRest, repsOfSet, sessionKey, suggestLoad, fmtDay, fmtKg, ymd, workoutSummary, sessionDate, HYPE_END, parseDrop, testoExtra, gruppo, daFare, frontiera, avanti, tempoOfSet } from './logic.js';

// Allenamento guidato, un esercizio alla volta. Ogni serie fatta (carico, RPE, nota) si salva SUBITO sul telefono, anche senza rete.
// Non c'è video né calorie consumate: non fanno parte di ciò che il professionista invia. Il diario parte solo con «Aggiorna».
const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch { /* non disponibile */ } };
const RPES = [6, 7, 8, 9, 10];
// serie consecutive con stesso carico e stesso RPE → una voce sola («3 × 50 kg · RPE 8»)
const groupSets = (sets) => sets.reduce((o, x) => { const l = o[o.length - 1]; if (l && l.kg === x.kg && (l.rpe || 0) === (x.rpe || 0) && (l.reps || 0) === (x.reps || 0)) l.n += 1; else o.push({ n: 1, kg: x.kg, rpe: x.rpe, reps: x.reps }); return o; }, []);

const CountUp = ({ n }) => {
    const [v, setV] = useState(0);
    useEffect(() => { let raf, t0; const f = (t) => { t0 = t0 || t; const p = Math.min(1, (t - t0) / 1200); setV(Math.round(n * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, [n]);
    return <b>{String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}</b>;
};

export const Live = ({ rt, id, w, d, onExit }) => {
    const retro = useRetro();
    // barra di stato del telefono scura come lo schermo (altrimenti resta una fascia lilla in alto)
    useEffect(() => { const m = document.querySelector('meta[name="theme-color"]'); if (!m) return undefined; const old = m.getAttribute('content'); m.setAttribute('content', '#160C33'); return () => m.setAttribute('content', old); }, []);
    const doc = rt.docs.get(id), wk = arr(doc && doc.body && doc.body.settimane)[w], day = arr(wk && wk.giorni)[d];
    const list = useMemo(() => arr(day && day.esercizi).map((e) => {
        const s = parseSets(e.serie);
        return { name: e.nome, n: s.n, reps: s.reps, rest: parseRest(e.rec), kg0: parseFloat(String(e.carico).replace(',', '.')) || 0, note: e.note, rpe: e.rpe, tempo: e.tempo, pct: e.pct, ss: e.ss, drops: parseDrop(e.drop), risc: testoExtra(e.risc), defat: testoExtra(e.defat), scala: String(e.carico || '').includes('/') ? e.carico : null };
    }), [day]);
    const sDate = useRef(sessionDate(rt.log.get(), id, w, d, day)).current;   // fissata all'apertura: la chiave non salta a metà seduta
    const key = sessionKey(id, w, d, sDate);
    const sugOf = (i) => (list[i] ? suggestLoad(rt.log.get().hist, list[i].name, list[i].kg0) : null);
    // carico «40 / 50 / 60»: ogni serie ha il suo, quello indicato dal professionista
    const kgOf = (i, serie) => { const p = list[i] && list[i].scala ? parseFloat(String(repsOfSet(list[i].scala, serie ?? doneOf(i).length)).replace(',', '.')) : 0; if (p > 0) return p; const s = sugOf(i); return s ? s.kg : (list[i] ? list[i].kg0 : 0); };
    const doneOf = (i) => ((rt.log.get().sessions[key] || {}).sets || {})[i] || [];
    const start = useMemo(() => {                       // riprende da dove avevi lasciato (anche se hai saltato esercizi), altrimenti dalla prima serie non fatta
        const all = list.every((e, i) => doneOf(i).length >= e.n); if (all) return { ex: 0, set: 0, fresh: true };
        const sess = rt.log.get().sessions[key] || {}, p = sess.pos;
        const fatte = (j) => doneOf(j).length;
        if (p && list[p.ex]) { const t = list[p.ex].ss ? daFare(list, fatte, p.ex) : fatte(p.ex) < list[p.ex].n ? [p.ex, fatte(p.ex)] : null; if (t) return { ex: t[0], set: t[1], secs: sess.secs || 0 }; }
        const f = frontiera(list, fatte);
        return f ? { ...f, secs: sess.secs || 0 } : { ex: 0, set: 0, fresh: true };
    }, []);
    const [ex, setEx] = useState(start.ex), [setNo, setSetNo] = useState(start.set), [phase, setPhase] = useState('work');
    const [rest, setRest] = useState(0), [setSecs, setSetSecs] = useState(0), [elapsed, setElapsed] = useState(start.secs || 0);
    const [paused, setPaused] = useState(false), [listOpen, setListOpen] = useState(false), [fin, setFin] = useState(false), [kg, setKg] = useState(() => kgOf(start.ex, start.set));
    const campoNota = useRef(null);
    const [note, setNote] = useState(''), [panel, setPanel] = useState(null), [hit, setHit] = useState(0);
    // ripetizioni davvero fatte, se diverse da quelle della scheda; `pad` = tastierino aperto: cosa si scrive (kg o ripetizioni) e le cifre battute
    const [reps, setReps] = useState(null), [pad, setPad] = useState(null);
    const [hype, setHype] = useState(null);
    // foto dell'esercizio: escono dal riquadro bianco e restano mentre si usano i tasti; il valore è il nome dell'esercizio aperto
    const [foto, setFoto] = useState(null), figure = useFigure((list[Math.min(ex, list.length - 1)] || {}).name) || [];
    // drop set in corso dopo una serie: { exI, serie, lista, k }
    const [drop, setDrop] = useState(null);
    const [edit, setEdit] = useState(null), bak = useRef(undefined);      // modifica di una serie già fatta: { ret } = dove tornare
    useEffect(() => { if (!hype) return undefined; const t = setTimeout(() => setHype(null), 3200); return () => clearTimeout(t); }, [hype]);
    const [lastRpe, setLastRpe] = useState(null), [preRpe, setPreRpe] = useState(null);                 // RPE della serie appena fatta (si cambia durante il riposo)
    const total = useRef(0), ac = useRef(null), lastSet = useRef(null);
    // tempi dall'orologio (non da incrementi: con lo schermo spento il timer non si ferma). run = secondi accumulati prima di runAt; restEnd 0 = non in riposo
    const T = useRef({ run: start.secs || 0, runAt: Date.now(), setAt: Date.now(), restEnd: 0, restTot: 0, lastBeep: null, pausedAt: 0 });
    useEffect(() => { if (start.fresh) rt.log.update((l) => { delete l.sessions[key]; }); }, []);

    const beep = (f = 880, ms = 120) => {
        try {
            const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
            const c = ac.current || (ac.current = new A()); if (c.state === 'suspended') c.resume();
            const o = c.createOscillator(), g = c.createGain();
            o.frequency.value = f; g.gain.value = 0.15; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + ms / 1000);
        } catch { /* audio non disponibile */ }
    };
    useEffect(() => {
        if (paused || fin) return undefined;
        const t = T.current;
        if (t.pausedAt) { const d = Date.now() - t.pausedAt; t.runAt += d; t.setAt += d; if (t.restEnd) t.restEnd += d; t.pausedAt = 0; }   // il tempo in pausa non conta
        const tick = () => {
            const now = Date.now();
            setElapsed(t.run + Math.floor((now - t.runAt) / 1000));
            if (t.restEnd) {
                const r = Math.ceil((t.restEnd - now) / 1000);
                if (r <= 0) {                                   // la serie successiva parte da quando il riposo è finito
                    const end = t.restEnd; t.restEnd = 0; t.setAt = end; t.lastBeep = null;
                    if (now - end < 2000) { beep(1040, 260); buzz([120, 60, 120]); }
                    setPhase('work'); setRest(0); setSetSecs(Math.floor((now - end) / 1000));
                } else { setRest(r); if (r <= 3 && t.lastBeep !== r) { t.lastBeep = r; beep(660); buzz(40); } }
            } else setSetSecs(Math.floor((now - t.setAt) / 1000));
        };
        const iv = setInterval(tick, 250), vis = () => { if (document.visibilityState === 'visible') tick(); };
        document.addEventListener('visibilitychange', vis);
        return () => { clearInterval(iv); document.removeEventListener('visibilitychange', vis); t.pausedAt = Date.now(); };
    }, [paused, fin]);
    // schermo acceso durante l'allenamento (se il telefono non lo permette non succede nulla); il sistema lo rilascia in secondo piano, lo richiedo al ritorno
    useEffect(() => {
        if (paused || fin) return undefined;
        let lock = null, dead = false;
        const get = async () => { try { if (!navigator.wakeLock || document.visibilityState !== 'visible') return; const l = await navigator.wakeLock.request('screen'); if (dead) { l.release().catch(() => {}); return; } lock = l; } catch { /* non disponibile */ } };
        const vis = () => { if (document.visibilityState === 'visible' && (!lock || lock.released)) get(); };
        get(); document.addEventListener('visibilitychange', vis);
        return () => { dead = true; document.removeEventListener('visibilitychange', vis); try { lock && lock.release().catch(() => {}); } catch { /* ok */ } };
    }, [paused, fin]);
    useEffect(() => () => { try { ac.current && ac.current.close(); } catch { /* ok */ } }, []);

    if (!list.length) return null;
    const cur = list[Math.min(ex, list.length - 1)];
    const past = arr(rt.log.get().hist[cur.name]).slice(-4).reverse();
    const frontier = () => frontiera(list, (j) => doneOf(j).length);
    const retPos = () => (edit ? edit.ret : doneOf(ex).length < cur.n ? { ex, set: setNo } : frontier());   // dove tornare dopo una modifica (null = tutto fatto)
    const goto = (i, s) => {
        if (edit) { setEdit(null); setLastRpe(null); lastSet.current = bak.current === undefined ? null : bak.current; bak.current = undefined; }
        const f = list[i] && doneOf(i).length >= list[i].n;   // esercizio già finito: si riapre con quello che hai fatto, non da zero
        if (f) { openEdit(i, Math.max(0, Math.min(s, list[i].n - 1)), retPos()); return; }
        go(i, s);
    };
    const go = (i, s) => { rt.log.update((l) => { const q = l.sessions[key] || (l.sessions[key] = { sets: {}, started: Date.now() }); q.pos = { ex: i }; q.secs = elapsed; }); setEx(i); setSetNo(s); setKg(kgOf(i, s)); setNote(''); setReps(null); setPad(null); setDrop(null); setPhase('work'); setSetSecs(0); setRest(0); T.current.restEnd = 0; T.current.setAt = Date.now(); T.current.lastBeep = null; };
    const openEdit = (exI, idx, ret) => {
        const rec = doneOf(exI)[idx]; if (!rec) return;
        if (bak.current === undefined) bak.current = lastSet.current;
        setEdit({ ret }); setEx(exI); setSetNo(idx); setKg(rec.kg); setReps(rec.reps || null); setPad(null); setDrop(null); setNote(rec.note || ''); setLastRpe(rec.rpe || null);
        setPhase('work'); setRest(0); setSetSecs(0); T.current.restEnd = 0; T.current.setAt = Date.now(); T.current.lastBeep = null;
        lastSet.current = { exI, name: list[exI].name, date: ymd(), idx };
    };
    // scrive kg, ripetizioni e nota della serie aperta (voce di sessione e voce di storico di oggi)
    const commitEdit = () => {
        const exI = ex, idx = setNo, name = cur.name, n = note.trim().slice(0, 200), k = kg, date = ymd();
        rt.log.update((l) => {
            const a = ((l.sessions[key] || {}).sets || {})[exI], put = (x) => { if (!x) return; x.kg = k; if (reps) x.reps = reps; else delete x.reps; if (n) x.note = n; else delete x.note; };
            put(a && a[idx]);
            const h = arr(l.hist[name]).find((x) => x.date === date); if (h && a) put(h.sets[h.sets.length - a.length + idx]);
            if (a && idx === a.length - 1) l.last[name] = k;
        });
    };
    const leaveEdit = () => { const r = edit.ret; if (r && doneOf(r.ex).length < list[r.ex].n) { goto(r.ex, r.set); return; } const f = frontier(); if (f) goto(f.ex, f.set); else { setEdit(null); lastSet.current = bak.current === undefined ? null : bak.current; bak.current = undefined; setFin(true); } };
    const saveEdit = () => {     // «Salva» passa alla serie dopo nello stesso esercizio (già fatta = si modifica, altrimenti è quella da fare); solo dopo l'ultima si torna dove eri
        commitEdit(); buzz(30);
        const n = list[ex].n;
        if (setNo + 1 < n) { if (doneOf(ex)[setNo + 1]) openEdit(ex, setNo + 1, edit.ret); else goto(ex, setNo + 1); return; }
        leaveEdit();
    };
    const hasPrevSet = setNo > 0 && !!doneOf(ex)[setNo - 1], hasNextSet = !!doneOf(ex)[setNo + 1];
    // frecce: nello stesso esercizio vanno alla serie accanto, altrimenti all'esercizio accanto (anche se non ha serie fatte)
    const prev = () => {
        if (edit) commitEdit();
        if (hasPrevSet) { openEdit(ex, setNo - 1, retPos()); return; }
        if (ex > 0) { const dn = doneOf(ex - 1).length, n = list[ex - 1].n; if (dn >= n) openEdit(ex - 1, n - 1, retPos()); else goto(ex - 1, dn); }
    };
    const nextEdit = () => {
        commitEdit();
        if (hasNextSet) { openEdit(ex, setNo + 1, edit.ret); return; }
        if (setNo + 1 < cur.n) { goto(ex, setNo + 1); return; }
        if (ex + 1 < list.length) { if (doneOf(ex + 1).length) openEdit(ex + 1, 0, edit.ret); else goto(ex + 1, 0); return; }
        leaveEdit();
    };
    // carico di un drop: quello scritto in scheda se è un numero, altrimenti si parte da quello che hai e si scala a mano
    const kgDrop = (x, ora) => (/^\d+([.,]\d+)?( ?kg)?$/i.test(x.carico) ? parseFloat(x.carico.replace(',', '.')) : ora);
    // passa alla serie dopo: nelle superserie si cambia esercizio a ogni serie e si riposa solo a fine giro
    const prosegui = (exI, serie) => {
        const poi = avanti(list, (j) => doneOf(j).length, exI, serie);
        if (!poi) { setFin(true); buzz([80, 50, 80, 50, 200]); return; }
        const gia = doneOf(poi.ex), ultimo = gia.length && !list[poi.ex].scala ? gia[gia.length - 1].kg : null;
        if (poi.ex === exI) { setSetNo(poi.set); if (list[exI].scala) setKg(kgOf(exI, poi.set)); } else go(poi.ex, poi.set);
        if (ultimo != null) setKg(ultimo);
        setSetSecs(0);
        if (!poi.riposo) { setPhase('work'); setRest(0); T.current.restEnd = 0; T.current.setAt = Date.now(); return; }
        const pausa = list[exI].rest;
        setPhase('rest'); setRest(pausa); T.current.restEnd = Date.now() + pausa * 1000; T.current.restTot = pausa; T.current.lastBeep = null;
    };
    // un drop si scrive dentro la serie a cui appartiene (le serie restano tante quante in scheda)
    const fattoDrop = () => {
        const { exI, serie, lista, k } = drop, x = lista[k], r = reps || (/^\d+$/.test(x.reps) ? +x.reps : 0), voce = { kg, ...(r ? { reps: r } : {}) };
        const name = list[exI].name, date = lastSet.current && lastSet.current.date;
        rt.log.update((l) => {
            const a = ((l.sessions[key] || {}).sets || {})[exI]; if (!a || !a[serie]) return;
            const giu = [...arr(a[serie].drop), voce], h = arr(l.hist[name]).find((y) => y.date === date), z = h && h.sets[h.sets.length - a.length + serie];
            a[serie].drop = giu; if (z) z.drop = giu;
        });
        buzz(30); beep(740, 90); setPad(null); setReps(null);
        if (k + 1 < lista.length) { setDrop({ ...drop, k: k + 1 }); setKg(kgDrop(lista[k + 1], kg)); return; }
        setDrop(null); prosegui(exI, serie);
    };
    const saltaDrop = () => { const { exI, serie } = drop; setDrop(null); setPad(null); setReps(null); prosegui(exI, serie); };
    const complete = () => {
        if (edit) { saveEdit(); return; }
        if (!ac.current) beep(1, 1);                      // il primo tocco sblocca l'audio
        const exI = ex, fatteRip = reps || (/^\d+$/.test(previste) ? +previste : 0), rec = { kg, ...(fatteRip ? { reps: fatteRip } : {}), ...(preRpe ? { rpe: preRpe } : {}), ...(note.trim() ? { note: note.trim().slice(0, 200) } : {}) }, secs = elapsed, date = ymd();
        rt.log.update((l) => {
            const s = l.sessions[key] || (l.sessions[key] = { sets: {}, started: Date.now() });
            (s.sets[exI] = s.sets[exI] || []).push(rec); s.secs = secs; l.last[cur.name] = kg;
            const h = l.hist[cur.name] || (l.hist[cur.name] = []); let t = h.find((x) => x.date === date); if (!t) { t = { date, sets: [] }; h.push(t); }
            t.sets.push(rec); if (h.length > 12) h.splice(0, h.length - 12);
        });
        total.current += 1; buzz(30); beep(740, 90);
        setNote(''); setReps(null); setFoto(null); setLastRpe(preRpe); setPreRpe(null); lastSet.current = { exI, name: cur.name, date }; setHit((x) => x + 1);
        const giu = cur.drops.filter((x) => Math.min(x.dopo, cur.n - 1) === setNo);
        if (giu.length) { setDrop({ exI, serie: setNo, lista: giu, k: 0 }); setKg(kgDrop(giu[0], kg)); return; }
        prosegui(exI, setNo);
    };
    const skipRest = () => { setPhase('work'); setRest(0); setSetSecs(0); T.current.restEnd = 0; T.current.setAt = Date.now(); T.current.lastBeep = null; };
    // ±15 secondi di riposo (il livello si adegua: restTot cresce col «+»)
    const adjRest = (ms) => { const t = T.current; if (!t.restEnd) return; const now = Date.now(); t.restEnd = ms < 0 ? Math.max(now + 1000, t.restEnd + ms) : t.restEnd + ms; if (ms > 0) t.restTot += ms / 1000; setRest(Math.ceil((t.restEnd - now) / 1000)); };
    // l'RPE riguarda la serie appena fatta (in riposo, o nella schermata finale): si scrive subito nel diario (voce di sessione e voce di storico, che nell'app vera sono oggetti diversi)
    const pickRpe = (r) => {
        const L = lastSet.current;
        if (!L) return;
        const v = lastRpe === r ? null : r, put = (x) => { if (x) { if (v) x.rpe = v; else delete x.rpe; } };
        rt.log.update((l) => { const a = ((l.sessions[key] || {}).sets || {})[L.exI], i = L.idx === undefined && a ? a.length - 1 : L.idx; put(a && a[i]); const h = arr(l.hist[L.name]).find((x) => x.date === L.date); put(h && a && h.sets[h.sets.length - a.length + i]); });
        setLastRpe(v);
    };
    const skipEx = () => { setPaused(false); if (ex + 1 < list.length) goto(ex + 1, Math.min(doneOf(ex + 1).length, list[ex + 1].n - 1)); else setFin(true); };

    if (fin) {
        const sm = workoutSummary(rt.log.get(), id, w, d, list, sDate), diff = sm.prevVol != null ? sm.vol - sm.prevVol : null;
        const msg = HYPE_END[(sm.vol + sm.sets) % HYPE_END.length];
        return (
            <div className="pt-live pt-win">
                <div className="pt-win-b"><Icon name="check" size={44} /></div>
                <h1>Allenamento completato!</h1>
                <div className="pt-win-v"><CountUp n={sm.vol} /><small>kg sollevati</small></div>
                {diff !== null && diff !== 0 && <span className={'pt-win-d' + (diff > 0 ? ' is-up' : '')}>{diff > 0 ? '+' : ''}{diff} kg rispetto all'ultima volta</span>}
                <div className="pt-win-g"><div><b>{sm.sets}</b><span>serie</span></div><div><b>{Math.max(1, Math.round(elapsed / 60))}</b><span>{Math.round(elapsed / 60) > 1 ? 'minuti' : 'minuto'}</span></div><div><b>{list.length}</b><span>esercizi</span></div></div>
                {sm.records.slice(0, 2).map((r) => <span key={r.name} className="pt-win-r">Nuovo record: {r.name}, {r.kg} kg</span>)}
                <p>{msg}</p>
                {lastSet.current && <div className="pt-win-rpe"><span className="pt-fl">RPE</span><div className="pt-rpe">{RPES.map((r) => <button key={r} type="button" className={lastRpe === r ? 'is-on' : ''} aria-pressed={lastRpe === r} onClick={() => pickRpe(r)}>{r}</button>)}</div></div>}
                <button type="button" className="pt-cta" onClick={() => onExit(true)}>{retro ? 'Torna alla dashboard' : 'Avanti'}</button>
            </div>
        );
    }
    const logged = doneOf(ex).length;
    const pro = [wk && wk.nota && ['Settimana', wk.nota], day && day.nota && ['Giornata', day.nota], cur.note && ['Esercizio', cur.note]].filter(Boolean);
    const mine = arr(rt.log.get().hist[cur.name]).flatMap((h) => arr(h.sets).filter((x) => x.note).map((x) => ({ date: h.date, text: x.note }))).reverse().slice(0, 8);
    const testoTempo = tempoOfSet(cur.tempo, setNo), tempo = parseTempo(testoTempo), isRest = phase === 'rest';   // ogni serie può avere il suo
    const lastT = arr(rt.log.get().hist[cur.name]).filter((h) => h.date !== ymd() && arr(h.sets).length).slice(-1)[0];   // ultima seduta passata
    const lastKg = lastT ? Math.max(...lastT.sets.map((x) => +x.kg || 0)) : 0;
    const nx = list[ex], showNext = isRest && nx && lastSet.current && nx.name !== lastSet.current.name;
    const lvl = isRest ? Math.max(0, Math.min(100, rest / Math.max(1, T.current.restTot) * 100)) : 0;
    // i pallini si toccano: su una serie fatta la si riapre per correggerla, sulla prima da fare si torna lì. Più avanti
    // non si salta, perché le serie si registrano in ordine
    const vaiSerie = (i) => { if (i === setNo) return; if (edit) commitEdit(); if (i < logged) openEdit(ex, i, retPos()); else goto(ex, i); };
    const dots = <span className="pt-live-dots" aria-label={`Serie ${Math.min(setNo + 1, cur.n)} di ${cur.n}`}>{Array.from({ length: Math.min(cur.n, 12) }, (_, i) => {
        const punto = <i className={edit && i === setNo ? 'done cur' : i < logged ? 'done' + (i === logged - 1 && hit ? ' pop' : '') : i === Math.min(setNo, cur.n - 1) ? 'cur' : ''} />, k = i + '-' + (i === logged - 1 ? hit : 0);
        return retro ? React.cloneElement(punto, { key: k }) : <button key={k} type="button" disabled={i > logged} aria-label={`Serie ${i + 1}${i < logged ? ', fatta: riaprila' : ''}`} onClick={() => vaiSerie(i)}>{punto}</button>;
    })}</span>;
    const passo = drop ? drop.lista[drop.k] : null;
    const [ga, gb] = gruppo(list, ex), inSuper = !retro && gb > ga;
    const previste = passo ? passo.reps || 'max' : repsOfSet(cur.reps, setNo), aTempo = /^\s*\d+\s*(s|sec|secondi|min|''|″|")/i.test(previste);
    // tastierino interno: kg con una cifra dopo la virgola, ripetizioni intere
    const batti = (k) => setPad((p) => {
        const v = p.v;
        if (k === ',') return v.includes(',') ? p : { ...p, v: (v || '0') + ',' };
        if (v.includes(',') ? v.split(',')[1].length >= 1 : v !== '0' && v.length >= 3) return p;
        return { ...p, v: v === '0' ? String(k) : v + k };
    });
    const conferma = () => {
        const q = parseFloat(pad.v.replace(',', '.'));
        if (Number.isFinite(q)) { if (pad.kg) setKg(Math.min(1000, Math.max(0, q))); else if (q > 0) setReps(q); }
        setPad(null);
    };
    // ripetizioni di una seduta vecchia senza il numero salvato: quelle della scheda di quel giorno, se si ritrova
    const repsDel = (date) => {
        for (const k of Object.keys(rt.log.get().sessions)) {
            const [doc, ww, dd, quando] = k.split('|'); if (quando !== date) continue;
            const g = ((((rt.docs.get(doc) || {}).body || {}).settimane || [])[ww] || {}).giorni, e = arr(g && g[dd] && g[dd].esercizi).find((x) => x.nome === cur.name);
            if (e) return parseSets(e.serie).reps;
        }
        return cur.reps;
    };
    const shownRpe = isRest || edit ? lastRpe : preRpe;
    // RPE indicato dal professionista per la serie a cui si riferiscono i tasti (in riposo: quella appena fatta)
    const rif = isRest && lastSet.current ? { e: list[lastSet.current.exI], i: Math.max(0, doneOf(lastSet.current.exI).length - 1) } : { e: cur, i: setNo };
    const consigliato = retro || !rif.e || !rif.e.rpe ? '' : String(repsOfSet(rif.e.rpe, rif.i) || '');
    const rpeRow = <><span className="pt-fl">RPE{consigliato ? <b className="pt-rpe-c">consigliato {consigliato}</b> : null}</span><div className="pt-rpe">{RPES.map((r) => <button key={r} type="button" className={shownRpe === r ? 'is-on' : +consigliato.replace(',', '.') === r ? 'is-sug' : ''} aria-pressed={shownRpe === r} onClick={() => (isRest || edit ? pickRpe(r) : setPreRpe(preRpe === r ? null : r))}>{r}</button>)}</div></>;
    const stepKg = <Step value={kg} onChange={setKg} step={2.5} min={0} max={1000} fmt={fmtKg} unit="kg" label="Carico" onTap={retro ? undefined : () => setPad({ kg: true, v: '' })} />;
    return (
        <div className={'pt-live pt-lv2' + (paused ? ' is-paused' : '') + (isRest ? ' is-rest' : '') + (edit ? ' is-fatta' : '')}>
            {hype && <div className="pt-hype" role="status" onClick={() => setHype(null)}>{hype}</div>}
            <div className="pt-live-bg pt-lb2">
                <div className="pt-lv-mark" aria-hidden="true"><UrbiosLogo size={440} /></div>
                {isRest && <div className="pt-rest-w" style={{ height: lvl + '%' }}><svg viewBox="0 0 800 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 15Q100 0 200 15T400 15T600 15T800 15V30H0Z" /></svg></div>}
                {hit > 0 && <i className="pt-veil" key={hit} aria-hidden="true" />}
                {isRest ? <>
                    <b className={'pt-rest-t' + (rest <= 3 ? ' is-end' : '')} key={rest <= 3 ? rest : 'n'} role="timer" aria-label="Riposo" data-win="riposo.exe">{retro ? <Cifre text={mmss(rest)} /> : mmss(rest)}</b>
                    <div className="pt-live-row">{dots}</div>
                    {showNext && <div className="pt-nx2" aria-label={'Dopo: ' + nx.name}><Icon name="chev" size={16} /><b>{nx.name}</b><span>{Math.min(setNo + 1, nx.n)}/{nx.n}</span></div>}
                </> : passo ? <>
                    <p className="pt-drop-s">Drop set{drop.lista.length > 1 ? ` ${drop.k + 1} di ${drop.lista.length}` : ''}</p>
                    <b className="pt-drop-t" key={drop.k}>{/^\d+([.,]\d+)?( ?kg)?$/i.test(passo.carico) ? `Scendi a ${fmtKg(kgDrop(passo, 0))} kg` : passo.carico ? `Scendi: ${passo.carico}` : 'Togli un po’ di peso'}</b>
                    <p className="pt-drop-p">Subito, senza riposare. {cur.name}</p>
                    <div className="pt-live-row">{dots}</div>
                </> : <>
                    {inSuper ? (
                        <div className="pt-super" key={ex}>
                            <p>Superserie: una serie a testa, senza pausa</p>
                            {list.slice(ga, gb + 1).map((e, k) => <span key={ga + k} className={ga + k === ex ? 'is-on' : ''} aria-current={ga + k === ex || undefined}><i>{e.ss}{k + 1}</i><b>{e.name}</b></span>)}
                        </div>
                    ) : <Clamp as="b" lines={3} title="Esercizio" text={(cur.ss ? cur.ss + ' · ' : '') + cur.name} className={'pt-live-ex' + (cur.name && cur.name.length > 44 ? ' is-xl' : cur.name && cur.name.length > 26 ? ' is-long' : '')} />}
                    {tempo ? <TempoBar key={ex + '-' + setNo} tempo={tempo} dark run paused={paused} />
                        : !retro && <p className="pt-senza-tempo">{testoTempo ? 'Ritmo: ' + testoTempo : 'Ritmo libero: nessun tempo indicato'}</p>}
                    {cur.risc && setNo === 0 && !edit ? <p className="pt-extra"><b>Prima riscaldati:</b> {cur.risc}</p> : null}
                    {cur.defat && setNo === cur.n - 1 && !edit ? <p className="pt-extra"><b>Dopo questa, defaticamento:</b> {cur.defat}</p> : null}
                    <div className="pt-live-row">{dots}</div>
                </>}
            </div>
            <div className="pt-live-top pt-lt2">
                <div className="pt-lp" aria-label={`Esercizio ${ex + 1} di ${list.length}`}>{list.map((_, i) => <i key={i} className={i < ex ? 'done' : i === ex ? 'cur' : ''} />)}</div>
                <span className="pt-el">{mmss(elapsed)}</span>
                {retro ? <TastoFigura key={cur.name} nome={cur.name} className="pt-pause" testo="" />
                    : figure.length > 0 && <button type="button" className={'pt-pause' + (foto === cur.name ? ' is-su' : '')} aria-label={'Foto di ' + cur.name} aria-pressed={foto === cur.name} onClick={() => setFoto(foto === cur.name ? null : cur.name)}><Icon name="image" size={22} /></button>}
                <button type="button" className="pt-pause pt-note-b" aria-label="Note" onClick={() => setPanel('note')}><Icon name="note" size={22} />{pro.length > 0 && <u />}</button>
                <button type="button" className="pt-pause" aria-label="Esercizi" onClick={() => setListOpen(true)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></svg></button>
                <button type="button" className="pt-pause" aria-label="Pausa" onClick={() => setPaused(true)}><Icon name="pause" size={22} /></button>
            </div>
            <section className="pt-sheet pt-sh2" data-win={retro ? (isRest ? 'prossimo.exe' : 'serie.exe') : undefined}>
                {!retro && foto === cur.name && figure.length > 0 && (
                    <div className="pt-foto">
                        <div className="pt-foto-c" role="group" aria-label={'Come si fa: ' + cur.name}>
                            <div className={'pt-foto-i' + (figure[1] ? ' is-mossa' : '')}>{figure.map((src, i) => <img key={src} src={src} alt={(i ? 'Posizione finale: ' : 'Posizione iniziale: ') + cur.name} />)}</div>
                            <button type="button" aria-label="Chiudi le foto" onClick={() => setFoto(null)}><Icon name="close" size={20} /></button>
                        </div>
                    </div>
                )}
                <svg className="pt-sw" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40V36Q0 26 18 26H62C118 26 132 12 200 12S282 26 338 26H382Q400 26 400 36V40Z" fill="#fff" /></svg>
                {pad !== null && !isRest ? (
                    <div className="pt-pad" role="group" aria-label={pad.kg ? 'Tastierino del peso' : 'Tastierino delle ripetizioni'}>
                        <p>{pad.kg ? 'Quanti chili?' : aTempo ? 'Quanti secondi?' : 'Quante ripetizioni hai fatto?'}</p>
                        <output aria-live="polite" className={pad.v ? '' : 'is-prima'}>{pad.v || (pad.kg ? fmtKg(kg) : reps ?? previste)}{pad.kg ? <small> kg</small> : null}</output>
                        <div className="pt-pad-g">
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => <button key={k} type="button" onClick={() => batti(k)}>{k}</button>)}
                            {pad.kg ? <button type="button" aria-label="Virgola" onClick={() => batti(',')}>,</button> : <span />}
                            <button type="button" onClick={() => batti(0)}>0</button>
                            <button type="button" className="is-testo" onClick={() => setPad((p) => ({ ...p, v: p.v.slice(0, -1) }))}>Cancella</button>
                            <button type="button" className="is-testo is-ok" onClick={conferma}>Va bene</button>
                        </div>
                    </div>
                ) : <>
                    {/* il cronometro della serie ripartiva ogni volta: resta solo dove la serie si misura a tempo (e nel retrò) */}
                    {!isRest && !edit && !passo && (retro || aTempo) && <div className="pt-t2"><b>{retro ? <Cifre text={mmss(setSecs)} /> : mmss(setSecs)}</b></div>}
                    {!isRest && <div className="pt-rk">{cur.reps || passo ? (retro
                        ? <span className={'pt-reps' + (previste.length > 3 ? ' is-s' : '')}><b>{reps ?? previste}</b><i>×</i></span>
                        : <button type="button" className={'pt-reps is-tocca' + (String(reps ?? previste).length > 3 ? ' is-s' : '')} aria-label={`${reps ?? previste} ripetizioni: tocca per cambiare`} onClick={() => setPad({ kg: false, v: '' })}><b>{reps ?? previste}</b><i>×</i></button>) : null}{stepKg}</div>}
                    {!isRest && !edit && !passo && lastT && <button type="button" className="pt-lastb" onClick={() => setPanel('storia')}><span>{String(lastT.date).split('-').reverse().slice(0, 2).join('/')} · {fmtKg(lastKg)} kg</span><Icon name="chev" size={16} /></button>}
                    {!isRest && !passo && rpeRow}
                    {isRest && nx && <div className="pt-nxt" aria-label={'Prossimo: ' + nx.name}><Icon name="chev" size={18} /><b>{nx.name}</b><span>{Math.min(setNo + 1, nx.n)}/{nx.n}</span></div>}
                    {passo ? (
                        <div className="pt-bt">
                            <button type="button" className="pt-done is-sec is-salta" onClick={saltaDrop}>Salta</button>
                            <button type="button" className="pt-done" onClick={fattoDrop}><Icon name="check" size={20} />Fatto il drop</button>
                        </div>
                    ) : <div className="pt-bt">
                        {isRest ? <button type="button" className="pt-rnd pt-rnd-t" aria-label="Quindici secondi in meno" onClick={() => adjRest(-15000)}>−15</button>
                            : <button type="button" className="pt-rnd" aria-label={hasPrevSet ? 'Serie precedente' : 'Esercizio precedente'} disabled={!hasPrevSet && ex === 0} onClick={prev}><Icon name="back" size={22} /></button>}
                        {isRest ? <button type="button" className="pt-done is-sec" onClick={skipRest}>Salta</button> : <button type="button" className="pt-done" onClick={complete}><Icon name="check" size={20} />{edit ? 'Salva' : 'Fatta'}</button>}
                        {isRest ? <button type="button" className="pt-rnd pt-rnd-t" aria-label="Quindici secondi in più" onClick={() => adjRest(15000)}>+15</button>
                            : <button type="button" className="pt-rnd" aria-label={edit ? (setNo + 1 < cur.n ? 'Serie successiva' : 'Esercizio successivo') : 'Salta esercizio'} onClick={edit ? nextEdit : skipEx}><Icon name="chev" size={22} /></button>}
                    </div>}
                </>}
            </section>
            {panel === 'storia' && (
                <Lst title="Storico" onClose={() => setPanel(null)}>
                    {past.length ? past.map((h, hi) => (
                        <div className="pt-past" key={h.date + '-' + hi}>
                            <b className="pt-past-d">{String(h.date).split('-').reverse().join('/')}</b>
                            {retro ? <div className="pt-past-b"><div className="pt-past-s">{groupSets(h.sets).map((g, i) => <u key={i}>{g.n > 1 ? <b>{g.n} serie</b> : null}{fmtKg(g.kg)}<small>kg</small>{g.reps ? <s>× {g.reps} rep</s> : null}{g.rpe ? <i>RPE {g.rpe}</i> : null}</u>)}</div></div> : (
                                <ol className="pt-serie">
                                    {arr(h.sets).map((x, i) => { const r = x.reps || repsOfSet(repsDel(h.date), i); return (
                                        <React.Fragment key={i}>
                                            <li><span>{i + 1}ª serie</span><b>{x.kg > 0 ? fmtKg(x.kg) + ' kg' : '0 kg'}{r ? <> × {r} <small>rip.</small></> : null}</b>{x.rpe ? <em>RPE {x.rpe}</em> : null}</li>
                                            {arr(x.drop).map((y, k) => <li key={k} className="is-drop"><span>drop</span><b>{y.kg > 0 ? fmtKg(y.kg) + ' kg' : '0 kg'}{y.reps ? <> × {y.reps} <small>rip.</small></> : null}</b></li>)}
                                        </React.Fragment>
                                    ); })}
                                </ol>
                            )}
                        </div>
                    )) : <p className="pt-muted">–</p>}
                </Lst>
            )}
            {panel === 'note' && (
                <Lst title="Note" onClose={() => setPanel(null)}>
                    {pro.map(([, t], i) => <div className="pt-pn" key={i}>{t}</div>)}
                    <label className="pt-nw"><span className="pt-nw-i"><Icon name="note" size={18} /></span><textarea ref={campoNota} rows="2" value={note} maxLength={200} placeholder="Scrivi una nota" onChange={(e) => setNote(e.target.value)} /></label>
                    <Attrezzi campo={campoNota} valore={note} onValore={setNote} max={200} />
                    {mine.map((n, i) => <div className="pt-past" key={'m' + i}><b className="pt-past-d">{String(n.date).split('-').reverse().join('/')}</b><span>{n.text}</span></div>)}
                </Lst>
            )}
            {listOpen && (
                <Lst title="Esercizi" label="Esercizi" onClose={() => setListOpen(false)}>
                        {list.map((e, i) => { const got = doneOf(i).length, full = got >= e.n; return (
                            <button key={i} type="button" className={'pt-lst-r' + (i === ex ? ' is-cur' : '') + (full ? ' is-done' : '')} onClick={() => { goto(i, Math.min(got, e.n - 1)); setListOpen(false); }}>
                                <span className="pt-lst-n">{full ? <Icon name="check" size={16} /> : i + 1}</span>
                                <span className="pt-lst-t"><b>{e.name}</b><small>{e.n} serie × {e.reps || '–'}</small></span>
                                <span className="pt-lst-s">{got}<i>/{e.n}</i></span>
                            </button>
                        ); })}
                </Lst>
            )}
            {paused && (
                <div className="pt-pause-ov" role="dialog" aria-modal="true" aria-label="Pausa">
                    <div className="pt-pause-c">
                        <h2>In pausa</h2>
                        <button type="button" className="pt-cta" onClick={() => setPaused(false)}>Riprendi</button>
                        <button type="button" className="pt-btn ghost" onClick={() => onExit(false)}>Esci</button>
                    </div>
                </div>
            )}
        </div>
    );
};
