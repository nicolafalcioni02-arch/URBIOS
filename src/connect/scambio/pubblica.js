// Chiave pubblica dell'archivio (e l'impronta corta di una chiave pubblica).
import { b64u } from '../crypto/bytes.js';
import { hkdfSha256 } from '../crypto/kdf.js';
import { coppiaDi } from './chiavi.js';

export const chiavePubblica = (chiave) => b64u.enc(coppiaDi(chiave).publicKey);
export const impronta = (pubB64) => b64u.enc(hkdfSha256(b64u.dec(pubB64), { purpose: 'scambio/impronta', length: 9 }));
