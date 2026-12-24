// Chiavi dello scambio col paziente. L'archivio del professionista tiene solo un seme (db.scambio.chiavi):
// da quello si ricavano la sua coppia di chiavi e, per ogni paziente, un segreto in più (PSK).
// Più di una chiave è possibile (due dispositivi prima di allinearsi): per scrivere vale la più vecchia, per leggere tutte.
import { randomBytes } from '../crypto/random.js';
import { hkdfSha256 } from '../crypto/kdf.js';
import { b64u, utf8 } from '../crypto/bytes.js';
import { generateKeys } from '../crypto/kem.js';

export const nuovaChiave = (now = Date.now()) => ({ id: b64u.enc(randomBytes(9)), seme: b64u.enc(randomBytes(32)), il: now });
export const chiaviDi = (db) => [...(db?.scambio?.chiavi || [])].filter((c) => c?.seme).sort((a, b) => a.il - b.il || String(a.id).localeCompare(String(b.id)));
export const coppiaDi = (chiave) => generateKeys(b64u.dec(chiave.seme));
// identificativo del paziente nei messaggi: ricavato dall'id in archivio, non dice chi è
export const pidDi = (patientId) => hkdfSha256(utf8(String(patientId)), { purpose: 'scambio/pid', length: 9 });
export const pskDi = (chiave, patientId) => hkdfSha256(b64u.dec(chiave.seme), { salt: utf8(String(patientId)), purpose: 'scambio/psk' });

// Crea la chiave dell'archivio la prima volta che serve. → db con la chiave (lo stesso oggetto se c'era già).
// `inAttesa` fa sì che due richieste ravvicinate sullo stesso archivio usino la stessa chiave (un altro archivio, aperto
// senza ricaricare la pagina, ne ha una sua). Senza `onUpdateDb` non si crea nulla.
const inAttesa = new WeakMap();
export const assicuraChiave = (db, onUpdateDb) => {
    if (!db || chiaviDi(db).length) return db;
    if (!onUpdateDb) return db;
    const archivio = db.pazienti || db, nuova = inAttesa.get(archivio) || nuovaChiave();
    inAttesa.set(archivio, nuova);
    onUpdateDb((prev) => (chiaviDi(prev).length ? prev : { ...prev, scambio: { ...(prev.scambio || {}), chiavi: [nuova] } }));
    return { ...db, scambio: { ...(db.scambio || {}), chiavi: [nuova] } };
};
