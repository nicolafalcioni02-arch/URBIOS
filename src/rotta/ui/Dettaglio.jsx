// Sotto la frase: che cosa cambia davvero. Per il peso il piatto con i grammi, per il carico la seduta con i kg settimana per settimana.
import React, { useState } from 'react';
import { useScorre } from './moto';
import { isCardio } from '../../components/patient/training/logic/analysis';
import { summarizeSets } from '../../components/patient/training/logic/trainingModel';

const Grammi = ({ prima, ora }) => {
    const v = useScorre(Number(ora) || 0, { ms: 300 });
    const diverso = prima != null && Math.round(prima) !== Math.round(ora);
    return <span className={diverso ? 'mosso' : ''}>{diverso && <s>{Math.round(prima)}</s>}{Math.round(v)} g</span>;
};

export const Piatto = ({ giorni, prima, onApri, vuotoTesto }) => {
    const [i, setI] = useState(0);
    const g = giorni[Math.min(i, giorni.length - 1)];
    const p = prima?.[Math.min(i, giorni.length - 1)];
    if (!g || !g.meals?.some((m) => m.items?.length))
        return <p className="rt-vuoto">{vuotoTesto} <button className="rt-link" onClick={onApri}>Componi il menù</button></p>;
    const vecchi = new Map((p?.meals || []).flatMap((m) => m.items.map((x) => [x.id, Number(x.weight)])));
    return (
        <div className="rt-dett">
            {giorni.length > 1 && (
                <div className="rt-giorni">{giorni.map((d, k) => <button key={d.id} className={k === i ? 'on' : ''} aria-pressed={k === i} onClick={() => setI(k)}>{d.title}</button>)}</div>
            )}
            <div className="rt-colonne">
                {g.meals.filter((m) => m.items?.length).map((m) => (
                    <section key={m.id}>
                        <h4>{m.title}</h4>
                        {m.items.map((x) => <p key={x.id}><span>{x.name.split(',').slice(0, 2).join(',')}</span><Grammi prima={vecchi.get(x.id)} ora={x.weight} /></p>)}
                    </section>
                ))}
            </div>
        </div>
    );
};

export const Seduta = ({ weeks }) => (
    <div className="rt-dett">
        <div className="rt-colonne larghe">
            {weeks[0].days.filter((d) => d.exercises.some((e) => e.name)).map((d, di) => {
                const k = weeks[0].days.indexOf(d);
                return (
                    <section key={di}>
                        <h4>{d.title || `Giorno ${di + 1}`}</h4>
                        {d.exercises.map((e, ei) => {
                            if (!e.name) return null;
                            const righe = weeks.map((w) => summarizeSets(w.days[k].exercises[ei].sets));
                            const carichi = righe.map((r) => r.load.split(' / ')[0]);
                            const uguali = carichi.every((c) => c === carichi[0]);
                            return (
                                <p key={ei}>
                                    <span>{e.name} <small>{isCardio(e) ? '' : righe[0].serie}</small></span>
                                    <span className="rt-kg">{!carichi[0] ? '' : uguali ? `${carichi[0].replace('.', ',')} kg` : carichi.map((c, i) => <b key={i} className={weeks[i].kind === 'deload' ? 'sc' : ''}>{c.replace('.', ',')}</b>)}</span>
                                </p>
                            );
                        })}
                    </section>
                );
            })}
        </div>
    </div>
);
