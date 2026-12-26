// iPhone: che nome dare al file da mandare al Mac e come ricevere l'archivio del Mac senza perdere
// quello che sul telefono non è ancora arrivato di là. Puro, provato in test/phone.test.js.
import { sameArchive } from './engine.js';
import { merge3, equal, warnings } from './merge.js';
import { hashData, head, union } from './lineage.js';
import { DA_IPHONE } from '../../programma.js';

const two = (n) => String(n).padStart(2, '0');

// sempre un nome nuovo: così iOS non chiede mai di sostituire e un invio non copre quello prima
export const phoneFileName = (d = new Date()) =>
    `${DA_IPHONE}${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}_${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}.json`;

// data/sync = ciò che è aperto sul telefono; base = l'ultimo archivio ricevuto dal Mac; incoming = il file scelto ora
export const receive = ({ data, sync, base, incoming }) => {
    if (!sameArchive({ data, sync }, incoming)) throw Object.assign(new Error('ALTRO_ARCHIVIO'), { code: 'ALTRO_ARCHIVIO' });
    const theirs = incoming.sync.chain || [];
    // niente di solo qui: o non è cambiato nulla dall'ultima volta, o il Mac ha già ricevuto tutto
    const clean = (base && equal(data, base)) || (sync.hash === hashData(data) && theirs.includes(head(sync)));
    const nothing = { conflicts: [], removals: [], additions: [], recovered: [], kept: [], warnings: [] };
    // una copia vecchia (già passata di qui): non c'è niente da prendere, e soprattutto niente da cancellare
    if (head(incoming.sync) && (sync.chain || []).includes(head(incoming.sync)) && head(incoming.sync) !== head(sync)) return { ...nothing, data, sync, pending: !clean, old: true };
    if (clean) {
        const { additions, removals } = merge3(data, data, incoming.data);
        return { ...nothing, data: incoming.data, sync: incoming.sync, additions, removals, pending: false };
    }
    const r = merge3(base, data, incoming.data);
    const pending = !equal(r.data, incoming.data); // resta qualcosa che il Mac non ha
    const next = {
        ...sync,
        id: sync.id || incoming.sync.id,
        // senza antenato non si dichiara di discendere dal file del Mac: di là, se no, sembrerebbero novità anche le cose cancellate
        chain: base ? union(sync.chain, theirs) : sync.chain || [],
        hash: null,
        keysRev: Math.max(sync.keysRev || 0, incoming.sync.keysRev || 0),
    };
    return { ...r, sync: pending ? next : incoming.sync, warnings: warnings(r.data), pending };
};
