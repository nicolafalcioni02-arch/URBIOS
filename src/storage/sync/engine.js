// Mac: raccoglie tutto ciò che è cambiato nella cartella (archivio sostituito da un altro dispositivo, file
// salvati lì accanto, versioni che qualcuno ha sovrascritto), lo unisce a ciò che è aperto e lo scrive
// senza cancellare niente. Nessuna dipendenza da React: provato in test/engine.test.js con una cartella finta.
import { buildEncryptedText, buildPlainText, parseArchiveText, openEncrypted } from '../archiveFile.js';
import { decryptJson } from '../cryptoVault.js';
import { normalizeDb, SCHEMA_VERSION } from '../schema.js';
import { MAIN, BACKUP, writeFolder } from '../folder.js';
import { merge3, equal, warnings } from './merge.js';
import { splitSync, stamp, union, head } from './lineage.js';
import { historyDir, readEntry, writeEntry, listVersions, readVersion, saveVersion, dailyCopy, prune, protect } from './history.js';

const fail = (code) => Object.assign(new Error(code), { code });
const stampNow = () => new Date().toISOString().replace(/[:.]/g, '-');
const SKIP = /^URBIOS_(danneggiato|messo_da_parte)/; // copie che URBIOS stesso ha già messo da parte

export const buildText = (data, sync, crypt) => (crypt.master ? buildEncryptedText({ ...data, sync }, crypt.master, crypt.keyBlock) : buildPlainText({ ...data, sync }, { pretty: true }));

// crypt = { master, keyBlock, strip }: `strip` toglie il paziente di esempio (sta in example.js, che qui non si importa)
const clean = (raw, crypt) => {
    if (raw && raw.schemaVersion > SCHEMA_VERSION) throw fail('VERSIONE');
    const { data, sync } = splitSync(normalizeDb(raw));
    return { data: crypt.strip ? crypt.strip(data) : data, sync };
};

// Testo di un file → { data, sync, keys, sameKey }. Errori: CHIAVE | VERSIONE | ILLEGGIBILE
export const readSource = async (text, crypt) => {
    let parsed;
    try {
        parsed = parseArchiveText(text);
    } catch (e) {
        throw fail(e.message === 'TOO_NEW' ? 'VERSIONE' : 'ILLEGGIBILE');
    }
    if (!parsed.encrypted) return { ...clean(parsed.data, crypt), keys: null, sameKey: false };
    if (!crypt.master) throw fail('CHIAVE');
    let raw;
    try {
        raw = await decryptJson(crypt.master, parsed.payload);
    } catch {
        throw fail('CHIAVE');
    }
    return { ...clean(raw, crypt), keys: parsed.keys, sameKey: true };
};

// Salvataggio normale: la versione finisce nello Storico PRIMA dell'archivio. `CAMBIATO` = prima va unito.
export const save = async ({ dir, crypt, data, sync, mtime }) => {
    const main = await fileOf(dir, MAIN);
    if (mtime != null && !main) throw fail('MANCA');
    if (main && main.lastModified !== mtime) throw fail('CAMBIATO'); // mai sopra un archivio che non si è letto
    const next = stamp(sync, data);
    try {
        await saveVersion(dir, { ...data, sync: next }, crypt.master);
        await dailyCopy(dir, MAIN);
    } catch (e) {
        console.error('Storico non aggiornato', e); // il salvataggio va avanti: senza antenato l'unione è solo più prudente
    }
    const written = await writeFolder(dir, await buildText(data, next, crypt), mtime);
    await prune(dir).catch((e) => console.error('Storico non sfoltito', e));
    return { mtime: written, sync: next };
};

// Quando non si può unire: il lavoro aperto va nello Storico, sia per l'unione (versione) sia da aprire a mano.
export const park = async ({ dir, crypt, data, sync }) => {
    const next = stamp(sync, data);
    await saveVersion(dir, { ...data, sync: next }, crypt.master);
    await writeEntry(await historyDir(dir), `URBIOS_messo_da_parte_${stampNow()}.json`, await buildText(data, next, crypt));
};

