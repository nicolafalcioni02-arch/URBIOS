import React, { useState } from 'react';
import { createPortal } from 'react-dom';

// Le novità in cima all'elenco pazienti, sempre visibili. Per il prossimo aggiornamento: cambia le voci.
const RAINBOW = 'linear-gradient(100deg, #2323FF, #8A2BE2, #FF2DAA, #FF6A00)';

// disegni a tratto, uno per tessera (seguono il colore del testo)
const Art = ({ children }) => (
    <svg className="up-art" viewBox="0 0 160 100" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const ART = {
    look: (
        <Art>
            {['#FF2DAA', '#39FF14', '#FF6A00', '#2323FF', '#00F0D0'].map((c, n) => (
                <rect key={c} x="66" y="14" width="30" height="76" fill={c} stroke="#111820" strokeWidth="2" transform={`rotate(${(n - 2) * 19} 81 112)`} />
            ))}
        </Art>
    ),
    show: (
        <Art>
            <path d="M6 92h148" />
            <path className="up-draw" d="M12 78 42 66l26 6 30-30 22 8 28-36" strokeWidth="5" />
            <circle cx="148" cy="14" r="7" fill="currentColor" />
        </Art>
    ),
    ai: (
        <Art>
            <path d="M14 14h92v40H44L30 68V54H14z" />
            <path d="M58 68h58l16 16V68h14V36h-30" />
            <path d="M30 30h58M30 42h34" />
        </Art>
    ),
    visit: (
        <Art>
            <path d="M6 92h148" />
            {[40, 62, 34, 74, 56].map((h, n) => <rect key={n} x={16 + n * 28} y={92 - h} width="18" height={h} fill="currentColor" fillOpacity={n === 3 ? 1 : 0.25} />)}
        </Art>
    ),
    gym: (
        <Art>
            <path d="M34 50h92" strokeWidth="7" />
            <path d="M34 26v48M20 36v28M126 26v48M140 36v28" strokeWidth="9" />
        </Art>
    ),
    before: (
        <Art>
            <circle cx="96" cy="52" r="36" />
            <path d="M96 30v22l16 10" />
            <path d="M60 52H24m0 0 12-12M24 52l12 12" />
        </Art>
    ),
    save: (
        <Art>
            <path d="M30 12h80l24 24v52H30z" />
            <path d="M50 12v26h50V12" />
            <rect x="48" y="58" width="64" height="30" />
        </Art>
    ),
    door: (
        <Art>
            <path d="M50 90V16h60v74M30 90h100" />
            <circle cx="98" cy="54" r="4" fill="currentColor" />
        </Art>
    ),
    help: (
        <Art>
            <path d="M20 12h120v58H64L40 90V70H20z" />
            <path d="M68 32c0-10 24-10 24 2 0 8-12 8-12 18M80 60v1" />
        </Art>
    ),
    install: (
        <Art>
            <path d="M80 8v52m-20-18 20 20 20-20M24 66v20h112V66" />
        </Art>
    ),
    phone: (
        <Art>
            <rect x="52" y="6" width="56" height="88" rx="12" />
            <path d="M72 14h16M70 82h20" />
            <path d="M16 70h22M16 60h14M122 40h22M130 50h14" />
        </Art>
    ),
    food: (
        <Art>
            <circle cx="88" cy="52" r="38" />
            <circle cx="88" cy="52" r="22" />
            <path d="M22 14v24a10 10 0 0 0 20 0V14M32 14v76M144 14c-12 8-12 34 0 40v36" />
        </Art>
    ),
};

// [colore, testo, classe, disegno, titolo, riga grande, righe piccole]
const CARDS = [
    ['#8ECDF2', '#08263A', 'w2', 'look', 'Un terzo aspetto', 'Il solito gestionale, ma fatto meglio', ['Menù di lato', 'Il colore lo scegli tu', 'Impostazioni, Aspetto']],
    ['#FF2DAA', '#fff', '', 'show', 'Mostra al paziente', 'Giri il computer e si vede tutto', ['Prima e adesso', 'Tutte le misure']],
    ['#2323FF', '#fff', '', 'ai', 'URBIOS AI', 'Un riquadro solo, e ti avvisa', ['Dieta e scheda', 'Vecchie misure', 'LAF per ore']],
    ['#39FF14', '#0B2A05', 'w2', 'visit', 'La visita in ordine', 'Si scorre molto meno', ['Formule pliche nuove', 'BIVA affiancata', 'Esami a gruppi']],
    ['#FF6A00', '#2A1000', 'w2', 'gym', 'Allenamento', 'Il libro schede, rifatto', ['Una settimana alla volta', 'Riscaldamento', 'Avvertenze']],
    ['#111820', '#fff', '', 'food', 'Studio e cucina', 'E pure il resto', ['Ricette in elenco', 'Cestino diete', 'PDF fatture']],
    ['#00F0D0', '#032A26', 'w2', 'save', 'Salvataggio', 'Non perdi più il lavoro', ['Salvataggio automatico', 'Promemoria ogni 20 minuti', 'File con data e ora', 'Impostazioni, Salvataggio']],
    ['#8ECDF2', '#08263A', '', 'door', 'Ingresso', 'Ti riconosce', ['Ciao col tuo nome', 'Si ricorda l’area', 'Vai al sito dal menù']],
    ['#2323FF', '#fff', '', 'help', 'Aiuto sul sito', 'Chiedilo alla tua AI', ['Guida passo per passo', 'Cambio computer', 'Testo da copiare']],
    ['#39FF14', '#0B2A05', '', 'install', 'Installazione', 'URBIOS come un programma', ['Installa sul computer', 'Chrome, Edge, Safari', 'Pagina Installa']],
    ['#FF2DAA', '#fff', '', 'phone', 'App paziente', 'Da computer, dentro un iPhone', ['Prova con dati finti', 'Anche per usarla davvero', 'Torna al sito']],
    ['#8A2BE2', '#fff', 'w3', 'before', 'Già arrivate prima', 'Salute femminile e terapie', ['Salute femminile dopo l’anamnesi', 'Il controllo parte dall’anamnesi', '«Salva visita» torna alla scelta', 'La dieta usa l’ultima visita', 'La situazione guida riferimenti, AI ed esami', 'Ciclo e valori nel tempo', 'Integratori e farmaci con dose e date', 'Circonferenze sempre visibili']],
];

const css = `
.up-veil{position:fixed;inset:0;z-index:9990;background:rgba(12,13,20,.86);display:flex;align-items:center;justify-content:center;padding:16px;animation:up-fade .25s both}
.up-box{width:min(1080px,100%);max-height:100%;overflow-y:auto;color:#fff;background:#0c0d14!important;border:0!important;padding:14px}
.up-box h2{color:#fff!important}
.up-hero{position:relative;overflow:hidden;background:${RAINBOW};color:#fff}
.up-big{position:absolute;right:-12px;top:-26px;font-size:130px;font-weight:800;letter-spacing:-.06em;opacity:.18;white-space:nowrap;pointer-events:none}
.up-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.up-card{position:relative;overflow:hidden;min-height:218px;padding:18px 20px;display:flex;flex-direction:column;animation:up-in .5s cubic-bezier(.2,.9,.3,1.35) both;transition:transform .25s cubic-bezier(.2,.9,.3,1.5)}
.up-card.w2{grid-column:span 2}
.up-card.w3{grid-column:1/-1;min-height:150px}
.w3 .up-art{width:130px;height:80px}
.up-card:hover{transform:scale(1.025) rotate(-.6deg);z-index:2}
.up-art{position:absolute;right:14px;top:14px;width:148px;height:92px;overflow:visible;transition:transform .35s cubic-bezier(.2,.9,.3,1.5)}
.w2 .up-art{width:210px;height:130px;right:28px}
.up-card:hover .up-art{transform:scale(1.14) rotate(4deg)}
.up-draw{stroke-dasharray:240;animation:up-line 1.2s .4s ease-out both}
.up-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.up-tags span{border:1.5px solid currentColor;padding:3px 9px;font-size:11.5px;font-weight:700}
@media (max-width:760px){.up-grid{grid-template-columns:1fr}.up-card.w2,.up-card.w3{grid-column:auto}.up-art,.w2 .up-art{width:100px;height:62px;right:12px}}
@keyframes up-fade{from{opacity:0}}
@keyframes up-in{from{opacity:0;transform:translateY(30px) scale(.92)}}
@keyframes up-line{from{stroke-dashoffset:240}}
@media (prefers-reduced-motion:reduce){.up-veil,.up-card,.up-draw{animation:none}}
`;

export const UpdateBanner = () => {
    const [open, setOpen] = useState(false);
    return (
        <>
            <style>{css}</style>
            <div className="up-hero rounded-2xl mb-4 px-6 py-5 flex flex-wrap items-center justify-between gap-4 rise" role="status">
                <span aria-hidden="true" className="up-big">NOVITÀ</span>
                <div className="relative">
                    <h3 className="text-[24px] font-bold tracking-[-.03em] leading-tight">URBIOS si è rifatto il look</h3>
                    <p className="text-[13.5px] mt-1">Nuovo aspetto, salvataggio automatico, Mostra al paziente e molto altro.</p>
                </div>
                <div className="relative flex gap-2">
                    <button type="button" onClick={() => setOpen(true)} className="px-4 py-2 text-[13px] font-bold" style={{ background: '#fff', color: '#111820' }}>Scopri le novità</button>
                </div>
            </div>
            {open && createPortal(
                <div className="up-veil" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
                    <div className="up-box" role="dialog" aria-label="Le novità di URBIOS">
                        <div className="flex items-end justify-between gap-3 mb-3">
                            <h2 className="text-[46px] font-extrabold tracking-[-.05em] leading-none">Le novità</h2>
                            <button type="button" onClick={() => setOpen(false)} className="px-5 py-2.5 text-[13.5px] font-bold" style={{ background: '#fff', color: '#111820' }}>Chiudi</button>
                        </div>
                        <div className="up-grid">
                            {CARDS.map(([bg, color, size, art, title, line, tags], n) => (
                                <section key={title} className={`up-card ${size}`} style={{ background: bg, color, animationDelay: `${0.05 + n * 0.07}s` }}>
                                    {ART[art]}
                                    <div className="mt-auto relative">
                                        <p className="text-[12px] font-bold uppercase tracking-[.12em]">{title}</p>
                                        <h4 className="text-[23px] font-extrabold tracking-[-.035em] leading-[1.05] mt-1.5" style={{ maxWidth: size ? 440 : 300 }}>{line}</h4>
                                        <div className="up-tags">{tags.map((t) => <span key={t}>{t}</span>)}</div>
                                    </div>
                                </section>
                            ))}
                        </div>
                    </div>
                </div>,
                document.body,
            )}
        </>
    );
};
