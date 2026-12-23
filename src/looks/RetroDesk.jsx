// La "scrivania" di Retrò: sticker e post-it da attaccare sullo schermo, sfondo, colore delle barre, effetti.
// Tutto vive in db.retro (viaggia con il file archivio). Fuori dalla modalità gioco gli sticker non
// intercettano i tocchi: si clicca attraverso, quindi non coprono mai un pulsante.
import React, { useEffect, useRef, useState } from 'react';
import { STICKERS, StickerArt } from './retroStickers';
import { blip, sparkle } from './retroFx';
import { anchorAt, coveredAt, findAnchor, pointOn } from './retroAnchor';
import './retro-desk.css';

export const SFONDI = [
    { id: 'feste', name: 'Festa' },
    { id: 'cielo', name: 'Cielo' },
    { id: 'cuori', name: 'Cuori' },
    { id: 'cassette', name: 'Cassette' },
    { id: 'onde', name: 'Tramonto' },
];

const BARRE = [
    ['#FF77D4', 'Rosa'],
    ['#45E6EC', 'Azzurro'],
    ['#E2F83C', 'Lime'],
    ['#FFE81F', 'Giallo'],
    ['#C7A6FF', 'Lilla'],
    ['#FFA45C', 'Arancio'],
];

const NOTE_COLORS = ['#FFF27A', '#FFB3E6', '#A8F3F6', '#E2F83C'];

const FRASI = [
    'Ciao! Attacca qualcosa di bello.',
    'Un bicchiere d’acqua anche per te.',
    'Un paziente alla volta.',
    'Oggi la scrivania è tua.',
    'Spalle giù, respira.',
    'Bel lavoro fin qui.',
];

// quello che si trova al primo avvio: ai margini, solo su schermi larghi (altrove coprirebbe il contenuto)
const STARTERS = [
    { id: 's1', dove: 'home', k: 'stella', x: 0.045, y: 0.3, r: -14, s: 1 },
    { id: 's2', dove: 'home', k: 'cassetta', x: 0.05, y: 0.82, r: -8, s: 1.15 },
    { id: 's3', dove: 'home', k: 'ciliegie', x: 0.953, y: 0.34, r: 10, s: 1 },
    { id: 's4', dove: 'home', k: 'floppy', x: 0.948, y: 0.8, r: 12, s: 1 },
];

const starters = () => (window.innerWidth >= 1180 ? STARTERS : []);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const uid = () => Math.random().toString(36).slice(2, 9);

