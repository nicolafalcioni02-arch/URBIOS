// Un posto solo per cercare e per scrivere: un nome, una misura, una nota, un comando. Un testo su più righe incollato qui è un diario.
import React, { useEffect, useState } from 'react';
import { Lente } from './icone';

export const Barra = React.forwardRef(({ testo, setTesto, voci, segnaposto, onScegli, onIncolla, onFile, lista }, ref) => {
    const [i, setI] = useState(0), [su, setSu] = useState(false), l = su && !lista ? voci : [], k = Math.max(0, Math.min(i, l.length - 1));
    useEffect(() => { document.getElementById(`rt-v-${k}`)?.scrollIntoView({ block: 'nearest' }); }, [k]);
    useEffect(() => setSu(false), [!!lista]); // aperto un paziente, la casella è pronta ma non copre il grafico
    const fai = (x) => { setI(0); setSu(false); onScegli(x); };
    return (
        <div className="rt-barra" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const f = e.dataTransfer.files[0]; if (f) { e.preventDefault(); onFile(f); } }}>
            <Lente size={17} />
            <input
                ref={ref} role="combobox" aria-expanded={lista ? true : l.length > 0} aria-controls={lista ? 'rt-pazienti' : 'rt-v'} aria-activedescendant={lista ? `rt-p-${lista.k}` : l.length ? `rt-v-${k}` : undefined} aria-label={segnaposto} placeholder={segnaposto} autoComplete="off" autoCorrect="off" spellCheck="false" value={testo}
                onChange={(e) => { setTesto(e.target.value); setI(0); setSu(true); }} onBlur={() => setSu(false)} onClick={() => setSu(true)}
                onPaste={(e) => { const t = e.clipboardData.getData('text'); if (t.trim().includes('\n')) { e.preventDefault(); onIncolla(t); } }}
                onKeyDown={(e) => {
                    if (lista) return; // le frecce e Invio li legge la lista
                    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (e.altKey) return; e.preventDefault(); if (!su) setSu(true); else setI((k + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % (l.length || 1)); }
                    if (e.key === 'Enter' && l[k]) { e.preventDefault(); fai(l[k]); }
                    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (testo) setTesto(''); else e.currentTarget.blur(); setSu(false); }
                }}
            />
            {l.length > 0 && <ul id="rt-v" role="listbox" aria-label="Cosa succede con Invio">{l.map((x, j) => <li key={x.id} id={`rt-v-${j}`} role="option" aria-selected={j === k} onPointerMove={() => j !== k && setI(j)} onPointerDown={(e) => e.preventDefault()} onClick={() => fai(x)}><b>{x.nome}</b>{x.sotto && <span>{x.sotto}</span>}</li>)}</ul>}
        </div>
    );
});
Barra.displayName = 'Barra';
