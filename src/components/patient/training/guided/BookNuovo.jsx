import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { cloneWeeks, isBlankPlan } from '../logic/trainingModel';
import { bookEntryFrom, schedaFromBook, schedaTitle } from './trainingGuidedLogic';
import { Info } from '../tools/ui';
import { BOOK_SEED, BOOK_EXTRAS } from '../logic/bookSeed';

// Aspetto Nuovo: libro delle schede. Si sceglie la categoria, poi la scheda, poi cosa farne.
// una frase per riga: si va a capo dopo "; " e prima di una nuova frase o settimana
const sentences = (text) => String(text).split(/; |\. (?=Sett|[A-ZÈ][a-zè]{3,})/).map((t) => t.trim()).filter(Boolean).map((t) => t.charAt(0).toUpperCase() + t.slice(1));
const isEmptyDay = (weeks, k) => weeks.every((w) => !(w.days[k]?.exercises || []).some((e) => e.name));

export const BookNuovo = ({ patient, header, weeks, book, setBook, setWeeks, loadScheda, onClose }) => {
    const [q, setQ] = useState('');
    const [id, setId] = useState(null);
    const [name, setName] = useState(header.titolo || '');
    const [done, setDone] = useState('');
    const [saving, setSaving] = useState(false);
    const [sure, setSure] = useState('');

    // un elenco solo: in cima quelle salvate da chi usa il programma
    const hit = (e) => e.name.toLowerCase().includes(q.trim().toLowerCase());
    const mine = book.filter(hit);
    const ready = [...BOOK_SEED, ...BOOK_EXTRAS].filter(hit);
    const list = [...mine, ...ready];
    const entry = list.find((e) => e.id === id) || list[0];
    const hasPlan = !isBlankPlan(weeks);

    const save = () => {
        const existing = book.find((e) => e.name.toLowerCase() === name.trim().toLowerCase());
        const next = bookEntryFrom({ id: existing?.id, name: name.trim() || schedaTitle(header), note: existing?.note || '', header, weeks });
        setBook((prev) => (existing ? prev.map((e) => (e.id === existing.id ? next : e)) : [next, ...prev]));
        setId(next.id);
        setDone(`“${next.name}” salvata: è la prima dell’elenco.`);
    };
    // la seduta va nel posto scelto, in tutte le settimane: se lì ci sono già esercizi, i nuovi vanno sotto
    const [putting, setPutting] = useState(null); // indice della seduta del libro da mettere
    const slots = Array.from({ length: Math.max(...weeks.map((w) => w.days.length), 0) }, (_, at) => {
        const day = weeks.map((w) => w.days[at]).find(Boolean);
        const count = Math.max(...weeks.map((w) => (w.days[at]?.exercises || []).filter((e) => e.name).length));
        return { at, title: day?.title || `Seduta ${at + 1}`, count };
    });
    const sessionName = (k) => entry.weeks[0].days[k].title || `Seduta ${k + 1}`;
    const addSession = (k, at) => {
        setWeeks((prev) =>
            prev.map((w, i) => {
                const src = cloneWeeks([entry.weeks[Math.min(i, entry.weeks.length - 1)]])[0].days[k];
                if (!src) return w;
                const days = [...w.days];
                const old = days[at];
                const kept = (old?.exercises || []).filter((e) => e.name);
                days[at] = kept.length ? { ...old, exercises: [...kept, ...src.exercises] } : src;
                return { ...w, days };
            })
        );
        setDone(`“${sessionName(k)}” messa in “${slots[at]?.title || 'una nuova seduta'}”, in tutte le settimane.`);
        setPutting(null);
    };
    const confirmThen = (key, run) => () => (sure === key ? run() : setSure(key));

    const pick = (e) => {
        setId(e.id);
        setSure('');
        setDone('');
    };
    const item = (e) => (
        <button key={e.id} type="button" className={entry?.id === e.id ? 'on' : ''} onClick={() => pick(e)}>
            {e.name}
            {!e.seed && <small>salvata da te</small>}
        </button>
    );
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
                        <p>A sinistra scegli una scheda, in basso decidi cosa farne.</p>
                    </div>
                    <button type="button" className="t-icon-btn" onClick={onClose} aria-label="Chiudi">
                        <i className="ph-bold ph-x"></i>
                    </button>
                </header>

                <div className="nv-book-body">
                    <aside>
                        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca per nome" aria-label="Cerca nel libro" />
                        <div>
                            {hasPlan && (saving ? (
                                <form onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; save(); setSaving(false); setQ(''); }}>
                                    <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome della scheda" aria-label="Nome della scheda nel libro" />
                                    <button type="submit" disabled={!name.trim()}>Salva</button>
                                </form>
                            ) : (
                                <button type="button" className="add" onClick={() => setSaving(true)}>+ Salva la scheda aperta</button>
                            ))}
                            {list.map(item)}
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
                                                {!single && <button type="button" disabled={!exs.length} onClick={() => setPutting(k)}>Aggiungi alla scheda…</button>}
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
                                    <dl>
                                        {[['Prima di iniziare', alerts['Prima di iniziare']], ['Settimane', entry.note], ['Previene', alerts['Previene']], ['Riferimenti', alerts.Riferimenti]].map(([k, v]) => v && (
                                            <div key={k}>
                                                <dt>{k}</dt>
                                                <dd>{sentences(v).map((t) => <p key={t}>{t}</p>)}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                </details>
                            )}
                        </section>
                    )}
                </div>

                <footer className="nv-book-foot">
                    <span>{done && <em role="status">{done}</em>}</span>
                    {entry && !entry.seed && (
                        <button type="button" className="link" onClick={confirmThen('del', () => { setBook((prev) => prev.filter((x) => x.id !== entry.id)); setSure(''); })}>
                            {sure === 'del' ? 'Confermi? La togli dal libro' : 'Elimina dal libro'}
                        </button>
                    )}
                    {entry && (single ? (
                        <button type="button" className="dark" onClick={() => setPutting(0)}>Aggiungi alla scheda…</button>
                    ) : (
                        <>
                            <button type="button" onClick={() => { setWeeks((w) => [...w, ...cloneWeeks(entry.weeks).map((x, i) => (/^settimana \d+/i.test(x.title) ? { ...x, title: `Settimana ${w.length + i + 1}${x.kind === 'deload' ? ' (scarico)' : ''}` } : x))]); onClose(); }}>
                                Aggiungi dopo: diventano le settimane da {weeks.length + 1} a {weeks.length + entry.weeks.length}
                            </button>
                            <button type="button" className="dark" onClick={confirmThen('use', () => { loadScheda(schedaFromBook(entry, patient)); onClose(); })}>
                                {sure === 'use' ? 'Confermi?' : `Nuova scheda per ${who} (quella aperta resta)`}
                            </button>
                        </>
                    ))}
                </footer>
            </div>
            {putting !== null && entry && (
                <div className="t-modal-overlay" style={{ display: 'flex', zIndex: 26000 }} onClick={(e) => { e.stopPropagation(); setPutting(null); }}>
                    <div className="t-modal-card nv-pr nv-put" onClick={(e) => e.stopPropagation()}>
                        <h2>Dove metto “{sessionName(putting)}”?</h2>
                        <p>Vale per tutte le {weeks.length} settimane della scheda aperta.</p>
                        {slots.map((x) => (
                            <button key={x.at} type="button" onClick={() => addSession(putting, x.at)}>
                                <b>{x.title}</b>
                                <span>{x.count ? `Ha ${x.count} esercizi: i nuovi vanno sotto` : 'È vuota: si riempie'}</span>
                            </button>
                        ))}
                        <button type="button" onClick={() => addSession(putting, slots.length)}>
                            <b>Nuova seduta</b>
                            <span>Si aggiunge dopo le altre</span>
                        </button>
                        <button type="button" className="cancel" onClick={() => setPutting(null)}>Annulla</button>
                    </div>
                </div>
            )}
        </div>,
        document.body
    );
};
