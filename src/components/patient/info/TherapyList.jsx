import React, { useEffect, useState } from 'react';
import { InputGroup } from '../../ui/InputGroup';
import { oggi, fmtDate } from './documentsLogic';
import { ask } from '../../ui/ask';

const COMUNI = ['Vitamina D', 'Ferro', 'Magnesio', 'Omega-3', 'Creatina', 'Proteine whey'];

// Un tasto che chiede conferma nello stesso posto: il primo tocco lo fa diventare «Confermi?».
const Interrompi = ({ onConfirm }) => {
    const [sicuro, setSicuro] = useState(false);
    useEffect(() => {
        if (!sicuro) return undefined;
        const t = setTimeout(() => setSicuro(false), 4000);
        return () => clearTimeout(t);
    }, [sicuro]);
    return (
        <button
            type="button"
            className="vw-chip !h-8 text-[12.5px] min-w-[128px] justify-center"
            style={sicuro ? { background: 'var(--ink)', color: '#fff' } : undefined}
            aria-live="polite"
            onClick={() => (sicuro ? onConfirm() : setSicuro(true))}
        >
            {sicuro ? 'Confermi?' : 'Interrompi oggi'}
        </button>
    );
};

// Elenco di integratori e farmaci con dose e date. Serve allo storico e alla Ricerca.
export const TherapyList = ({ patient, updatePatientInfo }) => {
    const [nome, setNome] = useState('');
    const list = patient.terapie || [];
    const today = oggi();
    const attive = list.filter((t) => !t.fine || t.fine >= today);
    const concluse = list.filter((t) => t.fine && t.fine < today);

    const avvia = () => !patient.terapie_dal && updatePatientInfo('terapie_dal', today);
    const save = (next) => updatePatientInfo('terapie', next);
    const set = (id, k, v) => save(list.map((t) => (t.id === id ? { ...t, [k]: v } : t)));
    const add = (n, tipo = 'Integratore') => {
        if (!n.trim()) return;
        avvia();
        save([...list, { id: Date.now(), nome: n.trim(), tipo, dose: '', inizio: today, fine: '' }]);
        if (patient.terapie_nessuna) updatePatientInfo('terapie_nessuna', false);
        setNome('');
    };

    const row = (t) => (
        <li key={t.id} className="py-3 border-t border-[color:var(--line)]">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 items-end">
                <InputGroup label="Nome" name="nome" value={t.nome} onChange={(k, v) => set(t.id, k, v)} />
                <InputGroup label="Tipo" name="tipo" options={['Integratore', 'Farmaco']} value={t.tipo} onChange={(k, v) => set(t.id, k, v)} />
                <InputGroup label="Dose" name="dose" placeholder="es. 1000 UI/die" value={t.dose} onChange={(k, v) => set(t.id, k, v)} />
                <InputGroup label="Dal" name="inizio" type="date" value={t.inizio} onChange={(k, v) => set(t.id, k, v)} />
                <InputGroup label={t.fine ? 'Al' : 'Al (in corso)'} name="fine" type="date" value={t.fine} onChange={(k, v) => set(t.id, k, v)} />
            </div>
            <div className="flex justify-end gap-2 mt-2">
                {t.fine ? (
                    <button type="button" className="vw-chip !h-8 text-[12.5px] min-w-[128px] justify-center" onClick={() => set(t.id, 'fine', '')}>
                        <i className="ph ph-arrow-counter-clockwise"></i> Riprendi
                    </button>
                ) : (
                    <Interrompi onConfirm={() => set(t.id, 'fine', today)} />
                )}
                <button type="button" className="vw-chip !h-8 text-[12.5px]" onClick={async () => (await ask(`Eliminare "${t.nome}"? Sparisce anche dallo storico: se ha solo smesso, usa "Interrompi".`)) && save(list.filter((x) => x.id !== t.id))}>
                    Elimina
                </button>
            </div>
        </li>
    );

    return (
        <div className="mt-5 pt-5 border-t border-[color:var(--line)]">
            <h4 className="font-semibold text-[15px] text-[color:var(--ink)] mb-1">Integratori e farmaci</h4>
            <p className="text-[13px] text-[color:var(--muted)] mb-3">
                {patient.terapie_dal ? `Elenco tenuto dal ${fmtDate(patient.terapie_dal)}.` : 'Aggiungi ciò che assume, oppure indica che non assume nulla.'}
            </p>
            <ul>{attive.map(row)}</ul>
            <div className="flex flex-wrap gap-2 mb-3">
                {COMUNI.filter((c) => !attive.some((t) => t.nome.toLowerCase() === c.toLowerCase())).map((c) => (
                    <button key={c} type="button" className="vw-chip !h-8 text-[12.5px]" onClick={() => add(c)}>
                        <i className="ph ph-plus"></i> {c}
                    </button>
                ))}
                {!attive.length && (
                    <button
                        type="button"
                        aria-pressed={!!patient.terapie_nessuna}
                        className="vw-chip !h-8 text-[12.5px]"
                        style={patient.terapie_nessuna ? { background: 'var(--ink)', color: '#fff' } : undefined}
                        onClick={() => {
                            avvia();
                            updatePatientInfo('terapie_nessuna', !patient.terapie_nessuna);
                        }}
                    >
                        Non assume nulla
                    </button>
                )}
            </div>
            <form
                className="flex gap-2"
                onSubmit={(e) => {
                    e.preventDefault();
                    add(nome);
                }}
            >
                <input className="fld flex-1" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Altro: scrivi il nome" aria-label="Nome di integratore o farmaco" />
                <button type="submit" className="vw-chip flex-none">
                    Aggiungi
                </button>
            </form>
            {concluse.length > 0 && (
                <details className="mt-3">
                    <summary className="cursor-pointer text-[13px] font-medium text-[color:var(--muted)]">Interrotti ({concluse.length})</summary>
                    <ul className="mt-2">{concluse.map(row)}</ul>
                </details>
            )}
        </div>
    );
};
