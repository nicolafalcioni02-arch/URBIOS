import React, { useState } from 'react';
import { InputGroup, TextAreaGroup } from '../../ui/InputGroup';
import { ask } from '../../ui/ask';
import { WomenHistory, Info } from './WomenHistory';
import { SITUAZIONI, REGOLARITA, situazione, campiPer } from '../../../logic/womenStatus';
import { SCHEDE, GRADI, grado, sintomiExtra } from '../../../logic/womenClinical';

// Scheda clinica per il professionista: in alto la situazione, sotto una parte alla volta.
// Le voci preimpostate stanno in logic/womenClinical.js; in ogni parte se ne possono aggiungere di proprie.
const STORIA_NOTE = [
    ['f_patologie_gin', 'Patologie ginecologiche', 'PCOS, endometriosi, fibromi, isterectomia...'],
    ['f_ormoni', 'Ormoni e tiroide', 'Terapie e referti precedenti'],
    ['f_gravidanze_note', 'Gravidanze passate e post-partum', 'Diabete gestazionale, preeclampsia, cesareo, aborti...'],
    ['f_controlli', 'Controlli e screening', 'Pap test, ecografia, mammografia...'],
];
const STORIA = ['f_menarca', 'f_gravidanze', ...STORIA_NOTE.map(([k]) => k)];
// testi scritti con la scheda di prima: si mostrano solo se contengono qualcosa
const PRECEDENTI = [
    ['f_sintomi', 'Sintomi (appunti precedenti)'],
    ['f_amenorrea_note', 'Amenorrea (appunti precedenti)'],
];

const Chip = ({ on, onClick, children }) => (
    <button type="button" aria-pressed={on} onClick={onClick} className="vw-chip justify-center text-[13.5px]" style={on ? { background: 'var(--ink)', borderColor: 'var(--ink)', color: '#fff' } : undefined}>
        {children}
    </button>
);

// riga "scrivi e aggiungi"
const Aggiungi = ({ placeholder, onAdd }) => {
    const [v, setV] = useState('');
    return (
        <form
            className="flex gap-2 mt-3"
            onSubmit={(e) => {
                e.preventDefault();
                if (v.trim()) onAdd(v.trim());
                setV('');
            }}
        >
            <input className="fld flex-1" value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
            <button type="submit" className="vw-chip flex-none">
                <i className="ph ph-plus"></i> Aggiungi
            </button>
        </form>
    );
};

const Togli = ({ nome, onClick }) => (
    <button type="button" className="vw-chip !h-9 !px-3 flex-none" onClick={() => ask(`Togliere «${nome}»?`).then((ok) => ok && onClick())} aria-label={`Togli ${nome}`}>
        <i className="ph ph-x"></i>
    </button>
);

