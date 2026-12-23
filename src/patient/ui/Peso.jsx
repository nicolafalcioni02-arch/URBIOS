import React, { useEffect, useRef, useState } from 'react';
import { useHold } from './bits.jsx';
import { Titolo, Lato, Tasto, Comandi } from './mondo/pezzi.jsx';
import { Palco } from './mondo/Mondo.jsx';
import { Ghiera } from './mondo/Ghiera.jsx';
import { scritta } from './mondo/forme.js';
import { lastWeight, fmtKg, fmtDay, ymd } from './logic.js';

// Il peso fatto di bollicine: si regola girando la ghiera (o con − e +), si segna tenendo premuto per un giro;
// tenendo fino al secondo giro si apre l'andamento.
export const Peso = ({ rt, onFatto, onAndamento }) => {
    const pesi = rt.log.get().weights, ultimo = lastWeight(rt.log.get());
    const [kg, setKg] = useState(ultimo ? ultimo.kg : 70), [fatto, setFatto] = useState(false), [giro, setGiro] = useState(false);
    const dopo = useRef(0);
    useEffect(() => { if (ultimo) setKg(ultimo.kg); }, [ultimo && ultimo.kg, ultimo && ultimo.date]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => () => clearTimeout(dopo.current), []);
    const muovi = (d) => setKg((x) => Math.min(300, Math.max(20, Math.round((x + d) * 10) / 10)));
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
    const sotto = !ultimo ? 'Gira la ghiera fino al tuo' : ultimo.date === ymd() && kg === ultimo.kg ? 'Segnato oggi' : diff ? (diff > 0 ? '+' : '−') + fmtKg(Math.abs(diff)) + ' kg dal ' + fmtDay(prima.date) : 'Gira la ghiera';
    return (
        <div className="mo mo-peso">
            <Titolo t={fatto ? 'Fatto!' : 'Peso'} sotto={giro ? 'Lascia per segnare, tieni per l’andamento' : sotto} />
            <Palco chiave={'peso:' + testo} crea={(n) => scritta(n, testo)} vortice={.25} etichetta={testo + ' chili'} />
            <span className="mo-voce" aria-live="polite">{testo} kg</span>
            <div className="mo-basso">
                <Comandi>
                    <Ghiera valore={kg} testo={testo} onMuovi={muovi} meno={<Lato icona="minus" nome="Meno" {...hm} />} piu={<Lato icona="plus" nome="Più" {...hp} />}>
                        <Tasto icona="check" nome="Segna il peso" onTenuto={salva} onDue={onAndamento} onGiro={setGiro} />
                    </Ghiera>
                </Comandi>
                <button type="button" className="mo-voce" onClick={onAndamento}>Andamento del peso</button>
            </div>
        </div>
    );
};
