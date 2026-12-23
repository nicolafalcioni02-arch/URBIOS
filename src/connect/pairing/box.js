// I messaggi del pairing passano da un servizio pubblico: si cifrano con una chiave derivata dal segreto del QR.
// Così il servizio non vede i record dei dispositivi (non può riconoscere lo stesso professionista da un collegamento
// all'altro) e chi non ha visto il QR non può infilare messaggi che facciano fallire il collegamento.
import { seal, open } from '../crypto/aead.js';
import { hkdfSha256 } from '../crypto/kdf.js';
import { utf8 } from '../crypto/bytes.js';

export const createBox = (ps, pid, direction) => {
    const key = hkdfSha256(ps, { salt: utf8(pid), purpose: `pairing/box/${direction}` });
    const aad = utf8(`${pid}/${direction}`);
    return { seal: (bytes) => seal(key, bytes, aad), open: (bytes) => open(key, bytes, aad) };
};
