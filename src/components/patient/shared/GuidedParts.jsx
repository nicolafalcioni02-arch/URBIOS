import { useCompact } from '../../../hooks/useCompact';
import { NavSlot } from '../../../stile/PatientNav';
import React, { createContext, useContext, useState } from 'react';
import { createPortal } from 'react-dom';
import { ShaderCanvas } from '../../visuals/ShaderCanvas';

// Pezzi comuni alle schermate guidate di Dieta e Training: stessa gerarchia, stesso aspetto, stessi effetti
// (gli stessi di "Nuova visita": sfera che cresce, passi sfumati, titolo editoriale, transizioni laterali).
//  1. GuidedHead: la sfera + il piano (nome · data · stato) a sinistra, gli strumenti globali a destra
//  2. GuidedSteps: i passi del lavoro con riepilogo e barra di avanzamento
//  3. StepTitle: titolo e indicazione del passo (scivola avanti/indietro con il passo)

// Un tasto principale che, premuto, fa uscire gli altri con una piccola animazione (prima/dopo il tasto con side).
export const ToolFan = ({ label, icon = 'ph-dots-three-outline', items, side = 'after', small = false }) => {
    const [open, setOpen] = useState(false);
    const main = (
        <button key="main" className={`${small ? 'dg-sm' : 'dg-tool'} dg-fan-main ${open ? 'is-open' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={label} title={label}>
            <i className={`ph ${open ? 'ph-x' : icon}`}></i> <span className="dg-tool-l">{label}</span>
        </button>
    );
    const list = (
        <div key="items" className="dg-fan-items" aria-hidden={!open}>
            {items.map((t, i) => (
                <button key={t.label} className={small ? 'dg-sm' : 'dg-tool'} style={{ '--i': i }} tabIndex={open ? 0 : -1} onClick={() => { setOpen(false); t.onClick(); }} title={t.title} aria-label={t.label}>
                    <i className={`ph ${t.icon}`}></i> <span className="dg-tool-l">{t.label}</span>
                </button>
            ))}
        </div>
    );
    return <div className={`dg-fan ${open ? 'open' : ''}`}>{side === 'before' ? [list, main] : [main, list]}</div>;
};

export const GuidedHead = ({ plan, tools, progress = 0, kicker }) => {
    const scale = 0.72 + 0.28 * progress; // la sfera cresce man mano che il lavoro avanza
    return (
        <div className="dg-head no-print">
            <div className="dg-headmain">
                <div className="dg-orb" aria-hidden="true">
                    <div style={{ transform: `scale(${scale})` }}>
                        <ShaderCanvas size={52} />
                    </div>
                </div>
                <div className="min-w-0 flex-1">
                    {kicker && <p className="dg-kicker">{kicker}</p>}
                    {plan ? (
                        <button className="dg-planbtn" onClick={plan.onClick} title={plan.title || 'Nome, data, stato del piano'}>
                            <i className={`ph ${plan.icon || 'ph-clipboard-text'}`}></i>
                            <span>{plan.label}</span>
                            {plan.status && (
                                <b className="dg-stat" style={{ background: plan.status.bg, color: plan.status.color }}>
                                    {plan.status.label}
                                </b>
                            )}
                            <i className="ph ph-pencil-simple dg-edit"></i>
                        </button>
                    ) : null}
                </div>
            </div>
            <div className="dg-tools">
                {(() => {
                    const rest = tools.filter((t) => !t.primary);
                    const main = tools.filter((t) => t.primary);
                    const row = (t) => (
                        <button key={t.label} className={`dg-tool ${t.primary ? 'ai' : ''}`} onClick={t.onClick} title={t.title} aria-label={t.label}>
                            <i className={`ph ${t.icon}`}></i> <span className="dg-tool-l">{t.label}</span>
                        </button>
                    );
                    if (rest.length < 2) return tools.map(row);
                    return [<ToolFan key="fan" label="Strumenti" side="before" items={rest} />, ...main.map(row)];
                })()}
            </div>
        </div>
    );
};

export const GuidedSteps = ({ steps, current, onGo, progress = 0 }) => (
    <nav className="dg-stepbar no-print" aria-label="Passi">
        {steps.map((s) => (
            <button key={s.id} className={`dg-step ${current === s.id ? 'on' : ''} ${s.locked ? 'locked' : ''}`} onClick={() => onGo(s.id)} aria-current={current === s.id ? 'step' : undefined}>
                <span className="dg-dot">{s.done && current !== s.id ? <i className="ph-bold ph-check"></i> : s.n}</span>
                <span className="min-w-0">
                    <b>{s.label}</b>
                    <small>{s.sub}</small>
                </span>
            </button>
        ))}
        <div className="dg-prog" aria-hidden="true">
            <i style={{ width: `${Math.round(progress * 100)}%` }}></i>
        </div>
    </nav>
);

// direzione della transizione: avanti se l'indice del passo cresce
export const stepDir = (prevIdx, idx) => (idx >= prevIdx ? 'dg-fwd' : 'dg-back');

export const StepTitle = ({ id, dir, title, hint }) => (
    <div key={`t-${id}`} className={dir}>
        <h2 className="dg-title">{title}</h2>
        <p className="dg-hint2">{hint}</p>
    </div>
);

// La riga unica di Dieta e Allenamento: i passi e "···" (tutto il resto). Se la pagina offre un posto nella sua barra
// (PlansWorkspace), finisce lì accanto a Indietro, Dieta/Training e Fine.
export const BarSlot = createContext(null);
// sul telefono: il posto in fondo alla schermata per «indietro · Avanti · ···», e come si esce dal piano
export const FootSlot = createContext(null);

export const GuidedBar = ({ steps = [], current, onGo, onMore, groups, extra }) => {
    const slot = useContext(BarSlot);
    const navSlot = useContext(NavSlot); // aspetto Nuovo: i passi stanno anche nel menu a sinistra
    const at = steps.findIndex((x) => x.id === current);
    const next = steps[at + 1];
    const prev = at > 0 ? steps[at - 1] : null;
    const compact = useCompact(639);
    const foot = useContext(FootSlot);
    const inBasso = compact && !!foot?.el;
    const bar = (
        <div className="flex items-center gap-1 w-full no-print">
            {navSlot && createPortal(
                // con più piani (le diete) ogni piano è una voce, e i passi stanno sotto quello aperto
                groups ? groups.map((g, gi) => (
                    <React.Fragment key={g.id}>
                        <button className={`pn-sub ${gi === groups.length - 1 ? 'last' : ''} ${g.on ? 'open' : ''}`} onClick={g.onPick} aria-expanded={g.on}>
                            {g.label}
                            <small>{g.note}</small>
                        </button>
                        {g.onDelete && (
                            <button className="pn-trash" aria-label={`Elimina ${g.label}`} title="Elimina" onClick={g.onDelete}>
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" /></svg>
                            </button>
                        )}
                        {g.on && steps.map((s, i) => (
                            <button key={s.id} className={`pn-sub pn-sub2 ${current === s.id ? 'on' : ''} ${i === steps.length - 1 ? 'last' : ''}`} onClick={() => onGo(s.id)}>{s.label}</button>
                        ))}
                    </React.Fragment>
                )) : steps.map((s, i) => (
                    <button key={s.id} className={`pn-sub ${current === s.id ? 'on' : ''} ${i === steps.length - 1 ? 'last' : ''}`} onClick={() => onGo(s.id)}>{s.label}</button>
                )),
                navSlot
            )}
            {extra}
            <nav className="gb-steps flex items-center justify-center min-w-0 flex-1 overflow-x-auto no-scrollbar" aria-label="Passi">
                {steps.map((s, i) => {
                    const on = current === s.id;
                    const past = i < steps.findIndex((x) => x.id === current);
                    return (
                        <React.Fragment key={s.id}>
                            {i > 0 && <span className="w-6 h-px flex-none" style={{ background: past || on ? 'var(--ink)' : 'var(--line)' }} aria-hidden="true"></span>}
                            <button onClick={() => onGo(s.id)} aria-current={on ? 'step' : undefined} className="flex items-center gap-2 px-2 h-10 flex-none text-[13.5px]" style={{ opacity: s.locked ? 0.45 : 1 }}>
                                <span className="grid place-items-center w-6 h-6 rounded-full text-[12px] font-semibold" style={{ background: on ? 'var(--ink)' : '#fff', color: on ? '#fff' : 'var(--ink)', border: `1px solid ${on || past ? 'var(--ink)' : 'var(--line)'}` }}>
                                    {past ? <i className="ph-bold ph-check"></i> : s.n}
                                </span>
                                <span style={{ color: on ? 'var(--ink)' : 'var(--muted)', fontWeight: on ? 600 : 400 }}>{s.label}</span>
                            </button>
                        </React.Fragment>
                    );
                })}
            </nav>
            {next && !inBasso && (
                <button onClick={() => onGo(next.id)} className="vw-next flex-none" style={{ minWidth: 0, height: 40, opacity: next.locked ? 0.45 : 1 }}>
                    <span>Avanti</span> <i className="ph ph-arrow-right"></i>
                </button>
            )}
            {!inBasso && (
                <button onClick={onMore} className="vw-chip !px-0 w-10 !h-10 justify-center flex-none" aria-label="Altro: Aiuto AI, strumenti, piano" title="Aiuto AI, strumenti, piano">
                    <i className="ph ph-dots-three-outline"></i>
                </button>
            )}
        </div>
    );
    const top = slot ? createPortal(bar, slot) : <div className="max-w-3xl mx-auto mb-3">{bar}</div>;
    if (!inBasso) return top;
    return (
        <>
            {top}
            {createPortal(
                <div className="ph-next no-print">
                    <button type="button" className="ph-next-b" onClick={() => (prev ? onGo(prev.id) : foot.exit())} aria-label={prev ? `Torna a ${prev.label}` : 'Esci dal piano'}>
                        <i className="ph ph-arrow-left"></i>
                    </button>
                    {next ? (
                        <button type="button" className="vw-next" style={{ opacity: next.locked ? 0.45 : 1 }} onClick={() => onGo(next.id)}>Avanti: {next.label} <i className="ph ph-arrow-right"></i></button>
                    ) : foot.after ? (
                        <button type="button" className="vw-next" onClick={foot.after.go}>Poi {foot.after.label} <i className="ph ph-arrow-right"></i></button>
                    ) : (
                        <button type="button" className="vw-next" onClick={foot.exit}>Fine <i className="ph ph-check"></i></button>
                    )}
                    <button type="button" className="ph-next-b" onClick={onMore} aria-label="Altro: Aiuto AI, strumenti, piano"><i className="ph ph-dots-three-outline"></i></button>
                </div>,
                foot.el
            )}
        </>
    );
};
