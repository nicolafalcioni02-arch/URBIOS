// Comando rapido: basta iniziare a scrivere. Ciò che si sta per fare si vede già sulla linea.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { interpreta } from '../logic/comando';

export const Comando = ({ iniziale = '', contesto, onAnteprima, onEsegui, onChiudi }) => {
    const [testo, setTesto] = useState(iniziale);
    const [i, setI] = useState(0);
    const campo = useRef(null);
    const voci = useMemo(() => interpreta(testo, contesto), [testo, contesto]);
    const scelta = voci[Math.min(i, voci.length - 1)];
    useEffect(() => { const el = campo.current; el?.focus(); el?.setSelectionRange(el.value.length, el.value.length); }, []);
    useEffect(() => { onAnteprima(scelta?.bozza ? scelta : null); }, [scelta?.id, scelta?.testo]); // eslint-disable-line react-hooks/exhaustive-deps
    return (
        <div className="rt-velo" onPointerDown={(e) => e.target === e.currentTarget && onChiudi()}>
            <div className="rt-comando" role="dialog" aria-label="Comando rapido">
                <input
                    ref={campo} value={testo} placeholder="83,4 · 80 kg in 12 settimane · −200 · prot 1,8 · un nome" aria-label="Scrivi un comando" autoComplete="off" spellCheck="false"
                    onChange={(e) => { setTesto(e.target.value); setI(0); }}
                    onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Escape') onChiudi();
                        if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(voci.length - 1, x + 1)); }
                        if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)); }
                        if (e.key === 'Enter' && scelta) { e.preventDefault(); onEsegui(scelta); }
                    }}
                />
                {voci.length > 0 && (
                    <ul role="listbox">
                        {voci.map((v, k) => (
                            <li key={v.id} role="option" aria-selected={v === scelta} className={v === scelta ? 'on' : ''} onPointerEnter={() => setI(k)} onClick={() => onEsegui(v)}><b>{v.testo}</b><span>{v.nota}</span></li>
                        ))}
                    </ul>
                )}
                {testo.trim() && !voci.length && <p>Non ho capito. Prova con un peso, delle kcal o un nome.</p>}
            </div>
        </div>
    );
};