const Icon = ({ d }) => (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const ICONS = {
    close: 'M6 6l12 12M18 6 6 18',
    mini: 'M5 18h14',
    open: 'M6 15l6-6 6 6',
    left: 'M4 4v6h6M4.5 10a8 8 0 1 1 .5 6',
    right: 'M20 4v6h-6M19.500 10a8 8 0 1 0-.5 6',
    minus: 'M5 12h14',
    plus: 'M12 5v14M5 12h14',
    trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
    color: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
};

// uno sticker resta sulla pagina dove lo attacchi (così non finisce sopra i dati di un'altra): la si riconosce da cosa c'è a schermo
const pageOf = () => {
    const q = (sel) => document.querySelector(sel);
    if (q('.ag-wrap, .agm')) return 'agenda';
    const scheda = q('[data-paziente]');
    if (scheda) return 'paziente:' + scheda.dataset.paziente; // ogni scheda ha i suoi: un post-it non passa da un paziente all'altro
    if (q('.home-head, .m-home-head')) return 'home';
    if (q('.mode-select')) return 'area';
    if (q('.lab-main, .dk-screen, .lab-ws')) return 'lab';
    return 'altro';
};
const usePage = () => {
    const [page, setPage] = useState(pageOf);
    useEffect(() => {
        let frame = 0;
        const check = () => { frame = 0; setPage(pageOf()); };
        const watch = new MutationObserver(() => { if (!frame) frame = requestAnimationFrame(check); });
        watch.observe(document.getElementById('root'), { childList: true, subtree: true, attributeFilter: ['data-paziente'] });
        check();
        return () => { watch.disconnect(); cancelAnimationFrame(frame); };
    }, []);
    return page;
};

// il computerino sul bordo dello schermo
const Buddy = () => (
    <svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">
        <rect x="3" y="4" width="34" height="27" rx="5" fill="#fff" stroke="#161021" strokeWidth="2.4" />
        <rect x="8" y="9" width="24" height="17" rx="2" fill="#45E6EC" stroke="#161021" strokeWidth="2" />
        <g className="rd-eyes" fill="#161021"><circle cx="15" cy="16" r="2" /><circle cx="25" cy="16" r="2" /></g>
        <path d="M15 20q5 4 10 0" fill="none" stroke="#161021" strokeWidth="2" strokeLinecap="round" />
        <path d="M14 31v4M26 31v4M10 36h20" fill="none" stroke="#161021" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
);

export const RetroDesk = ({ db, onUpdateDb }) => {
    const cfg = db?.retro || {};
    const [initial] = useState(starters); // decisi all'apertura: lo zoom non li fa sparire
    const items = cfg.stiker || initial;
    const page = usePage();
    const here = items.filter((it) => it.dove === page);
    const sfondo = cfg.sfondo || 'feste';
    const [open, setOpen] = useState(false);
    const [mini, setMini] = useState(false);
    const [tab, setTab] = useState('sticker');
    const [sel, setSel] = useState(null);
    const [moving, setMoving] = useState(null); // posizione mentre si trascina: nel db va solo al rilascio
    const [sure, setSure] = useState(false);
    const [frase, setFrase] = useState(FRASI[0]);
    const drag = useRef(null);
    const layer = useRef(null);
    const live = useRef(here); // gli sticker di questa pagina, letti a ogni fotogramma
    live.current = here;

    const set = (patch) => onUpdateDb((prev) => ({ ...prev, retro: { ...prev.retro, ...patch } }));
    const setItems = (fn) => onUpdateDb((prev) => ({ ...prev, retro: { ...prev.retro, stiker: fn(prev.retro?.stiker || initial) } }));
    const patchItem = (id, patch) => setItems((list) => list.map((it) => (it.id === id ? { ...it, ...patch } : it)));
    const remove = (id) => { setItems((list) => list.filter((it) => it.id !== id)); setSel(null); };
    const add = (k, extra) => {
        const id = uid();
        const jitter = () => (Math.random() - 0.5) * 0.14;
        const x = (window.innerWidth < 640 ? 0.5 : 0.4) + jitter();
        const y = 0.3 + jitter();
        const a = anchorAt(x * window.innerWidth, y * window.innerHeight);
        setItems((list) => [...list, { id, k, dove: page, x, y, a, r: Math.round((Math.random() - 0.5) * 24), s: 1, ...extra }]);
        if (cfg.nascosti) set({ nascosti: false });
        setSel(id);
    };

    // gli sticker agganciati seguono il loro elemento (scorrimento, riordino, finestra ridimensionata, animazioni).
    // Si scrive direttamente sul nodo: niente ridisegni di React a ogni fotogramma.
    useEffect(() => {
        const found = new Map();
        const auto = new Map(); // aggancio per chi non ne ha uno salvato (i quattro già presenti)
        let frame = 0;
        const follow = (now) => {
            frame = requestAnimationFrame(follow);
            for (const node of layer.current?.children || []) {
                const it = live.current.find((i) => i.id === node.dataset.id);
                if (!it || drag.current?.id === it.id) continue;
                let a = it.a?.sy !== undefined ? it.a : auto.get(it.id);
                if (!a) auto.set(it.id, (a = anchorAt(it.x * window.innerWidth, it.y * window.innerHeight)));
                let c = found.get(it.id);
                if (!c || c.a !== a || (c.el && !c.el.isConnected) || now - c.at > 400) {
                    c = { a, el: findAnchor(a), at: now };
                    found.set(it.id, c);
                }
                if (!c.el) { node.style.visibility = 'hidden'; continue; } // l'elemento ora non c'è
                const p = pointOn(c.el, a);
                node.style.left = p.x + 'px';
                node.style.top = p.y + 'px';
                node.style.visibility = coveredAt(c.el, p.x, p.y) ? 'hidden' : '';
            }
        };
        frame = requestAnimationFrame(follow);
        return () => cancelAnimationFrame(frame);
    }, []);

    // paziente cancellato: spariscono anche gli sticker e i post-it della sua scheda
    useEffect(() => {
        const vivi = new Set((db?.pazienti || []).map((p) => 'paziente:' + p.id));
        const orfano = (it) => it.dove.startsWith('paziente:') && !vivi.has(it.dove);
        if (cfg.stiker?.some(orfano)) setItems((list) => list.filter((it) => !orfano(it)));
    }, [db?.pazienti, cfg.stiker]);

    // sfondo, colore delle barre e freccia a pixel stanno sulla radice; si tolgono cambiando aspetto
    useEffect(() => {
        const root = document.documentElement;
        root.dataset.sfondo = sfondo;
        if (cfg.barre) root.style.setProperty('--r-pink', cfg.barre);
        root.classList.toggle('rd-cursore', cfg.cursore !== false);
        return () => {
            delete root.dataset.sfondo;
            root.style.removeProperty('--r-pink');
            root.classList.remove('rd-cursore');
        };
    }, [sfondo, cfg.barre, cfg.cursore]);

    useEffect(() => {
        const down = (e) => {
            if (cfg.scintille !== false) sparkle(e.clientX, e.clientY);
            if (cfg.suoni && e.target.closest?.('button, a, label, select, [role="button"], [role="tab"]')) blip();
        };
        document.addEventListener('pointerdown', down, true);
        return () => document.removeEventListener('pointerdown', down, true);
    }, [cfg.scintille, cfg.suoni]);

    useEffect(() => {
        if (!open) return undefined;
        const key = (e) => {
            if (e.target.closest?.('input, textarea, select')) return;
            if (e.key === 'Escape') { setOpen(false); setSel(null); }
            else if (sel && (e.key === 'Delete' || e.key === 'Backspace')) remove(sel);
        };
        window.addEventListener('keydown', key);
        return () => window.removeEventListener('keydown', key);
    });

    const grab = (e, it) => {
        if (!open) return;
        setSel(it.id);
        if (e.target.tagName === 'TEXTAREA') return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        const box = e.currentTarget.getBoundingClientRect();
        drag.current = { id: it.id, dx: e.clientX - (box.left + box.width / 2), dy: e.clientY - (box.top + box.height / 2) };
    };
    const move = (e) => {
        const d = drag.current;
        if (!d) return;
        setMoving({ id: d.id, x: clamp((e.clientX - d.dx) / window.innerWidth, 0.02, 0.98), y: clamp((e.clientY - d.dy) / window.innerHeight, 0.02, 0.98) });
    };
    const drop = () => {
        if (drag.current && moving) patchItem(moving.id, { x: moving.x, y: moving.y, a: anchorAt(moving.x * window.innerWidth, moving.y * window.innerHeight) });
        drag.current = null;
        setMoving(null);
    };

    const toggle = () => {
        if (!db?.retro) set({ visto: true }); // aperta una volta: il computerino smette di chiamare
        setOpen((o) => !o);
        setMini(false);
        setSel(null);
        setSure(false);
        setFrase(FRASI[Math.floor(Math.random() * FRASI.length)]);
        if (!db?.retro) set({}); // aperta una volta: il computerino smette di salutare
    };

    const chosen = here.find((it) => it.id === sel);

    return (
        <div className="rd-root">
            {!cfg.nascosti && (
                <div ref={layer} className={`rd-layer ${open ? 'is-edit' : ''}`}>
                    {here.map((it) => {
                        const p = moving?.id === it.id ? moving : it;
                        return (
                            <div
                                key={it.id}
                                data-id={it.id}
                                className={`rd-item ${it.k === 'nota' ? 'is-note' : ''} ${open && sel === it.id ? 'is-sel' : ''}`}
                                style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, '--r': `${it.r}deg`, '--s': it.s }}
                                onPointerDown={(e) => grab(e, it)}
                                onPointerMove={move}
                                onPointerUp={drop}
                                onPointerCancel={drop}
                            >
                                {it.k === 'nota' ? (
                                    <div className="rd-note" style={{ background: it.col || NOTE_COLORS[0] }}>
                                        <span className="rd-note-bar" />
                                        {open ? (
                                            <textarea value={it.testo || ''} onChange={(e) => patchItem(it.id, { testo: e.target.value })} placeholder="Scrivi qui..." maxLength={200} aria-label="Testo del post-it" />
                                        ) : (
                                            <p>{it.testo}</p>
                                        )}
                                    </div>
                                ) : (
                                    <StickerArt kind={it.k} />
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            <button type="button" className={`rd-buddy ${open ? 'is-on' : ''} ${db?.retro ? '' : 'is-new'}`} onClick={toggle} aria-label="Personalizza: sticker, sfondo ed effetti" title="Personalizza">
                <Buddy />
            </button>

            {!db?.retro && !open && <p className="rd-bubble" aria-hidden="true">ehi ehi ehiiiiiiiii, lo sai che mi puoi cliccare???!!!!! TVB</p>}

            {open && (
                <section className={`rd-panel ${mini ? 'is-mini' : ''}`} aria-label="Scatola dei giochi">
                    <header>
                        <b>Scatola dei giochi</b>
                        <button type="button" onClick={() => setMini((m) => !m)} aria-label={mini ? 'Riapri il pannello' : 'Riduci il pannello'}><Icon d={mini ? ICONS.open : ICONS.mini} /></button>
                        <button type="button" onClick={toggle} aria-label="Chiudi"><Icon d={ICONS.close} /></button>
                    </header>

                    {!mini && (
                        <div className="rd-body">
                            <p className="rd-say">{frase}</p>
                            <div className="rd-tabs" role="tablist">
                                {[['sticker', 'Sticker'], ['sfondo', 'Sfondo'], ['effetti', 'Effetti']].map(([id, l]) => (
                                    <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{l}</button>
                                ))}
                            </div>

                            {tab === 'sticker' && (
                                <>
                                    {chosen ? (
                                        <div className="rd-tools" aria-label="Sticker scelto">
                                            <button type="button" onClick={() => patchItem(chosen.id, { r: chosen.r - 15 })} aria-label="Ruota a sinistra"><Icon d={ICONS.left} /></button>
                                            <button type="button" onClick={() => patchItem(chosen.id, { r: chosen.r + 15 })} aria-label="Ruota a destra"><Icon d={ICONS.right} /></button>
                                            <button type="button" onClick={() => patchItem(chosen.id, { s: clamp(chosen.s / 1.2, 0.5, 2.8) })} aria-label="Più piccolo"><Icon d={ICONS.minus} /></button>
                                            <button type="button" onClick={() => patchItem(chosen.id, { s: clamp(chosen.s * 1.2, 0.5, 2.8) })} aria-label="Più grande"><Icon d={ICONS.plus} /></button>
                                            {chosen.k === 'nota' && (
                                                <button type="button" onClick={() => patchItem(chosen.id, { col: NOTE_COLORS[(NOTE_COLORS.indexOf(chosen.col || NOTE_COLORS[0]) + 1) % NOTE_COLORS.length] })} aria-label="Cambia colore"><Icon d={ICONS.color} /></button>
                                            )}
                                            <button type="button" className="rd-del" onClick={() => remove(chosen.id)} aria-label="Stacca"><Icon d={ICONS.trash} /></button>
                                        </div>
                                    ) : (
                                        <p className="rd-hint">Tocca uno sticker per attaccarlo, poi trascinalo dove vuoi: si aggancia a quello che ha sotto.</p>
                                    )}
                                    <button type="button" className="rd-wide rd-postit" onClick={() => add('nota', { col: NOTE_COLORS[0], testo: '' })}>Nuovo post-it</button>
                                    <div className="rd-grid">
                                        {Object.entries(STICKERS).map(([k, st]) => (
                                            <button key={k} type="button" onClick={() => add(k)} aria-label={`Attacca: ${st.name}`} title={st.name}><StickerArt kind={k} /></button>
                                        ))}
                                    </div>
                                    <div className="rd-row">
                                        <button type="button" className="rd-wide" aria-pressed={!!cfg.nascosti} onClick={() => set({ nascosti: !cfg.nascosti })}>{cfg.nascosti ? 'Mostra gli sticker' : 'Nascondi'}</button>
                                        <button type="button" className="rd-wide" disabled={!here.length} onClick={() => { if (!sure) return setSure(true); setItems((list) => list.filter((it) => it.dove !== page)); setSel(null); setSure(false); }} onBlur={() => setSure(false)}>
                                            {sure ? 'Sicuro? Stacca' : 'Stacca tutti qui'}
                                        </button>
                                    </div>
                                </>
                            )}

                            {tab === 'sfondo' && (
                                <>
                                    <div className="rd-walls">
                                        {SFONDI.map((w) => (
                                            <button key={w.id} type="button" aria-pressed={sfondo === w.id} className={sfondo === w.id ? 'on' : ''} onClick={() => set({ sfondo: w.id })}>
                                                <span data-wall={w.id} />
                                                {w.name}
                                            </button>
                                        ))}
                                    </div>
                                    <p className="rd-hint">Colore delle barre</p>
                                    <div className="rd-colors">
                                        {BARRE.map(([c, name]) => (
                                            <button key={c} type="button" style={{ background: c }} className={(cfg.barre || BARRE[0][0]) === c ? 'on' : ''} aria-pressed={(cfg.barre || BARRE[0][0]) === c} aria-label={name} title={name} onClick={() => set({ barre: c })} />
                                        ))}
                                    </div>
                                </>
                            )}

                            {tab === 'effetti' && (
                                <div className="rd-fx">
                                    {[
                                        ['scintille', 'Scintille al tocco', cfg.scintille !== false],
                                        ['suoni', 'Suoni dei tasti', !!cfg.suoni],
                                        ['cursore', 'Freccia a pixel', cfg.cursore !== false],
                                    ].map(([k, l, on]) => (
                                        <label key={k}>
                                            <span>{l}</span>
                                            <input type="checkbox" checked={on} onChange={() => { set({ [k]: !on }); if (k === 'suoni' && !on) blip(); }} />
                                        </label>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </section>
            )}
        </div>
    );
};
