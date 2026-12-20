import { NavSlot } from '../../../../stile/PatientNav';
import React, { useContext, useState } from 'react';

// Riepilogo del giorno a grafici (computer): anello delle calorie, anelli dei nutrienti e colonne dei pasti.
// Verde = in linea con l'obiettivo (±8%), rosso = oltre, scuro = ancora sotto.

const colorOf = (value, target) => (!target ? 'var(--ink)' : value > target * 1.08 ? 'var(--bad)' : value >= target * 0.92 ? 'var(--ok)' : 'var(--ink)');

const Ring = ({ value, target, size, stroke, children }) => {
    const r = (size - stroke) / 2;
    const len = 2 * Math.PI * r;
    const part = target ? Math.min(1, value / target) : 0;
    return (
        <div className="dc-ring" style={{ width: size, height: size }}>
            <svg width={size} height={size} aria-hidden="true">
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(18,19,23,.08)" strokeWidth={stroke} />
                {part > 0 && (
                    <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colorOf(value, target)} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${part * len} ${len}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
                )}
            </svg>
            <span>{children}</span>
        </div>
    );
};

export const DayCharts = ({ tot, tdee, gT, meals, children }) => {
    const left = Math.round(tdee - tot.kcal);
    const [info, setInfo] = useState(false);
    if (useContext(NavSlot)) return (
        <div className="nv-tot">
            <h3>
                Totale del giorno
                <button className="nv-i" aria-expanded={info} aria-label="Su quali alimenti è calcolato il totale" onClick={() => setInfo(!info)}>i</button>
            </h3>
            {info && <p className="nv-micro-info">Calcolato solo sugli alimenti principali del menù, micronutrienti compresi. Le sostituzioni non si sommano e possono avere valori diversi.</p>}
            {[['Energia kcal', tot.kcal, tdee], ['Proteine g', tot.p, gT.p], ['Carboidrati g', tot.c, gT.c], ['Grassi g', tot.f, gT.f]].map(([label, v, t]) => (
                <div key={label}>
                    <p><span>{label}</span><b style={t && v > t * 1.08 ? { color: 'var(--bad)' } : undefined}>{Math.round(v)}{t ? ` / ${Math.round(t)}` : ''}</b></p>
                    <span className="nv-bar"><i style={{ width: `${t ? Math.min(100, (v / t) * 100) : 0}%` }}></i></span>
                </div>
            ))}
            {children}
        </div>
    );
    const max = 1.2 * Math.max(1, ...meals.map((m) => Math.max(m.kcal, m.target))); // margine: anche l'obiettivo più alto resta dentro la colonna
    return (
        <div className="dc">
            <div className="dc-part">
                <Ring value={tot.kcal} target={tdee} size={116} stroke={11}>
                    <b className="dc-big">{Math.round(tot.kcal)}</b>
                    <small>{tdee ? `di ${Math.round(tdee)}` : 'kcal'}</small>
                </Ring>
                {tdee > 0 && <p style={{ color: left < -tdee * 0.08 ? 'var(--bad)' : 'var(--muted)' }}>{left >= 0 ? `mancano ${left} kcal` : `${-left} kcal in più`}</p>}
            </div>

            <div className="dc-macros">
                {[['c', 'Carboidrati'], ['p', 'Proteine'], ['f', 'Grassi']].map(([k, label]) => (
                    <div className="dc-part" key={k}>
                        <Ring value={tot[k]} target={gT[k]} size={82} stroke={8}>
                            <b>{Math.round(tot[k])}</b>
                            <small>{gT[k] ? `di ${gT[k]} g` : 'g'}</small>
                        </Ring>
                        <p>{label}</p>
                    </div>
                ))}
            </div>

            <div className="dc-meals" role="img" aria-label={meals.map((m) => `${m.title}: ${Math.round(m.kcal)} di ${m.target} kcal`).join(', ')}>
                {meals.map((m) => (
                    <div key={m.id} title={`${m.title}: ${Math.round(m.kcal)}${m.target ? ` di ${m.target}` : ''} kcal`}>
                        <b>{Math.round(m.kcal)}</b>
                        {m.target > 0 && <em>di {m.target}</em>}
                        <span>
                            <i style={{ height: `${(m.kcal / max) * 100}%`, background: colorOf(m.kcal, m.target) }}></i>
                            {m.target > 0 && <s style={{ bottom: `${(m.target / max) * 100}%` }}></s>}
                        </span>
                        <small>{m.title}</small>
                    </div>
                ))}
            </div>
            {children && <div className="dc-extra">{children}</div>}
        </div>
    );
};
