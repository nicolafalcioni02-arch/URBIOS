// Copia di lavoro nel browser (IndexedDB), per non perdere nulla se si aggiorna la pagina.
// Se l'archivio è cifrato, qui dentro c'è SOLO testo cifrato (la chiave esiste solo in memoria).
// Viene cancellata a "Esci".
import { LAB } from '../programma.js';

const DB_NAME = LAB ? 'urbios-lab' : 'urbios-local';
const STORE = 'kv';
const KEY = 'working';

const open = () =>
    new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });

const run = async (mode, fn) => {
    const db = await open();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => {
            db.close();
            resolve(req && req.result);
        };
        tx.onerror = () => {
            db.close();
            reject(tx.error);
        };
    });
};

// record: { text, fileHash, savedAt, fileName, encrypted }
export const saveWorking = (record, key = KEY) => run('readwrite', (s) => s.put(record, key));
export const loadWorking = (key = KEY) => run('readonly', (s) => s.get(key)).then((r) => r || null);
// «Esci»: via la copia di lavoro e l'ultimo archivio ricevuto (serve all'iPhone per sincronizzare)
export const clearWorking = () => run('readwrite', (s) => { s.delete('base'); return s.delete(KEY); });
