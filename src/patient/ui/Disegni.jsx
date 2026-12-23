import React, { useEffect, useState } from 'react';
import { muscleOf } from './muscles.js';
import { arr, parseSets } from './logic.js';

// Disegni dell'app paziente: tratto nero, lime, un filo di lilla. Solo SVG (niente immagini da scaricare).
const INK = '#17181B', LIME = '#D9FD38', LILLA = '#BAB2F0', BIANCO = '#fff';
const T = { stroke: INK, strokeWidth: 3.5, strokeLinecap: 'round', strokeLinejoin: 'round' };
// Icone dei pasti, scelte dal nome: tazza, ciotola, mela, luna
const PASTI = {
    colazione: <><path d="M10 20h24v10a10 10 0 0 1-10 10h-4a10 10 0 0 1-10-10Z" fill={LIME} /><path d="M34 23h3a5 5 0 0 1 0 10h-4" /><path d="M17 14c-3-3 3-4 0-8M26 14c-3-3 3-4 0-8" /></>,
    pranzo: <><path d="M6 24h36c0 10-8 17-18 17S6 34 6 24Z" fill={LIME} /><path d="M12 24c0-6 4-10 9-10 2-5 12-5 14 1 4 1 7 4 7 9" fill={BIANCO} /><path d="M30 8l-6 10" /></>,
    spuntino: <><path d="M24 17c-4-5-15-3-15 9 0 9 6 17 10 17 2 0 3-1 5-1s3 1 5 1c4 0 10-8 10-17 0-12-11-14-15-9Z" fill={LIME} /><path d="M24 17c0-5 2-9 7-11" /></>,
    cena: <><path d="M30 7a14 14 0 1 0 12 19 11 11 0 0 1-12-19Z" fill={LILLA} /><path d="M7 41h34M12 36h24" /></>,
    altro: <><path d="M14 6v13a5 5 0 0 0 10 0V6M19 6v36" /><path d="M34 42V6c6 4 8 12 6 20h-6" fill={LIME} /></>,
};
export const tipoPasto = (nome) => (/colaz/i.test(nome) ? 'colazione' : /pranz/i.test(nome) ? 'pranzo' : /spunt|merend/i.test(nome) ? 'spuntino' : /cena/i.test(nome) ? 'cena' : 'altro');
export const IconaPasto = ({ nome, size = 40 }) => (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" fill="none" {...T} strokeWidth="2.6">{PASTI[tipoPasto(nome)]}</svg>
);

// I muscoli di un allenamento, dagli esercizi: le serie per muscolo
export const muscoliDi = (day) => {
    const sets = {};
    arr(day && day.esercizi).forEach((e) => Object.entries(muscleOf(e.nome) || {}).forEach(([m, peso]) => { sets[m] = (sets[m] || 0) + parseSets(e.serie).n * peso; }));
    return sets;
};
// Le figure del catalogo (le stesse di «Immagine»): si caricano solo quando servono
let modulo = null;
const carica = () => modulo || (modulo = import('../../components/patient/training/logic/exerciseMedia.js').catch((e) => { modulo = null; throw e; }));
export const Miniatura = ({ nome, n }) => {
    const [src, setSrc] = useState(null);
    useEffect(() => { let vivo = true; carica().then((m) => vivo && setSrc(m.getCatalogImages(nome)[0] || null)).catch(() => {}); return () => { vivo = false; }; }, [nome]);
    return <span className={'pa-mini' + (src ? ' is-foto' : '')}>{src ? <img src={src} alt="" /> : <Manubrino />}<em>{n}</em></span>;
};
const Manubrino = () => <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" /></svg>;
