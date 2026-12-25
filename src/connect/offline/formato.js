// Piano senza server: documenti `doc.put` compressi, dentro uno o più QR stampati oppure in un messaggio da copiare.
// Insieme possono viaggiare la voce `studio` (per rispondere al professionista) e `ripristino` (il diario, cifrato).
// I piani non sono cifrati: sul foglio sono già scritti in chiaro.
import { utf8 } from '../crypto/bytes.js';
import { decodeMessage } from '../sync/message.js';
import { leggiStudio } from '../scambio/studio.js';
import { comprimi, espandi } from './comprimi.js';

const TESTA = 'URB1';                   // inizio di ogni QR
const SEGNO = 'URBIOS1:';               // inizio del piano dentro un messaggio
export const PEZZO = 900;               // byte di piano per QR: resta leggibile anche stampato a 50 mm
const MAX_COMPRESSO = 160 * 1024, MAX_APERTO = 2 * 1024 * 1024, MAX_MESSAGGI = 44, MAX_MESSAGGIO = 64 * 1024, MAX_BOX = 130 * 1024;

export const impacchetta = async (msgs) => {
    const b = await comprimi(utf8(JSON.stringify(msgs)));
    if (b.length > MAX_COMPRESSO) throw new Error('PIANO_TROPPO_GRANDE');
    return b;
};

// La forma che l'app si aspetta: un piano scritto male bloccherebbe le schermate a ogni apertura.
const oggetto = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const elenco = (x, ok = () => true) => Array.isArray(x) && x.every((y) => oggetto(y) && ok(y));
const seCe = (x, ok) => x === undefined || ok(x);
const nome = (x) => seCe(x, (v) => typeof v === 'string');
const quanto = (x) => x == null || (Number.isFinite(x) && x >= 0 && x <= 100000);
const semplici = (o) => Object.values(o).every((v) => v === null || typeof v !== 'object');   // testi e numeri, mai oggetti da mostrare a schermo
const voce = (v) => nome(v.n) && quanto(v.g) && quanto(v.kcal);
const FORMA = {
    diet: (b) => elenco(b.giorni, (g) => nome(g.titolo) && elenco(g.pasti, (p) => nome(p.nome) && elenco(p.voci, voce) && seCe(p.alternative, (a) => elenco(a, voce))))
        && seCe(b.micro, elenco) && seCe(b.integratori, elenco) && seCe(b.indicazioni, (v) => Array.isArray(v) && v.every((y) => typeof y === 'string')) && seCe(b.obiettivo, oggetto),
    training: (b) => seCe(b.sesso, (v) => v === 'M' || v === 'F') && elenco(b.settimane, (w) => nome(w.titolo) && elenco(w.giorni, (g) => nome(g.titolo) && elenco(g.esercizi, (e) => nome(e.nome) && semplici(e)))),
};

export const controlla = (m) => {
    if (m?.t === 'studio') return { t: 'studio', ...leggiStudio(m) };
    if (m?.t === 'ripristino') {
        if (m.v !== 1 || typeof m.box !== 'string' || m.box.length > MAX_BOX || !/^[A-Za-z0-9_-]+$/.test(m.box)) throw new Error('PIANO_NON_VALIDO');
        return { t: 'ripristino', box: m.box };
    }
    const ok = decodeMessage(utf8(JSON.stringify(m)), MAX_MESSAGGIO);
    if (ok.t !== 'doc.put') throw new Error('PIANO_NON_VALIDO');   // da qui si aggiungono piani, mai ritiri o scollegamenti
    if (FORMA[ok.kind] && !(oggetto(ok.body) && FORMA[ok.kind](ok.body))) throw new Error('PIANO_NON_VALIDO');
    return ok;
};

// Byte compressi → voci già controllate.
export const apri = async (bytes) => {
    if (!bytes?.length || bytes.length > MAX_COMPRESSO) throw new Error('PIANO_NON_VALIDO');
    let lista;
    try { lista = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await espandi(bytes, MAX_APERTO))); }
    catch { throw new Error('PIANO_NON_VALIDO'); }
    if (!Array.isArray(lista) || !lista.length || lista.length > MAX_MESSAGGI) throw new Error('PIANO_NON_VALIDO');
    return lista.map(controlla);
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
export const inTesto = (bytes) => { let t = ''; for (const x of bytes) t += String.fromCharCode(x); return SEGNO + btoa(t) + '#'; };

// Il paziente incolla tutto il messaggio (saluti compresi): si cerca il blocco del piano. Nullo se non c'è.
export const daTesto = (testo) => {
    const s = String(testo || ''), i = s.lastIndexOf(SEGNO);   // due messaggi incollati insieme: vale l'ultimo
   
    if (i < 0) return null;
    const m = /^[A-Za-z0-9+/\s]+={0,2}/.exec(s.slice(i + SEGNO.length));
    if (!m) return null;
    try { return Uint8Array.from(atob(m[0].replace(/\s+/g, '')), (c) => c.charCodeAt(0)); } catch { return null; }
};
