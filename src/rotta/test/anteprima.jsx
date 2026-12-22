// Solo sviluppo: monta Rotta con i pazienti di prova, senza toccare l'archivio aperto.
// Dalla console del browser, con `npm run dev`:  (await import('/src/rotta/test/anteprima.jsx')).mostra()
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
export const mostra = async (n = 0, copie = 1) => {
    document.getElementById('prova')?.remove();
    const el = document.createElement('div');
    el.id = 'prova'; el.style.cssText = 'position:fixed;inset:0;z-index:99;background:#fff';
    document.body.append(el);
    const p = dieci(demo), tanti = Array.from({ length: copie }, (_, i) => p.map((x) => (i ? { ...x, id: `${x.id}-${i}`, cognome: `${x.cognome} ${i}` } : x))).flat();
    createRoot(el).render(<Prova inizio={{ ...demo.data, pazienti: [...tanti.slice(n), ...tanti.slice(0, n)] }} />);
    await new Promise((r) => setTimeout(r, 1200));
    return el.innerText.slice(0, 1600);
};
