import React, { useState } from 'react';
import { LOOKS, lookOf } from '../../../../looks/looks';
import { COLORI, coloreOf, testoSu } from '../../../../stile/colore';
import { Page } from '../../ui/kit';
import { Icon } from '../../ui/icons';

// Mini anteprima disegnata con i colori dell'aspetto (niente immagini)
const Preview = ({ look }) => {
    const [bg, a, b, c] = look.swatches;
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

// Scelta del colore: anteprima viva a sinistra (cambia anche al passaggio del mouse), tessere grandi a destra
const ColorPicker = ({ value, onPick }) => {
    const [over, setOver] = useState(null);
    const find = (id) => COLORI.find((c) => c.id.toLowerCase() === id.toLowerCase()) || { id, name: 'Il tuo colore', motto: 'Fatto da te, unico al mondo' };
    const show = find(over || value);
    const ink = testoSu(show.id);
    const surprise = () => {
        const others = COLORI.filter((c) => c.id.toLowerCase() !== value.toLowerCase());
        onPick(others[Math.floor(Math.random() * others.length)].id);
    };
    return (
        <section className="mt-8 grid gap-4 md:grid-cols-[230px_minmax(0,1fr)] items-stretch">
            <div aria-hidden="true" className="flex border border-[color:var(--line)] min-h-[250px]">
                <div className="w-[88px] p-3 flex flex-col gap-2.5 transition-colors duration-200" style={{ background: show.id, color: ink }}>
                    <b className="text-[11px] tracking-[.2em]">URBIOS</b>
                    {['Riepilogo', 'Storico', 'Visita', 'Dieta'].map((t) => (
                        <span key={t} className="text-[11px] px-1 py-0.5" style={t === 'Visita' ? { background: 'rgba(255,255,255,.55)', color: '#111820' } : undefined}>{t}</span>
                    ))}
                </div>
                <div className="flex-1 p-3 flex flex-col gap-2 bg-white">
                    <b className="text-[15px] leading-tight text-[#111820]">{show.name}</b>
                    <span className="text-[12px] leading-snug text-[color:var(--muted)]">{show.motto}</span>
                    <span className="mt-auto h-1.5 w-full transition-colors duration-200" style={{ background: show.id }} />
                    <span className="h-1.5 w-2/3 transition-colors duration-200" style={{ background: show.id }} />
                </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 content-stretch">
                {COLORI.map((c) => {
                    const on = c.id.toLowerCase() === value.toLowerCase();
                    return (
                        <button key={c.id} type="button" onClick={() => onPick(c.id)} onMouseEnter={() => setOver(c.id)} onMouseLeave={() => setOver(null)} onFocus={() => setOver(c.id)} onBlur={() => setOver(null)} aria-pressed={on}
                            className="relative min-h-[100px] p-2.5 flex items-end text-left text-[12.5px] font-semibold leading-tight transition-transform hover:-translate-y-1"
                            style={{ background: c.id, color: testoSu(c.id), border: on ? '3px solid #111820' : '3px solid transparent' }}>
                            {on && <span className="absolute top-2 right-2"><Icon name="check" size={18} stroke={2.8} /></span>}
                            {c.name}
                        </button>
                    );
                })}
                <label onMouseLeave={() => setOver(null)} className="relative min-h-[100px] p-2.5 flex items-end text-[12.5px] font-semibold leading-tight cursor-pointer transition-transform hover:-translate-y-1 text-white"
                    style={{ background: 'conic-gradient(from 200deg, #FF3B4E, #FF2DAA, #8A2BE2, #2323FF, #00F0D0, #39FF14, #FF6A00, #FF3B4E)', textShadow: 'none' }}>
                    <span className="px-1.5 py-0.5" style={{ background: '#111820' }}>Scegli tu</span>
                    <input type="color" value={value} onChange={(e) => onPick(e.target.value)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" aria-label="Scegli un colore tuo" />
                </label>
            </div>
            <button type="button" onClick={surprise} className="md:col-start-2 justify-self-end text-[13px] font-semibold underline text-[color:var(--ink)]">Sorprendimi</button>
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
            {current === 'nuovo' && <ColorPicker value={coloreOf(db)} onPick={(colore) => onUpdateDb((prev) => ({ ...prev, colore }))} />}
        </Page>
    );
};
