// La cartella URBIOS sul computer (Chrome ed Edge): archivio più copia di riserva, scritti da soli.
// Il browser dà accesso SOLO alla cartella scelta dall'utente; qui si ricorda qual è.
import { loadWorking, saveWorking } from './workingCopy.js';
import { ARCHIVIO, CARTELLA, DA_IPHONE, RISERVA } from '../programma.js';

export const MAIN = ARCHIVIO;
export const BACKUP = RISERVA;
const README = 'LEGGIMI - non toccare.txt';
const TESTO = `CARTELLA DI URBIOS

Qui dentro c'è il tuo archivio (${MAIN}) e la sua copia di riserva (${BACKUP}).
Ci pensa URBIOS a tenerli aggiornati.

Nella cartella Storico ci sono le versioni precedenti e le copie fatte prima di ogni unione.

Non rinominare, non spostare, non aprire e non cancellare niente.
Non diamo assistenza su questa cartella: se non sei pratico, lasciala com'è.

URBIOS non manda i file a nessuno. Se la cartella è in iCloud Drive, Apple li copia sui tuoi dispositivi.
Per portare il lavoro dall'iPhone, salva qui dentro il file che scarichi da URBIOS: il Mac lo unisce da solo.
`;

export const folderSupported = () => typeof window !== 'undefined' && !!window.showDirectoryPicker && window.isSecureContext;

const err = (code) => Object.assign(new Error(code), { code });

export const rememberFolder = (dir) => saveWorking(dir, 'folder').catch(() => {});
export const savedFolder = () => loadWorking('folder').catch(() => null);

// true = si può leggere senza chiedere niente (l'utente ha scelto "Consenti a ogni visita")
export const allowed = async () => {
    const dir = await savedFolder();
    return !!dir && (await dir.queryPermission({ mode: 'readwrite' })) === 'granted';
};

export const allow = async (dir) => {
    const opt = { mode: 'readwrite' };
    if ((await dir.queryPermission(opt)) === 'granted') return;
    if ((await dir.requestPermission(opt)) !== 'granted') throw err('PERMESSO');
};

// null = il file non c'è
const getFile = async (dir, name) => {
    try {
        return await (await dir.getFileHandle(name)).getFile();
    } catch (e) {
        if (e && e.name === 'NotFoundError') return null;
        throw e;
    }
};

const exists = async (dir) => {
    try {
        for await (const _ of dir.keys()) break;
        return true;
    } catch (e) {
        if (e && e.name === 'NotFoundError') return false;
        throw e;
    }
};

const NAME = CARTELLA;
// il più recente dei file mandati dall'iPhone: la prima volta la cartella può contenere solo quelli
const fromPhone = async (dir) => {
    const out = [];
    for await (const k of dir.keys()) if (k.startsWith(DA_IPHONE) && /\.json$/i.test(k)) out.push(k);
    return out.sort().pop();
};
const hasArchive = async (dir) => !!((await getFile(dir, MAIN)) || (await getFile(dir, BACKUP)) || (await fromPhone(dir)));

// Vanno chiamate subito dopo un clic.
const ask = async () => {
    const dir = await window.showDirectoryPicker({ mode: 'readwrite', id: 'urbios', startIn: 'desktop' });
    await allow(dir);
    return dir;
};

// Per APRIRE: va bene sia la cartella dell'archivio sia quella che la contiene.
export const pickFolder = async () => {
    const dir = await ask();
    if (await hasArchive(dir)) return dir;
    try {
        return await dir.getDirectoryHandle(NAME);
    } catch (e) {
        if (e && e.name === 'NotFoundError') return dir;
        throw e;
    }
};

// Per un archivio NUOVO: sempre una cartella senza archivio ("Archivio URBIOS", poi "Archivio URBIOS 2"...).
export const pickNewFolder = async () => {
    const dir = await ask();
    if (await hasArchive(dir)) throw err('ALTRO_ARCHIVIO');
    if (dir.name.startsWith(NAME)) return dir; // la cartella nuova fatta a mano
    for (let n = 1; ; n++) {
        const sub = await dir.getDirectoryHandle(n === 1 ? NAME : `${NAME} ${n}`, { create: true });
        if (!(await hasArchive(sub))) return sub;
    }
};

export const readFolder = async (dir) => {
    if (!(await exists(dir))) throw err('MANCA');
    let main = await getFile(dir, MAIN);
    const backup = await getFile(dir, BACKUP);
    if (!main && !backup) {
        // cartella creata dall'iPhone: l'archivio parte dal suo file più recente (gli altri li unisce sync/)
        const name = await fromPhone(dir);
        if (!name) throw err('VUOTA');
        const testo = await (await getFile(dir, name)).text();
        try { JSON.parse(testo); } catch { throw err('VUOTA'); } // iCloud lo sta ancora scaricando
        await writeText(dir, MAIN, testo);
        main = await getFile(dir, MAIN);
    }
    return { dir, testo: main ? await main.text() : null, riserva: backup ? await backup.text() : null, mtime: main ? main.lastModified : null };
};

export const writeText = async (dir, name, text) => {
    const w = await (await dir.getFileHandle(name, { create: true })).createWritable();
    await w.write(text);
    await w.close();
};

// mtime = data dell'archivio che conosciamo: se sul disco è diversa (o il file è sparito) ci si ferma.
export const writeFolder = async (dir, text, mtime) => {
    if (!(await exists(dir))) throw err('MANCA');
    if (mtime != null) {
        const now = await getFile(dir, MAIN);
        if (!now) throw err('MANCA');
        if (now.lastModified !== mtime) throw err('CAMBIATO');
    }
    await writeText(dir, MAIN, text);
    await writeText(dir, BACKUP, text);
    if (!(await getFile(dir, README))) await writeText(dir, README, TESTO);
    return (await getFile(dir, MAIN)).lastModified;
};
