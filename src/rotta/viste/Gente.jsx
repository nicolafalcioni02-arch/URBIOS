// Le persone: ognuna in piedi con la propria figura, in scala fra loro. Chi ha appuntamento oggi viene prima. Si filtra scrivendo nella riga.
import React, { memo, useMemo } from 'react';
import { Sagoma, STATURA } from '../ui/Figura';
import { corpi } from '../logic/visita';
import { filtraPazienti, nomePaziente } from '../logic/comando';
import { sessoDi } from '../logic/base';

// Poche persone, figure grandi: la folla rimpicciolisce mentre cresce.
const alta = (n) => (n <= 8 ? 250 : n <= 18 ? 190 : n <= 36 ? 156 : 128);
const Chi = memo(({ p, ora, onApri, primo, alto }) => {
    const c = corpi(p).slice(-1)[0], s = c?.statura || STATURA;
    return <li><button onClick={() => onApri(p.id)} className={primo ? 'primo' : ''}><Sagoma corpo={c} sesso={sessoDi(p)} h={Math.round((Math.min(210, Math.max(60, s)) / 180) * alto)} passo={alto > 160 ? 0.018 : undefined} /><span>{nomePaziente(p)}</span>{ora && <small>oggi, {ora}</small>}</button></li>;
});
Chi.displayName = 'Chi';

export const Gente = ({ pazienti, ore, filtro, onApri, nuovo }) => {
    const alto = alta(pazienti.length), l = useMemo(() => filtraPazienti(filtro, pazienti), [filtro, pazienti]);
    if (!pazienti.length) return <div className="rt-gente vuota"><Sagoma sesso="F" h={260} passo={0.016} /><p className="rt-invito">Qui stanno le persone che segui.</p><button className="rt-p" onClick={nuovo}>Aggiungi la prima</button></div>;
    return (
        <div className="rt-gente" data-poche={pazienti.length <= 18 || undefined} style={{ '--alto': `${alto}px` }}>
            {l.length ? <ol>{l.map((p, i) => <Chi key={p.id} p={p} alto={alto} ora={ore.get(p.id)} onApri={onApri} primo={!!filtro.trim() && i === 0} />)}</ol> : <p className="rt-invito">Nessuno con questo nome.</p>}
        </div>
    );
};
