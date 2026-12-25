import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';
import { Icon, Sheet } from './bits.jsx';
import { TempoBar, parseTempo } from './Tempo.jsx';
import { Clamp } from './Clamp.jsx';
import { useFigure } from './Figura.jsx';
import { NotaPiano, noteAttive, noteSu } from './NotaPiano.jsx';
import { useMondo } from './mondo/Mondo.jsx';
import { parole, fuochi } from './mondo/figure/index.js';
import { arr, parseSets, parseRest, repsOfSet, leggiReps, leggiCarico, pesoDaCui, sessionKey, sessionDate, fmtDay, fmtKg, fmtTempo, ymd, workoutSummary, HYPE_END, parseDrop, testoExtra, gruppo, daFare, frontiera, avanti, mancanti, tempoOfSet, durataFatta, segnaSerie, cambiaSerie, togliSerie, togliSeduta } from './logic.js';
import './live.css';

// Allenamento guidato, un esercizio alla volta: la serie, il riposo, la fine. Ogni serie si salva SUBITO sul telefono, anche senza rete.
// Non c'è video né calorie consumate: non fanno parte di ciò che il professionista invia. Il diario parte solo con «Aggiorna».
const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch { /* non disponibile */ } };
const fermi = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FATICA = [6, 7, 8, 9, 10], SORDO = 700;

// Lo schermo resta acceso per un'ora: durante serie e riposo niente 3D e niente sfondo che si muove (live.css), il fondo è nero
// perché sugli schermi OLED il nero è spento. URBIOS in 3D c'è solo alla fine.
const useSfera = (forma, viva) => {
    const mondo = useMondo(), grande = useRef(null), g = useRef({}).current; g.viva = viva; g.dentro = !!forma.dentro;
    useLayoutEffect(() => mondo.entra({ get isConnected() { return !!grande.current && g.viva; }, getBoundingClientRect: () => grande.current.getBoundingClientRect(), hasAttribute: () => g.dentro }), [mondo]); // eslint-disable-line react-hooks/exhaustive-deps
    useLayoutEffect(() => { if (viva) mondo.forma(forma.chiave, forma.crea, forma.vortice); }, [mondo, forma.chiave, viva]); // eslint-disable-line react-hooks/exhaustive-deps
    return { grande, tocca: (e) => mondo.schizzo(e.clientX, e.clientY), viva: mondo.viva() };
};
const SCHERMO = 'urbios_pt_schermo', leggiChiaro = () => { try { return localStorage.getItem(SCHERMO) === 'chiaro'; } catch { return false; } };

// Il tempo che resta: una tacca al secondo che si spegne girando. Al massimo 60: con più di un minuto restano tutte accese, e si spengono nell'ultimo minuto. Un passo al secondo, non un'animazione continua
const TACCHE = 60;
const Ghiera = ({ resta, tot, sopra, sotto, etichetta }) => {
    const n = Math.max(1, Math.min(TACCHE, tot)), accese = Math.min(n, resta), v = resta >= 60 ? fmtTempo(resta) : resta;
    return (
        <div className="lv-ghiera" role="timer" aria-label={etichetta}>
            <svg viewBox="0 0 100 100" aria-hidden="true" style={{ strokeWidth: Math.min(5, 132 / n) }}>
                {Array.from({ length: n }, (_, i) => <line key={i} x1="50" y1="3.5" x2="50" y2="12.5" transform={`rotate(${(i + .5) * 360 / n} 50 50)`} className={i >= n - accese ? (i === n - accese ? 'is-testa' : 'is-accesa') : ''} />)}
            </svg>
            <span>{sopra}</span><b key={resta <= 5 ? resta : 'n'} className={String(v).length > 3 ? 'is-lungo' : ''}>{v}</b><span>{sotto}</span>
        </div>
    );
};
const durata = (s) => (s < 60 ? s + ' s' : s % 60 ? fmtTempo(s) : s / 60 + ' min');
const DA = { scheda: 'dalla scheda', oggi: 'come la serie prima', prima: 'come l’ultima volta' };

// Quanto si legge al posto delle ripetizioni: [numero, che cosa sono]
const scriviRip = (scritte, rip) => {
    const p = leggiReps(scritte), n = rip ?? p.n, dopo = p.dopo ? ' ' + p.dopo : '';
    if (p.tempo) return n >= 60 ? [n % 60 ? fmtTempo(n) : n / 60, (n === 60 ? 'minuto' : 'minuti') + dopo] : [n, 'secondi' + dopo];
    if (p.chiedi && rip == null) return [String(scritte).replace(/\s*[-–]\s*/, '-'), 'ripetizioni'];
    return n ? [n, p.dopo || (n === 1 ? 'ripetizione' : 'ripetizioni')] : ['–', 'ripetizioni'];
};
const scriviPeso = ({ kg, testo, da }) => (kg !== null ? [fmtKg(kg), testo && !testo.startsWith('scheda') ? 'kg ' + testo : testo ? 'kg, ' + testo : 'kg', DA[da]] : testo ? [testo, ''] : ['?', 'kg', 'tocca e scrivili']);
const nomeCls = (n) => 'lv-nome' + (String(n).length > 34 ? ' is-lungo' : '');
const misura = (v) => { const l = String(v).length; return l > 5 ? ' is-testo' : l > 3 ? ' is-lungo' : ''; };

// I due numeri enormi: si toccano per cambiarli
const Numeri = ({ rip, peso, onRip, onPeso }) => (
    <div className="lv-numeri">
        {[[rip, onRip, 'ripetizioni'], [peso, onPeso, 'peso']].filter(([x]) => x).map(([[v, sotto, da], fai, cosa]) => (
            <button key={cosa} type="button" aria-label={`${v} ${sotto}${da ? ', ' + da : ''}: tocca per cambiare`} onClick={fai}><b className={misura(v)}>{v}</b><span>{sotto || 'peso'}<Icon name="note" size={16} /></span>{da ? <small>{da}</small> : null}</button>
        ))}
    </div>
);

// La fatica: una sola domanda, che si può ignorare
const Fatica = ({ titolo, prevista, valore, onScegli }) => (
    <div className="lv-fatica" role="group" aria-label={titolo}>
        <p>{titolo}{prevista ? <span> prevista {prevista}</span> : null}</p>
        <div>{FATICA.map((r) => <button key={r} type="button" className={valore === r ? 'is-on' : ''} aria-pressed={valore === r} aria-label={`Fatica ${r}${r === 6 ? ', leggera' : r === 10 ? ', al limite' : ''}`} onClick={() => onScegli(r)}>{r}</button>)}</div>
        <small><span>leggera</span><span>al limite</span></small>
    </div>
);

