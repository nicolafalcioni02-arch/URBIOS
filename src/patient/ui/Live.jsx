import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';
import { Icon, Sheet } from './bits.jsx';
import { TempoBar, parseTempo } from './Tempo.jsx';
import { Clamp } from './Clamp.jsx';
import { useFigure } from './Figura.jsx';
import { NotaPiano, noteSu } from './NotaPiano.jsx';
import { useMondo } from './mondo/Mondo.jsx';
import { parole, fuochi } from './mondo/figure/index.js';
import { arr, parseSets, parseRest, repsOfSet, leggiReps, leggiCarico, pesoDaCui, sessionKey, sessionDate, fmtDay, fmtKg, fmtTempo, ymd, workoutSummary, HYPE_END, parseDrop, testoExtra, gruppo, daFare, frontiera, avanti, mancanti, tempoOfSet, durataFatta, segnaSerie, cambiaSerie, togliSerie, togliSeduta } from './logic.js';
import './live.css';

// Allenamento guidato, un esercizio alla volta: la serie, il riposo, la fine. Ogni serie si salva SUBITO sul telefono, anche senza rete.
// Non c'è video né calorie consumate: non fanno parte di ciò che il professionista invia. Il diario parte solo con «Aggiorna».
const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch { /* non disponibile */ } };
const fermi = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FATICA = [6, 7, 8, 9, 10], SORDO = 700, RIPENSA = 5000;

// Lo schermo resta acceso per un'ora: durante serie e riposo niente 3D e niente sfondo che si muove (live.css), il fondo è nero
// perché sugli schermi OLED il nero è spento. URBIOS in 3D c'è solo nel saluto e alla fine.
const useSfera = (forma, viva) => {
    const mondo = useMondo(), grande = useRef(null), g = useRef({}).current; g.viva = viva; g.dentro = !!forma.dentro;
    useLayoutEffect(() => mondo.entra({ get isConnected() { return !!grande.current && g.viva; }, getBoundingClientRect: () => grande.current.getBoundingClientRect(), hasAttribute: () => g.dentro }), [mondo]); // eslint-disable-line react-hooks/exhaustive-deps
    useLayoutEffect(() => { if (viva) mondo.forma(forma.chiave, forma.crea, forma.vortice); }, [mondo, forma.chiave, viva]); // eslint-disable-line react-hooks/exhaustive-deps
    return { grande, tocca: (e) => mondo.schizzo(e.clientX, e.clientY), viva: mondo.viva() };
};
const SCHERMO = 'urbios_pt_schermo', leggiChiaro = () => { try { return localStorage.getItem(SCHERMO) === 'chiaro'; } catch { return false; } };

