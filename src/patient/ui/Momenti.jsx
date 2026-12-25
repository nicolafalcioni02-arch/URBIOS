import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useMondo } from './mondo/Mondo.jsx';
import { giornoDi, leggi, passa, riparte, scrivi } from './momenti.js';
import { ascolta, zitti } from './sensi.js';
import './momenti.css';

// I momenti: tirando su la sfera URBIOS diventa una cosa con cui giocare. Qui c'è la regia (gesti, giro, uscita) e la goccia;
// cosa esce e quando lo dice `momenti.js`, come sono fatti sta in `mondo/momenti/`.
const FERMI = 20000, PAUSA = 450;   // dopo quanto senza tocchi torna lei; il tempo minimo tra un cambio e l'altro (un doppio tocco vale uno)
const CHIAVE = 'urbios_pt_momento';
const riga = () => { try { return localStorage.getItem(CHIAVE); } catch { return null; } };
const segna = (g, n) => { try { localStorage.setItem(CHIAVE, scrivi(g, n)); } catch { /* si ricomincia dal primo */ } };
export const scorda = () => { try { localStorage.removeItem(CHIAVE); } catch { /* non c'era */ } };

// le figure si scaricano una volta sola, poco dopo l'apertura
let tutte = null;
const scarica = () => Promise.all([import('./mondo/momenti/index.js'), import('./mondo/momenti/ospiti.js')]).then(([m, o]) => { tutte = { fatti: m.TUTTI, ospiti: o.OSPITI }; });
const ha = (nome) => !!tutte?.fatti[nome];