// Sotto una serie già fatta: bidone e «Salva». Il primo tocco sul bidone chiede («Salva» diventa «Annulla»), il secondo toglie; un doppio tocco veloce non conta
const TogliSalva = ({ onTogli, onSalva }) => {
    const [da, setDa] = useState(0);
    return (
        <div className="lv-due">
            <button type="button" className={da ? 'is-certo' : ''} aria-label={da ? 'Conferma: togli questa serie' : 'Togli questa serie'} onClick={() => { if (!da) setDa(Date.now()); else if (Date.now() - da > 350) onTogli(); }}><Icon name="trash" size={26} />{da ? 'Togli?' : null}</button>
            <button type="button" className="ag-cta lv-tasto" onClick={() => (da ? setDa(0) : onSalva())}>{da ? 'Annulla' : 'Salva'}</button>
        </div>
    );
};

// Il tastierino: chili con una cifra dopo la virgola, ripetizioni e secondi interi
const Tastierino = ({ titolo, prima, kg, fine, onVa, onIndietro }) => {
    const [v, setV] = useState('');
    const batti = (k) => setV((x) => {
        if (k === ',') return x.includes(',') ? x : (x || '0') + ',';
        if (x.includes(',') ? x.split(',')[1].length >= 1 : x !== '0' && x.length >= 3) return x;
        return x === '0' ? String(k) : x + k;
    });
    const num = v === '' ? (prima ?? null) : parseFloat(v.replace(',', '.'));
    const passo = (k) => setV(fmtKg(Math.min(1000, Math.max(0, Math.round(((num || 0) + k) * 10) / 10))));
    return (
        <>
            <div className="lv-mezzo lv-pad" role="group" aria-label={titolo}>
                <h2>{titolo}</h2>
                <div className="lv-battuto">
                    {kg && <button type="button" aria-label="Due chili e mezzo in meno" onClick={() => passo(-2.5)}><Icon name="minus" size={26} /></button>}
                    <output aria-live="polite" className={v ? '' : 'is-prima'}>{v || (prima != null ? fmtKg(prima) : '–')}{kg ? <small> kg</small> : null}</output>
                    {kg && <button type="button" aria-label="Due chili e mezzo in più" onClick={() => passo(2.5)}><Icon name="plus" size={26} /></button>}
                </div>
                <div className="lv-tasti">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => <button key={k} type="button" onClick={() => batti(k)}>{k}</button>)}
                    {kg ? <button type="button" aria-label="Virgola" onClick={() => batti(',')}>,</button> : <span />}
                    <button type="button" onClick={() => batti(0)}>0</button>
                    <button type="button" className="is-testo" onClick={() => setV((x) => x.slice(0, -1))}>Cancella</button>
                </div>
            </div>
            <div className="lv-basso">
                <button key="tasto" type="button" className="ag-cta lv-tasto" onClick={() => onVa(Number.isFinite(num) ? Math.min(kg ? 1000 : 9999, Math.max(0, num)) : null)}>{fine || 'Va bene'}</button>
                <div className="lv-voci"><button type="button" onClick={onIndietro}>Indietro</button></div>
            </div>
        </>
    );
};