const person = (p) => `${p.id}|${String(p.nome).trim().toLowerCase()}|${String(p.cognome).trim().toLowerCase()}`;
// stesso archivio? Stesso codice, stessa chiave, oppure almeno un paziente in comune
export const sameArchive = (mine, other) => {
    if (other.sameKey || (mine.sync.id && mine.sync.id === other.sync.id)) return true;
    const ours = new Set((mine.data.pazienti || []).map(person));
    return !other.data.pazienti.length || (other.data.pazienti || []).some((p) => ours.has(person(p)));
};

const fileNames = async (dir) => {
    const out = [];
    for await (const [name, h] of dir.entries()) if (h.kind === 'file' && /\.json$/i.test(name) && name !== MAIN && name !== BACKUP && !SKIP.test(name) && !name.startsWith('.')) out.push(name);
    return out.sort();
};

const fileOf = async (dir, name) => {
    try {
        return await (await dir.getFileHandle(name)).getFile();
    } catch (e) {
        if (e && e.name === 'NotFoundError') return null;
        throw e;
    }
};

// Che cosa c'è di nuovo? `mtime` = data dell'archivio che conosciamo.
export const collect = async ({ dir, crypt, data, sync, mtime }) => {
    const mine = { data, sync };
    const main = [];
    const extras = [];
    const foreign = [];

    // l'archivio stesso, se è cambiato da quando l'abbiamo letto
    const file = await fileOf(dir, MAIN);
    if (!file && mtime != null) throw fail('MANCA');
    if (file && file.lastModified !== mtime) {
        const s = await readSource(await file.text(), crypt); // se non si legge ci si ferma: mai sovrascrivere alla cieca
        if (!sameArchive(mine, s)) throw fail('ALTRO_ARCHIVIO');
        main.push({ kind: 'main', key: 'main', name: MAIN, ...s });
    }

    // altri archivi salvati nella cartella (iPhone, copie in conflitto di iCloud)
    for (const name of await fileNames(dir)) {
        const extra = await fileOf(dir, name);
        if (!extra) continue;
        const text = await extra.text();
        try {
            const s = await readSource(text, crypt);
            if (!sameArchive(mine, s)) foreign.push(name);
            else extras.push({ kind: 'extra', key: name, name, text, ...s });
        } catch {
            foreign.push(name); // non nostro, o ancora in arrivo da iCloud: resta dov'è
        }
    }

    // versioni nostre che nessuno di quelli sopra contiene: qualcuno le ha coperte (es. l'iPhone ha sostituito il file)
    const chain = new Set([sync, ...[...main, ...extras].map((s) => s.sync)].flatMap((s) => s.chain || []));
    const lost = [];
    const versions = await listVersions(dir);
    for (const v of versions.reverse()) { // dalla più recente: contiene già le precedenti
        if (chain.has(v.rev)) continue;
        const raw = await readVersion(dir, v, crypt.master);
        if (!raw) continue;
        const s = clean(raw, crypt);
        if (!sameArchive(mine, s)) continue;
        lost.push({ kind: 'version', key: v.rev, name: 'una versione sovrascritta', ...s });
        (s.sync.chain || []).forEach((r) => chain.add(r));
    }
    return { sources: [...main, ...lost, ...extras], foreign, mainMtime: file ? file.lastModified : null };
};

