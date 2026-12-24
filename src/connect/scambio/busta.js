// Busta cifrata per un destinatario (chiave pubblica) con un segreto in più (PSK):
//   cipherText X-Wing (1120) || AES-256-GCM( padding( deflate( JSON ) ) )
// chiave = HKDF(segreto KEM || PSK, salt = testa, scopo). La testa (versione, paziente) è autenticata.
import { encapsulate, decapsulate, LENGTHS } from '../crypto/kem.js';
import { seal, open } from '../crypto/aead.js';
import { pad, unpad } from '../crypto/padding.js';
import { hkdfSha256 } from '../crypto/kdf.js';
import { concat, utf8 } from '../crypto/bytes.js';
import { comprimi, espandi } from '../offline/comprimi.js';

const BLOCCO = 256;
const chiave = (segreto, psk, testa, scopo) => hkdfSha256(concat(segreto, psk), { salt: testa, purpose: scopo });

export const sigilla = async ({ pk, psk, testa, scopo, dati }) => {
    const zip = await comprimi(utf8(JSON.stringify(dati)));
    const { cipherText, sharedSecret } = encapsulate(pk);
    const box = await seal(chiave(sharedSecret, psk, testa, scopo), pad(zip, BLOCCO), concat(testa, cipherText));
    return concat(cipherText, box);
};

// Lancia se la chiave è sbagliata o un solo byte è cambiato.
export const apriBusta = async ({ sk, psk, testa, scopo, busta, maxAperto }) => {
    if (busta.length < LENGTHS.cipherText + BLOCCO) throw new Error('BUSTA_NON_VALIDA');
    const cipherText = busta.subarray(0, LENGTHS.cipherText);
    const k = chiave(decapsulate(cipherText, sk), psk, testa, scopo);
    const zip = unpad(await open(k, busta.subarray(LENGTHS.cipherText), concat(testa, cipherText)), BLOCCO);
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await espandi(zip, maxAperto)));
};
