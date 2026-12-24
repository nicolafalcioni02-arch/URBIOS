// Chiave da una passphrase: PBKDF2-SHA256, 600.000 iterazioni (SEC-11), la stessa forza della cassaforte.
import { utf8 } from './bytes.js';

export const ITERAZIONI = 600000;

export const daPassphrase = async (passphrase, salt, iterazioni = ITERAZIONI) => {
    if (typeof passphrase !== 'string' || !passphrase || !(salt instanceof Uint8Array) || salt.length < 16) throw new Error('pwkdf: dati mancanti');
    const base = await crypto.subtle.importKey('raw', utf8(passphrase.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iterazioni }, base, 256));
};
