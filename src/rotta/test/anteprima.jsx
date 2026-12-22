// Solo sviluppo: monta Rotta con i pazienti di prova, senza toccare l'archivio aperto.
// Dalla console del browser, con `npm run dev`:  (await import('/src/rotta/test/anteprima.jsx')).mostra(0)   0…6 = quale paziente, 'gente' = la lista
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import demo from '../../../archivio_demo/URBIOS_demo.json';
import { ArchiveProvider } from '../../storage/ArchiveProvider';
import { Rotta } from '../Rotta';
import { dieci } from './pazienti';

const Prova = ({ inizio }) => {
    const [db, setDb] = useState(inizio);
    window.__db = db;
    return <ArchiveProvider><Rotta db={db} onUpdateDb={setDb} onSwitchArea={() => {}} onExit={() => {}} /></ArchiveProvider>;
};
export const mostra = async (n = 'gente', copie = 1) => {
    window.__radice?.unmount(); // altrimenti la prova precedente continua ad ascoltare la tastiera
    document.getElementById('prova')?.remove();
    const el = document.createElement('div');
    el.id = 'prova'; el.style.cssText = 'position:fixed;inset:0;z-index:99;background:#fff';
    document.body.append(el);
    // le copie hanno statura e circonferenze un poco diverse, come persone vere
    const p = dieci(demo), vari = (x, i) => ({ ...x, sesso: i % 3 ? 'F' : 'M', visite: (x.visite || []).slice(0, i % 9 === 4 ? 1 : 99).map((v, n) => ({ ...v, peso: Math.round(+v.peso * (0.7 + ((i * 17) % 50) / 100) * (1 + (((i * 5) % 7) - 3) * 0.015 * n) * 10) / 10, data: new Date(new Date(v.data).getTime() - ((i * 13) % 60) * 864e5).toLocaleDateString('en-CA'), dettagli: Object.fromEntries(Object.entries(v.dettagli || {}).map(([k, y]) => [k, /^(altezza|cm_|circ_)/.test(k) && +y ? String(+y * (k === 'altezza' ? 0.9 + ((i * 7) % 15) / 100 : 0.85 + ((i * 11) % 30) / 100)) : y])) })) });
    const nomi = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Fabio', 'Giulia', 'Ivo', 'Lara', 'Marco', 'Nina', 'Oreste'], cogn = ['Neri', 'Bassi', 'Conti', 'Donati', 'Ferri', 'Galli', 'Leone', 'Monti', 'Pace', 'Riva', 'Sala', 'Testa', 'Vitali'];
    const tanti = Array.from({ length: copie }, (_, i) => p.map((x, j) => (i ? { ...vari(x, i * 7 + j), id: `${x.id}-${i}`, nome: nomi[(i * 7 + j) % 12], cognome: cogn[(i * 5 + j) % 13] } : x))).flat();
    const agenda = [[1, 9, 0], [3, 15, 0], [2, 11, 1], [4, 9, 3], [0, 16, 9]].map(([i, h, g]) => ({ id: `ag${i}`, pid: tanti[i].id, start: new Date(new Date().setHours(h, 30, 0, 0) + g * 864e5).toISOString(), date: new Date(Date.now() + g * 864e5).toLocaleDateString('en-CA'), time: `${String(h).padStart(2, '0')}:30`, min: 45, title: 'Visita' }));
    window.__radice = createRoot(el);
    window.__radice.render(<Prova inizio={{ ...demo.data, pazienti: tanti, agenda }} />);
    await new Promise((r) => setTimeout(r, 900));
    if (!el.querySelector('.rt-lista')) { el.querySelector('.rt-testata .torna').click(); await new Promise((r) => setTimeout(r, 500)); }
    if (n !== 'gente') { [...el.querySelectorAll('.rt-righe li')].find((b) => b.textContent.startsWith(`${p[n].nome} ${p[n].cognome}`))?.click(); await new Promise((r) => setTimeout(r, 700)); }
    return el.innerText.slice(0, 1200);
};
