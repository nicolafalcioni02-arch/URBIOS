import React, { useState } from 'react';
import { createPortal } from 'react-dom';

// Annuncio dell'ultimo aggiornamento in cima all'elenco pazienti. Per il prossimo: cambia `id` e le voci.
const ID = '2026-12-nuovo-look';
const RAINBOW = 'linear-gradient(100deg, #2323FF, #8A2BE2, #FF2DAA, #FF6A00)';

const CARDS = [
    ['#8ECDF2', 'Terzo aspetto', 'Il solito gestionale, ma fatto meglio', [
        'Bianco, ordinato, con il menù di lato',
        'Scegli il colore dalla mazzetta: azzurro, fluo o quello che vuoi',
        'Si attiva da Impostazioni, Aspetto',
    ]],
    ['#FF2DAA', 'Guardatela insieme', 'Mostra al paziente', [
        'Giri il computer e i progressi sono a tutto schermo',
        'Prima e adesso, corpi e grafici con tutte le misure',
        'Disponibile in tutti gli aspetti',
    ]],
    ['#8A2BE2', 'Con giudizio', 'URBIOS AI', [
        'Dieta e scheda nuove da un riquadro solo, con intervista e LAF per ore',
        'Importi le vecchie misure da qualsiasi file',
        'Punto di domanda che spiega e avviso sui dati sanitari',
    ]],
    ['#FF6A00', 'Meno scorrere', 'Visita', [
        'Misure, pliche, BIVA ed esami riordinati',
        'Nuove formule: Durnin per età, Jackson e Pollock, Brozek',
        'La BIVA con i due grafici affiancati',
    ]],
    ['#00F0D0', 'Sudore', 'Allenamento', [
        'Libro schede ridisegnato, con casi particolari e sport',
        'Una settimana alla volta, con cambio esercizio',
        'Riscaldamento, matita sugli esercizi e avvertenze',
    ]],
    ['#FF3B4E', 'E poi', 'Studio e cucina', [
        'Ricette in elenco, preparazione accanto agli ingredienti',
        'Elimini una dieta col cestino accanto alla data',
        'Il PDF della fattura si apre dallo storico',
    ]],
];

const css = `
.up-veil{position:fixed;inset:0;z-index:9990;background:rgba(12,13,20,.78);display:flex;align-items:center;justify-content:center;padding:16px;animation:up-fade .25s both}
.up-box{width:min(1040px,100%);max-height:100%;overflow-y:auto;background:#fff;color:#111820}
.up-hero{position:relative;overflow:hidden;background:${RAINBOW};color:#fff}
.up-big{position:absolute;right:-12px;top:-26px;font-size:130px;font-weight:800;letter-spacing:-.06em;opacity:.18;white-space:nowrap;pointer-events:none}
.up-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;padding:16px}
.up-card{border:1px solid #e3e5ea;border-top:6px solid var(--up);padding:14px 16px;animation:up-in .45s cubic-bezier(.2,.9,.3,1.3) both;transition:transform .2s}
.up-card:hover{transform:translateY(-5px)}
.up-card li{position:relative;padding:4px 0 4px 16px;font-size:13px;line-height:1.35}
.up-card li::before{content:"";position:absolute;left:0;top:10px;width:7px;height:7px;background:var(--up)}
@keyframes up-fade{from{opacity:0}}
@keyframes up-in{from{opacity:0;transform:translateY(18px)}}
@media (prefers-reduced-motion:reduce){.up-veil,.up-card{animation:none}}
`;

export const UpdateBanner = ({ db, onUpdateDb }) => {
    const [open, setOpen] = useState(false);
    if (db.annuncioVisto === ID) return null;
    const done = () => onUpdateDb((prev) => ({ ...prev, annuncioVisto: ID }));
    return (
        <>
            <style>{css}</style>
            <div className="up-hero mb-4 px-6 py-5 flex flex-wrap items-center justify-between gap-4 rise" role="status">
                <span aria-hidden="true" className="up-big">NOVITÀ</span>
                <div className="relative">
                    <h3 className="text-[24px] font-bold tracking-[-.03em] leading-tight">URBIOS si è rifatto il look</h3>
                    <p className="text-[13.5px] mt-1">Nuovo aspetto, Mostra al paziente, URBIOS AI e molto altro.</p>
                </div>
                <div className="relative flex gap-2">
                    <button type="button" onClick={() => setOpen(true)} className="px-4 py-2 text-[13px] font-bold" style={{ background: '#fff', color: '#111820' }}>Scopri le novità</button>
                    <button type="button" onClick={done} className="px-3 py-2 text-[13px] font-semibold underline">Ho capito</button>
                </div>
            </div>
            {open && createPortal(
                <div className="up-veil" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
                    <div className="up-box" role="dialog" aria-label="Le novità di URBIOS">
                        <div className="up-hero px-6 py-6">
                            <span aria-hidden="true" className="up-big">URBIOS</span>
                            <h2 className="relative text-[32px] font-bold tracking-[-.04em] leading-none">Le novità</h2>
                            <p className="relative text-[14px] mt-2">Tutto quello che è cambiato in questo aggiornamento.</p>
                        </div>
                        <div className="up-grid">
                            {CARDS.map(([color, tag, title, items], n) => (
                                <section key={title} className="up-card" style={{ '--up': color, animationDelay: `${0.08 + n * 0.07}s` }}>
                                    <p className="text-[11px] font-bold uppercase tracking-[.12em]" style={{ color: '#6b7280' }}>{tag}</p>
                                    <h4 className="text-[17px] font-bold tracking-[-.02em] leading-tight mt-1 mb-2">{title}</h4>
                                    <ul>{items.map((i) => <li key={i}>{i}</li>)}</ul>
                                </section>
                            ))}
                        </div>
                        <div className="px-4 pb-4 flex justify-end gap-3">
                            <button type="button" onClick={() => setOpen(false)} className="px-3 py-2 text-[13px] underline">Rileggo dopo</button>
                            <button type="button" onClick={done} className="px-5 py-2.5 text-[13.5px] font-bold text-white" style={{ background: '#111820' }}>Bello, ho capito</button>
                        </div>
                    </div>
                </div>,
                document.body,
            )}
        </>
    );
};
