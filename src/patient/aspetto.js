import { useSyncExternalStore } from 'react';

// Aspetto scelto dal paziente (classico o Retrò, retro.css). È solo una preferenza grafica: sta in localStorage,
// fuori dalla cassaforte, così vale già sulle schermate di accesso.
const KEY = 'urbios-aspetto';

// Per ora il Retrò è spento (il codice e retro.css restano): per riaccenderlo basta RETRO_ATTIVO = true.
export const RETRO_ATTIVO = false;

export const isRetro = () => { if (!RETRO_ATTIVO) return false; try { return localStorage.getItem(KEY) === 'retro'; } catch (e) { return false; } };

const apply = (on) => {
    if (on) document.documentElement.dataset.look = 'retro';
    else delete document.documentElement.dataset.look;
    const meta = document.querySelector('meta[name="theme-color"]'); // la barra del telefono segue lo sfondo
    if (meta) meta.content = on ? '#ECE9FF' : '#FFFFFF';
};

// Le schermate che cambiano struttura (non solo colori) si ridisegnano quando si tocca l'interruttore
const subs = new Set();
const isOn = () => document.documentElement.dataset.look === 'retro';
export const useRetro = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, isOn);

export const setRetro = (on) => {
    try { localStorage.setItem(KEY, on ? 'retro' : 'classico'); } catch (e) { /* navigazione privata: vale fino alla chiusura */ }
    apply(on);
    subs.forEach((cb) => cb());
};

export const applySavedLook = () => apply(isRetro());
