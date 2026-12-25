import React, { useEffect, useRef, useState } from 'react';
import { useHold, Firma } from './bits.jsx';
import { Titolo, Lato, Tasto, Comandi } from './mondo/pezzi.jsx';
import { Palco } from './mondo/Mondo.jsx';
import { Ghiera } from './mondo/Ghiera.jsx';
import { parole } from './mondo/figure/index.js';
import { Andamento } from './Andamento.jsx';
import { lastWeight, fmtKg, fmtDay, ymd } from './logic.js';

// Il peso fatto di bollicine: si regola girando la ghiera (o con − e +), si segna tenendo premuto per un giro;
// tenendo fino al secondo giro, o toccando «Andamento», si apre la strada fatta fin qui (Andamento.jsx).
// Chi non ha mai segnato un peso deve prima girare la ghiera: il 70 di partenza non è il suo.
export const Peso = ({ rt, onFatto }) => {
    const pesi = rt.log.get().weights, ultimo = lastWeight(rt.log.get());
    const [kg, setKg] = useState(ultimo ? ultimo.kg : 70), [fatto, setFatto] = useState(false), [giro, setGiro] = useState(false);
    const [mosso, setMosso] = useState(false), [strada, setStrada] = useState(false), [spinta, setSpinta] = useState(0), pronto = !!ultimo || mosso;
    const dopo = useRef(0);
    useEffect(() => { if (ultimo) setKg(ultimo.kg); else { setKg(70); setMosso(false); } }, [ultimo && ultimo.kg, ultimo && ultimo.date]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => () => clearTimeout(dopo.current), []);
    const muovi = (d) => { setMosso(true); setKg((x) => Math.min(300, Math.max(20, Math.round((x + d) * 10) / 10))); };
    const hm = useHold((k) => muovi(-.1 * k)), hp = useHold((k) => muovi(.1 * k));
    const salva = async () => {
        const date = ymd();
        setFatto(true);
        await rt.log.update((l) => { const i = l.weights.findIndex((x) => x.date === date); const r = { date, kg, at: Date.now() }; if (i >= 0) l.weights[i] = r; else l.weights.push(r); l.weights = l.weights.slice(-400); });
        dopo.current = setTimeout(onFatto, 900);
    };
    const testo = fmtKg(kg.toFixed(1));
    const prima = [...pesi].reverse().find((x) => x.date !== ymd());
    const diff = prima ? Math.round((kg - prima.kg) * 10) / 10 : 0;
    const sotto = !ultimo ? 'Gira la ghiera fino al tuo' : ultimo.date === ymd() && kg === ultimo.kg ? 'Segnato oggi' : diff ? (diff > 0 ? '+' : '−') + fmtKg(Math.abs(diff)) + ' kg dal ' + fmtDay(prima.date) : prima ? `L’ultima volta ${fmtKg(prima.kg)} il ${fmtDay(prima.date)}` : 'Gira la ghiera';
    if (strada) return <Andamento rt={rt} onBack={() => setStrada(false)} />;
    return (
        <div className={'mo mo-peso' + (pronto ? '' : ' is-fermo')}>
            <Firma />
            <Titolo t={fatto ? 'Fatto!' : 'Peso'} sotto={giro ? 'Lascia per segnare, tieni per l’andamento' : sotto} />
            <Palco {...parole(testo)} etichetta={testo + ' chili'} />
            <span className="mo-voce" aria-live="polite">{testo} kg</span>
            <div className="mo-basso">
                <Comandi>
                    <Ghiera valore={kg} testo={testo} onMuovi={muovi} meno={<Lato icona="minus" nome="Meno" {...hm} />} piu={<Lato icona="plus" nome="Più" {...hp} />}>
                        <Tasto icona="check" nome={pronto ? 'Segna il peso' : 'Prima gira la ghiera'} onTenuto={pronto && !fatto ? salva : undefined} onTocco={() => setSpinta((x) => x + 1)} onDue={ultimo ? () => setStrada(true) : undefined} onGiro={setGiro} sotto={<i key={spinta} className={spinta && !pronto ? 'su' : ''}>{pronto ? 'Tieni premuto' : 'Gira la ghiera'}</i>} />
                    </Ghiera>
                </Comandi>
                <button type="button" className="an-voce" disabled={!ultimo} onClick={() => setStrada(true)}>Andamento</button>
            </div>
        </div>
    );
};
