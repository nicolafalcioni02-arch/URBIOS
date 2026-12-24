import React from 'react';
import { giornoCorto, num } from './formati';

// Peso nel tempo: una linea, il primo e l'ultimo giorno sotto, minimo e massimo di lato. `dati` = [{ data, kg }] dal più vecchio.
const W = 600, H = 170, B = 10;
export const PesoGrafico = ({ dati }) => {
    if (dati.length < 2) return null;
    const kg = dati.map((d) => d.kg), min = Math.min(...kg), max = Math.max(...kg), salto = max - min || 1;
    const t = dati.map((d) => Date.parse(d.data)), da = t[0], durata = t[t.length - 1] - da || 1;
    const punti = dati.map((d, i) => [B + ((t[i] - da) / durata) * (W - 2 * B), B + (1 - (max === min ? 0.5 : (d.kg - min) / salto)) * (H - 2 * B)]);
    const linea = punti.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
    const [ux, uy] = punti[punti.length - 1];
    return (
        <figure className="da-grafico">
            <div className="da-grafico-riga">
                <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Peso da ${num(dati[0].kg)} a ${num(dati[dati.length - 1].kg)} chili`}>
                    <path d={`${linea} L${ux} ${H} L${punti[0][0]} ${H} Z`} className="da-area" />
                    <path d={linea} className="da-linea" />
                    {dati.length <= 40 && punti.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.5" className="da-punto" />)}
                    <circle cx={ux} cy={uy} r="6" className="da-ultimo" />
                </svg>
                <div className="da-scala"><span>{num(max)}</span><span>{num(min)}</span></div>
            </div>
            <figcaption><span>{giornoCorto(dati[0].data)}</span><span>{giornoCorto(dati[dati.length - 1].data)}</span></figcaption>
        </figure>
    );
};
