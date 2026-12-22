// La riga delle tappe: le date di visite, piani, schede o diario sulla stessa linea, e in fondo quella nuova.
import React, { useEffect, useRef } from 'react';
import { giornoBreve } from '../logic/base';

export const Tappe = ({ voci, scelta, scegli, nuovo, nome }) => {
    const ref = useRef(null), anno = new Date().getFullYear();
    useEffect(() => { const el = ref.current, q = el?.querySelector('[aria-current=true]'); if (q) { el.scrollLeft = q.offsetLeft - el.clientWidth / 2; const c = el.parentElement; c.scrollTop = q.parentElement.offsetTop - c.clientHeight / 2; } }, [scelta, voci.length]);
    return (
        <nav className="tutta rt-tappe" aria-label={nome}>
            <ol ref={ref}>{voci.map((x) => <li key={x.id}><button aria-current={x.id === scelta ? 'true' : undefined} onClick={() => scegli(x.id)} title={x.nota}><i className={x.bozza ? 'bozza' : ''} /><b>{giornoBreve(x.t, new Date(x.t).getFullYear() !== anno)}</b>{x.nota && <small>{x.nota}</small>}</button></li>)}</ol>
            <div className="fine">{nuovo && <button aria-current={nuovo.qui ? 'true' : undefined} onClick={nuovo.fai}><i className="nuova">{!nuovo.qui && <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1v10M1 6h10" /></svg>}</i><b>{nuovo.nome}</b>{nuovo.sotto && <small>{nuovo.sotto}</small>}</button>}</div>
        </nav>
    );
};
