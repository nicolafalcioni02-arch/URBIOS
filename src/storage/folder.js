// La cartella URBIOS sul computer (Chrome ed Edge): archivio più copia di riserva, scritti da soli.
// Il browser dà accesso SOLO alla cartella scelta dall'utente; qui si ricorda qual è.
import { loadWorking, saveWorking } from './workingCopy';

export const MAIN = 'URBIOS_archivio.json';
export const BACKUP = 'URBIOS_riserva.json';
const README = 'LEGGIMI - non toccare.txt';
const TESTO = `CARTELLA DI URBIOS

Qui dentro c'è il tuo archivio (${MAIN}) e la sua copia di riserva (${BACKUP}).
Ci pensa URBIOS a tenerli aggiornati.

Non rinominare, non spostare, non aprire e non cancellare niente.
Non diamo assistenza su questa cartella: se non sei pratico, lasciala com'è.

I file restano su questo computer: URBIOS non li manda a nessuno.
`;

export const folderSupported = () => typeof window !== 'undefined' && !!window.showDirectoryPicker && window.isSecureContext;

const err = (code) => Object.assign(new Error(code), { code });

export const rememberFolder = (dir) => saveWorking(dir, 'folder').catch(() => {});
export const savedFolder = () => loadWorking('folder').catch(() => null);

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

// Va chiamata subito dopo un clic. Se si sceglie una cartella qualsiasi (es. Documenti), dentro si crea "Archivio URBIOS".
export const pickFolder = async () => {
    const dir = await window.showDirectoryPicker({ mode: 'readwrite', id: 'urbios' });
    await allow(dir);
    if (dir.name === 'Archivio URBIOS' || (await getFile(dir, MAIN)) || (await getFile(dir, BACKUP))) return dir;
    return dir.getDirectoryHandle('Archivio URBIOS', { create: true });
};

export const readFolder = async (dir) => {
    if (!(await exists(dir))) throw err('MANCA');
    const main = await getFile(dir, MAIN);
    const backup = await getFile(dir, BACKUP);
    if (!main && !backup) throw err('VUOTA');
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
