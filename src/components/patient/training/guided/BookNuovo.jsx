import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { cloneWeeks, isBlankPlan } from '../logic/trainingModel';
import { bookEntryFrom, schedaFromBook, schedaTitle } from './trainingGuidedLogic';
import { Info } from '../tools/ui';
import { BOOK_SEED, BOOK_EXTRAS } from '../logic/bookSeed';

// Aspetto Nuovo: libro delle schede. A sinistra le schede salvate, a destra cosa prendere: tutta, o una sola seduta.
const isEmptyDay = (weeks, k) => weeks.every((w) => !(w.days[k]?.exercises || []).some((e) => e.name));

export const BookNuovo = ({ patient, header, weeks, book, setBook, setWeeks, loadScheda, onClose }) => {
    const [q, setQ] = useState('');
    const [id, setId] = useState(null);
    const [name, setName] = useState(header.titolo || '');
    const [done, setDone] = useState('');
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

    return createPortal(
        <div className="t-modal-overlay" style={{ display: 'flex', zIndex: 25000 }} onClick={onClose}>
            <div className="t-modal-card nv-pr nv-book" onClick={(e) => e.stopPropagation()}>
                <header className="nv-an-head">
                    <div>
                        <h2>
                            Libro delle schede <Info label="Cos’è" text="Le schede che salvi qui si possono riusare con qualsiasi paziente. Nome e massimali del paziente non vengono salvati." />
                        </h2>
                        <p>Prendi una scheda intera o una sola seduta.</p>
                    </div>
                    <button type="button" className="t-icon-btn" onClick={onClose} aria-label="Chiudi">
                        <i className="ph-bold ph-x"></i>
                    </button>
                </header>

                <div className="nv-pr-row">
                    <b>Salva quella aperta</b>
                    <div>
                        {hasPlan ? (
                            <>
                                <input className="wide" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome, es. Full body principianti" aria-label="Nome della scheda nel libro" />
                                <button type="button" disabled={!name.trim()} onClick={save}>Salva nel libro</button>
                            </>
                        ) : (
                            <span>La scheda è ancora vuota.</span>
                        )}
                    </div>
                </div>

                <div className="nv-book-body">
                            <aside>
                                <div className="nv-book-kind">
                                    {[['programmi', 'Schede'], ['sedute', 'Sedute'], ['sport', 'Sport'], ['casi', 'Casi']].map(([k, l]) => (
                                        <button key={k} type="button" className={kind === k ? 'on' : ''} aria-pressed={kind === k} onClick={() => { setKind(k); setId(null); setSure(''); }}>{l}</button>
                                    ))}
                                </div>
                                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca" aria-label="Cerca nel libro" />
                                {list.map((e) => (
                                    <button key={e.id} type="button" className={entry?.id === e.id ? 'on' : ''} onClick={() => { setId(e.id); setSure(''); setDone(''); }}>
                                        {e.name}
                                        <small>{e.single ? `${e.weeks[0].days[0].exercises.length} esercizi` : `${e.weeks.length} sett., ${e.weeks[0]?.days.length || 0} sedute`}{e.seed ? '' : ', salvata da te'}</small>
                                    </button>
                                ))}
                            </aside>
                            {entry && (
                                <section>
                                    {entry.group === 'casi' && <p className="nv-book-warn">Modello prudente, non una terapia: usalo solo con idoneità o parere medico.</p>}
                                    {Object.entries(entry.alerts || {}).map(([k, v]) => <p key={k} className="nv-book-note"><b>{k}:</b> {v}</p>)}
                                    {entry.note && <p className="nv-book-note"><b>Settimane:</b> {entry.note}</p>}
                                    <table className="nv-an-table">
                                        <thead>
                                            <tr><th>Seduta</th><th>Esercizi</th><th></th></tr>
                                        </thead>
                                        <tbody>
                                            {entry.weeks[0].days.map((d, k) => {
                                                const names = d.exercises.filter((x) => x.name).map((x) => x.name);
                                                return (
                                                    <tr key={d.id}>
                                                        <td>{d.title || `Seduta ${k + 1}`}</td>
                                                        <td>{names.join(', ') || 'Vuota'}</td>
                                                        <td><button type="button" disabled={!names.length} onClick={() => addSession(k)}>Aggiungi questa seduta</button></td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                    <div className="nv-book-actions">
                                        {!entry.seed && <button type="button" className="link" onClick={confirmThen('del', () => { setBook((prev) => prev.filter((x) => x.id !== entry.id)); setSure(''); })}>
                                            {sure === 'del' ? 'Confermi? La togli dal libro' : 'Elimina dal libro'}
                                        </button>}
                                        <button type="button" onClick={() => { setWeeks((w) => [...w, ...cloneWeeks(entry.weeks)]); onClose(); }}>Aggiungi le sue settimane</button>
                                        <button type="button" className="dark" onClick={confirmThen('use', () => { loadScheda(schedaFromBook(entry, patient)); onClose(); })}>
                                            {sure === 'use' ? 'Confermi?' : 'Usa tutta come nuova scheda'}
                                        </button>
                                    </div>
                                </section>
                            )}
                </div>
                {done && <p className="nv-tool-note" role="status">{done}</p>}
            </div>
        </div>,
        document.body
    );
};