// `puo`: adesso si può giocare (da falso a vero e viceversa: se smette durante un momento, torna lei) · `onEntra`: si comincia · `onEsce`: è tornata lei
// `giorno` e `cambia(carta)` servono solo alla galleria di prova.
// Dà: carta (null = c'è lei), palco (per <Palco>), gesti (da mettere su `.ch-scena`, valgono anche con lei in scena), avanti, indietro, esci, pronta
export const useMomenti = ({ puo, onEntra, onEsce, giorno = giornoDi, cambia = (c) => c }) => {
    const mondo = useMondo(), [carta, setCarta] = useState(null), [scaricate, setPronta] = useState(false), [nuova, setNuova] = useState(() => riga() === null), [voce, setVoce] = useState('');
    const calmo = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
    const pronta = scaricate && !!tutte;
    const opz = () => ({ calmo, ospiti: tutte.ospiti.length });
    const s = useRef({ g: 0, n: -1, da: 0, cambio: -1e9, carta: null }).current;   // giorno e punto del giro, da dove si è entrati, quando si è cambiato
    const adesso = useRef(null);
    adesso.current = { puo: puo && pronta, onEntra, onEsce };

    useEffect(() => {
        let via = false, t;
        const ok = () => { if (via || !mondo.viva()) return; const g = giorno(); s.g = g; s.n = leggi(riga(), g); if (riparte(g, -1, ha, opz())[1]) setPronta(true); };
        // senza rete o senza 3D: niente goccia, la Home resta com'è; se il pezzo non si è scaricato si riprova
        const prova = () => { if (tutte) ok(); else scarica().then(ok).catch(() => { if (!via) t = setTimeout(prova, 8000); }); };
        t = setTimeout(prova, tutte ? 0 : 4000);
        return () => { via = true; clearTimeout(t); zitti(); };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const vista = (c) => { const x = cambia(c); return { ...tutte.fatti[x.nome].figura({ ...x, ospite: tutte.ospiti[x.ospite] }), chiave: x.chiave }; };
    const mostra = (n, c) => {
        const era = s.carta;
        s.n = n; s.carta = c; s.cambio = performance.now(); segna(s.g, n); setNuova(false);
        mondo.molla();
        if (c && !era) adesso.current.onEntra?.();
        setCarta(c); setVoce('');
        if (!c) { zitti(); adesso.current.onEsce?.(); }
    };
    const troppoPresto = () => performance.now() - s.cambio < PAUSA;
    const avanti = () => {
        if (troppoPresto() || (!s.carta && !adesso.current.puo)) return;
        const g = giorno(); if (g !== s.g) { s.g = g; s.n = -1; s.da = -1; }   // passata la mezzanotte: il giro di oggi
        const [n, c] = s.carta ? passa(g, s.n, 1, ha, opz()) : riparte(g, s.n, ha, opz());
        if (!s.carta && !c) return;
        if (!s.carta || s.da < 0) s.da = n;
        mostra(n, c);
    };
    // indietro dal primo di questa volta c'è lei; ritirandola su si ritrova quello
    const indietro = () => {
        if (troppoPresto() || !s.carta) return;
        const [n, c] = s.n > s.da ? passa(s.g, s.n, -1, ha, opz()) : [s.n - 1, null];
        mostra(n, c);
    };
    const esci = () => { if (s.carta) mostra(s.n, null); };

    // calcolati prima: il cambio non fa scattare niente
    const palco = useMemo(() => carta && tutte && { ...vista(carta), dentro: true }, [carta]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
        if (!pronta || !(carta || puo)) return undefined;
        const [, c] = (carta ? passa : (g, n, _, h, o) => riparte(g, n, h, o))(s.g, s.n, 1, ha, opz());
        return c ? mondo.prepara([vista(c)]) : undefined;
    }, [pronta, carta, puo]); // eslint-disable-line react-hooks/exhaustive-deps

    // come si esce: il gioco è finito ed è esploso (`fine`, qui sotto), «Oggi» nella barra, Esc, 20 s senza tocchi, l'app in secondo piano, o qualcosa di più importante
    useEffect(() => { if (carta && !puo) esci(); }, [puo]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
        if (!carta) return undefined;
        let ultimo = Date.now(), giu = 0;
        const dito = (e) => { ultimo = Date.now(); if (e.type === 'pointerdown') giu += 1; else if (e.type !== 'pointermove') giu = Math.max(0, giu - 1); };
        const tasto = (e) => { ultimo = Date.now(); if (e.key === 'Escape') esci(); }, nascosta = () => { if (document.hidden) esci(); };
        const t = setInterval(() => { if (!giu && Date.now() - ultimo > FERMI) esci(); }, 500);
        const EV = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'];
        EV.forEach((x) => window.addEventListener(x, dito, { passive: true, capture: true }));
        window.addEventListener('keydown', tasto); window.addEventListener('urbios:casa', esci); document.addEventListener('visibilitychange', nascosta);
        return () => {
            clearInterval(t); EV.forEach((x) => window.removeEventListener(x, dito, { capture: true }));
            window.removeEventListener('keydown', tasto); window.removeEventListener('urbios:casa', esci); document.removeEventListener('visibilitychange', nascosta);
        };
    }, [!!carta]); // eslint-disable-line react-hooks/exhaustive-deps
    // chi usa il lettore di schermo sente cos'è, e chi è saltato fuori
    useEffect(() => {
        if (!palco) return undefined;
        const t = setTimeout(() => setVoce(palco.etichetta), 300), smetti = ascolta((nome) => { if (nome === 'fine') { esci(); return; } const o = nome === 'ospite' && tutte.ospiti[cambia(carta).ospite]; if (o) setVoce(o.voce); });
        return () => { clearTimeout(t); smetti(); };
    }, [carta]); // eslint-disable-line react-hooks/exhaustive-deps

    // Il dito. Con lei in scena: su di 60 px entro 700 ms, e intanto lei lo segue. In un momento: uno scatto (96 px in 320 ms), deciso quando
    // il dito si alza, mai se si tiene qualcosa in mano.
    const d = useRef(null), scorso = useRef(false);
    const lascia = (e) => { const lui = d.current?.lui; if (lui) { lui.style.transition = ''; lui.style.transform = ''; } if (e.isPrimary) d.current = null; };
    const gesti = {
        onPointerDown: (e) => {
            if (!e.isPrimary) { if (d.current) { d.current.due = true; if (d.current.lui) lascia({}); } return; }
            scorso.current = false;
            d.current = !(s.carta || adesso.current.puo) ? null : { x: e.clientX, y: e.clientY, t: e.timeStamp, gioco: !!s.carta, due: false, presa: false, lui: s.carta ? null : e.currentTarget.querySelector('.ch-lui') };
        },
        onPointerMove: (e) => {
            const p = d.current; if (!p || !e.isPrimary || p.due) return;
            if (p.gioco) { p.presa ||= mondo.presa(); return; }
            const su = p.y - e.clientY, lato = Math.abs(e.clientX - p.x);
            if (su > 60 && su > lato * 1.5 && e.timeStamp - p.t <= 700) { scorso.current = true; lascia(e); avanti(); return; }
            if (p.lui && (su > 0 || p.lui.style.transform)) { p.lui.style.transition = 'none'; p.lui.style.transform = `translateY(${-Math.max(0, Math.min(130, su)) * .35}px)`; }
        },
        onPointerUp: (e) => {
            const p = d.current; if (!e.isPrimary) return;
            lascia(e);
            if (!p?.gioco || p.due || p.presa || mondo.presa() || e.timeStamp - p.t >= 320) return;
            const su = p.y - e.clientY; if (Math.abs(su) < 96 || Math.abs(e.clientX - p.x) >= Math.abs(su) / 2) return;
            scorso.current = true;
            if (su > 0) avanti(); else indietro();
        },
        onPointerCancel: lascia,
        // chi ha scorso non ha «toccato»
        onClickCapture: (e) => { if (scorso.current) { scorso.current = false; e.stopPropagation(); e.preventDefault(); } },
        onKeyDown: (e) => {
            if (e.key === 'ArrowUp' && (s.carta || adesso.current.puo)) { e.preventDefault(); avanti(); }
            else if (e.key === 'ArrowDown' && s.carta) { e.preventDefault(); indietro(); }
            else if (s.carta && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(), a = () => .22 + Math.random() * .56; mondo.schizzo(r.left + r.width * a(), r.top + r.height * a()); }   // senza dito: un tocco qua e là
        },
    };
    // l'unico momento con due parole (`mare-monte`): la scelta la sa solo la figura, e finisce con lei
    const fatto = carta && tutte?.fatti[cambia(carta).nome], voci = fatto?.voci, [scelta, setScelta] = useState(null);
    useEffect(() => setScelta(null), [carta]);
    const scegli = ([t, quale]) => { fatto.scegli(quale); setScelta(quale); setVoce(t); };
    return { voci, scelta, scegli, carta: palco && carta, palco, gesti, avanti, indietro, esci, pronta, puo: puo && pronta, nuova, voce };
};

