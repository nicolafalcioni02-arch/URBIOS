import React, { useLayoutEffect, useRef, useState } from 'react';
import { Button } from 'glisse';
import { ArchiveStatusChip } from '../../../components/archive/ArchiveStatusChip';
import { docsSummary } from '../../../components/patient/info/documentsLogic';
import { isExample } from '../../../storage/example/example';
import { haDati } from '../../../connect/scambio/letture';
import { daLeggere } from '../../../connect/scambio/smista';

const TABS = [
    { id: 'info', label: 'Anagrafica', icon: 'ph-user' },
    { id: 'history', label: 'Storico', icon: 'ph-clock-counter-clockwise' },
    { id: 'visit', label: 'Nuova visita', icon: 'ph-plus-circle' },
    { id: 'app', label: 'Dall’app', icon: 'ph-device-mobile' },
];

// Telefono: barra sottile con indietro, nome e due azioni; le schede vanno nella barra in basso (PatientDetail).
const PatientNavMobile = ({ onBack, patient, status, view, readOnly, onAi, printButton, onCloseVisit }) => {
    const inVisit = view === 'visit';
    return (
        <header className="m-nav is-solid" data-paziente={patient.id} data-vista={view}>
            <div className="m-nav-side">
                {inVisit ? (
                    <Button className="m-gbtn-text" onClick={onCloseVisit} aria-label="Esci dalla visita" icon={<i className="ph ph-caret-left"></i>}>Esci</Button>
                ) : null /* «Pazienti» sta nella barra in basso */}
            </div>
            <span className="m-nav-title is-on">
                {inVisit ? 'Nuova visita' : `${patient.nome} ${patient.cognome}`}
                <span className="m-nav-sub">{inVisit ? `${patient.nome} ${patient.cognome}` : readOnly ? 'Caso dimostrativo' : status}</span>
            </span>
            <div className="m-nav-side end">
                <ArchiveStatusChip orb />
                {printButton}
                {onAi && !readOnly && (
                    <Button className="m-gbtn" onClick={onAi} aria-label="URBIOS AI" icon={<i className="ph ph-chat-circle-text"></i>} />
                )}
            </div>
        </header>
    );
};

export const PatientHeader = ({ onBack, patient, setView, status, view, readOnly = false, onAi, widgets, printButton = null, compact = false, onCloseVisit }) => {
    if (compact) return <PatientNavMobile {...{ onBack, patient, status, view, readOnly, onAi, printButton, onCloseVisit }} />;
    return <PatientHeaderFull {...{ onBack, patient, setView, status, view, readOnly, onAi, widgets, printButton }} />;
};

