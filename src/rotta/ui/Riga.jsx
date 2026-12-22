// La riga: l'unico posto in cui si scrive. Misure, note, nomi, comandi; un testo su più righe incollato qui è un diario.
import React, { useEffect, useRef, useState } from 'react';
import { Piu } from './icone';

export const Riga = React.forwardRef(({ testo, setTesto, voci, segnaposto, onScegli, onIncolla, onFile }, ref) => {
    const [i, setI] = useState(0), [su, setSu] = useState(false), lista = su ? voci : [], k = Math.max(0, Math.min(i, lista.length - 1)), box = useRef(null);
    useEffect(() => { document.getElementById(`rt-v-${k}`)?.scrollIntoView({ block: 'nearest' }); }, [k]);
    const fai = (x) => { setI(0); setSu(false); onScegli(x); };
    return (
        <div className="rt-scrivi" ref={box} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const f = e.dataTransfer.files[0]; if (f) { e.preventDefault(); onFile(f); } }}>
            {lista.length > 0 && (
                <ul id="rt-v" role="listbox" aria-label="Cosa succede con Invio">
                    {lista.map((x, j) => <li key={x.id} id={`rt-v-${j}`} role="option" aria-selected={j === k} onPointerMove={() => j !== k && setI(j)} onPointerDown={(e) => e.preventDefault()} onClick={() => fai(x)}><b>{x.nome}</b>{x.sotto && <span>{x.sotto}</span>}</li>)}
                </ul>
            )}
            <div>
                <button type="button" className="rt-ic" aria-label="Aggiungi" title="Aggiungi" onPointerDown={(e) => e.preventDefault()} onClick={() => { ref.current?.focus(); setSu(!su || !!testo); }}><Piu /></button>
                <input
                    ref={ref} role="combobox" aria-expanded={lista.length > 0} aria-controls="rt-v" aria-activedescendant={lista.length ? `rt-v-${k}` : undefined} aria-label="Scrivi una misura, una nota, un nome o un comando" placeholder={segnaposto} autoComplete="off" autoCorrect="off" spellCheck="false" enterKeyHint="done" value={testo}
                    onChange={(e) => { setTesto(e.target.value); setI(0); setSu(true); }} onBlur={() => setSu(false)} onClick={() => setSu(true)}
                    onPaste={(e) => { const t = e.clipboardData.getData('text'); if (t.trim().includes('\n')) { e.preventDefault(); onIncolla(t); } }}
                    onKeyDown={(e) => {
                        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (e.altKey) return; e.preventDefault(); if (!su) setSu(true); else setI((k + (e.key === 'ArrowDown' ? 1 : -1) + lista.length) % (lista.length || 1)); }
                        if (e.key === 'Enter' && lista[k]) { e.preventDefault(); fai(lista[k]); }
                        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (testo) setTesto(''); else e.currentTarget.blur(); setSu(false); }
                    }}
                />
            </div>
        </div>
    );
});
Riga.displayName = 'Riga';