// Il tempo che resta: una tacca al secondo (o sessanta in tutto, se è lungo) che si spegne girando. Un passo al secondo, non un'animazione continua
const TACCHE = 60;
const Ghiera = ({ resta, tot, sopra, sotto, etichetta }) => {
    const n = Math.max(1, Math.min(TACCHE, tot)), accese = Math.ceil(n * Math.min(1, resta / (tot || 1))), v = resta >= 60 ? fmtTempo(resta) : resta;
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

// `saluto`: all'ingresso scrive «Si parte!». `rifai`: l'allenamento di oggi è già finito e lo si rifà; quello vecchio resta finché
// non si segna la prima serie nuova. `onExit(finito)`: finito = tutte le serie fatte.
export const Live = ({ rt, id, w, d, saluto = true, rifai = false, onExit }) => {
    const doc = rt.docs.get(id), wk = arr(doc && doc.body && doc.body.settimane)[w], day = arr(wk && wk.giorni)[d];
    const list = useMemo(() => arr(day && day.esercizi).map((e) => { const s = parseSets(e.serie); return { ...e, name: e.nome, n: s.n, reps: s.reps, drops: parseDrop(e.drop), risc: testoExtra(e.risc), defat: testoExtra(e.defat) }; }), [day]);
    const [data] = useState(() => sessionDate(rt.log.get(), id, w, d, day)), key = sessionKey(id, w, d, data);   // fissata all'apertura: non cambia a mezzanotte
    const vecchia = useRef(null), copia = useRef(null);
    const scritte = (i) => arr(((rt.log.get().sessions[key] || {}).sets || {})[i]);
    if (vecchia.current === null) vecchia.current = rifai && list.length > 0 && list.every((e, i) => scritte(i).length >= e.n);
    const fatteDi = (i) => (vecchia.current ? [] : scritte(i)), quante = (i) => fatteDi(i).length;
    const pesoDi = (i, serie) => pesoDaCui({ hist: rt.log.get().hist, nome: list[i].name, carico: list[i].carico, pct: list[i].pct, serie, fatte: fatteDi(i), scarico: !!wk.scarico });

    const [inizio] = useState(() => {   // si riprende da dove si era, anche a metà di un riposo
        const q = (!vecchia.current && rt.log.get().sessions[key]) || {}, f = list.length ? frontiera(list, quante) : null, adesso = Date.now();
        if (!f) return { ex: 0, set: 0, secs: q.secs || 0, tutte: list.length > 0 };
        const p = q.pos && list[q.pos.ex], t = !p ? null : p.ss ? daFare(list, quante, q.pos.ex) : quante(q.pos.ex) < p.n ? [q.pos.ex, quante(q.pos.ex)] : null, [ex, set] = t || [f.ex, f.set];
        const viva = (x) => (x && x.fine > adesso && x.fine < adesso + 6 * 3600000 ? x : null), c = viva(q.conto);
        return { ex, set, secs: q.secs || 0, fondo: arr(q.fondo).filter((i) => list[i]), gia: list.some((_, i) => quante(i)), riposo: q.riposo && list[(q.riposo.di || [])[0]] ? viva(q.riposo) : null, conto: c && c.ex === ex ? c : null };
    });
    const [fase, setFase] = useState(inizio.tutte ? 'fine' : 'serie');   // serie | manca | bene | fine (il riposo sta sopra la serie dopo)
    const [intro, setIntro] = useState(saluto && !inizio.tutte ? (inizio.gia ? 'Rieccoci!' : 'Si parte!') : '');
    const [qui, setQui] = useState({ ex: inizio.ex, set: inizio.set }), [peso, setPeso] = useState(() => (list.length ? pesoDi(inizio.ex, inizio.set) : { kg: null, testo: '' })), [rip, setRip] = useState(null);
    const [riposo, setRiposo] = useState(inizio.riposo || null);   // { fine, tot, di: [esercizio, serie appena fatta] }
    const [conto, setConto] = useState(inizio.conto || null);      // esercizio a tempo: { ex, via, fine, tot }
    const [drop, setDrop] = useState(null), [edit, setEdit] = useState(null), [pad, setPad] = useState(null), [foglio, setFoglio] = useState(null), [pausa, setPausa] = useState(false);
    const [ripensa, setRipensa] = useState(null), [ora, setOra] = useState(() => Date.now()), [festa, setFesta] = useState(false);
    const [tocca, setTocca] = useState(false), [chiaro, setChiaro] = useState(leggiChiaro);   // `tocca`: il riposo è finito adesso, si riparte
    const fondo = useRef(inizio.fondo || []), ultima = useRef(null), ac = useRef(null);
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
        annota((q) => { q.pos = { ex }; q.secs = secondi(); if (fondo.current.length) q.fondo = [...fondo.current]; else delete q.fondo; });
        setQui({ ex, set }); setPeso(pesoDi(ex, set)); setRip(null); setPad(null); setDrop(null); setEdit(null); setFase('serie');
    };
    const chiudi = (come) => { cambiaRiposo(null); setPad(null); setDrop(null); setFase(come); if (come === 'fine') buzz([80, 50, 80, 50, 200]); };
    // dopo una serie: nelle superserie si cambia esercizio e si riposa solo a fine giro; poi quello rimandato; poi si guarda se manca qualcosa
    const prosegui = (ex, set) => {
        let poi = avanti(list, quante, ex, set, fondo.current);
        if (!poi) { const a = fondo.current.find((i) => daFare(list, quante, i)); if (a !== undefined) { fondo.current = fondo.current.filter((i) => i !== a); const t = daFare(list, quante, a); poi = { ex: t[0], set: t[1], riposo: true }; } }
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
            setRipensa(null); scendi(drop.k + 1); return;
        }
        const tempo = secondi(); let prima = null;
        rt.log.update((l) => {
            if (vecchia.current) {
                const nomi = list.map((e) => e.name);
                prima = JSON.parse(JSON.stringify({ sess: l.sessions[key], hist: Object.fromEntries(nomi.map((x) => [x, l.hist[x]])) }));
                togliSeduta(l, key, nomi);
            }
            segnaSerie(l, { key, ex, nome }, rec, tempo);
        });
        vecchia.current = false; ultima.current = [ex, set];
        if (conto) cambiaConto(null);
        setRipensa({ ex, set, peso, rip, prima });
        const giu = list[ex].drops.filter((x) => Math.min(x.dopo, list[ex].n - 1) === set);
        if (giu.length) { setPad(null); setRip(null); setPeso(kgDrop(giu[0], peso)); setDrop({ lista: giu, k: 0 }); return; }
        prosegui(ex, set);
    };
    const scendi = (k) => {
        setPad(null); setRip(null);
        if (drop.lista[k]) { setPeso(kgDrop(drop.lista[k], peso)); setDrop({ ...drop, k }); return; }
        setDrop(null); prosegui(qui.ex, qui.set);
    };
    // per 5 secondi l'ultima «Fatta» si può riprendere: la serie sparisce e si torna lì, com'era
    const annulla = () => {
        const { ex, set, prima } = ripensa;
        rt.log.update((l) => {
            togliSerie(l, { key, ex, nome: list[ex].name }, set);
            if (prima && !l.sessions[key]) { l.sessions[key] = prima.sess; Object.entries(prima.hist).forEach(([n, h]) => { if (h) l.hist[n] = h; else delete l.hist[n]; }); vecchia.current = true; }
        });
        ultima.current = null; setRipensa(null); cambiaRiposo(null); vai(ex, set); setPeso(ripensa.peso); setRip(ripensa.rip);
    };
    useEffect(() => { if (!ripensa) return undefined; const t = setTimeout(() => setRipensa(null), RIPENSA); return () => clearTimeout(t); }, [ripensa]);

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
        buzz(30); setEdit(null); setRipensa(null); setDrop(null); ultima.current = null;
        if (riposo && riposo.di[0] === ex) cambiaRiposo(null);
        if (ex === qui.ex) vai(ex, quante(ex)); else if (fase !== 'serie') vai(ex, quante(ex));
    };
    const scegliFatica = (ex, set, r) => {
        const via = (fatteDi(ex)[set] || {}).rpe === r;
        rt.log.update((l) => cambiaSerie(l, { key, ex, nome: list[ex].name }, set, (x) => { if (via) delete x.rpe; else x.rpe = r; }));
    };
    // attrezzo occupato: l'esercizio (o tutta la superserie) va in fondo, e si passa a quello dopo
    const dopoDi = () => {
        const a = gruppo(list, qui.ex)[0], blocchi = list.map((_, i) => i).filter((i) => gruppo(list, i)[0] === i && i !== a && daFare(list, quante, i)), liberi = blocchi.filter((i) => !fondo.current.includes(i));
        const i = liberi.find((x) => x > a) ?? liberi[0] ?? fondo.current.find((x) => blocchi.includes(x));
        return i === undefined ? null : daFare(list, quante, i);
    };
    const rimanda = () => { const t = dopoDi(), a = gruppo(list, qui.ex)[0]; if (!t) return; fondo.current = [...fondo.current.filter((i) => i !== a && i !== gruppo(list, t[0])[0]), a]; setFoglio(null); vai(t[0], t[1]); };
    const scegli = (i) => {
        setFoglio(null); fondo.current = fondo.current.filter((x) => x !== gruppo(list, i)[0]);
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
    const [volo, setVolo] = useState(false), eraIntro = useRef(!!intro);   // finito il saluto il logo grande vola al suo posto in alto
    useLayoutEffect(() => {
        if (intro) { const t = setTimeout(() => setIntro(''), 1600); return () => clearTimeout(t); }
        if (!eraIntro.current) return undefined;
        eraIntro.current = false; setVolo(true); const t = setTimeout(() => setVolo(false), 1500); return () => clearTimeout(t);
    }, [intro]);

    useEffect(() => { if (!tocca) return undefined; const t = setTimeout(() => setTocca(false), 3000); return () => clearTimeout(t); }, [tocca]);
    const cambiaSchermo = () => { setChiaro(!chiaro); try { localStorage.setItem(SCHERMO, chiaro ? 'scuro' : 'chiaro'); } catch { /* vale per questa volta */ } };

    // --- URBIOS
    const resta = riposo ? Math.max(0, Math.min(riposo.tot, Math.ceil((riposo.fine - ora) / 1000))) : 0, restaConto = conto ? Math.max(0, Math.min(conto.via ? conto.tot : 3, Math.ceil((conto.fine - ora) / 1000))) : 0;
    const sommario = fase === 'fine' ? workoutSummary(rt.log.get(), id, w, d, list, data) : null, serie = sommario ? sommario.sets + ' serie' : '';
    const riposando = !!riposo && !edit && !pad && !pausa && fase === 'serie';
    const forma = intro ? parole(intro) : fase === 'fine' ? (festa ? parole(serie) : { ...fuochi, dentro: true }) : fuochi;
    const S = useSfera(forma, !!intro || fase === 'fine');
    useEffect(() => { if (fase !== 'fine') { setFesta(false); return undefined; } if (fermi() || !S.viva) { setFesta(true); return undefined; } const t = setTimeout(() => setFesta(true), fuochi.dura * 1000); return () => clearTimeout(t); }, [fase]); // eslint-disable-line react-hooks/exhaustive-deps
    const totali = list.reduce((t, e) => t + e.n, 0), svolte = list.reduce((t, e, i) => t + Math.min(e.n, quante(i)), 0);

    const cur = list[Math.min(qui.ex, list.length - 1)], figure = useFigure(cur && cur.name) || [];
    if (!list.length) return null;

    // --- pezzi comuni
    const posto = <div className="lv-posto" ref={S.grande} onPointerDown={S.tocca} aria-hidden="true" />;
    const cima = (
        <header className="lv-su">
            <UrbiosLogo size={28} className="lv-logo" />
            <div className="lv-passi" role="img" aria-label={`Esercizio ${qui.ex + 1} di ${list.length}, ${svolte} serie fatte su ${totali}`}>{list.map((e, i) => <i key={i} className={i === (edit || qui).ex ? 'is-qui' : ''}><u style={{ width: Math.min(1, quante(i) / e.n) * 100 + '%' }} /></i>)}</div>
            <time>{fmtTempo(secondi(ora))}</time>
        </header>
    );
    const pallini = (ex, set) => list[ex].n > 1 && (
        <div className="lv-pallini">{Array.from({ length: list[ex].n }, (_, i) => { const f = i < quante(ex); return (
            <button key={i} type="button" disabled={!f || !!conto || !!drop} aria-label={`Serie ${i + 1}${f ? ', fatta: riaprila' : ''}`} onClick={() => (edit && edit.set === i && edit.ex === ex ? null : riapri(ex, i))}><i className={(f ? 'is-fatta' : '') + (i === set ? ' is-qui' : '')} /></button>
        ); })}</div>
    );
    const rigaAnnulla = ripensa && !conto && !edit ? <button type="button" className="lv-riga is-annulla" onClick={annulla}>Serie segnata. <u>Annulla</u></button> : null;
    const extraFatica = (ex, set) => { const p = String(repsOfSet(list[ex].rpe, set) || ''); return { prevista: p, valore: (fatteDi(ex)[set] || {}).rpe || null, onScegli: (r) => scegliFatica(ex, set, r) }; };
    const cornice = (cls, dentro) => (
        <div className="pt-main is-pa">
            <div className={'mo lv is-' + cls + (chiaro ? ' is-chiaro' : '') + (volo ? ' is-volo' : '')} onClickCapture={(e) => { if (performance.now() < T.sordo) { e.stopPropagation(); e.preventDefault(); } }}>{dentro}{fogli}</div>
        </div>
    );

    // --- fogli
    const suNota = list[riposo ? riposo.di[0] : qui.ex], dalPro = [['Per questo esercizio', suNota.note], ['Per oggi', day.nota], ['Per questa settimana', wk.nota]].filter(([, x], i, l) => x && l.findIndex((y) => y[1] === x) === i);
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
    const chiudiFoglio = () => setFoglio(null), nota = suNota.note || noteSu(rt.log.get(), 'esercizio', suNota.name).length;
    const voci = <div className="lv-voci"><button type="button" onClick={() => setFoglio('note')}><Icon name="note" size={20} />Note{nota ? <i aria-label="ce ne sono" /> : null}</button><button type="button" onClick={() => setFoglio('altro')}><Icon name="gear" size={20} />Altro</button></div>;
    const azione = (icona, nome, fai) => <button type="button" onClick={fai}><i><Icon name={icona} size={24} /></i>{nome}</button>;
    const fogli = foglio && createPortal(
        <Sheet cls={'lv-f' + (chiaro ? '' : ' is-scuro')} title={{ altro: 'Altro', storia: 'Le ultime volte', note: 'Note' }[foglio] || cur.name} onClose={chiudiFoglio}>
            <div className="lv-foglio">
                {foglio === 'altro' && <>
                    <div className="lv-azioni">
                        {azione('pause', 'Pausa', () => { chiudiFoglio(); setPausa(true); })}
                        {figure.length > 0 && azione('image', 'Guarda', () => setFoglio('foto'))}
                        {azione('clock', 'Storico', () => setFoglio('storia'))}
                        {azione(chiaro ? 'eyeoff' : 'eye', chiaro ? 'Scuro' : 'Chiaro', () => { cambiaSchermo(); chiudiFoglio(); })}
                        {azione('close', 'Esci', () => onExit(false))}
                    </div>
                    <h3>Tocca un esercizio per passare a quello</h3>
                    <ol className="lv-elenco">{list.map((e, i) => { const f = quante(i), ok = f >= e.n, qua = i === qui.ex; return (
                        <li key={i} className={qua ? 'is-qui' : ''}><button type="button" aria-current={qua || undefined} onClick={() => scegli(i)}><b>{e.name}</b>{ok ? <Icon name="check" size={22} /> : <span>{f} di {e.n}</span>}</button>
                            {qua && !drop && dopoDi() && <button type="button" className="lv-dopoqui" onClick={rimanda}><Icon name="swap" size={18} />Fallo più tardi</button>}</li>
                    ); })}</ol>
                </>}
                {foglio === 'foto' && <><div className={'lv-foto' + (figure[1] ? ' is-mossa' : '')}>{figure.map((src, i) => <img key={src} src={src} alt={(i ? 'Posizione finale: ' : 'Posizione iniziale: ') + cur.name} />)}</div>
                    {cur.note && <p className="lv-come">{cur.note}</p>}</>}
                {foglio === 'note' && <>
                    <p className="lv-di">{suNota.name}</p>
                    {dalPro.map(([di, x]) => <div key={di} className="lv-detto"><h3>{di}</h3><p>{x}</p></div>)}
                    {!dalPro.length && !nota && !vecchie.length && <p className="lv-vecchia">Ancora nessuna nota</p>}
                    <NotaPiano rt={rt} tipo="esercizio" su={suNota.name} />
                    {vecchie.map((n, i) => <p key={'v' + i} className="lv-vecchia">{fmtDay(n.date)}: {n.t}</p>)}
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
    if (intro) return cornice('saluto', <button type="button" className="lv-saluto" aria-label={intro + ' Tocca per iniziare'} onClick={() => setIntro('')}>{posto}{!S.viva && <h1>{intro}</h1>}</button>);

    if (pausa) return cornice('pausa', <>
        <div className="lv-mezzo"><UrbiosLogo size={112} className="lv-fermo" /><h1 className="lv-t">In pausa</h1><p className="lv-frase">Il tempo è fermo a {fmtTempo(secondi(ora))}</p></div>
        <div className="lv-basso"><button key="tasto" type="button" className="ag-cta lv-tasto" onClick={() => setPausa(false)}>Riprendi</button><div className="lv-voci"><button type="button" onClick={() => onExit(false)}>Esci</button></div></div>
    </>);

    if (edit) {
        const scr = repsOfSet(list[edit.ex].reps, edit.set), p = leggiReps(scr), vista = p.chiedi && !edit.reps ? ['–', 'ripetizioni'] : scriviRip(scr, edit.reps);
        const minuti = p.tempo && p.n >= 60 && p.n % 60 === 0, ora0 = edit.reps ?? p.n;
        if (pad) return cornice('pad', <>{cima}<Tastierino key={pad.che} titolo={pad.che === 'kg' ? 'Quanti chili?' : p.tempo ? (minuti ? 'Quanti minuti?' : 'Quanti secondi?') : 'Quante ripetizioni?'} kg={pad.che === 'kg'} prima={pad.che === 'kg' ? edit.kg : minuti && ora0 % 60 === 0 ? ora0 / 60 : p.chiedi ? edit.reps : ora0}
            onIndietro={() => setPad(null)} onVa={(v) => { setPad(null); if (v === null) return; setEdit(pad.che === 'kg' ? { ...edit, kg: v } : { ...edit, reps: Math.round(v * (minuti ? 60 : 1)) || null }); }} /></>);
        return cornice('edit', <>{cima}
            <div className="lv-mezzo" key="edit">
                <p className="lv-serie"><mark>già fatta</mark> Serie {edit.set + 1} di {list[edit.ex].n}</p>
                {pallini(edit.ex, edit.set)}
                <Clamp as="h2" lines={2} title="Esercizio" text={list[edit.ex].name} className={nomeCls(list[edit.ex].name)} />
                <Numeri rip={vista} peso={p.tempo && p.n >= 300 && !edit.kg ? null : scriviPeso({ kg: edit.kg, testo: '' })} onRip={() => setPad({ che: 'rip' })} onPeso={() => setPad({ che: 'kg' })} />
                <Fatica titolo="La fatica" {...extraFatica(edit.ex, edit.set)} />
            </div>
            <div className="lv-basso">
                <button key="tasto" type="button" className="ag-cta lv-tasto" onClick={salva}>Salva</button>
                <div className="lv-voci"><button type="button" onClick={() => setEdit(null)}>Indietro</button><button type="button" onClick={togli}>Togli questa serie</button></div>
            </div>
        </>);
    }

    if (fase === 'fine') {
        const u = ultima.current, rec = sommario.records.slice().sort((a, b) => b.kg - a.kg)[0], chiedi = u && list[u[0]].rpe && fatteDi(u[0])[u[1]];
        return cornice('fine', <>{posto}{!S.viva && <h1 className="lv-t">{serie}</h1>}<span className="lv-letta" role="status">Allenamento finito: {serie}</span>
            <p className={'lv-frase' + (festa ? '' : ' is-dopo')}>{rec ? `${rec.name}: ${fmtKg(rec.kg)}\u00a0kg, mai così tanto` : HYPE_END[sommario.sets % HYPE_END.length]}</p>
            {chiedi && <Fatica titolo="L’ultima serie, com’era la fatica?" {...extraFatica(u[0], u[1])} />}
            <div className="lv-basso"><div className="lv-spazio">{rigaAnnulla}</div><button key="tasto" type="button" className="ag-cta lv-tasto" onClick={() => onExit(true)}>Avanti</button></div>
        </>);
    }
    if (fase === 'manca') {
        const m = mancanti(list, quante);
        return cornice('manca', <>
            <h1 className="lv-t">Manca ancora</h1>
            <ul className="lv-manca">{m.slice(0, 3).map((x) => <li key={x.ex}><b>{list[x.ex].name}</b><span>{x.serie} serie</span></li>)}{m.length > 3 && <li><span>e altri {m.length - 3}</span></li>}</ul>
            <div className="lv-posto" />
            <div className="lv-basso"><div className="lv-spazio">{rigaAnnulla}</div>
                <button key="tasto" type="button" className="ag-cta lv-tasto" onClick={() => { fondo.current = []; const f = frontiera(list, quante); vai(f.ex, f.set); }}>Facciamolo</button>
                <div className="lv-voci"><button type="button" onClick={() => { setRipensa(null); setFase('bene'); }}>Basta così per oggi</button></div>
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
        // più e meno 15 allungano o accorciano la pausa intera: la ghiera si ridivide, e si legge quanto ci si scosta dalla scheda
        const sposta = (s) => cambiaRiposo(riposo.fine + s * 1000 <= Date.now() ? null : { ...riposo, fine: riposo.fine + s * 1000, tot: riposo.tot + s });
        const diff = riposo.tot - parseRest(list[ex].rec, set, list[ex].n);
        return cornice('riposo' + (sec <= 5 ? ' is-ora' : ''), <>{cima}
            <div className="lv-mezzo" key="riposo">
                <div className="lv-giro">
                    <Ghiera resta={sec} tot={riposo.tot} etichetta={`Riposo, restano ${sec} secondi`} sopra={sec <= 5 ? 'Preparati' : 'Riposo'} sotto={diff ? `${durata(Math.abs(diff))} ${diff > 0 ? 'in più' : 'in meno'}` : 'di ' + durata(riposo.tot)} />
                    <button type="button" aria-label="Quindici secondi in meno" onClick={() => sposta(-15)}>−15</button>
                    <button type="button" aria-label="Quindici secondi in più" onClick={() => sposta(15)}>+15</button>
                </div>
                <p className="lv-poi"><span>Poi</span><b>{cur.name}</b><span>Serie {qui.set + 1} di {cur.n}, {laRip.join(' ')}{ilPeso[0] === '?' ? '' : ', ' + ilPeso.slice(0, 2).join(' ').trim()}</span></p>
                <Fatica titolo="Com’era la fatica?" {...extraFatica(ex, set)} />
            </div>
            <div className="lv-basso">
                <div className="lv-spazio">{rigaAnnulla}</div>
                <button key="salta" type="button" className="ag-cta lv-tasto" onClick={() => cambiaRiposo(null)}>Salta il riposo</button>
                {voci}
            </div>
        </>);
    }
    if (tocca) return cornice('tocca', <button type="button" className="lv-via" onClick={() => { T.sordo = performance.now() + 400; setTocca(false); }}>
        <strong>Tocca a te!</strong><b>{cur.name}</b><span>Serie {qui.set + 1} di {cur.n}, {laRip.join(' ')}{ilPeso[0] === '?' ? '' : ', ' + ilPeso.slice(0, 2).join(' ').trim()}</span>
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
            <div className="lv-basso"><div className="lv-spazio">{rigaAnnulla}</div>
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
            <p className="lv-serie">{insieme ? 'Superserie, serie ' : 'Serie '}{qui.set + 1} di {cur.n}</p>
            {pallini(qui.ex, qui.set)}
            <Clamp as="h2" lines={3} title="Esercizio" text={cur.name} className={nomeCls(cur.name)} />
            {compagno !== undefined && <p className="lv-sotto">{qui.ex < compagno ? 'poi subito: ' : 'insieme a: '}{list[compagno].name}</p>}
            <Numeri rip={laRip} peso={senzaPeso ? null : ilPeso} onRip={() => setPad({ che: 'rip' })} onPeso={() => setPad({ che: 'kg' })} />
            {tempo ? <TempoBar key={qui.ex + '-' + qui.set} tempo={tempo} run dark={!chiaro} paused={!!foglio} /> : ritmo ? <p className="lv-sotto">Ritmo: {ritmo}</p> : null}
            {rpe ? <p className="lv-rpe">Fatica <b>{rpe}</b> su 10{!lette.tempo && riserva !== null ? <span>{riserva ? `fermati quando ne faresti ancora ${riserva}` : 'fino al limite'}</span> : null}</p> : null}
            {cur.risc && qui.set === 0 ? <p className="lv-sotto">Prima riscaldati: {cur.risc}</p> : null}
            {cur.defat && qui.set === cur.n - 1 ? <p className="lv-sotto">Dopo questa, defaticamento: {cur.defat}</p> : null}
        </div>
        <div className="lv-basso">
            <div className="lv-spazio">{rigaAnnulla || (primaVolta ? <button type="button" className="lv-riga" onClick={() => setFoglio('storia')}>L’ultima volta {fmtDay(primaVolta.date)}{top ? `, ${fmtKg(top)} kg` : ''}<Icon name="chev" size={16} /></button> : null)}</div>
            {lette.tempo ? <button key="tasto" type="button" className="ag-cta lv-tasto" onClick={() => { if (!ac.current) beep(1, 1); T.sordo = performance.now() + SORDO; setRipensa(null); cambiaConto({ ex: qui.ex, via: false, fine: Date.now() + 3000, tot: rip ?? lette.n }); }}>Via</button>
                : <button key="tasto" type="button" className="ag-cta lv-tasto" onClick={() => fatta()}><Icon name="check" size={26} />Fatta</button>}
            {voci}
        </div>
    </>);
};
