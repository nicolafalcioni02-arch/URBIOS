import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { cloneWeeks, isBlankPlan } from '../logic/trainingModel';
import { bookEntryFrom, schedaFromBook, schedaTitle } from './trainingGuidedLogic';
import { Info } from '../tools/ui';
import { BOOK_SEED, BOOK_EXTRAS } from '../logic/bookSeed';

// Aspetto Nuovo: libro delle schede. Si sceglie la categoria, poi la scheda, poi cosa farne.
const KINDS = [['programmi', 'Programmi', 'Più settimane, pronti da usare'], ['sedute', 'Sedute singole', 'Un solo allenamento'], ['sport', 'Sport', 'Preparazione in palestra'], ['casi', 'Casi particolari', 'Dolori, patologie, gravidanza']];
const isEmptyDay = (weeks, k) => weeks.every((w) => !(w.days[k]?.exercises || []).some((e) => e.name));

export const BookNuovo = ({ patient, header, weeks, book, setBook, setWeeks, loadScheda, onClose }) => {
    const [q, setQ] = useState('');
    const [id, setId] = useState(null);
    const [name, setName] = useState(header.titolo || '');
    const [done, setDone] = useState('');
    const [saving, setSaving] = useState(false);
    const [sure, setSure] = useState('');

    const [kind, setKind] = useState('programmi');
    // quelle salvate da chi usa il programma vengono prima; quelle di serie non si eliminano
    const all = [...book, ...BOOK_SEED, ...BOOK_EXTRAS];
    const groupOf = (e) => e.group || (e.single ? 'sedute' : 'programmi');
    const list = all.filter((e) => groupOf(e) === kind && e.name.toLowerCase().includes(q.trim().toLowerCase()));
    const entry = list.find((e) => e.id === id) || list[0];
    const hasPlan = !isBlankPlan(weeks);

    const save = () => {
        const existing = book.find((e) => e.name.toLowerCase() === name.trim().toLowerCase());
        const next = bookEntryFrom({ id: existing?.id, name: name.trim() || schedaTitle(header), note: existing?.note || '', header, weeks });
        setBook((prev) => (existing ? prev.map((e) => (e.id === existing.id ? next : e)) : [next, ...prev]));
        setId(next.id);
        setDone(`“${next.name}” salvata nel libro.`);
    };
    // la seduta entra al posto della prima vuota, altrimenti in coda; settimana per settimana
    const addSession = (k) => {
        setWeeks((prev) => {
            const count = Math.max(...prev.map((w) => w.days.length), 0);
            let at = 0;
            while (at < count && !isEmptyDay(prev, at)) at++;
            return prev.map((w, i) => {
                const src = cloneWeeks([entry.weeks[Math.min(i, entry.weeks.length - 1)]])[0].days[k];
                if (!src) return w;
                const days = [...w.days];
                days[at] = src;
                return { ...w, days };
            });
        });
        setDone(`Seduta “${entry.weeks[0].days[k].title || k + 1}” aggiunta alla scheda.`);
    };
    const confirmThen = (key, run) => () => (sure === key ? run() : setSure(key));

    const pick = (e) => {
        setId(e.id);
        setSure('');
        setDone('');
    };
    const single = entry?.single;
    const facts = entry ? (single ? [`${entry.weeks[0].days[0].exercises.length} esercizi`] : [`${entry.weeks.length} settimane`, `${entry.weeks[0].days.length} sedute a settimana`]) : [];
    if (entry?.livello) facts.push(`Livello ${entry.livello}`);
    const alerts = entry?.alerts || {};
    const who = patient?.nome || 'il paziente';

    return createPortal(
        <div className="t-modal-overlay" style={{ display: 'flex', zIndex: 25000 }} onClick={onClose}>
            <div className="t-modal-card nv-pr nv-book" onClick={(e) => e.stopPropagation()}>
                <header className="nv-an-head">
                    <div>
                        <h2>
                            Libro delle schede <Info label="Cos’è" text="Allenamenti pronti da riusare con qualsiasi persona. Quelli che salvi tu non contengono nome né massimali." />
                        </h2>
                        <p>Scegli cosa cerchi, apri una voce e aggiungila.</p>
                    </div>
                    <button type="button" className="t-icon-btn" onClick={onClose} aria-label="Chiudi">
                        <i className="ph-bold ph-x"></i>
                    </button>
                </header>

                <div className="nv-book-kinds" role="tablist" aria-label="Categoria">
                    {KINDS.map(([k, l, help]) => (
                        <button key={k} type="button" role="tab" aria-selected={kind === k} className={kind === k ? 'on' : ''} onClick={() => { setKind(k); setId(null); setQ(''); setSure(''); setDone(''); }}>
                            <b>{l}</b>
                            <span>{help}</span>
                        </button>
                    ))}
                </div>

                <div className="nv-book-body">
                    <aside>
                        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca per nome" aria-label="Cerca nel libro" />
                        <div>
                            {list.map((e) => (
                                <button key={e.id} type="button" className={entry?.id === e.id ? 'on' : ''} onClick={() => pick(e)}>
                                    {e.name}
                                    {!e.seed && <small>salvata da te</small>}
                                </button>
                            ))}
                            {!list.length && <p className="nv-tool-note">Niente con questo nome.</p>}
                        </div>
                    </aside>

                    {entry && (
                        <section key={entry.id}>
                            <h3>{entry.name}</h3>
                            <p className="nv-book-facts">{facts.map((f) => <span key={f}>{f}</span>)}</p>
                            {(alerts['Da evitare'] || alerts['Fermarsi se']) && (
                                <div className="nv-book-alerts">
                                    {['Da evitare', 'Fermarsi se'].map((k) => alerts[k] && <div key={k}><b>{k}</b>{alerts[k]}</div>)}
                                </div>
                            )}
                            <div className="nv-book-days">
                                {entry.weeks[0].days.map((d, k) => {
                                    const exs = d.exercises.filter((x) => x.name);
                                    return (
                                        <article key={d.id}>
                                            <header>
                                                <b>{d.title || `Seduta ${k + 1}`}</b>
                                                {!single && <button type="button" disabled={!exs.length} onClick={() => addSession(k)}>Aggiungi solo questa</button>}
                                            </header>
                                            <ul>
                                                {exs.map((x) => (
                                                    <li key={x.id}><span>{x.name}</span><em>{x.sets.length} × {x.sets[0]?.reps || '?'}</em></li>
                                                ))}
                                                {!exs.length && <li>Vuota</li>}
                                            </ul>
                                        </article>
                                    );
                                })}
                            </div>
                            {(alerts['Prima di iniziare'] || alerts['Previene'] || entry.note) && (
                                <details>
                                    <summary>Altre informazioni</summary>
                                    {['Prima di iniziare', 'Previene', 'Riferimenti'].map((k) => alerts[k] && <p key={k}><b>{k}:</b> {alerts[k]}</p>)}
                                    {entry.note && <p><b>Settimane:</b> {entry.note}</p>}
                                </details>
                            )}
                        </section>
                    )}
                </div>

                <footer className="nv-book-foot">
                    {saving ? (
                        <span>
                            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome, es. Full body principianti" aria-label="Nome della scheda nel libro" />
                            <button type="button" disabled={!name.trim()} onClick={() => { save(); setSaving(false); setKind('programmi'); }}>Salva</button>
                            <button type="button" onClick={() => setSaving(false)}>Annulla</button>
                        </span>
                    ) : (
                        <span>
                            {done ? <em role="status">{done}</em> : hasPlan && <button type="button" onClick={() => setSaving(true)}>Salva nel libro la scheda aperta</button>}
                        </span>
                    )}
                    {entry && !entry.seed && (
                        <button type="button" className="link" onClick={confirmThen('del', () => { setBook((prev) => prev.filter((x) => x.id !== entry.id)); setSure(''); })}>
                            {sure === 'del' ? 'Confermi? La togli dal libro' : 'Elimina dal libro'}
                        </button>
                    )}
                    {entry && (single ? (
                        <button type="button" className="dark" onClick={() => addSession(0)}>Aggiungi alla scheda aperta</button>
                    ) : (
                        <>
                            <button type="button" onClick={() => { setWeeks((w) => [...w, ...cloneWeeks(entry.weeks)]); onClose(); }}>Aggiungi in coda alla scheda aperta</button>
                            <button type="button" className="dark" onClick={confirmThen('use', () => { loadScheda(schedaFromBook(entry, patient)); onClose(); })}>
                                {sure === 'use' ? 'Confermi?' : `Crea una nuova scheda per ${who}`}
                            </button>
                        </>
                    ))}
                </footer>
            </div>
        </div>,
        document.body
    );
};
