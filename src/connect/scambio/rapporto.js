// L'aggiornamento dal paziente al professionista: «URBIOSR:…#». Lo apre solo l'archivio del professionista.
//   byte: versione(1) || paziente(9) || busta
import { concat, b64u } from '../crypto/bytes.js';
import { sigilla, apriBusta } from './busta.js';
import { coppiaDi, chiaviDi, pidDi, pskDi } from './chiavi.js';
import { pulisci } from './validare.js';
import { inCodice, codici } from './testo.js';

export const SEGNO = 'URBIOSR:';
const SCOPO = 'scambio/rapporto', MAX_BYTE = 200 * 1024, MAX_APERTO = 4 * 1024 * 1024;

// Lato paziente. `studio` = { pk, pid, k } ricevuti col piano.
export const sigillaRapporto = async ({ studio, dati }) => {
    const testa = concat(new Uint8Array([1]), b64u.dec(studio.pid));
    return inCodice(SEGNO, concat(testa, await sigilla({ pk: b64u.dec(studio.pk), psk: b64u.dec(studio.k), testa, scopo: SCOPO, dati })));
};

export const trovaRapporti = (testo) => codici(SEGNO, testo);

// Lato professionista: a chi appartiene e cosa contiene. Errori: PAZIENTE_SCONOSCIUTO, NON_SI_APRE.
export const apriRapporto = async (db, bytes) => {
    if (!bytes || bytes.length > MAX_BYTE || bytes.length < 10 || bytes[0] !== 1) throw new Error('NON_SI_APRE');
    const testa = bytes.subarray(0, 10), pid = b64u.enc(bytes.subarray(1, 10));
    const patient = (db?.pazienti || []).find((p) => b64u.enc(pidDi(p.id)) === pid);
    if (!patient) throw new Error('PAZIENTE_SCONOSCIUTO');
    for (const chiave of chiaviDi(db)) {
        try {
            const dati = await apriBusta({ sk: coppiaDi(chiave).secretKey, psk: pskDi(chiave, patient.id), testa, scopo: SCOPO, busta: bytes.subarray(10), maxAperto: MAX_APERTO });
            return { patientId: patient.id, dati: pulisci(dati) };
        } catch { /* si prova la chiave dopo */ }
    }
    throw new Error('NON_SI_APRE');
};
