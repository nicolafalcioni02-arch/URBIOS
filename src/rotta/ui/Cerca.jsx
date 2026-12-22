// Comando rapido: cercare un paziente, aprire qualsiasi cosa, scrivere una misura o un carico.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { cerca } from '../logic/comando';

export const Cerca = ({ pazienti, voci, ore, onScegli, onChiudi }) => {
    const [t, setT] = useState(''), [i, setI] = useState(0), ref = useRef(null);
    const lista = useMemo(() => cerca(t, { pazienti, voci }), [t, pazienti, voci]);
    const k = Math.min(i, lista.length - 1);
    useEffect(() => { ref.current?.focus(); }, []);
    useEffect(() => { document.getElementById(`rt-c-${k}`)?.scrollIntoView({ block: 'nearest' }); }, [k]);
    return (
        <div className="rt-velo" onPointerDown={(e) => e.target === e.currentTarget && onChiudi()}>
            <div className="rt-cerca" role="dialog" aria-label="Cerca">
                <input ref={ref} role="combobox" aria-expanded="true" aria-controls="rt-c" aria-activedescendant={lista.length ? `rt-c-${k}` : undefined} aria-label="Cerca un paziente o un’azione" placeholder="Un paziente, un’azione, «peso 82,4», «panca 80x6»" autoComplete="off" spellCheck="false" value={t}
                    onChange={(e) => { setT(e.target.value); setI(0); }}
                    onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Escape') onChiudi();
                        if (e.key === 'ArrowDown') { e.preventDefault(); setI(Math.min(lista.length - 1, k + 1)); }
                        if (e.key === 'ArrowUp') { e.preventDefault(); setI(Math.max(0, k - 1)); }
                        if (e.key === 'Enter' && lista[k]) { e.preventDefault(); onScegli(lista[k]); }
                    }} />
                <ul id="rt-c" role="listbox">{lista.map((v, j) => <li key={v.id} id={`rt-c-${j}`} role="option" aria-selected={j === k} onPointerMove={() => j !== k && setI(j)} onClick={() => onScegli(v)}><b>{v.nome}</b><span>{v.tipo === 'paziente' ? (ore.get(v.pid) ? `oggi alle ${ore.get(v.pid)}` : '') : v.sotto}</span>{v.tasto && <kbd>{v.tasto}</kbd>}</li>)}</ul>
                {!lista.length && <p>Nessun paziente e nessuna azione con questo nome.</p>}
            </div>
        </div>
    );
};
