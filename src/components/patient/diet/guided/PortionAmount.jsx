import React, { useState } from 'react';

// Quantità di un alimento sul telefono: si sceglie da cosa partire (grammi, kcal o un nutriente)
// e si scrive il numero; i grammi di alimento si calcolano da soli.

const MODES = [
    { id: 'g', label: 'Grammi', unit: 'g', step: 10 },
    { id: 'kcal', label: 'kcal', unit: 'kcal', step: 10 },
    { id: 'p', label: 'Proteine', unit: 'g proteine', step: 5 },
    { id: 'c', label: 'Carbo', unit: 'g carboidrati', step: 5 },
    { id: 'f', label: 'Grassi', unit: 'g grassi', step: 5 },
];
const num = (v) => parseFloat(String(v ?? '').replace(',', '.')) || 0;

export const PortionAmount = ({ item, onGrams }) => {
    const [mode, setMode] = useState('g');
    const [draft, setDraft] = useState(null); // quello che si sta scrivendo, finché il campo è attivo
    const m = MODES.find((x) => x.id === mode);
    const weight = num(item.weight);
    const per100 = mode === 'g' ? 100 : num(item[mode]);
    const value = mode === 'g' ? item.weight : Math.round((per100 * weight) / 100);
    const apply = (v) => {
        if (mode === 'g') onGrams(v);
        else if (per100 > 0) onGrams(Math.round((num(v) / per100) * 100));
    };
    const step = (d) => {
        setDraft(null);
        apply(Math.max(0, num(value) + d));
    };

    return (
        <div className="ph-amount">
            <div className="ph-modes" role="group" aria-label="Scrivi la quantità in">
                {MODES.map((x) => (
                    <button
                        key={x.id}
                        type="button"
                        aria-pressed={x.id === mode}
                        className={x.id === mode ? 'on' : ''}
                        disabled={x.id !== 'g' && !(num(item[x.id]) > 0)}
                        onClick={() => {
                            setDraft(null);
                            setMode(x.id);
                        }}
                    >
                        {x.label}
                    </button>
                ))}
            </div>
            <div className="ph-grams">
                <button type="button" aria-label={`${m.step} ${m.unit} in meno`} onClick={() => step(-m.step)}>
                    <i className="ph ph-minus"></i>
                </button>
                <label>
                    <input
                        inputMode="decimal"
                        value={draft ?? value}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                            setDraft(e.target.value);
                            apply(e.target.value);
                        }}
                        onBlur={() => setDraft(null)}
                        aria-label={m.unit}
                        aria-invalid={weight > 1500 || undefined}
                    />
                    <span>{m.unit}</span>
                </label>
                <button type="button" aria-label={`${m.step} ${m.unit} in più`} onClick={() => step(m.step)}>
                    <i className="ph ph-plus"></i>
                </button>
            </div>
            {mode !== 'g' && (
                <p className="ph-equals" role="status">
                    = <b>{weight} g</b> di alimento
                </p>
            )}
            {weight > 1500 && (
                <p className="fld-warn" role="status">
                    {weight} g sono tanti per un solo alimento: controlla la quantità.
                </p>
            )}
        </div>
    );
};