// Unisce (senza scrivere)
export const mergeSources = async ({ dir, crypt, data, sync, sources }) => {
    const byRev = new Map((await listVersions(dir)).map((v) => [v.rev, v]));
    const out = { data, chain: sync.chain || [], id: sync.id, keysRev: sync.keysRev || 0, keyBlock: crypt.keyBlock, conflicts: [], removals: [], recovered: [], additions: [], kept: [] };
    const deleted = new Map();
    for (const source of sources) {
        // l'antenato comune più recente di cui abbiamo ancora il contenuto; se manca, non si cancella nulla
        let base;
        for (const rev of [...(source.sync.chain || [])].reverse()) {
            if (!out.chain.includes(rev)) continue;
            const v = byRev.get(rev);
            const raw = v && (await readVersion(dir, v, crypt.master));
            const other = !raw && sources.find((s) => s !== source && head(s.sync) === rev);
            base = raw ? clean(raw, crypt).data : other ? other.data : undefined;
            if (base) break;
        }
        const r = merge3(base, out.data, source.data, source.key, deleted);
        out.data = r.data;
        out.chain = union(out.chain, source.sync.chain);
        out.id = out.id || source.sync.id;
        if (source.keys && (source.sync.keysRev || 0) > out.keysRev) {
            out.keysRev = source.sync.keysRev; // password cambiata sull'altro dispositivo
            out.keyBlock = source.keys;
        }
        out.conflicts.push(...r.conflicts);
        out.removals.push(...r.removals);
        out.kept.push(...r.kept);
        out.recovered.push(...r.recovered);
        out.additions.push(...r.additions);
    }
    out.changed = !equal(out.data, data);
    out.warnings = out.changed ? warnings(out.data) : [];
    return out;
};

// si toglie dalla cartella solo se la copia nello Storico è identica e nel frattempo il file non è cambiato
export const moveToHistory = async (dir, files, prefix) => {
    const history = await historyDir(dir);
    for (const f of files) {
        const kept = `${prefix}_${f.name}`;
        await writeEntry(history, kept, f.text);
        if ((await readEntry(history, kept)) === f.text && (await readEntry(dir, f.name)) === f.text) await dir.removeEntry(f.name);
    }
};

// Scrive il risultato. Prima mette al sicuro tutte le parti; i file arrivati si spostano nello Storico.
export const commit = async ({ dir, crypt, data, sync, collected, merged }) => {
    const { sources, mainMtime } = collected;
    const history = await historyDir(dir);
    const when = stampNow();
    for (const s of sources) if (head(s.sync)) await saveVersion(dir, { ...s.data, sync: s.sync }, crypt.master);

    // l'archivio contiene già tutto (es. salvato da un altro Mac): si adotta senza riscriverlo
    const [only] = sources;
    if (sources.length === 1 && only.kind === 'main' && head(only.sync) && equal(merged.data, only.data)) {
        const chain = union((sync.chain || []).filter((r) => !only.sync.chain.includes(r)), only.sync.chain);
        return { mtime: mainMtime, sync: { ...only.sync, chain, keysRev: merged.keysRev }, keyBlock: merged.keyBlock };
    }
    const crypto2 = { master: crypt.master, keyBlock: merged.keyBlock };

    const onDisk = await readEntry(dir, MAIN);
    if (onDisk !== null) await writeEntry(history, `prima_di_unire_${when}.json`, onDisk);
    const open = stamp(sync, data);
    await writeEntry(history, `prima_di_unire_${when}_aperto.json`, await buildText(data, open, crypt));
    await saveVersion(dir, { ...data, sync: open }, crypt.master);

    const next = stamp({ id: merged.id, chain: union(merged.chain, open.chain), keysRev: merged.keysRev }, merged.data);
    await saveVersion(dir, { ...merged.data, sync: next }, crypt.master);
    const mtime = await writeFolder(dir, await buildText(merged.data, next, crypto2), mainMtime);

    await moveToHistory(dir, sources.filter((x) => x.kind === 'extra'), `importato_${when}`);
    if (crypt.master) await protect(dir, crypt.master, merged.keyBlock); // nessuna copia in chiaro di un archivio cifrato
    await prune(dir).catch((e) => console.error('Storico non sfoltito', e));
    return { mtime, sync: next, keyBlock: merged.keyBlock };
};
