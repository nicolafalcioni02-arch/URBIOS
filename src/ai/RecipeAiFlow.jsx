// "Ricetta con l'AI": la usano Chef e le ricette del piano alimentare.
import React, { useState } from 'react';
import { AiFlow } from './AiFlow';
import { Note } from './AiScreen';

// leggi(testo) -> { ok, fatal, notes, titolo, porzioni, voci: [{ id, nome, grammi }], dati }; onDone(dati) apre l'editor
export const RecipeAiFlow = ({ valore, onChange, testo, leggi, onDone, onClose }) => {
    const [pronta, setPronta] = useState(null);
    const [errore, setErrore] = useState('');
    const set = (k, v) => onChange({ ...valore, [k]: v });

    const review = pronta && (
        <>
            <h2>{pronta.titolo || 'Ricetta'}</h2>
            <p className="iv-sotto">{pronta.porzioni} porzioni, {pronta.voci.length} ingredienti. Nell’editor puoi ritoccare tutto.</p>
            <Note notes={pronta.notes} />
            <ul className="iv-visite">
                {pronta.voci.map((x, i) => (
                    <li key={x.id} style={{ animationDelay: `${Math.min(i, 8) * 0.05}s` }}>
                        <div className="iv-voce"><span>{x.nome}</span><b>{x.grammi} g</b></div>
                    </li>
                ))}
            </ul>
        </>
    );

    return (
        <AiFlow nome="Ricetta con l’AI" onClose={onClose}
            intro={{
                scena: { da: [['ph-lightbulb', 'Idea'], ['ph-database', 'Alimenti'], ['ph-note-pencil', 'Richieste']], a: [['Ingredienti', 'in grammi'], ['Valori', 'per porzione'], ['Passaggi', 'uno a uno']] },
                titolo: 'Dall’idea alla ricetta, con i valori già calcolati',
                sotto: 'Scrivi cosa vuoi cucinare: l’AI propone ingredienti e passaggi, URBIOS li abbina al tuo database alimenti.',
                passi: ['Dici che ricetta vuoi', 'L’AI risponde e tu copi la risposta', 'Controlli e la apri nell’editor'],
            }}
            setup={[{
                id: 'ricetta',
                blocked: !valore.title.trim(),
                node: (
                    <>
                        <h2>Che ricetta?</h2>
                        <input className="fld" aria-label="Che ricetta vuoi?" placeholder="Es. torta di mele senza burro" value={valore.title} onChange={(e) => set('title', e.target.value)} />
                        <div className="iv-gruppo">
                            <b>Porzioni</b>
                            <div className="iv-chips">{[1, 2, 4, 6, 8, 12].map((n) => <button key={n} type="button" className={Number(valore.servings) === n ? 'on' : ''} aria-pressed={Number(valore.servings) === n} onClick={() => set('servings', n)}>{n}</button>)}</div>
                        </div>
                        <label className="block"><span className="fld-label">Richieste (facoltative)</span><textarea className="fld" rows={3} style={{ height: 'auto', paddingTop: 10 }} placeholder="Senza lattosio, ricca di proteine, pronta in 20 minuti…" value={valore.notes} onChange={(e) => set('notes', e.target.value)} /></label>
                        <label className="iv-casella"><input type="checkbox" checked={valore.includeFoodList} onChange={(e) => set('includeFoodList', e.target.checked)} /><span>Manda l’elenco dei tuoi alimenti<small>Gli ingredienti vengono riconosciuti meglio.</small></span></label>
                    </>
                ),
            }]}
            testo={testo}
            onRead={(t) => { const r = leggi(t); setErrore(r.ok ? '' : r.fatal); setPronta(r.ok ? r : null); return r; }}
            errore={errore} onForget={() => { setErrore(''); setPronta(null); }} review={review}
            apply={{ label: 'Apri nell’editor', disabled: !pronta, fn: () => onDone(pronta.dati) }} />
    );
};
