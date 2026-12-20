import React from 'react';
import { Info, n1 } from '../tools/ui';

// Grafici dell'analisi (aspetto Nuovo): quelli che servono a decidere, cioè frequenza, equilibrio, sicurezza, progressione e tipo di lavoro.
const BLUE = '#2f7fc1';
const DARK = '#0b3f6e';
const PALE = '#b7def7';

const Title = ({ children, info }) => (
    <h3>
        {children} <Info label={`Cos'è: ${children}`} text={info} />
    </h3>
);

// muscoli × sedute: dove si concentra il lavoro e quante volte a settimana si allena un muscolo
export const MuscleDays = ({ week, names }) => {
    const rows = names.filter((m) => week.muscles[m]?.weighted > 0);
    const shade = (v) => (!v ? 'transparent' : v < 3 ? PALE : v < 6 ? BLUE : DARK);
    return (
        <>
            <Title info="Ogni casella è un muscolo in una seduta: più è scura, più serie (contando a metà quelle di aiuto). L’ultima colonna dice quante volte a settimana il muscolo lavora come principale: di solito ne servono almeno 2.">
                Muscoli per seduta
            </Title>
            {rows.length ? (
                <table className="nv-heat">
                    <thead>
                        <tr>
                            <th></th>
                            {week.days.map((d, i) => <th key={i} title={d.title}>{(d.title || `S${i + 1}`).replace(/^Giorno /, '')}</th>)}
                            <th>Volte</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((m) => (
                            <tr key={m}>
                                <th scope="row">{m}</th>
                                {week.days.map((d, i) => {
                                    const v = d.muscles[m]?.weighted || 0;
                                    return <td key={i} style={{ background: shade(v), color: v >= 3 ? '#fff' : 'inherit' }}>{v ? n1(v) : ''}</td>;
                                })}
                                <td className={week.muscles[m].days === 1 ? 'low' : ''}>{week.muscles[m].days ? `${week.muscles[m].days}×` : '-'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <p className="nv-an-help">Nessuna serie in questa settimana.</p>
            )}
        </>
    );
};

const PAIRS = [
    ['Spinta', ['Petto', 'Spalle', 'Tricipiti'], 'Tirata', ['Dorso', 'Trapezi', 'Bicipiti']],
    ['Parte alta', ['Petto', 'Spalle', 'Tricipiti', 'Dorso', 'Trapezi', 'Bicipiti'], 'Parte bassa', ['Quadricipiti', 'Femorali', 'Glutei', 'Polpacci', 'Adduttori', 'Abduttori']],
    ['Coscia davanti', ['Quadricipiti'], 'Coscia dietro', ['Femorali']],
];

export const Balance = ({ week }) => {
    const sum = (list) => list.reduce((a, m) => a + (week.muscles[m]?.direct || 0), 0);
    return (
        <>
            <Title info="Confronta le serie dei gruppi opposti. Se un lato supera di molto l’altro (più di una volta e mezza) conviene riequilibrare, per la postura e le articolazioni.">
                Equilibrio
            </Title>
            <ul className="nv-balance">
                {PAIRS.map(([a, la, b, lb]) => {
                    const x = sum(la);
                    const y = sum(lb);
                    const off = (x || y) && (x > y * 1.5 || y > x * 1.5);
                    return (
                        <li key={a}>
                            <p><span>{a} <b>{n1(x) === '0' ? 0 : n1(x)}</b></span><em>{!(x || y) ? '' : off ? 'Sbilanciato' : 'Ok'}</em><span><b>{y}</b> {b}</span></p>
                            <div>
                                <i style={{ width: `${x || y ? (x / (x + y)) * 100 : 0}%`, background: off && x > y ? DARK : BLUE }}></i>
                                <i style={{ width: `${x || y ? (y / (x + y)) * 100 : 0}%`, background: off && y > x ? DARK : PALE }}></i>
                                <u></u>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </>
    );
};

// andamento sulle settimane; "band" = zona consigliata
const Line = ({ values, band, max, fmt = (v) => Math.round(v), selected }) => {
    const W = 320;
    const H = 74;
    const top = max ?? Math.max(...values.filter((v) => v !== null), band ? band[1] : 0, 1) * 1.15;
    const x = (i) => (values.length > 1 ? 14 + (i * (W - 28)) / (values.length - 1) : W / 2);
    const y = (v) => H - 14 - (Math.min(v, top) / top) * (H - 28);
    const pts = values.map((v, i) => (v === null ? null : [x(i), y(v), v, i])).filter(Boolean);
    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="nv-line">
            {band && <rect x="0" y={y(band[1])} width={W} height={y(band[0]) - y(band[1])} fill="#eef1f4" />}
            <line x1="0" y1={H - 14} x2={W} y2={H - 14} stroke="#ddd" />
            <polyline points={pts.map((p) => `${p[0]},${p[1]}`).join(' ')} fill="none" stroke={BLUE} strokeWidth="2" />
            {pts.map(([px, py, v, i]) => (
                <g key={i}>
                    <circle cx={px} cy={py} r={i === selected ? 4.5 : 3} fill={band && (v < band[0] || v > band[1]) ? DARK : i === selected ? DARK : BLUE} />
                    <text x={px} y={py - 7} textAnchor="middle" fontSize="10" fontWeight="600">{fmt(v)}</text>
                </g>
            ))}
            {values.map((v, i) => <text key={i} x={x(i)} y={H - 2} textAnchor="middle" fontSize="9" fill="#66717D">S{i + 1}</text>)}
        </svg>
    );
};

export const Trends = ({ weeks, selected }) => {
    const kilos = weeks.some((w) => w.volumeLoad > 0);
    const hasRpe = weeks.some((w) => w.avgRpe !== null);
    const hasAcwr = weeks.some((w) => w.acwr !== null);
    return (
        <>
            <Title info="Fatica della settimana divisa per la media delle 4 precedenti. Nella fascia grigia (0,8-1,3) il carico sale in modo prudente; sopra aumenta il rischio di infortuni, sotto si perde allenamento.">
                Sicurezza del carico
            </Title>
            {hasAcwr ? <Line values={weeks.map((w) => w.acwr)} band={[0.8, 1.3]} fmt={(v) => n1(v, 2)} selected={selected} /> : <p className="nv-an-help">Servono almeno due settimane con esercizi.</p>}
            <Title info="Come cresce il lavoro di settimana in settimana: chili spostati (serie × ripetizioni × carico). Se non hai scritto i carichi, mostra le serie.">
                {kilos ? 'Chili spostati' : 'Serie a settimana'}
            </Title>
            <Line values={weeks.map((w) => (kilos ? w.volumeLoad : w.workSets))} selected={selected} />
            <Title info="Quanto sono dure le sedute, da 1 a 10. Per chi inizia di solito si resta tra 5 e 7.">Sforzo medio (RPE)</Title>
            {hasRpe ? <Line values={weeks.map((w) => w.avgRpe)} max={10} fmt={(v) => n1(v)} selected={selected} /> : <p className="nv-an-help">Scrivi l’RPE nella scheda per vederlo.</p>}
        </>
    );
};

const Stack = ({ label, parts }) => {
    const total = parts.reduce((a, p) => a + p[1], 0);
    return (
        <div className="nv-stack">
            <p>{label}</p>
            {total ? (
                <>
                    <div>{parts.map(([name, n, color]) => n > 0 && <i key={name} style={{ width: `${(n / total) * 100}%`, background: color }}></i>)}</div>
                    <ul>{parts.map(([name, n, color]) => <li key={name}><i style={{ background: color }}></i>{name} <b>{Math.round((n / total) * 100)}%</b></li>)}</ul>
                </>
            ) : (
                <p className="nv-an-help">Nessun dato inserito.</p>
            )}
        </div>
    );
};

export const WorkType = ({ week }) => {
    const sets = week.days.flatMap((d) => d.exercises.filter((e) => !e.cardio).flatMap((e) => e.sets.filter((s) => !s.warm)));
    const count = (key, from, to) => sets.filter((s) => s[key] !== null && s[key] >= from && s[key] <= to).length;
    return (
        <>
            <Title info="Come sono distribuite le serie della settimana. Ripetizioni: poche allenano la forza, medie la massa, tante la resistenza. Sforzo: quante serie sono leggere, medie o vicine al limite.">
                Che tipo di lavoro
            </Title>
            <Stack label="Ripetizioni" parts={[['Forza 1-5', count('reps', 1, 5), DARK], ['Massa 6-12', count('reps', 6, 12), BLUE], ['Resistenza 13+', count('reps', 13, 999), PALE]]} />
            <Stack label="Sforzo" parts={[['Leggero fino a 6', count('rpe', 0, 6.4), PALE], ['Medio 7-8', count('rpe', 6.5, 8.4), BLUE], ['Al limite 9-10', count('rpe', 8.5, 10), DARK]]} />
        </>
    );
};
