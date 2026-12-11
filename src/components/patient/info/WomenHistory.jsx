import React, { useEffect, useRef, useState } from 'react';
import { FieldSelect } from '../../ui/FieldSelect';
import { DEFAULT_RANGE_EMATO } from '../../../logic/db_defaults';
import { SITUAZIONI, ricostruisci } from '../../../logic/womenStatus';
import { fmtDate } from './documentsLogic';

const PESO = 'Peso';

// ⓘ: la spiegazione compare solo se richiesta
export const Info = ({ text }) => {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Cosa vuol dire" title="Cosa vuol dire" className="flex-none text-[18px] leading-none text-[color:var(--muted)]">
                <i className="ph ph-info"></i>
            </button>
            {open && <p className="order-last basis-full text-[12.5px] font-normal text-[color:var(--ink)]">{text}</p>}
        </>
    );
};

const COL = 160; // larghezza minima di una visita
const num = (x) => parseFloat(String(x ?? '').replace(',', '.'));
const it = (n) => n.toLocaleString('it-IT', { maximumFractionDigits: 2 });

// Linea del tempo: il valore scelto (peso o un esame) e sotto la situazione di ogni visita.
export const WomenHistory = ({ patient, updatePatientInfo }) => {
    const [param, setParam] = useState(PESO);
    const [modifica, setModifica] = useState(null); // visita di cui si sta scegliendo la situazione
    const scroll = useRef(null);
    const visite = [...(patient.visite || [])].sort((a, b) => String(a.data).localeCompare(String(b.data)));
    const n = visite.length;
    useEffect(() => {
        if (scroll.current) scroll.current.scrollLeft = scroll.current.scrollWidth; // si parte dall'ultima visita
    }, [n]);
    if (n < 2) return null; // con una visita sola non c'è nulla da confrontare

    const esami = Object.entries(DEFAULT_RANGE_EMATO).filter(([k]) => visite.some((v) => v.dettagli?.[k]));
    const key = esami.find(([, c]) => c.label === param)?.[0];
    const unit = key ? DEFAULT_RANGE_EMATO[key].unit : 'kg';
    const valori = visite.map((v) => num(key ? v.dettagli?.[key] : v.peso));
    const noti = valori.filter(Number.isFinite);
    const min = Math.min(...noti);
    const max = Math.max(...noti);
    const x = (i) => ((i + 0.5) / n) * 100;
    const y = (val) => (max === min ? 55 : 82 - ((val - min) / (max - min)) * 46); // % dall'alto
    const punti = valori.map((val, i) => (Number.isFinite(val) ? `${x(i)},${y(val)}` : null)).filter(Boolean);
    const diff = noti.length > 1 ? Math.round((noti[noti.length - 1] - noti[0]) * 100) / 100 : null;
    const set = (id, label) => updatePatientInfo('visite', patient.visite.map((v) => (v.id === id ? { ...v, dettagli: ricostruisci(v.dettagli, label) } : v)));

    return (
        <section className="mt-4 rounded-2xl border border-[color:var(--line)] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-[12rem] flex flex-wrap items-center gap-2">
                    <h5 className="text-[14px] font-semibold text-[color:var(--ink)]">Ciclo e valori nel tempo</h5>
                    <Info text="Serve a vedere se un cambio del ciclo coincide con un cambio di peso o di un esame. La situazione scelta in alto viene salvata in ogni nuova visita; per le visite passate in cui manca puoi aggiungerla sotto la data." />
                    <p className="basis-full text-[12.5px] text-[color:var(--muted)]">
                        {diff === null ? `${param}: serve un secondo valore per il confronto` : `${param}: ${diff > 0 ? '+' : diff < 0 ? '-' : ''}${it(Math.abs(diff))} ${unit} dal primo all'ultimo valore`}
                    </p>
                </div>
                <div className="w-48">
                    <FieldSelect label="Valore nel grafico" value={param} options={[PESO, ...esami.map(([, c]) => c.label)]} onChange={setParam} />
                </div>
            </div>

            <div ref={scroll} className="overflow-x-auto mt-3">
                <div style={{ minWidth: n * COL }}>
                    <div className="relative h-28" aria-hidden="true">
                        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                            <polyline points={punti.join(' ')} fill="none" stroke="var(--ink)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                        </svg>
                        {valori.map(
                            (val, i) =>
                                Number.isFinite(val) && (
                                    <React.Fragment key={visite[i].id}>
                                        <span className="absolute w-2.5 h-2.5 rounded-full bg-[color:var(--ink)] -translate-x-1/2 -translate-y-1/2" style={{ left: `${x(i)}%`, top: `${y(val)}%` }}></span>
                                        <span className="absolute -translate-x-1/2 whitespace-nowrap text-[15px] font-semibold text-[color:var(--ink)]" style={{ left: `${x(i)}%`, top: `calc(${y(val)}% - 30px)` }}>
                                            {it(val)} <small className="font-normal text-[12px]">{unit}</small>
                                        </span>
                                    </React.Fragment>
                                )
                        )}
                    </div>
                    <ol className="grid border-t border-[color:var(--line)]" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
                        {visite.map((v, i) => (
                            <li key={v.id} className="px-1.5 pt-2 pb-1 text-center">
                                <span className="block text-[12.5px] font-medium text-[color:var(--ink)] mb-1.5">
                                    {fmtDate(v.data)}
                                    <span className="sr-only">{Number.isFinite(valori[i]) ? `, ${param} ${it(valori[i])} ${unit}` : ''}</span>
                                </span>
                                {modifica === v.id ? (
                                    <FieldSelect label={`Situazione del ${fmtDate(v.data)}`} value={v.dettagli?.sf_situazione || ''} options={['', ...SITUAZIONI.map((s) => s.label)]} onChange={(l) => { setModifica(null); if (l !== (v.dettagli?.sf_situazione || '')) set(v.id, l); }} />
                                ) : v.dettagli?.sf_situazione ? (
                                    <span className="block text-[14px] font-semibold text-[color:var(--ink)]">
                                        {v.dettagli.sf_situazione}
                                        {/* si corregge solo ciò che è stato aggiunto a mano */}
                                        {v.dettagli.sf_ricostruito && (
                                            <button type="button" onClick={() => setModifica(v.id)} aria-label={`Correggi la situazione del ${fmtDate(v.data)}`} title="Correggi" className="ml-1.5 text-[color:var(--muted)]">
                                                <i className="ph ph-pencil-simple"></i>
                                            </button>
                                        )}
                                    </span>
                                ) : (
                                    <button type="button" onClick={() => setModifica(v.id)} aria-label={`Aggiungi la situazione del ${fmtDate(v.data)}`} className="vw-chip !h-8 text-[12.5px]">
                                        <i className="ph ph-plus"></i> Ciclo
                                    </button>
                                )}
                                {v.dettagli?.sf_regolarita && <span className="block text-[12px] text-[color:var(--muted)]">{v.dettagli.sf_regolarita}</span>}
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </section>
    );
};
