import React from 'react';
import { LOOKS, lookOf } from '../../../../looks/looks';
import { COLORI, coloreOf } from '../../../../stile/colore';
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

// Pallini grandi: quello scelto ha l'anello e la spunta; l'ultimo apre tutti i colori
const ColorPicker = ({ value, onPick }) => {
    const custom = !COLORI.some((c) => c.id.toLowerCase() === value.toLowerCase());
    const dot = (on, background) => ({ width: 52, height: 52, borderRadius: '50%', background, boxShadow: on ? '0 0 0 3px #fff, 0 0 0 5px var(--ink)' : 'inset 0 0 0 1px rgba(0,0,0,.12)' });
    const check = <span className="grid place-items-center w-6 h-6" style={{ borderRadius: '50%', background: '#fff', color: '#111' }}><Icon name="check" size={14} stroke={2.6} /></span>;
    return (
        <section className="mt-8">
            <h3 className="font-semibold text-[15px] text-[color:var(--ink)] mb-4">Il tuo colore</h3>
            <div className="flex flex-wrap gap-x-3 gap-y-4">
                {COLORI.map((c) => {
                    const on = c.id.toLowerCase() === value.toLowerCase();
                    return (
                        <button key={c.id} type="button" onClick={() => onPick(c.id)} aria-pressed={on} className="w-[84px] flex flex-col items-center gap-2 text-center text-[12px] leading-tight text-[color:var(--ink)]">
                            <span className="nv-dot grid place-items-center transition-transform hover:scale-110" style={dot(on, c.id)}>{on && check}</span>
                            {c.name}
                        </button>
                    );
                })}
                <label className="w-[84px] flex flex-col items-center gap-2 text-center text-[12px] leading-tight text-[color:var(--ink)] cursor-pointer">
                    <span className="nv-dot relative grid place-items-center transition-transform hover:scale-110" style={dot(custom, custom ? value : 'conic-gradient(#FF3B4E, #FF2DAA, #8A2BE2, #2323FF, #00F0D0, #39FF14, #FF6A00, #FF3B4E)')}>
                        {custom && check}
                        <input type="color" value={value} onChange={(e) => onPick(e.target.value)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" aria-label="Scegli un colore tuo" />
                    </span>
                    Scegli tu
                </label>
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
            {current === 'nuovo' && <ColorPicker value={coloreOf(db)} onPick={(colore) => onUpdateDb((prev) => ({ ...prev, colore }))} />}
        </Page>
    );
};
