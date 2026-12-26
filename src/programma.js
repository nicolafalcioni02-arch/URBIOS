// Due programmi dallo stesso codice: URBIOS (index.html) e Laboratorio (laboratorio.html, che si dichiara con data-programma="lab").
// Stesso sito = stessa memoria del browser: cartella, file e copia di lavoro devono avere nomi diversi, altrimenti uno apre l'archivio dell'altro.
export const LAB = typeof document !== 'undefined' && document.documentElement?.dataset?.programma === 'lab';

export const CARTELLA = LAB ? 'Archivio URBIOS Laboratorio' : 'Archivio URBIOS';
export const ARCHIVIO = LAB ? 'URBIOS_lab_archivio.json' : 'URBIOS_archivio.json';
export const RISERVA = LAB ? 'URBIOS_lab_riserva.json' : 'URBIOS_riserva.json';
export const DA_IPHONE = LAB ? 'URBIOS_lab_iphone_' : 'URBIOS_iphone_';

// Il Laboratorio aperto su un archivio dello studio ne prende solo la sua parte: i pazienti non entrano mai.
export const soloLab = ({ utente, lab, widgetsLab } = {}) => ({ utente, lab, widgetsLab });
