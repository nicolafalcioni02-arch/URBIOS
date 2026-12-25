import React from 'react';

// Omino (davanti e dietro) con i muscoli colorati in base alle serie fatte. Si tocca un muscolo per leggerne il nome (`sel`, `onPick`: lo scrive chi lo usa).
// Colore: grigio = non lavorato → lime chiaro → lime pieno (10+ serie pesate in una settimana, 40 in un mese).
const lerp = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
export const heat = (v, full) => { if (!v) return '#BFC4D0'; const t = Math.min(1, v / full), c = lerp([236, 250, 176], [150, 200, 0], t); return `rgb(${c[0]},${c[1]},${c[2]})`; };

import DATA from './bodyData.js';

const BASE = '#E3E6EC', HAIR = '#C3C8D2', LINE = '#CDD1DA';
// Dal nome del tracciato al nostro muscolo (le altre parti — testa, mani, piedi, ginocchia — restano grigie)
const KEY = { chest: 'chest', abs: 'abs', obliques: 'abs', biceps: 'biceps', triceps: 'triceps', forearm: 'forearms', deltoids: 'shoulders', trapezius: 'traps', 'upper-back': 'lats', 'lower-back': 'lower', gluteal: 'glutes', hamstring: 'hams', quadriceps: 'quads', adductors: 'quads', calves: 'calves', tibialis: 'calves' };

// `colore` e `scuro`: la stessa figura piccola su fondo nero (riquadri di Home e Scheda), senza tocco
export const Figure = ({ fig, sets, full, sel, onPick, label, colore, scuro }) => (
    <svg viewBox={fig.vb} className="pt-body-s" role="img" aria-label={label}>
        <path d={fig.outline} fill={scuro ? '#2A2C31' : BASE} />
        {/* sotto ogni muscolo un bordo invisibile: si prendono col dito anche quelli stretti */}
        {onPick && fig.parts.flatMap((p, i) => (KEY[p.slug] ? p.d.map((d, j) => <path key={'t' + i + '-' + j} d={d} fill="none" stroke="transparent" strokeWidth="44" pointerEvents="stroke" onClick={(e) => { e.stopPropagation(); onPick(KEY[p.slug]); }} />) : []))}
        {fig.parts.map((p, i) => {
            const k = KEY[p.slug];
            if (!k) return p.d.map((d, j) => <path key={i + '-' + j} d={d} fill={scuro ? (p.slug === 'hair' ? '#44464E' : '#2A2C31') : p.slug === 'hair' ? HAIR : BASE} />);
            return p.d.map((d, j) => <path key={i + '-' + j} d={d} fill={colore ? colore(sets[k]) : heat(sets[k], full)} stroke={scuro ? '#17181B' : '#fff'} strokeWidth="2" strokeLinejoin="round" className={'pt-mu' + (sel === k ? ' is-sel' : '')} onClick={onPick ? (e) => { e.stopPropagation(); onPick(k); } : undefined} />);
        })}
        <path d={fig.outline} fill="none" stroke={scuro ? '#3A3C43' : LINE} strokeWidth="2" />
    </svg>
);

// le due figure a filo del corpo (mani e piedi, più il bordo): stessa misura, e lo spazio attorno lo decide solo il foglio di stile
const A_FILO = { mf: '47 94 634 1259', mb: '767 95 634 1259', ff: '-2 -2 645 1437', fb: '820 -2 645 1437' }, corpo = (k) => ({ ...DATA[k], vb: A_FILO[k] });
export const BodyMap = ({ sets, full, sel, onPick, donna }) => (
    <div className="ana-corpo" onClick={() => onPick(null)}>
        <Figure fig={corpo(donna ? 'ff' : 'mf')} sets={sets} full={full} sel={sel} onPick={onPick} label="Davanti" />
        <Figure fig={corpo(donna ? 'fb' : 'mb')} sets={sets} full={full} sel={sel} onPick={onPick} label="Dietro" />
    </div>
);
