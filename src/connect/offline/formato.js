// Piano senza server: gli stessi `doc.put` dell'invio online, compressi, dentro uno o più QR stampati oppure in un
// messaggio da copiare. PURO (nessuna chiave, nessuna rete). Non è cifrato: sul foglio il piano è già scritto in chiaro.
import { utf8 } from '../crypto/bytes.js';
import { decodeMessage } from '../sync/message.js';

const TESTA = 'URB1';                   // inizio di ogni QR
const SEGNO = 'URBIOS1:';               // inizio del piano dentro un messaggio
export const PEZZO = 900;               // byte di piano per QR: resta leggibile stampato a 55 mm
const MAX_COMPRESSO = 120 * 1024, MAX_APERTO = 2 * 1024 * 1024, MAX_MESSAGGI = 40, MAX_MESSAGGIO = 64 * 1024;

const passa = async (bytes, flusso, max = Infinity) => {
    const lettore = new Blob([bytes]).stream().pipeThrough(flusso).getReader();
    const pezzi = [];
    let n = 0;
    for (;;) {
        const { done, value } = await lettore.read();
        if (done) break;
        if ((n += value.length) > max) { await lettore.cancel(); throw new Error('PIANO_TROPPO_GRANDE'); }
        pezzi.push(value);
    }
    const out = new Uint8Array(n);
    pezzi.reduce((i, p) => (out.set(p, i), i + p.length), 0);
    return out;
};

export const impacchetta = async (msgs) => {
    const b = await passa(utf8(JSON.stringify(msgs)), new CompressionStream('deflate-raw'));
    if (b.length > MAX_COMPRESSO) throw new Error('PIANO_TROPPO_GRANDE');
    return b;
};

// Byte compressi → messaggi già controllati (stesse regole di quelli che arrivano in rete).
export const apri = async (bytes) => {
    if (!bytes?.length || bytes.length > MAX_COMPRESSO) throw new Error('PIANO_NON_VALIDO');
    let lista;
    try { lista = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await passa(bytes, new DecompressionStream('deflate-raw'), MAX_APERTO))); }
    catch { throw new Error('PIANO_NON_VALIDO'); }
    if (!Array.isArray(lista) || !lista.length || lista.length > MAX_MESSAGGI) throw new Error('PIANO_NON_VALIDO');
    return lista.map((m) => {
        const ok = decodeMessage(utf8(JSON.stringify(m)), MAX_MESSAGGIO);
        if (ok.t !== 'doc.put') throw new Error('PIANO_NON_VALIDO');   // da qui si aggiungono piani, mai ritiri o scollegamenti
        return ok;
    });
};

// ---- QR ----
// Ogni QR: «URB1» · sigla del piano (2 byte) · posizione · quanti · dati. La sigla evita di mescolare due fogli diversi.
const sigla = (b) => { let h = 2166136261; for (const x of b) h = Math.imul(h ^ x, 16777619) >>> 0; return h & 0xffff; };

export const pezziQr = (bytes, max = PEZZO) => {
    const n = Math.max(1, Math.ceil(bytes.length / max)), passo = Math.ceil(bytes.length / n), s = sigla(bytes);
    if (n > 255) throw new Error('PIANO_TROPPO_GRANDE');
    return Array.from({ length: n }, (_, i) => {
        const dati = bytes.subarray(i * passo, (i + 1) * passo);
        const out = new Uint8Array(8 + dati.length);
        out.set(utf8(TESTA));
        out.set([s >> 8, s & 255, i, n], 4);
        out.set(dati, 8);
        return out;
    });
};

export const ePezzo = (b) => !!b && b.length > 8 && String.fromCharCode(b[0], b[1], b[2], b[3]) === TESTA && b[7] > 0 && b[6] < b[7];

// Raccoglie i QR nell'ordine in cui vengono inquadrati. `aggiungi` → { quanti, presi, bytes } (bytes solo quando ci sono tutti).
export const creaRaccolta = () => {
    let s = null, n = 0;
    const pezzi = new Map();
    return {
        aggiungi(b) {
            const id = (b[4] << 8) | b[5];
            if (id !== s || b[7] !== n) { pezzi.clear(); s = id; n = b[7]; }
            pezzi.set(b[6], b.slice(8));
            if (pezzi.size < n) return { quanti: n, presi: pezzi.size, bytes: null };
            const tutti = Array.from({ length: n }, (_, i) => pezzi.get(i));
            const out = new Uint8Array(tutti.reduce((t, p) => t + p.length, 0));
            tutti.reduce((i, p) => (out.set(p, i), i + p.length), 0);
            return { quanti: n, presi: n, bytes: sigla(out) === s ? out : null };
        },
    };
};

// ---- messaggio ----
export const inTesto = (bytes) => { let t = ''; for (const x of bytes) t += String.fromCharCode(x); return SEGNO + btoa(t); };

// Il paziente incolla tutto il messaggio (saluti compresi): si cerca il blocco del piano. Nullo se non c'è.
export const daTesto = (testo) => {
    const s = String(testo || ''), i = s.indexOf(SEGNO);
    if (i < 0) return null;
    const m = /^[A-Za-z0-9+/\s]+={0,2}/.exec(s.slice(i + SEGNO.length));
    if (!m) return null;
    try { return Uint8Array.from(atob(m[0].replace(/\s+/g, '')), (c) => c.charCodeAt(0)); } catch { return null; }
};
