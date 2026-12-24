// Ridare al paziente il suo diario (telefono nuovo, memoria cancellata). Il professionista lo chiude con la chiave
// pubblica che il telefono aveva ricavato dalla passphrase: lo riapre solo chi conosce quella passphrase.
//   box = sale(16) || busta
import { concat, b64u, utf8 } from '../crypto/bytes.js';
import { randomBytes } from '../crypto/random.js';
import { generateKeys } from '../crypto/kem.js';
import { daPassphrase } from '../crypto/pwkdf.js';
import { sigilla, apriBusta } from './busta.js';
import { pulisci } from './validare.js';

const SCOPO = 'scambio/ripristino', MAX_APERTO = 4 * 1024 * 1024;
const testaDi = (pid) => concat(utf8('R1'), b64u.dec(pid));

// Lato paziente, quando ha la passphrase sotto mano: { salt, pub } da salvare e mandare nel rapporto.
export const chiaveRipristino = async (passphrase, sale = randomBytes(16), iterazioni) => ({
    salt: b64u.enc(sale), pub: b64u.enc(generateKeys(await daPassphrase(passphrase, sale, iterazioni)).publicKey),
});

// Lato professionista. `rp` = { salt, pub } preso dall'ultimo rapporto.
export const sigillaRipristino = async ({ rp, psk, pid, diario }) => {
    const busta = await sigilla({ pk: b64u.dec(rp.pub), psk, testa: testaDi(pid), scopo: SCOPO, dati: diario });
    return b64u.enc(concat(b64u.dec(rp.salt), busta));
};

// Lato paziente. Lancia PASSPHRASE se non è quella usata allora.
export const apriRipristino = async ({ box, passphrase, psk, pid, iterazioni }) => {
    const b = b64u.dec(box), sale = b.subarray(0, 16);
    const coppia = generateKeys(await daPassphrase(passphrase, new Uint8Array(sale), iterazioni));
    try {
        return pulisci(await apriBusta({ sk: coppia.secretKey, psk: b64u.dec(psk), testa: testaDi(pid), scopo: SCOPO, busta: b.subarray(16), maxAperto: MAX_APERTO }));
    } catch { throw new Error('PASSPHRASE'); }
};
