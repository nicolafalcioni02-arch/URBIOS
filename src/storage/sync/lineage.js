// Da quali versioni discende un archivio. Viaggia dentro il file (chiave `sync`), mai dentro i dati dell'app.
//   { id: archivio, chain: [revisioni, la più recente in fondo], hash: contenuto dell'ultima, keysRev: cambi di password }
const MAX = 2000;

export const newRev = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(36).padStart(2, '0')).join('');
export const head = (sync) => sync?.chain?.[sync.chain.length - 1];
export const splitSync = (db) => {
    const { sync, ...data } = db;
    return { data, sync: sync || {} };
};
export const union = (a = [], b = []) => [...new Set([...a, ...b])].slice(-MAX);

// hash veloce (cyrb53) per capire se il contenuto è cambiato
export const hashData = (data) => {
    const str = JSON.stringify(data);
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
        const ch = str.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
};

// nuova revisione solo se il contenuto è cambiato: una revisione = un solo contenuto
export const stamp = (sync, data) => {
    const hash = hashData(data);
    if (sync.hash === hash && sync.id && head(sync)) return sync;
    return { ...sync, id: sync.id || newRev(), chain: union(sync.chain, [newRev()]), hash };
};
