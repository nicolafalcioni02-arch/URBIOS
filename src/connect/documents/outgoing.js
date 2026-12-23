// Da documento → messaggio doc.put pronto per l'invio. PURO (nessuna chiave, nessuna rete).
// `link` = stato dell'invio già fatto per questa fonte: { docId, rev } oppure nullo (prima volta).
import { b64u } from '../crypto/bytes.js';
import { randomBytes } from '../crypto/random.js';
import { encodeMessage } from '../sync/message.js';
import { findIdentifiers } from '../sync/identifiers.js';
import { dividi } from './parti.js';

// Il titolo non deve mai contenere il nome del paziente; il controllo riguarda anche note e voci.
export const buildPut = ({ doc, link, forbidden = [], maxBytes, now = Date.now() }) => {
    const found = findIdentifiers(doc, forbidden);
    if (found.length) { const e = new Error('Il documento contiene dati che identificano il paziente: ' + found.join(', ')); e.code = 'IDENTIFIERS'; e.found = found; throw e; }
    // La revisione è anche l'ora dell'invio: se l'archivio viene ripristinato da un backup, i nuovi invii restano «più
    // recenti» di quelli già sul telefono. `n` è il numero che si mostra a chi invia.
    const rev = Math.max((link?.rev || 0) + 1, Math.floor(now / 1000));
    const n = (link?.n || link?.rev || 0) + 1;
    const docId = link?.docId || 'c1.' + b64u.enc(randomBytes(16));
    const msg = { v: 1, t: 'doc.put', ref: b64u.enc(randomBytes(16)), docId, kind: doc.kind, rev, parentRev: link?.rev ?? null, title: doc.title.slice(0, 120), body: doc.body, at: Math.floor(now / 1000) };
    encodeMessage(msg, maxBytes);                        // valida schema e dimensione prima di accodare
    return { msg, link: { docId, rev, n, ref: msg.ref } };
};

// Il piano intero, in uno o più messaggi. `link.parti` = docId delle parti oltre la prima: restano gli stessi nei nuovi
// invii, così sul telefono si aggiornano invece di accumularsi. Tutti i messaggi hanno la stessa revisione.
export const buildParti = ({ doc, link, forbidden = [], maxBytes, now = Date.now() }) => {
    const docId = link?.docId || 'c1.' + b64u.enc(randomBytes(16));
    const corpi = dividi(doc, docId, maxBytes);
    const parti = [...(link?.parti || [])];
    while (parti.length < corpi.length - 1) parti.push('c1.' + b64u.enc(randomBytes(16)));
    const fatti = corpi.map((body, i) => buildPut({ doc: { ...doc, body }, link: { ...(link || {}), docId: i ? parti[i - 1] : docId }, forbidden, maxBytes, now }));
    const msgs = fatti.map((x) => x.msg);
    return { msgs, link: { ...fatti[0].link, ...(parti.length ? { parti } : {}), ...(msgs.length > 1 ? { refs: msgs.map((m) => m.ref) } : {}) } };
};

// Termini da vietare ricavati dal paziente (nome, cognome, soprannome): MAI inviati, solo confrontati in locale.
export const forbiddenTermsOf = (p) => [p?.nome, p?.cognome, p?.soprannome, ...String(p?.nome || '').split(/\s+/), ...String(p?.cognome || '').split(/\s+/)].filter((t) => typeof t === 'string' && t.trim().length >= 2);

// Ritiro della revisione corrente di un documento già inviato: il paziente non lo vede più (resta nella sua storia locale).
export const buildWithdraw = ({ link, maxBytes }) => {
    if (!link || !link.docId || !link.rev) throw new Error('Documento mai inviato.');
    const msg = { v: 1, t: 'doc.withdraw', ref: b64u.enc(randomBytes(16)), docId: link.docId, rev: link.rev };
    encodeMessage(msg, maxBytes);
    return msg;
};
