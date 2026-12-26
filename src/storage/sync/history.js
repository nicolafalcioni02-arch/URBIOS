// La cartella «Storico» dentro Archivio URBIOS: ogni versione scritta resta lì, così l'unione sa da dove
// si era partiti e nessuna sovrascrittura (nemmeno di iCloud) cancella davvero qualcosa.
//   v_<quando>_<rev>.ver|.vec      versione compatta (compressa; .vec cifrata) per l'unione
//   giorno_AAAA-MM-GG.json         l'archivio com'era prima del primo salvataggio del giorno (si apre da URBIOS)
//   prima_di_unire_<quando>.json   com'erano le due parti prima di un'unione
//   importato_<quando>_<nome>      i file arrivati dagli altri dispositivi, già uniti (di quelli dell'iPhone, gli ultimi 30)
import { b64, encryptJson, decryptJson } from '../cryptoVault.js';
import { buildEncryptedText, parseArchiveText } from '../archiveFile.js';
import { DA_IPHONE } from '../../programma.js';

export const HISTORY = 'Storico';
const KEEP_LAST = 150; // versioni più recenti
const KEEP_DAYS = 60; // poi l'ultima di ogni giorno
const KEEP_COPIES = 30;
const VERSION = /^v_([0-9a-z]+)_([0-9a-z]+)\.(ver|vec)$/;

export const historyDir = (dir) => dir.getDirectoryHandle(HISTORY, { create: true });

export const readEntry = async (dir, name) => {
    try {
        return await (await (await dir.getFileHandle(name)).getFile()).text();
    } catch (e) {
        if (e && e.name === 'NotFoundError') return null;
        throw e;
    }
};
export const writeEntry = async (dir, name, text) => {
    const w = await (await dir.getFileHandle(name, { create: true })).createWritable();
    await w.write(text);
    await w.close();
};
const names = async (dir) => {
    const out = [];
    for await (const k of dir.keys()) out.push(k);
    return out;
};

const pipe = async (data, stream) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());

export const listVersions = async (dir) =>
    (await names(await historyDir(dir)))
        .map((name) => { const m = VERSION.exec(name); return m && { name, at: parseInt(m[1], 36), rev: m[2], encrypted: m[3] === 'vec' }; })
        .filter(Boolean)
        .sort((a, b) => a.at - b.at);

// db = archivio con il suo `sync`; si scrive una volta sola per revisione
export const saveVersion = async (dir, db, master, at = Date.now()) => {
    const rev = db.sync.chain[db.sync.chain.length - 1];
    if ((await listVersions(dir)).some((v) => v.rev === rev)) return;
    const z = b64.enc(await pipe(JSON.stringify(db), new CompressionStream('gzip')));
    const text = JSON.stringify(master ? await encryptJson(master, { z }) : { z });
    await writeEntry(await historyDir(dir), `v_${at.toString(36).padStart(9, '0')}_${rev}.${master ? 'vec' : 'ver'}`, text);
};

// null = non si legge (altra chiave, file incompleto)
export const readVersion = async (dir, version, master) => {
    try {
        let obj = JSON.parse(await readEntry(await historyDir(dir), version.name));
        if (version.encrypted) obj = await decryptJson(master, obj);
        return JSON.parse(new TextDecoder().decode(await pipe(b64.dec(obj.z), new DecompressionStream('gzip'))));
    } catch {
        return null;
    }
};

const day = (t) => new Date(t).toISOString().slice(0, 10);

export const dailyCopy = async (dir, mainName) => {
    const h = await historyDir(dir);
    const name = `giorno_${day(Date.now())}.json`;
    if ((await readEntry(h, name)) !== null) return;
    const text = await readEntry(dir, mainName);
    if (text !== null) await writeEntry(h, name, text);
};

// si sfoltiscono le copie automatiche e i file mandati dall'iPhone; gli altri file importati (copie di iCloud,
// file messi a mano nella cartella) non si toccano mai
export const prune = async (dir) => {
    const h = await historyDir(dir);
    const versions = await listVersions(dir);
    const lastOfDay = new Map(versions.map((v) => [day(v.at), v.name]));
    const keep = new Set([...versions.slice(-KEEP_LAST).map((v) => v.name), ...[...lastOfDay.values()].slice(-KEEP_DAYS)]);
    const all = await names(h);
    const old = (prefix, has = '') => all.filter((n) => n.startsWith(prefix) && n.includes(has)).sort().slice(0, -KEEP_COPIES);
    for (const n of [...versions.map((v) => v.name).filter((n) => !keep.has(n)), ...old('giorno_'), ...old('prima_di_unire_'), ...old('importato_', `_${DA_IPHONE}`)]) await h.removeEntry(n);
};

// password appena attivata: le copie in chiaro nello Storico vanno cifrate, non lasciate leggibili
export const protect = async (dir, master, keyBlock) => {
    const h = await historyDir(dir);
    for (const n of await names(h)) {
        if (n.endsWith('.ver')) {
            await writeEntry(h, n.replace(/ver$/, 'vec'), JSON.stringify(await encryptJson(master, JSON.parse(await readEntry(h, n)))));
            await h.removeEntry(n);
        } else if (n.endsWith('.json')) {
            let parsed;
            try { parsed = parseArchiveText(await readEntry(h, n)); } catch { continue; }
            if (!parsed.encrypted) await writeEntry(h, n, await buildEncryptedText(parsed.data, master, keyBlock));
        }
    }
};
