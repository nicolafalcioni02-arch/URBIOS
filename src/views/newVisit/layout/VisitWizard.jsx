import React, { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NavSlot } from '../../../stile/PatientNav';
import { countFilled } from '../data/visitSections';
import { useCompact } from '../../../hooks/useCompact';

// Cornice dei rilievi di Nuova Visita: una sezione per schermata, indicatore di avanzamento in alto
// e barra Indietro / Avanti sempre ancorata in basso. Il contenuto dei passi arriva da `renderStep`.
export const VisitWizard = ({ patient, visitDraft, sections: SECTIONS, title, step, setStep, onPreview, onAnalysis, onSave, onChangeMode, renderStep }) => {
    const [dir, setDir] = useState('fwd');
    const topRef = useRef(null);
    const navSlot = useContext(NavSlot);
    const railRef = useRef(null);

    const counts = useMemo(() => SECTIONS.map((s) => countFilled(s, visitDraft, patient)), [SECTIONS, visitDraft, patient]);
    // sul telefono un gruppo di riquadri alla volta (quelli con data-gruppo), scelto in fondo col pollice
    const compact = useCompact(639);
    const corpoRef = useRef(null);
    const [gruppi, setGruppi] = useState([]);
    const [scelto, setScelto] = useState({ step: 0, nome: null });
    const gruppo = scelto.step === step && gruppi.includes(scelto.nome) ? scelto.nome : gruppi[0];
    useLayoutEffect(() => {
        const els = compact && corpoRef.current ? [...corpoRef.current.querySelectorAll('[data-gruppo]')] : [];
        const nomi = [...new Set(els.map((e) => e.dataset.gruppo))];
        const attivo = scelto.step === step && nomi.includes(scelto.nome) ? scelto.nome : nomi[0];
        els.forEach((e) => e.toggleAttribute('data-via', nomi.length > 1 && e.dataset.gruppo !== attivo));
        if (nomi.join() !== gruppi.join()) setGruppi(nomi);
    });
    const apriGruppo = (nome) => {
        setScelto({ step, nome });
        // i grafici si ridisegnano sulla misura nuova solo quando cambia la finestra
        requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
        topRef.current?.closest('.overflow-y-auto')?.scrollTo({ top: 0 });
    };

    const current = SECTIONS[step];
    const isLast = step === SECTIONS.length - 1;

    const go = (i) => {
        if (i < 0 || i >= SECTIONS.length || i === step) return;
        setDir(i > step ? 'fwd' : 'back');
        setStep(i);
    };

    // ad ogni cambio di passo si riparte dall'alto
    useEffect(() => {
        const box = topRef.current && topRef.current.closest('.overflow-y-auto');
        if (box) box.scrollTo({ top: 0, behavior: 'smooth' });
    }, [step]);

    // il passo attivo resta intero nella barra (il nome si apre dopo lo scatto, quindi si ricentra a fine animazione)
    useEffect(() => {
        const rail = railRef.current;
        const el = rail && rail.querySelector('.is-active');
        if (!el) return undefined;
        const fit = () => {
            const over = el.offsetLeft + el.offsetWidth + 12 - (rail.scrollLeft + rail.clientWidth);
            const under = rail.scrollLeft - (el.offsetLeft - 12);
            if (over > 0) rail.scrollTo({ left: rail.scrollLeft + over, behavior: 'smooth' });
            else if (under > 0) rail.scrollTo({ left: rail.scrollLeft - under, behavior: 'smooth' });
        };
        fit();
        const t = setTimeout(fit, 480);
        return () => clearTimeout(t);
    }, [step]);

    return (
        <div className="visit-wizard max-w-5xl mx-auto w-full px-4 md:px-8 pt-4 md:pt-6 overflow-x-clip flex flex-col" style={{ minHeight: '100%' }} ref={topRef}>
            {navSlot && createPortal(
                <>
                    {SECTIONS.map((s, i) => (
                        <button key={s.id} className={`pn-sub ${i === step ? 'on' : ''} ${i === SECTIONS.length - 1 ? 'last' : ''}`} onClick={() => go(i)}>{s.short}</button>
                    ))}
                    <button className="pn-change" onClick={onChangeMode}>Cambia tipo di visita</button>
                </>,
                navSlot
            )}
            {/* Passi a sinistra, Analisi e Anteprima a destra: il passo attivo si allarga e mostra il nome */}
            <nav className="vw-steps sticky top-0 z-30 -mx-4 md:-mx-8 px-4 md:px-8 py-2.5 mb-5 flex items-center gap-3 rise" aria-label="Passi della visita">
                <button onClick={onChangeMode} className="vw-chip !px-0 w-10 !h-10 justify-center flex-none" aria-label="Torna a Che visita è" title="Torna a Che visita è">
                    <i className="ph ph-arrow-left"></i>
                </button>
                <div ref={railRef} className="vw-rail flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 flex-1 relative">
                    {SECTIONS.map((s, i) => {
                        const active = i === step;
                        const done = counts[i] > 0;
                        return (
                            <button key={s.id} onClick={() => go(i)} className={`vw-step ${active ? 'is-active' : ''} ${done ? 'is-done' : ''}`} aria-current={active ? 'step' : undefined}>
                                <span className="vw-step-dot">{done && !active ? <i className="ph-bold ph-check text-[11px]"></i> : i + 1}</span>
                                <span className="vw-step-label">{s.short}</span>
                            </button>
                        );
                    })}
                </div>
                <div className="flex gap-2 flex-none">
                    <button onClick={onAnalysis} className="vw-chip" title="Analisi clinica">
                        <i className="ph ph-sparkle"></i>
                        <span className="hidden sm:inline">Analisi</span>
                    </button>
                    <button onClick={onPreview} className="vw-chip" title="Anteprima del report">
                        <i className="ph ph-file-text"></i>
                        <span className="hidden sm:inline">Anteprima</span>
                    </button>
                </div>
            </nav>

            {/* Titolo del passo */}
            <div key={`h-${current.id}`} className={dir === 'fwd' ? 'step-fwd' : 'step-back'}>
                <h2 className="text-[26px] sm:text-[32px] leading-[1.08] font-semibold tracking-[-0.04em] text-[color:var(--ink)]">{current.title}</h2>
                <p className="text-[14px] text-[color:var(--muted)] mt-1.5 mb-5 max-w-xl">
                    {current.hint}
                    {counts[step] > 0 && <span className="vw-filled">{counts[step]} compilati</span>}
                </p>
            </div>

            {/* Contenuto */}
            <div key={current.id} ref={corpoRef} className={`flex-1 ${dir === 'fwd' ? 'step-fwd' : 'step-back'}`}>
                {renderStep(current.id)}
            </div>

            {/* Barra di navigazione: sempre in fondo alla schermata */}
            <div className="visit-bar sticky bottom-0 z-30 -mx-4 md:-mx-8 px-4 md:px-8 pt-3 mt-8" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
                {compact && gruppi.length > 1 && (
                    <div className="ph-parti" role="tablist" aria-label="Parti del passo">
                        {gruppi.map((g) => (
                            <button key={g} type="button" role="tab" aria-selected={g === gruppo} className={g === gruppo ? 'on' : ''} onClick={() => apriGruppo(g)}>{g}</button>
                        ))}
                    </div>
                )}
                <div className="vw-progress" aria-hidden="true">
                    <span style={{ width: `${((step + 1) / SECTIONS.length) * 100}%` }}></span>
                </div>
                <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
                    {/* Indietro dal primo passo torna alla scelta di che visita è */}
                    <button
                        onClick={() => (step === 0 ? onChangeMode && onChangeMode() : go(step - 1))}
                        disabled={step === 0 && !onChangeMode}
                        className="vw-back is-strong"
                        aria-label={step === 0 ? 'Torna alla scelta del tipo di visita' : 'Passo precedente'}
                        title={step === 0 ? 'Torna a scegliere che visita è' : undefined}
                    >
                        <i className="ph ph-arrow-left"></i>
                        <span>Indietro</span>
                    </button>
                    <span className="hidden sm:block text-center leading-tight min-w-0">
                        <span className="block text-[14px] font-semibold text-[color:var(--ink)] truncate">{title}</span>
                        <span className="block text-[12.5px] text-[color:var(--muted)]">
                            Passo {step + 1} di {SECTIONS.length}
                        </span>
                    </span>
                    {isLast ? (
                        <button onClick={onSave} className="vw-next vw-save">
                            <i className="ph-bold ph-check"></i>
                            <span>Salva visita</span>
                        </button>
                    ) : (
                        <button onClick={() => go(step + 1)} className="vw-next">
                            <span>Avanti</span>
                            <i className="ph ph-arrow-right"></i>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
