// Forma ammessa dell'indirizzo di scambio. PURO (serve sia al QR sia al trasporto).
// Un indirizzo https:// o wss://, oppure fino a tre wss:// separati da UNO spazio (usati tutti insieme).
// «utente:parola@» è ammesso solo per wss:// (broker che lo richiedono): non è un segreto nostro, viaggia nel QR.
const ONE = /^(https:\/\/|wss:\/\/([A-Za-z0-9._-]{1,64}:[A-Za-z0-9._-]{1,64}@)?)[A-Za-z0-9.-]+(:\d+)?(\/[A-Za-z0-9._~\/-]*)?$/;
export const MAX_URLS = 3;
export const MAX_URL_CHARS = 240;
export const splitRelay = (u) => String(u).split(' ');
export const isRelayUrl = (u) => {
    if (typeof u !== 'string' || u.length > MAX_URL_CHARS) return false;
    const all = splitRelay(u);
    return all.length <= MAX_URLS && new Set(all).size === all.length && all.every((x) => ONE.test(x) && (all.length === 1 || x.startsWith('wss://')));
};
export const hostOf = (u) => String(u).replace(/^[a-z]+:\/\/([^@/]*@)?/, '').split(/[/:]/)[0];