// `saluto`: si entra col logo grande che vola al suo posto in alto. `rifai`: l'allenamento di oggi è già finito e lo si rifà; quello vecchio resta finché
// non si segna la prima serie nuova. `onExit(finito)`: finito = tutte le serie fatte.
export const Live = ({ rt, id, w, d, saluto = true, rifai = false, onExit }) => {
    const doc = rt.docs.get(id), wk = arr(doc && doc.body && doc.body.settimane)[w], day = arr(wk && wk.giorni)[d];
    const list = useMemo(() => arr(day && day.esercizi).map((e) => { const s = parseSets(e.serie); return { ...e, name: e.nome, n: s.n, reps: s.reps, drops: parseDrop(e.drop), risc: testoExtra(e.risc), defat: testoExtra(e.defat) }; }), [day]);
    const [data] = useState(() => sessionDate(rt.log.get(), id, w, d, day)), key = sessionKey(id, w, d, data);   // fissata all'apertura: non cambia a mezzanotte
    const vecchia = useRef(null), prima = useRef(null), copia = useRef(null);
    const scritte = (i) => arr(((rt.log.get().sessions[key] || {}).sets || {})[i]);
    if (vecchia.current === null) vecchia.current = rifai && list.length > 0 && list.every((e, i) => scritte(i).length >= e.n);
    const fatteDi = (i) => (vecchia.current ? [] : scritte(i)), quante = (i) => fatteDi(i).length;
    const pesoDi = (i, serie) => pesoDaCui({ hist: rt.log.get().hist, nome: list[i].name, carico: list[i].carico, pct: list[i].pct, serie, fatte: fatteDi(i), scarico: !!wk.scarico });

    const [inizio] = useState(() => {   // si riprende da dove si era, anche a metà di un riposo
        const q = (!vecchia.current && rt.log.get().sessions[key]) || {}, f = list.length ? frontiera(list, quante) : null, adesso = Date.now();
        if (!f) return { ex: 0, set: 0, secs: q.secs || 0, tutte: list.length > 0 };
        const p = q.pos && list[q.pos.ex], t = !p ? null : p.ss ? daFare(list, quante, q.pos.ex) : quante(q.pos.ex) < p.n ? [q.pos.ex, quante(q.pos.ex)] : null, [ex, set] = t || [f.ex, f.set];
        const viva = (x) => (x && x.fine > adesso && x.fine < adesso + 6 * 3600000 ? x : null), c = viva(q.conto);
        return { ex, set, secs: q.secs || 0, riposo: q.riposo && list[(q.riposo.di || [])[0]] ? viva(q.riposo) : null, conto: c && c.ex === ex ? c : null };
    });
    const [fase, setFase] = useState(inizio.tutte ? 'fine' : 'serie');   // serie | manca | bene | fine (il riposo sta sopra la serie dopo)
    const [qui, setQui] = useState({ ex: inizio.ex, set: inizio.set }), [peso, setPeso] = useState(() => (list.length ? pesoDi(inizio.ex, inizio.set) : { kg: null, testo: '' })), [rip, setRip] = useState(null);
    const [riposo, setRiposo] = useState(inizio.riposo || null);   // { fine, tot, di: [esercizio, serie appena fatta] }
    const [conto, setConto] = useState(inizio.conto || null);      // esercizio a tempo: { ex, via, fine, tot }
    const [drop, setDrop] = useState(null), [edit, setEdit] = useState(null), [pad, setPad] = useState(null), [foglio, setFoglio] = useState(null), [verso, setVerso] = useState(null), [pausa, setPausa] = useState(false);
    const [ora, setOra] = useState(() => Date.now()), [festa, setFesta] = useState(false);
    const [tocca, setTocca] = useState(false), [chiaro, setChiaro] = useState(leggiChiaro);   // `tocca`: il riposo è finito adesso, si riparte
    const suEx = useRef(0), ultima = useRef(null), ac = useRef(null);
    // i tempi vengono dall'orologio: con lo schermo spento non si fermano. run = secondi accumulati prima di runAt
    const T = useRef({ run: inizio.secs, runAt: Date.now(), fermoDa: 0, bip: null, sordo: 0 }).current;
    const secondi = (t = Date.now()) => T.run + Math.max(0, Math.floor(((T.fermoDa || t) - T.runAt) / 1000));

    // appunti della seduta (dove si è, il riposo in corso): senza nemmeno una serie non restano, e non toccano mai quella vecchia
    const annota = (fn, crea) => {
        if (vecchia.current || (!crea && !rt.log.get().sessions[key])) return;
        rt.log.update((l) => {
            const q = l.sessions[key] || (l.sessions[key] = { sets: {}, started: Date.now(), v: 2 }); fn(q);
            if (!q.conto && !Object.keys(q.sets || {}).length) delete l.sessions[key];
        });
    };
    const beep = (f = 880, ms = 120) => {
        try {
            const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
            const c = ac.current || (ac.current = new A()); if (c.state === 'closed') return; if (c.state === 'suspended') c.resume().catch(() => {});
            const o = c.createOscillator(), g = c.createGain();
            o.frequency.value = f; g.gain.value = 0.15; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + ms / 1000);
        } catch { /* audio non disponibile */ }
    };
    const orologio = (x) => { T.bip = null; setOra(Date.now()); return x; };
    const cambiaRiposo = (r) => { setRiposo(orologio(r)); annota((q) => { if (r) q.riposo = r; else delete q.riposo; }); };
    const cambiaConto = (c) => { setConto(orologio(c)); if (c ? c.via : conto?.via) annota((q) => { if (c) q.conto = c; else delete q.conto; }, !!c); };

    const vai = (ex, set) => {
        if (conto) cambiaConto(null);
        annota((q) => { q.pos = { ex }; q.secs = secondi(); });
        setQui({ ex, set }); setPeso(pesoDi(ex, set)); setRip(null); setPad(null); setDrop(null); setEdit(null); setFase('serie');
    };
    const chiudi = (come) => { cambiaRiposo(null); setPad(null); setDrop(null); setFase(come); if (come === 'fine') buzz([80, 50, 80, 50, 200]); };
    // dopo una serie: nelle superserie si cambia esercizio e si riposa solo a fine giro; poi si guarda se manca qualcosa
    const prosegui = (ex, set) => {
        let poi = avanti(list, quante, ex, set);
        if (!poi) { chiudi(mancanti(list, quante).length ? 'manca' : 'fine'); return; }
        vai(poi.ex, poi.set);
        const tot = poi.riposo ? parseRest(list[ex].rec, set, list[ex].n) : 0;
        cambiaRiposo(tot ? { fine: Date.now() + tot * 1000, tot, di: [ex, set] } : null);
    };
    const kgDrop = (x, da) => { const c = leggiCarico(x.carico); return c.kg !== null ? c : { kg: da.kg, testo: '' }; };
    const previste = drop ? drop.lista[drop.k].reps || 'max' : repsOfSet((list[qui.ex] || {}).reps, qui.set), lette = leggiReps(previste);
    // `dette`: quante se ne sono fatte (dal tastierino, o i secondi di un esercizio a tempo); null = non si sa
    const fatta = (dette) => {
        if (performance.now() < T.sordo) return;
        if (!ac.current) beep(1, 1);                      // il primo tocco sblocca l'audio
        if (dette === undefined && rip === null && lette.chiedi) { setPad({ che: 'quante' }); return; }
        const n = dette !== undefined ? dette : rip ?? (lette.tempo ? null : lette.n), rec = { kg: peso.kg ?? 0, ...(n ? { reps: n } : {}) }, { ex, set } = qui, nome = list[ex].name;
        T.sordo = performance.now() + SORDO;   // un doppio tocco non conta due volte
        buzz(30); beep(740, 90);
        if (drop) {   // un drop sta dentro la serie a cui appartiene (le serie restano quelle della scheda)
            rt.log.update((l) => cambiaSerie(l, { key, ex, nome }, set, (x) => { x.drop = [...arr(x.drop), { ...rec }]; }));
            scendi(drop.k + 1); return;
        }
        const tempo = secondi();
        rt.log.update((l) => {
            prima.current = null;
            if (vecchia.current) {   // si rifà un allenamento finito: la seduta vecchia si tiene da parte, se poi si torna indietro
                const nomi = list.map((e) => e.name);
                prima.current = JSON.parse(JSON.stringify({ sess: l.sessions[key], hist: Object.fromEntries(nomi.map((x) => [x, l.hist[x]])) }));
                togliSeduta(l, key, nomi);
            }
            segnaSerie(l, { key, ex, nome }, rec, tempo);
        });
        vecchia.current = false; ultima.current = [ex, set];
        if (conto) cambiaConto(null);
        const giu = list[ex].drops.filter((x) => Math.min(x.dopo, list[ex].n - 1) === set);
        if (giu.length) { setPad(null); setRip(null); setPeso(kgDrop(giu[0], peso)); setDrop({ lista: giu, k: 0 }); return; }
        prosegui(ex, set);
    };
    const scendi = (k) => {
        setPad(null); setRip(null);
        if (drop.lista[k]) { setPeso(kgDrop(drop.lista[k], peso)); setDrop({ ...drop, k }); return; }
        setDrop(null); prosegui(qui.ex, qui.set);
    };
    // nel riposo, «Fatta» toccata per sbaglio: la serie sparisce e si torna lì, com'era
    const indietro = () => {
        const [ex, set] = riposo.di, x = fatteDi(ex)[set], p = prima.current;
        rt.log.update((l) => {
            togliSerie(l, { key, ex, nome: list[ex].name }, set);
            if (p && !l.sessions[key]) { l.sessions[key] = p.sess; Object.entries(p.hist).forEach(([n, h]) => { if (h) l.hist[n] = h; else delete l.hist[n]; }); vecchia.current = true; }
        });
        prima.current = null; ultima.current = null; cambiaRiposo(null); vai(ex, set);
        if (x && x.kg > 0) setPeso({ kg: x.kg, testo: '' });
        if (x && x.reps) setRip(x.reps);
    };
    // una serie già fatta si riapre senza muovere nient'altro: il riposo continua, e chiudendola si è dove si era
    const riapri = (ex, set) => { const r = fatteDi(ex)[set]; if (r) { setPad(null); setEdit({ ex, set, kg: r.kg, reps: r.reps || null }); } };
    const salva = () => {
        const { ex, set, kg, reps } = edit;
        rt.log.update((l) => { cambiaSerie(l, { key, ex, nome: list[ex].name }, set, (x) => { x.kg = kg; if (reps) x.reps = reps; else delete x.reps; }); if (kg > 0 && set === quante(ex) - 1) l.last[list[ex].name] = kg; });
        buzz(30); setEdit(null);
        if (ex === qui.ex && fase === 'serie' && !drop) setPeso(pesoDi(ex, qui.set));
    };
    const togli = () => {
        const { ex, set } = edit;
        rt.log.update((l) => togliSerie(l, { key, ex, nome: list[ex].name }, set));
        buzz(30); setEdit(null); setDrop(null); ultima.current = null;
        if (riposo && riposo.di[0] === ex) cambiaRiposo(null);
        if (ex === qui.ex) vai(ex, quante(ex)); else if (fase !== 'serie') vai(ex, quante(ex));
    };
    const scegliFatica = (ex, set, r) => {
        const via = (fatteDi(ex)[set] || {}).rpe === r;
        rt.log.update((l) => cambiaSerie(l, { key, ex, nome: list[ex].name }, set, (x) => { if (via) delete x.rpe; else x.rpe = r; }));
    };
    const scegli = (i) => {
        setFoglio(null);
        if (edit) { if (i === edit.ex) return; salva(); if (i === qui.ex) return; }   // lasciando una serie riaperta, ciò che si è corretto resta
        if (quante(i) >= list[i].n) riapri(i, 0); else vai(i, quante(i));
    };

    // --- l'orologio
    const passo = useRef(null);
    passo.current = () => {
        const adesso = Date.now(), x = riposo || conto, s = x ? Math.ceil((x.fine - adesso) / 1000) : Math.floor(adesso / 1000);
        if (s !== T.sec) { T.sec = s; setOra(adesso); }   // si ridisegna una volta al secondo
        if (!x) return;
        const r = Math.ceil((x.fine - adesso) / 1000), tardi = adesso - x.fine > 2000;   // tornando dopo tanto non si suona
        if (r > 0) { if (r <= 3 && T.bip !== r) { T.bip = r; beep(660); buzz(40); } return; }
        if (!tardi) { beep(1040, 260); buzz([120, 60, 120]); }
        if (riposo) { cambiaRiposo(null); if (!tardi && !edit && !pad && !foglio) setTocca(true); }
        else if (!conto.via) cambiaConto({ ...conto, via: true, fine: conto.fine + conto.tot * 1000 });
        else { T.sordo = 0; fatta(rip === null ? null : rip); }
    };
    const fermo = pausa || fase !== 'serie', corre = !!(riposo || conto);
    useEffect(() => {
        if (fermo) return undefined;
        if (T.fermoDa) {   // il tempo in pausa non conta
            const k = Date.now() - T.fermoDa; T.runAt += k; T.fermoDa = 0;
            if (riposo) cambiaRiposo({ ...riposo, fine: riposo.fine + k }); if (conto) cambiaConto({ ...conto, fine: conto.fine + k });
        }
        return () => { T.fermoDa = Date.now(); };
    }, [fermo]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
        if (fermo) return undefined;
        const iv = setInterval(() => passo.current(), corre ? 200 : 1000), vis = () => { if (document.visibilityState === 'visible') passo.current(); };
        document.addEventListener('visibilitychange', vis);
        return () => { clearInterval(iv); document.removeEventListener('visibilitychange', vis); };
    }, [fermo, corre]);
    // schermo acceso durante l'allenamento (se il telefono non lo permette non succede nulla); il sistema lo rilascia in secondo piano, lo richiedo al ritorno
    useEffect(() => {
        if (fermo) return undefined;
        let lock = null, dead = false;
        const get = async () => { try { if (!navigator.wakeLock || document.visibilityState !== 'visible') return; const l = await navigator.wakeLock.request('screen'); if (dead) { l.release().catch(() => {}); return; } lock = l; } catch { /* non disponibile */ } };
        const vis = () => { if (document.visibilityState === 'visible' && (!lock || lock.released)) get(); };
        get(); document.addEventListener('visibilitychange', vis);
        return () => { dead = true; document.removeEventListener('visibilitychange', vis); try { lock && lock.release().catch(() => {}); } catch { /* ok */ } };
    }, [fermo]);
    // uscendo (o se l'app si blocca) il tempo fin qui resta nella seduta
    const lascia = useRef(null); lascia.current = () => annota((q) => { q.secs = secondi(); });
    useEffect(() => () => { lascia.current(); const c = ac.current; if (c && c.state !== 'closed') c.close().catch(() => {}); }, []);
    const [volo, setVolo] = useState(saluto && !inizio.tutte);
    useEffect(() => { const t = setTimeout(() => setVolo(false), 1500); return () => clearTimeout(t); }, []);

    useEffect(() => { if (!tocca) return undefined; const t = setTimeout(() => setTocca(false), 3000); return () => clearTimeout(t); }, [tocca]);
    const cambiaSchermo = () => { setChiaro(!chiaro); try { localStorage.setItem(SCHERMO, chiaro ? 'scuro' : 'chiaro'); } catch { /* vale per questa volta */ } };

    // --- URBIOS
    const resta = riposo ? Math.max(0, Math.min(riposo.tot, Math.ceil((riposo.fine - ora) / 1000))) : 0, restaConto = conto ? Math.max(0, Math.min(conto.via ? conto.tot : 3, Math.ceil((conto.fine - ora) / 1000))) : 0;
    const sommario = fase === 'fine' ? workoutSummary(rt.log.get(), id, w, d, list, data) : null, serie = sommario ? sommario.sets + ' serie' : '';
    const riposando = !!riposo && !edit && !pad && !pausa && fase === 'serie';
    const forma = fase === 'fine' ? (festa ? parole(serie) : { ...fuochi, dentro: true }) : fuochi;
    const S = useSfera(forma, fase === 'fine');
    useEffect(() => { if (fase !== 'fine') { setFesta(false); return undefined; } if (fermi() || !S.viva) { setFesta(true); return undefined; } const t = setTimeout(() => setFesta(true), fuochi.dura * 1000); return () => clearTimeout(t); }, [fase]); // eslint-disable-line react-hooks/exhaustive-deps
    const totali = list.reduce((t, e) => t + e.n, 0), svolte = list.reduce((t, e, i) => t + Math.min(e.n, quante(i)), 0);

    const cur = list[Math.min((edit || qui).ex, list.length - 1)], figure = useFigure(cur && cur.name) || [];
    if (!list.length) return null;

    // --- pezzi comuni
    const posto = <div className="lv-posto" ref={S.grande} onPointerDown={S.tocca} aria-hidden="true" />;
    // le barre in alto portano al loro esercizio; nel riposo il conto continua e cambia solo cosa viene dopo
    const allaBarra = (i) => { if (i !== (edit || qui).ex) scegli(i); };
    const cima = (
        <header className="lv-su">
            <UrbiosLogo size={28} className="lv-logo" />
            <div className="lv-passi" role="group" aria-label={`Esercizio ${qui.ex + 1} di ${list.length}, ${svolte} serie fatte su ${totali}`}>{list.map((e, i) => <button key={i} type="button" disabled={!!conto || !!drop || !!pad} aria-label={`${e.name}, ${quante(i)} di ${e.n}`} aria-current={i === (edit || qui).ex || undefined} onClick={() => allaBarra(i)}><i><u style={{ width: Math.min(1, quante(i) / e.n) * 100 + '%' }} /></i></button>)}</div>
            <time>{fmtTempo(secondi(ora))}</time>
        </header>
    );
    // si aprono le serie fatte e la prima da fare; lasciando una serie riaperta, ciò che si è corretto resta salvato
    const alPallino = (ex, i) => {
        if (edit ? edit.set === i : i === qui.set) return;
        if (edit) salva();
        if (i < quante(ex)) riapri(ex, i); else if (ex !== qui.ex || i !== qui.set) vai(ex, i);
    };
    const pallini = (ex, set) => list[ex].n > 1 && (
        <div className="lv-pallini">{Array.from({ length: list[ex].n }, (_, i) => { const f = i < quante(ex), via = i === quante(ex); return (
            <button key={i} type="button" disabled={!(f || via) || !!conto || !!drop} aria-label={`Serie ${i + 1}${f ? ', fatta: riaprila' : via ? ', da fare' : ''}`} onClick={() => alPallino(ex, i)}><i className={(f ? 'is-fatta' : via ? 'is-via' : '') + (i === set ? ' is-qui' : '')} /></button>
        ); })}</div>
    );
    const extraFatica = (ex, set) => { const p = String(repsOfSet(list[ex].rpe, set) || ''); return { prevista: p, valore: (fatteDi(ex)[set] || {}).rpe || null, onScegli: (r) => scegliFatica(ex, set, r) }; };
    const cornice = (cls, dentro) => (
        <div className="pt-main is-pa">
            <div className={'mo lv is-' + cls + (chiaro ? ' is-chiaro' : '') + (volo ? ' is-volo' : '')} onClickCapture={(e) => { if (performance.now() < T.sordo) { e.stopPropagation(); e.preventDefault(); } }}>{dentro}{fogli}</div>
        </div>
    );

    // --- fogli
    // a foglio aperto l'esercizio resta quello: se intanto il riposo finisce, la nota non passa al prossimo
    const suNota = list[foglio ? suEx.current : edit ? edit.ex : riposo ? riposo.di[0] : qui.ex], dalPro = [['Per questo esercizio', suNota.note], ['Per oggi', day.nota], ['Per questa settimana', wk.nota]].filter(([, x], i, l) => x && l.findIndex((y) => y[1] === x) === i);
    const vecchie = arr(rt.log.get().hist[suNota.name]).flatMap((h) => arr(h.sets).filter((x) => x.note).map((x) => ({ date: h.date, t: x.note }))).reverse().slice(0, 4);
    const storia = arr(rt.log.get().hist[cur.name]).slice(-4).reverse();
    // ripetizioni di una seduta vecchia senza il numero salvato: quelle della scheda di quel giorno, se si ritrova
    const repsDel = (quando) => {
        for (const k of Object.keys(rt.log.get().sessions)) {
            const [dc, ww, dd, q] = k.split('|'); if (q !== quando) continue;
            const g = ((((rt.docs.get(dc) || {}).body || {}).settimane || [])[ww] || {}).giorni, e = arr(g && g[dd] && g[dd].esercizi).find((x) => x.nome === cur.name);
            if (e) return parseSets(e.serie).reps;
        }
        return '';
    };
    const unaSerie = (x, scr) => { const p = leggiReps(scr), n = x.reps || p.n, q = p.tempo ? durataFatta(n) : n && !p.chiedi ? `× ${n}` : x.reps ? `× ${x.reps}` : ''; return [x.kg > 0 ? fmtKg(x.kg) + ' kg' : p.tempo ? '' : 'senza peso', q].filter(Boolean).join(' ') || 'fatta'; };
    const chiudiFoglio = () => setFoglio(null), mie = noteSu(rt.log.get(), 'esercizio', suNota.name).length, nota = suNota.note || mie;
    const apri = (f) => { setVerso(null); suEx.current = edit ? edit.ex : riposo ? riposo.di[0] : qui.ex; setFoglio(f); }, voce = (icona, nome, f, segno) => <button type="button" onClick={() => apri(f)}><Icon name={icona} size={20} />{nome}{segno ? <i aria-label="ce ne sono" /> : null}</button>;
    const voci = <div className="lv-voci">{voce('doc', 'Note', 'note', nota)}{voce('gear', 'Altro', 'altro')}</div>;
    // nel riposo: a sinistra ciò che ha scritto il professionista, a destra solo gli appunti del paziente
    const vociRiposo = <div className="lv-voci">{voce('doc', 'Note', 'scheda', suNota.note)}{(noteAttive(rt) || vecchie.length > 0) && voce('note', 'Appunti', 'appunti', mie)}</div>;
    const azione = (icona, nome, fai) => <button type="button" onClick={fai}><i><Icon name={icona} size={24} /></i>{nome}</button>;
    const fogli = foglio && createPortal(
        <Sheet cls={'lv-f' + (chiaro ? '' : ' is-scuro') + (foglio === 'altro' ? ' is-altro' : '')} title={{ altro: 'Altro', storia: 'Le ultime volte', note: 'Note', scheda: 'Note', ritmo: 'Il ritmo', appunti: 'Appunti' }[foglio] || cur.name} onClose={chiudiFoglio}>
            <div className="lv-foglio">
                {foglio === 'altro' && <>
                    <div className="lv-azioni">
                        {figure.length > 0 && azione('image', 'Guarda', () => setFoglio('foto'))}
                        {azione('clock', 'Storico', () => setFoglio('storia'))}
                        {azione(chiaro ? 'moon' : 'sun', chiaro ? 'Scuro' : 'Chiaro', () => { cambiaSchermo(); chiudiFoglio(); })}
                        {azione('pause', 'Pausa', () => { chiudiFoglio(); setPausa(true); })}
                    </div>
                    <h3>Tocca un esercizio per passare a quello</h3>
                    <ol className="lv-elenco">{list.map((e, i) => { const f = quante(i), ok = f >= e.n, qua = i === (edit || qui).ex; return (
                        <li key={i} className={qua ? 'is-qui' : ''}>{verso === i
                            ? <button type="button" className="is-verso" aria-label={`${e.name}: clicca per spostarti`} onClick={() => scegli(i)}><b>Clicca per spostarti</b></button>
                            : <button type="button" aria-current={qua || undefined} onClick={() => { if (qua) { scegli(i); return; } T.sordo = performance.now() + 350; setVerso(i); }}><b>{e.name}</b>{ok ? <Icon name="check" size={22} /> : <span>{f} di {e.n}</span>}</button>}</li>
                    ); })}</ol>
                </>}
                {foglio === 'foto' && <><div className={'lv-foto' + (figure[1] ? ' is-mossa' : '')}>{figure.map((src, i) => <img key={src} src={src} alt={(i ? 'Posizione finale: ' : 'Posizione iniziale: ') + cur.name} />)}</div>
                    {cur.note && <p className="lv-come">{cur.note}</p>}</>}
                {['note', 'scheda', 'appunti'].includes(foglio) && <>
                    <p className="lv-di">{suNota.name}</p>
                    {foglio !== 'appunti' && dalPro.map(([di, x]) => <div key={di} className="lv-detto"><h3>{di}</h3><p>{x}</p></div>)}
                    {foglio !== 'appunti' && !dalPro.length && (foglio === 'scheda' || (!mie && !vecchie.length)) && <p className="lv-vecchia">Ancora nessuna nota</p>}
                    {foglio !== 'scheda' && vecchie.map((n, i) => <div key={'v' + i} className="lv-detto"><h3>Tua nota, {fmtDay(n.date)}</h3><p>{n.t}</p></div>)}
                    {foglio !== 'scheda' && <NotaPiano rt={rt} tipo="esercizio" su={suNota.name} />}
                </>}
                {foglio === 'ritmo' && <>
                    <p className="lv-di">Segui la pallina: si muove come il peso</p>
                    <ul className="lv-tempi">{arr(parseTempo(tempoOfSet(cur.tempo, qui.set))).map((x, i) => <li key={i}><b>{x}</b><span>{['Il peso scende', 'Fermo in basso', 'Il peso sale', 'Fermo in alto'][i]}<small>{x === 'X' ? 'più veloce che puoi' : x !== '0' ? (x === '1' ? '1 secondo' : `${x} secondi`) : i % 2 ? 'senza fermarti' : 'subito'}</small></span></li>)}</ul>
                </>}
                {foglio === 'storia' && <>
                    <p className="lv-di">{cur.name}</p>
                    {storia.length ? storia.map((h, k) => { const scr = repsDel(h.date); return (
                        <div className="lv-volta" key={h.date + k}><b>{h.date === ymd() ? 'Oggi' : fmtDay(h.date)}</b><ol>{arr(h.sets).map((x, i) => <li key={i}><span>{unaSerie(x, repsOfSet(scr, i))}{arr(x.drop).map((y) => ', poi ' + unaSerie(y, '')).join('')}</span>{x.rpe ? <em>fatica {x.rpe}</em> : null}</li>)}</ol></div>
                    ); }) : <p className="lv-vecchia">Questa è la prima volta.</p>}
                </>}
            </div>
        </Sheet>, document.body);

    // --- schermate

    if (pausa) return cornice('pausa', <>
        <div className="lv-mezzo"><UrbiosLogo size={112} className="lv-fermo" /><h1 className="lv-t">In pausa</h1><p className="lv-frase">Il tempo è fermo a {fmtTempo(secondi(ora))}</p></div>
        <div className="lv-basso"><button key="tasto" type="button" className="ag-cta lv-tasto" onClick={() => setPausa(false)}>Riprendi</button><div className="lv-voci"><button type="button" onClick={() => onExit(false)}>Esci</button></div><p className="lv-salva">Se esci, il progresso di oggi si salva</p></div>
    </>);

    if (edit) {
        const scr = repsOfSet(list[edit.ex].reps, edit.set), p = leggiReps(scr), vista = p.chiedi && !edit.reps ? ['–', 'ripetizioni'] : scriviRip(scr, edit.reps);
        const minuti = p.tempo && p.n >= 60 && p.n % 60 === 0, ora0 = edit.reps ?? p.n;
        if (pad) return cornice('pad', <>{cima}<Tastierino key={pad.che} titolo={pad.che === 'kg' ? 'Quanti chili?' : p.tempo ? (minuti ? 'Quanti minuti?' : 'Quanti secondi?') : 'Quante ripetizioni?'} kg={pad.che === 'kg'} prima={pad.che === 'kg' ? edit.kg : minuti && ora0 % 60 === 0 ? ora0 / 60 : p.chiedi ? edit.reps : ora0}
            onIndietro={() => setPad(null)} onVa={(v) => { setPad(null); if (v === null) return; setEdit(pad.che === 'kg' ? { ...edit, kg: v } : { ...edit, reps: Math.round(v * (minuti ? 60 : 1)) || null }); }} /></>);
        return cornice('edit', <>{cima}
            <div className="lv-mezzo" key="edit">
                <div className="lv-testa"><p className="lv-serie"><mark>già fatta</mark> Serie {edit.set + 1} di {list[edit.ex].n}</p>
                {pallini(edit.ex, edit.set)}
                <div className="lv-titolo"><Clamp as="h2" lines={3} title="Esercizio" text={list[edit.ex].name} className={nomeCls(list[edit.ex].name)} /></div></div>
                <Numeri rip={vista} peso={p.tempo && p.n >= 300 && !edit.kg ? null : scriviPeso({ kg: edit.kg, testo: '' })} onRip={() => setPad({ che: 'rip' })} onPeso={() => setPad({ che: 'kg' })} />
                <Fatica titolo="La fatica" {...extraFatica(edit.ex, edit.set)} />
            </div>
            <div className="lv-basso">
                <TogliSalva key={edit.ex + '-' + edit.set} onTogli={togli} onSalva={salva} />
                {voci}
            </div>
        </>);
    }

    if (fase === 'fine') {
        const u = ultima.current, rec = sommario.records.slice().sort((a, b) => b.kg - a.kg)[0], chiedi = u && list[u[0]].rpe && fatteDi(u[0])[u[1]];
        return cornice('fine', <>{posto}{!S.viva && <h1 className="lv-t">{serie}</h1>}<span className="lv-letta" role="status">Allenamento finito: {serie}</span>
            <p className={'lv-frase' + (festa ? '' : ' is-dopo')}>{rec ? `${rec.name}: ${fmtKg(rec.kg)}\u00a0kg, mai così tanto` : HYPE_END[sommario.sets % HYPE_END.length]}</p>
            {chiedi && <Fatica titolo="L’ultima serie, com’era la fatica?" {...extraFatica(u[0], u[1])} />}
            <div className="lv-basso"><button key="tasto" type="button" className="ag-cta lv-tasto" onClick={() => onExit(true)}>Avanti</button></div>
        </>);
    }
    if (fase === 'manca') {
        const m = mancanti(list, quante);
        return cornice('manca', <>
            <h1 className="lv-t">Manca ancora</h1>
            <ul className="lv-manca">{m.slice(0, 3).map((x) => <li key={x.ex}><b>{list[x.ex].name}</b><span>{x.serie} serie</span></li>)}{m.length > 3 && <li><span>e altri {m.length - 3}</span></li>}</ul>
            <div className="lv-posto" />
            <div className="lv-basso">
                <button key="tasto" type="button" className="ag-cta lv-tasto" onClick={() => { const f = frontiera(list, quante); vai(f.ex, f.set); }}>Facciamolo</button>
                <div className="lv-voci"><button type="button" onClick={() => setFase('bene')}>Basta così per oggi</button></div>
            </div>
        </>);
    }
    if (fase === 'bene') return cornice('bene', <>
        <div className="lv-mezzo"><h1 className="lv-t">Bene così</h1><p className="lv-frase">Il resto ti aspetta qui</p></div>
        <div className="lv-basso"><button key="tasto" type="button" className="ag-cta lv-tasto" onClick={() => onExit(false)}>Avanti</button></div>
    </>);

    const laRip = scriviRip(previste, rip), ilPeso = scriviPeso(peso);
    const senzaPeso = lette.tempo && lette.n >= 300 && peso.kg === null && !peso.testo;   // cyclette, camminata: «– kg» non dice niente
    if (riposando) {
        const [ex, set] = riposo.di, sec = Math.max(0, resta);
        // più e meno 15 allungano o accorciano la pausa intera: si legge quanto ci si scosta dalla scheda
        // le tacche: togliendo se ne spengono, aggiungendo si riaccendono quelle spente e solo dopo ne nascono di nuove
        const tacche = riposo.tacche || riposo.tot;
        const sposta = (s) => { const fine = riposo.fine + s * 1000, manca = Math.ceil((fine - Date.now()) / 1000); cambiaRiposo(manca <= 0 ? null : { ...riposo, fine, tot: riposo.tot + s, tacche: Math.max(tacche, manca) }); };
        const diff = riposo.tot - parseRest(list[ex].rec, set, list[ex].n);
        return cornice('riposo' + (sec <= 5 ? ' is-ora' : ''), <>{cima}
            <div className="lv-mezzo" key="riposo">
                <div className="lv-giro">
                    <Ghiera resta={sec} tot={tacche} etichetta={`Riposo, restano ${sec} secondi`} sopra={sec <= 5 ? 'Preparati' : 'Riposo'} sotto={diff ? `${durata(Math.abs(diff))} ${diff > 0 ? 'in più' : 'in meno'}` : 'di ' + durata(riposo.tot)} />
                    <button type="button" aria-label="Quindici secondi in meno" onClick={() => sposta(-15)}>−15</button>
                    <button type="button" aria-label="Quindici secondi in più" onClick={() => sposta(15)}>+15</button>
                </div>
                <p className="lv-poi"><span>Poi</span><b>{cur.name}</b><span>Serie {qui.set + 1} di {cur.n}, {laRip.join(' ')}{ilPeso[0] === '?' ? '' : ', ' + ilPeso.slice(0, 2).join(' ').trim()}</span></p>
                <Fatica titolo="Com’era la fatica?" {...extraFatica(ex, set)} />
            </div>
            <div className="lv-basso">
                <div className="lv-due"><button type="button" aria-label="Torna alla serie, non era finita" onClick={indietro}><Icon name="back" size={26} /></button><button key="salta" type="button" className="ag-cta lv-tasto" onClick={() => cambiaRiposo(null)}>Salta il riposo</button></div>
                {vociRiposo}
            </div>
        </>);
    }
    if (tocca) return cornice('tocca', <button type="button" className="lv-via" onClick={() => { T.sordo = performance.now() + 400; setTocca(false); }}>
        <UrbiosLogo size={112} /><strong>Inizia</strong><b>{cur.name}</b><span>Serie {qui.set + 1} di {cur.n}, {laRip.join(' ')}{ilPeso[0] === '?' ? '' : ', ' + ilPeso.slice(0, 2).join(' ').trim()}</span>
    </button>);
    if (pad) {
        const minuti = lette.tempo && lette.n >= 60 && lette.n % 60 === 0, orRip = rip ?? lette.n, kg = pad.che === 'kg';
        const scorsa = arr((arr(rt.log.get().hist[cur.name]).filter((h) => h.date !== ymd() && arr(h.sets).length).slice(-1)[0] || {}).sets), prima = scorsa[Math.min(qui.set, scorsa.length - 1)];
        const chiesto = pad.che === 'quante' ? lette.n ?? (drop ? null : (fatteDi(qui.ex).slice(-1)[0] || prima || {}).reps) ?? null : null;
        return cornice('pad', <>{cima}<Tastierino key={pad.che} kg={kg} titolo={kg ? 'Quanti chili?' : pad.che === 'quante' ? 'Quante ne hai fatte?' : lette.tempo ? (minuti ? 'Quanti minuti?' : 'Quanti secondi?') : 'Quante ripetizioni?'}
            prima={kg ? peso.kg : pad.che === 'quante' ? chiesto : minuti && orRip % 60 === 0 ? orRip / 60 : lette.chiedi ? rip : orRip} fine={pad.che === 'quante' ? 'Fatta' : undefined}
            onIndietro={() => setPad(null)} onVa={(v) => { if (pad.che === 'quante') { fatta(v ? Math.round(v) : null); return; } setPad(null); if (v === null) return; if (kg) setPeso({ kg: v, testo: '' }); else setRip(Math.round(v * (minuti ? 60 : 1)) || null); }} /></>);
    }
    if (conto) return cornice('conto' + (conto.via && restaConto <= 3 ? ' is-ora' : ''), <>{cima}
        <div className="lv-mezzo" key="conto">
            <Clamp as="h2" lines={2} title="Esercizio" text={cur.name} className={nomeCls(cur.name)} />
            <div className="lv-giro"><Ghiera resta={conto.via ? restaConto : restaConto || 1} tot={conto.via ? conto.tot : 3} sopra={conto.via ? '' : 'Preparati'} sotto={conto.via ? 'di ' + durata(conto.tot) : ''} etichetta={conto.via ? `Restano ${restaConto} secondi` : 'Preparati'} /></div>
        </div>
        <div className="lv-basso"><div className="lv-spazio" />
            {conto.via ? <button key="tasto" type="button" className="ag-cta lv-tasto" onClick={() => { const n = conto.tot - restaConto; fatta(n >= conto.tot ? (rip === null ? null : rip) : Math.max(1, n)); }}>Fatta</button> : <p className="lv-pronti">Preparati</p>}
            <div className="lv-voci"><button type="button" onClick={() => cambiaConto(null)}>Ricomincia</button><button type="button" onClick={() => setPausa(true)}>Pausa</button></div>
        </div>
    </>);

    if (drop) {
        const x = drop.lista[drop.k], c = leggiCarico(x.carico);
        return cornice('drop', <>{cima}
            <div className="lv-mezzo" key={'drop' + drop.k}>
                <p className="lv-serie">{drop.lista.length > 1 ? `Drop set, ${drop.k + 1} di ${drop.lista.length}` : 'Drop set'}</p>
                <h2 className="lv-nome">{c.kg !== null ? `Scendi a ${fmtKg(c.kg)} kg` : x.carico ? `Scendi: ${x.carico}` : 'Togli un po’ di peso'}</h2>
                <p className="lv-sotto">Subito, senza riposare</p>
                <Numeri rip={laRip} peso={ilPeso} onRip={() => setPad({ che: 'rip' })} onPeso={() => setPad({ che: 'kg' })} />
            </div>
            <div className="lv-basso">
                <button key="tasto" type="button" className="ag-cta lv-tasto" onClick={() => fatta()}>Fatto</button>
                <div className="lv-voci"><button type="button" onClick={() => scendi(drop.k + 1)}>Salta il drop</button></div>
            </div>
        </>);
    }

    const [ga, gb] = gruppo(list, qui.ex), insieme = gb > ga, compagno = insieme ? list.slice(ga, gb + 1).map((_, k) => ga + ((qui.ex - ga + 1 + k) % (gb - ga + 1))).find((j) => j !== qui.ex && quante(j) < list[j].n) : undefined;
    const rpe = String(repsOfSet(cur.rpe, qui.set) || ''), riserva = /^([6-9]|10)$/.test(rpe) ? 10 - rpe : null;
    const ritmo = tempoOfSet(cur.tempo, qui.set), tempo = parseTempo(ritmo), primaVolta = arr(rt.log.get().hist[cur.name]).filter((h) => h.date !== ymd() && arr(h.sets).length).slice(-1)[0];
    const top = primaVolta ? Math.max(0, ...primaVolta.sets.map((x) => +x.kg || 0)) : 0;
    return cornice('serie', <>{cima}
        <div className="lv-mezzo" key={'serie' + qui.ex}>
            <div className="lv-testa"><p className="lv-serie">{insieme ? 'Superserie, serie ' : 'Serie '}{qui.set + 1} di {cur.n}</p>
            {pallini(qui.ex, qui.set)}
            <div className="lv-titolo"><Clamp as="h2" lines={3} title="Esercizio" text={cur.name} className={nomeCls(cur.name)} /></div></div>
            <Numeri rip={laRip} peso={senzaPeso ? null : ilPeso} onRip={() => setPad({ che: 'rip' })} onPeso={() => setPad({ che: 'kg' })} />
            {compagno !== undefined && <p className="lv-sotto">{qui.ex < compagno ? 'poi subito: ' : 'insieme a: '}{list[compagno].name}</p>}
            {tempo ? <div className="lv-ritmo"><TempoBar key={qui.ex + '-' + qui.set} tempo={tempo} run dark={!chiaro} paused={!!foglio} /><button type="button" aria-label="Cosa vogliono dire questi numeri" onClick={() => apri('ritmo')}><Icon name="info" size={22} /></button></div> : ritmo ? <p className="lv-sotto">Ritmo: {ritmo}</p> : null}
            {rpe ? <p className="lv-rpe">Fatica <b>{rpe}</b> su 10{!lette.tempo && riserva !== null ? <span>{riserva ? `fermati quando ne faresti ancora ${riserva}` : 'fino al limite'}</span> : null}</p> : null}
            {cur.risc && qui.set === 0 ? <p className="lv-sotto">Prima riscaldati: {cur.risc}</p> : null}
            {cur.defat && qui.set === cur.n - 1 ? <p className="lv-sotto">Dopo questa, defaticamento: {cur.defat}</p> : null}
        </div>
        <div className="lv-basso">
            <div className="lv-spazio">{primaVolta ? <button type="button" className="lv-riga" onClick={() => setFoglio('storia')}>L’ultima volta {fmtDay(primaVolta.date)}{top ? `, ${fmtKg(top)} kg` : ''}<Icon name="chev" size={16} /></button> : null}</div>
            {lette.tempo ? <button key="tasto" type="button" className="ag-cta lv-tasto" onClick={() => { if (!ac.current) beep(1, 1); T.sordo = performance.now() + SORDO; cambiaConto({ ex: qui.ex, via: false, fine: Date.now() + 3000, tot: rip ?? lette.n }); }}>Via</button>
                : <button key="tasto" type="button" className="ag-cta lv-tasto" onClick={() => fatta()}><Icon name="check" size={26} />Fatta</button>}
            {voci}
        </div>
    </>);
};
