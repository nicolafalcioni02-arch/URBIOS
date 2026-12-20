import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { EXERCISE_CATALOG } from '../data/exerciseCatalog';
import { exerciseMuscles } from '../logic/analysis';
import { getExerciseImages, normName } from '../logic/exerciseMedia';
import { MUSCLE_NAMES } from './muscleShapes';

// Aspetto Nuovo: scelta di un esercizio con le figure e i filtri (funzione, gruppo, muscolo, tipo, attrezzo).
const FUNZIONI = {
    Spinta: ['Petto', 'Spalle', 'Tricipiti'],
    Tirata: ['Dorso', 'Trapezi', 'Bicipiti', 'Avambracci'],
    Gambe: ['Quadricipiti', 'Femorali', 'Glutei', 'Polpacci', 'Adduttori', 'Abduttori'],
    Core: ['Addome', 'Lombari'],
};
// l'attrezzo si capisce dal nome (italiano o inglese del catalogo)
const ATTREZZI = [
    ['Bilanciere', /bilanciere|barbell|ez/],
    ['Manubri', /manubri|manubrio|dumbbell/],
    ['Cavi', /\bcavi\b|\bcavo\b|cable|pulldown|pushdown|lat machine/],
    ['Macchina', /machine|macchina|press\b|pec deck|leg extension|leg curl|smith|hack/],
    ['Kettlebell', /kettlebell/],
    ['Corpo libero', /piegamenti|push up|trazioni|pull ?up|dip|plank|crunch|burpee|affondi|corpo libero|sit up|mountain/],
];

export const ExercisePicker = ({ exerciseDB, muscle = '', dayTitle, present = [], replacing = '', title = '', subtitle = '', onAdd, onClose }) => {
    const [q, setQ] = useState('');
    const [f, setF] = useState({ funzione: '', gruppo: '', muscolo: muscle, tipo: '', attrezzo: '' });

    const all = useMemo(() => {
        const catalog = new Map(EXERCISE_CATALOG.map((e) => [normName(e.name), e]));
        const seen = new Set();
        return [...(Array.isArray(exerciseDB) ? exerciseDB : []), ...EXERCISE_CATALOG]
            .filter((e) => {
                const k = normName(e.name);
                if (!k || seen.has(k)) return false;
                seen.add(k);
                return true;
            })
            .map((e) => {
                const c = catalog.get(normName(e.name));
                const muscles = exerciseMuscles(e).p;
                const text = `${e.name} ${c?.en || ''}`.toLowerCase().replace(/-/g, ' ');
                const tipo = e.type || c?.type || '';
                return {
                    name: e.name,
                    gruppo: e.group || c?.group || '',
                    tipo,
                    muscles,
                    funzione: tipo === 'Cardio' ? 'Cardio' : Object.keys(FUNZIONI).find((k) => FUNZIONI[k].includes(muscles[0])) || '',
                    attrezzo: ATTREZZI.find(([, re]) => re.test(text))?.[0] || 'Altro',
                };
            })
            .sort((a, b) => a.name.localeCompare(b.name));
    }, [exerciseDB]);

    const has = (e, key, value) => (key === 'muscolo' ? e.muscles.includes(value) : e[key] === value);
    const words = normName(q);
    const found = all.filter((e) => normName(e.name).includes(words) && Object.entries(f).every(([k, v]) => !v || has(e, k, v)));
    const added = new Set(present.map(normName));
    const opts = (key) => [...new Set(all.map((e) => e[key]).filter(Boolean))].sort();
    const filters = [
        ['funzione', 'Funzione', opts('funzione')],
        ['gruppo', 'Gruppo', opts('gruppo')],
        ['muscolo', 'Muscolo', MUSCLE_NAMES],
        ['tipo', 'Tipo', opts('tipo')],
        ['attrezzo', 'Attrezzo', opts('attrezzo')],
    ];
    const typed = q.trim();

    return createPortal(
        <div className="sheet-back" onClick={onClose}>
            <div className="sheet t-cellsheet nv-picker" role="dialog" aria-label="Scegli un esercizio" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
                <div className="t-cell-head">
                    <div className="min-w-0">
                        <p>{title || (replacing ? `Cambia “${replacing}”` : 'Scegli un esercizio')}</p>
                        <span>{subtitle || (replacing ? 'Scegli quello nuovo, poi decidi per quali settimane vale' : `Si aggiunge a ${dayTitle} in tutte le settimane`)}</span>
                    </div>
                    <button type="button" className="dg-ghost" onClick={onClose} aria-label="Chiudi">
                        <i className="ph-bold ph-x"></i>
                    </button>
                </div>
                <div className="nv-filters">
                    <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca per nome" aria-label="Cerca per nome" />
                    {filters.map(([key, label, values]) => (
                        <select key={key} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} aria-label={label} className={f[key] ? 'on' : ''}>
                            <option value="">{label}</option>
                            {values.map((v) => (
                                <option key={v} value={v}>{v}</option>
                            ))}
                        </select>
                    ))}
                </div>
                <ul className="nv-cards">
                    {found.map((e) => {
                        const images = getExerciseImages(e.name, exerciseDB).slice(0, 2);
                        const done = added.has(normName(e.name));
                        return (
                            <li key={e.name}>
                                <button type="button" disabled={done} onClick={() => onAdd(e.name)} aria-label={`Aggiungi ${e.name}`}>
                                    <span className="nv-thumb">
                                        {images.length ? images.map((src, i) => <img key={i} src={src} alt="" loading="lazy" />) : <em>Senza figura</em>}
                                    </span>
                                    <b>{e.name}</b>
                                    <small>{[e.muscles.join(', '), e.tipo].filter(Boolean).join(', ')}</small>
                                    <span className="nv-add">{done ? 'Già in seduta' : replacing ? 'Scegli' : '+ Aggiungi'}</span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
                {!found.length && <p className="nv-legend">Nessun esercizio con questi filtri.</p>}
                {typed && !all.some((e) => normName(e.name) === normName(typed)) && (
                    <button type="button" className="nv-custom" onClick={() => { onAdd(typed); setQ(''); }}>
                        Aggiungi «{typed}» come nuovo esercizio
                    </button>
                )}
            </div>
        </div>,
        document.body
    );
};
