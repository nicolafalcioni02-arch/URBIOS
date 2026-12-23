// Cartella finta, con la stessa forma di FileSystemDirectoryHandle: i file vivono in memoria.
let clock = 1000;
const missing = () => Object.assign(new Error('NotFoundError'), { name: 'NotFoundError' });

export const fakeDir = (name = 'Archivio URBIOS') => {
    const files = new Map();
    const dirs = new Map();
    const fileHandle = (n) => ({
        kind: 'file',
        getFile: async () => {
            const f = files.get(n);
            if (!f) throw missing();
            return { lastModified: f.mtime, text: async () => f.text };
        },
        createWritable: async () => {
            let text = '';
            return { write: async (t) => { text += t; }, close: async () => { files.set(n, { text, mtime: ++clock }); } };
        },
    });
    return {
        kind: 'directory',
        name,
        files,
        dirs,
        getFileHandle: async (n, o) => {
            if (!files.has(n) && !o?.create) throw missing();
            return fileHandle(n);
        },
        getDirectoryHandle: async (n, o) => {
            if (!dirs.has(n)) {
                if (!o?.create) throw missing();
                dirs.set(n, fakeDir(n));
            }
            return dirs.get(n);
        },
        removeEntry: async (n) => { if (!files.delete(n)) throw missing(); },
        async *keys() { yield* files.keys(); yield* dirs.keys(); },
        async *entries() {
            for (const n of files.keys()) yield [n, fileHandle(n)];
            for (const [n, d] of dirs) yield [n, d];
        },
        // scrittura «dall'esterno»: un altro dispositivo attraverso iCloud
        put: (n, text) => files.set(n, { text, mtime: ++clock }),
        read: (n) => files.get(n)?.text,
    };
};