export const WomenHealth = ({ patient, updatePatientInfo }) => {
    const [tab, setTab] = useState('dati');
    const [nota, setNota] = useState(null); // sintomo con la nota aperta
    const s = situazione(patient);
    const scheda = SCHEDE[s];
    const u = updatePatientInfo;
    const extra = patient.f_extra || [];
    const sint = patient.f_sint || {};
    const noteSint = patient.f_sint_note || {};

    const field = (c) => (
        <div key={c.name}>
            <InputGroup {...c} value={patient[c.name]} onChange={u} />
            {c.hint && <p className="text-[12px] text-[color:var(--muted)] mt-1">{c.hint}</p>}
        </div>
    );
    const area = ([name, label, placeholder]) => <TextAreaGroup key={name} name={name} label={label} placeholder={placeholder} rows={2} value={patient[name]} onChange={u} />;
    const togliSintomo = (nome) => {
        const next = { ...sint };
        delete next[nome];
        u('f_sint', next);
    };
    const suoi = sintomiExtra(patient);
    const storiaPiene = STORIA.filter((k) => String(patient[k] || '').trim()).length;

    const nomiSintomi = scheda ? [...new Set([...scheda.sintomi, ...suoi])] : [];
    const pieno = (v) => String(v ?? '').trim() !== '';
    const schede = [
        ...(scheda
            ? [
                  ['dati', 'Dati', `${scheda.campi.filter((c) => pieno(patient[c.name])).length}/${scheda.campi.length}`],
                  ['sintomi', 'Sintomi', nomiSintomi.filter((x) => grado(patient, x) > 0).length || ''],
              ]
            : []),
        ['storia', 'Storia e note', storiaPiene || ''],
    ];
    const aperta = schede.some(([id]) => id === tab) ? tab : schede[0][0];

    return (
        <div className="mt-5 pt-5 border-t border-[color:var(--line)]">
            <div className="flex flex-wrap items-center gap-2">
                <h4 className="font-semibold text-[17px] text-[color:var(--ink)]">Salute femminile</h4>
                <Info key={s} text={scheda ? scheda.def : 'Scegli la situazione attuale: compaiono i dati da rilevare e i sintomi.'} />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mt-3" role="group" aria-label="Situazione attuale">
                {SITUAZIONI.map((x) => (
                    <Chip key={x.id} on={s === x.id} onClick={() => Object.entries(campiPer(patient, x.id)).forEach(([k, v]) => u(k, v))}>
                        {x.label}
                    </Chip>
                ))}
            </div>
            {s === 'ciclo' && (
                <div className="flex flex-wrap items-center gap-2 mt-3">
                    <span className="fld-label !mb-0 mr-1">Regolarità</span>
                    {REGOLARITA.map((r) => (
                        <Chip key={r} on={patient.f_stato_ciclo === r} onClick={() => u('f_stato_ciclo', r)}>
                            {r}
                        </Chip>
                    ))}
                </div>
            )}

            <div className="mt-5 flex items-center gap-2">
                <div className="vw-seg whitespace-nowrap overflow-x-auto min-w-0">
                    {schede.map(([id, nome, conta]) => (
                        <button key={id} type="button" aria-pressed={aperta === id} className={aperta === id ? 'is-on' : ''} onClick={() => setTab(id)}>
                            {nome}
                            {conta !== '' && <small className="font-normal opacity-70">{conta}</small>}
                        </button>
                    ))}
                </div>
            </div>

            <div className="mt-3 rounded-2xl border border-[color:var(--line)] p-4" key={`${s}-${aperta}`}>
                {aperta === 'dati' && (
                    <>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-start">{scheda.campi.map(field)}</div>
                        {extra.map((x) => (
                            <div key={x.id} className="flex items-end gap-2 mt-3">
                                <div className="flex-1">
                                    <InputGroup label={x.nome} name={x.nome} value={x.valore} onChange={(_, v) => u('f_extra', extra.map((y) => (y.id === x.id ? { ...y, valore: v } : y)))} />
                                </div>
                                <Togli nome={x.nome} onClick={() => u('f_extra', extra.filter((y) => y.id !== x.id))} />
                            </div>
                        ))}
                        <Aggiungi placeholder="Altro dato (es. AMH, spessore endometriale)" onAdd={(nome) => !extra.some((x) => x.nome === nome) && u('f_extra', [...extra, { id: Date.now(), nome, valore: '' }])} />
                    </>
                )}

                {aperta === 'sintomi' && (
                    <>
                        {nomiSintomi.map((nome, i) => (
                            <div key={nome} className={`flex flex-wrap items-center justify-between gap-2 py-2 ${i ? 'border-t border-[color:var(--line)]' : ''}`}>
                                <span className="text-[14px] font-medium text-[color:var(--ink)]">{nome}</span>
                                <span className="flex items-center gap-2">
                                    <span className="vw-seg" role="group" aria-label={nome}>
                                        {GRADI.map((g, n) => (
                                            <button key={g} type="button" aria-pressed={grado(patient, nome) === n} className={grado(patient, nome) === n ? 'is-on' : ''} onClick={() => u('f_sint', { ...sint, [nome]: n })}>
                                                {g}
                                            </button>
                                        ))}
                                    </span>
                                    <button type="button" onClick={() => setNota(nota === nome ? null : nome)} aria-expanded={nota === nome} aria-label={`Nota su ${nome}`} title="Nota" className="vw-chip !h-9 !px-3 flex-none" style={nota === nome || pieno(noteSint[nome]) ? { background: 'var(--ink)', borderColor: 'var(--ink)', color: '#fff' } : undefined}>
                                        <i className="ph ph-note-pencil"></i>
                                    </button>
                                    {suoi.includes(nome) && <Togli nome={nome} onClick={() => togliSintomo(nome)} />}
                                </span>
                                {nota === nome && (
                                    <div className="basis-full">
                                        <TextAreaGroup name={nome} rows={2} placeholder={`Nota su ${nome.toLowerCase()}...`} value={noteSint[nome]} onChange={(_, v) => v !== (noteSint[nome] || '') && u('f_sint_note', { ...noteSint, [nome]: v })} />
                                    </div>
                                )}
                            </div>
                        ))}
                        <Aggiungi placeholder="Altro sintomo" onAdd={(nome) => grado(patient, nome) === undefined && u('f_sint', { ...sint, [nome]: 1 })} />
                    </>
                )}

                {aperta === 'storia' && (
                    <>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {field({ name: 'f_menarca', label: 'Menarca (età)', type: 'number', unit: 'anni' })}
                            {field({ name: 'f_gravidanze', label: 'Gravidanze / parti', placeholder: 'es. G2 P1' })}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">{[...STORIA_NOTE, ...PRECEDENTI.filter(([k]) => pieno(patient[k]))].map(area)}</div>
                        <div className="mt-4">{area(['f_note', 'Note libere', 'Qualsiasi altra cosa utile...'])}</div>
                    </>
                )}
            </div>

            <WomenHistory patient={patient} updatePatientInfo={updatePatientInfo} />
        </div>
    );
};