const PatientHeaderFull = ({ onBack, patient, setView, status, view, readOnly = false, onAi, widgets, printButton = null }) => {
    const wrap = useRef(null);
    const [pill, setPill] = useState({ left: 0, width: 0, ready: false });

    // la pillola scura scivola sotto la scheda attiva
    useLayoutEffect(() => {
        const measure = () => {
            const el = wrap.current && wrap.current.querySelector(`[data-tab="${view}"]`);
            if (el && el.offsetWidth > 0) setPill({ left: el.offsetLeft, width: el.offsetWidth, ready: true });
        };
        measure();
        // si ricalcola quando cambia la misura dei bottoni (font caricati, finestra ridimensionata)
        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
        if (ro && wrap.current) {
            ro.observe(wrap.current);
            wrap.current.querySelectorAll('[data-tab]').forEach((b) => ro.observe(b));
        }
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
        window.addEventListener('resize', measure);
        return () => {
            if (ro) ro.disconnect();
            window.removeEventListener('resize', measure);
        };
    }, [view]);

    // sui telefoni la scheda attiva resta visibile nella riga che scorre
    useLayoutEffect(() => {
        const el = wrap.current && wrap.current.querySelector(`[data-tab="${view}"]`);
        if (el && el.scrollIntoView) el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    }, [view]);

    const active = status === 'Attivo';
    // puntino sulla scheda Anagrafica finche' manca qualche firma
    const docsPending = !readOnly && !docsSummary(patient).completo;

    return (
        <div data-paziente={patient.id} data-vista={view} className="ph-head bg-[var(--paper)]/90 backdrop-blur-xl border-b border-[color:var(--line)] px-4 sm:px-8 py-3 sm:py-4 sticky top-0 z-30 flex flex-col lg:grid lg:grid-cols-[1fr_auto_1fr] items-stretch lg:items-center flex-none gap-3 sm:gap-4">
            <div className="ph-head-id flex items-center gap-3 w-full lg:w-auto min-w-0">
                <button onClick={onBack} className="nav-back vw-chip !px-0 w-10 !h-10 justify-center flex-none" aria-label="Torna ai pazienti">
                    <i className="ph ph-caret-left"></i>
                </button>
                <div className="min-w-0">
                    <h2 className="text-[19px] sm:text-[22px] font-semibold leading-tight text-[color:var(--ink)] truncate">
                        {patient.nome} {patient.cognome}
                        {isExample(patient) && <span className="ex-badge" title="Paziente di esempio: le modifiche non si salvano">Esempio</span>}
                    </h2>
                    <p className="flex items-center gap-2 text-[13px] text-[color:var(--muted)]">
                        <span className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full" style={{ background: active ? 'var(--ok)' : '#B5B3AE' }}></span>
                            {status}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{isExample(patient) ? 'esempio · non si salva' : `n. ${patient.id}`}</span>
                        {readOnly && (
                            <span className="ml-1 px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: 'var(--ink)', color: '#fff' }}>
                                Caso dimostrativo
                            </span>
                        )}
                    </p>
                </div>
            </div>

            <div ref={wrap} className="ph-head-tabs relative flex p-1 rounded-full bg-[color:var(--soft)] overflow-x-auto max-w-full no-scrollbar lg:justify-self-center">
                <span
                    className="absolute top-1 bottom-1 rounded-full bg-[color:var(--ink)]"
                    style={{
                        left: pill.left,
                        width: pill.width,
                        opacity: pill.ready ? 1 : 0,
                        transition: 'left .45s var(--ease), width .45s var(--ease), opacity .2s',
                    }}
                />
                {TABS.filter((tab) => tab.id !== 'app' || !readOnly || haDati(patient.dallApp)).map((tab) => (
                    <button
                        key={tab.id}
                        data-tab={tab.id}
                        onClick={() => setView(tab.id)}
                        className={`relative z-10 flex flex-1 lg:flex-none items-center justify-center gap-2 px-3.5 sm:px-5 py-2 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors duration-300 ${view === tab.id ? 'text-white' : 'text-[color:var(--muted)] hover:text-[color:var(--ink)]'}`}
                    >
                        <i className={`ph ${tab.icon} text-[17px]`}></i>
                        {tab.label}
                        {tab.id === 'info' && docsPending && <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--warn)' }} title="Documenti da firmare"></span>}
                        {tab.id === 'app' && !readOnly && daLeggere(patient) && <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--accent)' }} title="Novità dall’app"></span>}
                    </button>
                ))}
            </div>

            <div className="flex items-center justify-end gap-2 min-w-0">
            <ArchiveStatusChip orb />
            {printButton}
            {widgets && (
                <div className="flex items-center gap-1.5 flex-none max-[1359px]:hidden">
                    {!widgets.hidden && (
                        <button className="vw-chip !px-0 w-10 !h-10 justify-center" onClick={widgets.toggleEdit} title="Modifica i widget laterali (tieni premuto su un widget per fare lo stesso)" aria-label="Modifica i widget">
                            <i className={`ph ${widgets.editing ? 'ph-check' : 'ph-squares-four'}`}></i>
                        </button>
                    )}
                    <button className="vw-chip !px-0 w-10 !h-10 justify-center" onClick={widgets.toggleHidden} title={widgets.hidden ? 'Mostra i widget' : 'Nascondi i widget (più spazio al contenuto)'} aria-label={widgets.hidden ? 'Mostra i widget' : 'Nascondi i widget'}>
                        <i className={`ph ${widgets.hidden ? 'ph-eye' : 'ph-eye-slash'}`}></i>
                    </button>
                </div>
            )}

            {onAi && !readOnly && (
                <button onClick={onAi} className="vw-chip justify-center flex-none" style={{ background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' }}>
                    <i className="ph ph-chat-circle-text"></i> URBIOS AI
                </button>
            )}
            </div>
        </div>
    );
};
