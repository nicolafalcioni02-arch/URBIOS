import React, { useState } from 'react';
import { LOOKS, lookOf } from '../../../../looks/looks';
import { COLORI, coloreOf, testoSu } from '../../../../stile/colore';
import { Page } from '../../ui/kit';
import { Icon } from '../../ui/icons';

// Retrò: un piccolo desktop a quadretti con due finestre
const RetroPreview = ({ colors: [bg, pink, blue, lime] }) => (
    <div style={{ background: `linear-gradient(rgba(122,27,224,.1) 1px, transparent 1px) 0 0 / 16px 16px, linear-gradient(90deg, rgba(122,27,224,.1) 1px, transparent 1px) 0 0 / 16px 16px, ${bg}`, height: 120, borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', gap: 8, overflow: 'hidden' }}>
        <div style={{ fontFamily: "'Pixelify Sans', monospace", fontWeight: 600, fontSize: 18, color: '#161021', background: pink, border: '2px solid #161021', borderRadius: 6, padding: '0 8px', alignSelf: 'stretch' }}>Pazienti</div>
        <div style={{ display: 'flex', gap: 8, flex: 1 }}>
            {[blue, lime].map((bar) => (
                <div key={bar} style={{ flex: 1, background: '#FFFFFF', border: '2px solid #161021', borderRadius: 6, boxShadow: '3px 3px 0 #161021', overflow: 'hidden' }}>
                    <div style={{ height: 14, background: bar, borderBottom: '2px solid #161021' }} />
                    <div style={{ height: 4, width: '65%', margin: 9, background: 'rgba(22,16,33,.25)' }} />
                </div>
            ))}
        </div>
    </div>
);

// Mini anteprima disegnata con i colori dell'aspetto (niente immagini)
const Preview = ({ look }) => {
    const [bg, a, b, c] = look.swatches;
    if (look.id === 'terminale') {
        return (
            <div style={{ background: bg, color: b, height: 120, borderRadius: 16, padding: '14px 16px', font: '12px/1.9 ui-monospace, Menlo, monospace', overflow: 'hidden' }}>
                <div style={{ color: c }}>› apri rossi</div>
                <div>Mario Rossi</div>
                <div style={{ color: c }}>› peso 81,2 vita 88</div>
                <div style={{ color: c }}>› <span style={{ background: c, display: 'inline-block', width: 7, height: 13, verticalAlign: -2 }} /></div>
            </div>
        );
    }
    if (look.id === 'retro') return <RetroPreview colors={look.swatches} />;
    const glass = look.id === 'vetro';
    const back = glass
        ? `radial-gradient(70% 60% at 90% 0%, ${a}cc, transparent 60%), radial-gradient(60% 60% at 0% 60%, ${b}, transparent 60%), radial-gradient(60% 50% at 70% 110%, ${c}, transparent 60%), ${bg}`
        : bg;
    const card = glass
        ? { background: 'rgba(255,255,255,.6)', border: '1px solid rgba(255,255,255,.9)', borderRadius: 14, backdropFilter: 'blur(6px)' }
        : { background: a, border: '1px solid #E6E4DE', borderRadius: 8 };
    return (
        <div style={{ background: back, height: 120, borderRadius: 16, padding: 12, display: 'flex', flexDirection: 'column', gap: 8, overflow: 'hidden' }}>
            <div style={{ fontFamily: glass ? '-apple-system, BlinkMacSystemFont, Outfit, sans-serif' : 'Inter, sans-serif', fontWeight: glass ? 300 : 600, fontSize: 20, letterSpacing: '-.03em', color: '#17181B' }}>
                Pazienti
            </div>
            <div style={{ display: 'flex', gap: 6, flex: 1 }}>
                {[0, 1, 2].map((i) => (
                    <div key={i} style={{ ...card, flex: 1, padding: 7, display: 'flex', flexDirection: glass ? 'column' : 'row', alignItems: glass ? 'flex-start' : 'center', gap: 5 }}>
                        <span style={{ width: 14, height: 14, borderRadius: 99, background: glass ? a : '#EFEEEA', flex: 'none' }} />
                        <span style={{ height: 4, width: '70%', borderRadius: 9, background: 'rgba(23,24,27,.18)', marginTop: glass ? 'auto' : 0 }} />
                    </div>
                ))}
            </div>
        </div>
    );
};

// Scelta del colore: una scena a tutto colore e, sotto, i campioni a ventaglio come in una mazzetta
const ColorPicker = ({ value, onPick }) => {
    const [over, setOver] = useState(null);
    const same = (a, b) => a.toLowerCase() === b.toLowerCase();
    const show = COLORI.find((c) => same(c.id, over || value)) || { id: over || value, name: 'Il tuo colore', motto: 'Fatto da te, unico al mondo' };
    const ink = testoSu(show.id);
    const cards = [...COLORI, { id: null, name: 'Scegli tu', motto: '' }];
    const mid = (cards.length - 1) / 2;
    const surprise = () => {
        const others = COLORI.filter((c) => !same(c.id, value));
        onPick(others[Math.floor(Math.random() * others.length)].id);
    };
    return (
        <section className="mt-6">
            <div className="nv-stage relative overflow-hidden px-6 py-5" style={{ background: show.id, color: ink }}>
                <span aria-hidden="true" className="nv-stage-big">{show.name}</span>
                <p className="relative text-[30px] font-bold tracking-[-.03em] leading-none">{show.name}</p>
                <p className="relative text-[14px] mt-2">{show.motto}</p>
                <button type="button" onClick={surprise} className="absolute right-4 bottom-4 px-4 py-2 text-[13px] font-semibold" style={{ background: ink, color: show.id }}>Sorprendimi</button>
            </div>
            <div className="nv-fan">
                {cards.map((c, n) => {
                    const on = c.id ? same(c.id, value) : !COLORI.some((x) => same(x.id, value));
                    const Tag = c.id ? 'button' : 'label';
                    return (
                        <Tag key={c.name} {...(c.id ? { type: 'button', onClick: () => onPick(c.id), 'aria-pressed': on } : {})}
                            onMouseEnter={() => setOver(c.id)} onMouseLeave={() => setOver(null)} onFocus={() => setOver(c.id)} onBlur={() => setOver(null)}
                            className={`nv-chip ${on ? 'on' : ''}`} style={{ '--tilt': `${(n - mid) * 3.2}deg`, '--drop': `${(n - mid) ** 2 * 1.6}px`, zIndex: n }}>
                            <span style={{ background: c.id || 'conic-gradient(#FF3B4E, #FF2DAA, #8A2BE2, #2323FF, #00F0D0, #39FF14, #FF6A00, #FF3B4E)' }} />
                            <b>{c.name}</b>
                            <small>{c.id || 'il tuo'}</small>
                            {!c.id && <input type="color" value={value} onChange={(e) => onPick(e.target.value)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" aria-label="Scegli un colore tuo" />}
                        </Tag>
                    );
                })}
            </div>
        </section>
    );
};

export const LookTab = ({ db, onUpdateDb }) => {
    const current = lookOf(db);
    const pick = (id) => onUpdateDb((prev) => ({ ...prev, aspetto: id }));

    return (
        <Page title="Aspetto" intro="Cambia solo l'aspetto delle schermate: dati, funzioni e stampe restano gli stessi. La scelta si salva nel file archivio.">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {LOOKS.map((look) => {
                    const on = look.id === current;
                    return (
                        <button
                            key={look.id}
                            onClick={() => pick(look.id)}
                            className="text-left rounded-2xl p-3 transition-all"
                            style={{ background: 'var(--surface)', border: on ? '1.5px solid var(--ink)' : '1.5px solid var(--line)' }}
                        >
                            <Preview look={look} />
                            <div className="flex items-center justify-between gap-2 mt-3 px-1">
                                <div className="min-w-0">
                                    <div className="font-semibold text-[15px] text-[color:var(--ink)]">{look.name}</div>
                                    <div className="text-[12.5px] text-[color:var(--muted)] leading-snug">{look.sub}</div>
                                </div>
                                <span
                                    className="flex-none w-6 h-6 rounded-full grid place-items-center"
                                    style={{ background: on ? 'var(--ink)' : 'transparent', color: '#fff', border: on ? 'none' : '1.5px solid #CFCCC5' }}
                                >
                                    {on && <Icon name="check" size={14} stroke={2.2} />}
                                </span>
                            </div>
                        </button>
                    );
                })}
            </div>
            {current === 'retro' && <p className="mt-4 text-[13.5px] text-[color:var(--muted)]">Sticker, post-it, sfondo ed effetti: tocca il computerino sul bordo destro dello schermo.</p>}
            {current === 'nuovo' && <ColorPicker value={coloreOf(db)} onPick={(colore) => onUpdateDb((prev) => ({ ...prev, colore }))} />}
        </Page>
    );
};