// La goccia: cade dalla pancia di URBIOS e resta sospesa sotto di lei. Toccarla o tirarla su fa la stessa cosa: si comincia, o si cambia gioco.
// Sta nel `.ch-piede`. `zitta`: URBIOS non sta dicendo né mostrando niente · `libero`: lì sotto non c'è già una frase.
export const Goccia = ({ giochi, zitta, libero }) => {
    const { carta, puo, nuova, voce, avanti } = giochi, gioca = !!carta, pace = puo && zitta && !gioca;
    const [calma, setCalma] = useState(false), [giro, setGiro] = useState(0), [sale, setSale] = useState(false);
    const b = useRef(null), pallina = useRef(null), p = useRef(null), fuori = gioca || (pace && calma);
    // finito di giocare URBIOS dice subito una cosa da fare: la goccia la lascia parlare, e cade dopo
    const giocava = useRef(false);
    useEffect(() => { if (gioca) giocava.current = true; if (!pace) { setCalma(false); return undefined; } const t = setTimeout(() => setCalma(true), giocava.current ? 3500 : 2000); giocava.current = false; return () => clearTimeout(t); }, [pace]);
    // da dove cade: dal fondo della sfera (in un momento, da poco più su)
    useLayoutEffect(() => {
        if (sale) return;   // sta rientrando: torna da dove era caduta
        const r = !gioca && document.querySelector('.ch-scena .mo-palco')?.getBoundingClientRect(), y = b.current.getBoundingClientRect().top + 44;
        b.current.style.setProperty('--gc-da', (r ? Math.min(-40, r.top + r.height / 2 + Math.min(r.width, r.height) * .34 - y) : -46) + 'px');
    }, [fuori, gioca, giro, sale]);
    useEffect(() => { if (!sale) return undefined; const t = setTimeout(() => { setSale(false); setGiro((k) => k + 1); }, 420); return () => clearTimeout(t); }, [sale]);
    const vai = () => { if (!fuori) return; setSale(true); avanti(); };
    const porta = (su) => { const x = pallina.current; x.style.transition = su === null ? '' : 'none'; x.style.transform = su ? `translateY(${-Math.min(60, su) * .7}px)` : ''; };
    return (
        <>
            {gioca && giochi.voci && <div className="gc-voci" key={carta.chiave}>{giochi.voci.map((v) => <button key={v[0]} type="button" aria-pressed={giochi.scelta === v[1]} onClick={() => giochi.scegli(v)}>{v[0]}</button>)}</div>}
            {gioca && libero && carta.nome === 'germoglio' && carta.germoglio.eta === 5 && <p className="ch-scrivi">Domani sboccia</p>}
            <button ref={b} type="button" className={'gc' + (fuori ? ' is-fuori' : '') + (nuova ? ' is-nuova' : '') + (sale ? ' is-su' : '')} aria-label={gioca ? 'Cambia gioco' : 'Gioca con URBIOS'}
                onPointerDown={(e) => { p.current = e.isPrimary ? { y: e.clientY, x: e.clientX, fatto: false } : null; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* non serve */ } }}
                onPointerMove={(e) => { const o = p.current; if (!o || o.fatto) return; const su = o.y - e.clientY; if (su >= 24 && su > Math.abs(e.clientX - o.x)) { o.fatto = true; porta(null); vai(); } else porta(Math.max(0, su)); }}
                onPointerUp={() => porta(null)} onPointerCancel={() => { p.current = null; porta(null); }}
                onClick={() => { const fatto = p.current?.fatto; p.current = null; if (!fatto) vai(); }}>
                <span ref={pallina}><i key={giro} /></span>
            </button>
            <span className="ch-letta" role="status" aria-live="polite">{voce}</span>
        </>
    );
};
