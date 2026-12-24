// Le impostazioni «App paziente» del professionista e ciò che ne viaggia insieme al piano (voce `studio`).
import { b64u } from '../crypto/bytes.js';
import { chiavePubblica } from './pubblica.js';
import { testo, numero } from './validare.js';

export const PREDEFINITE = { nome: '', telefono: '', richiesta: true, ogniGiorni: 7, testo: 'Ehi, come va? Aggiornami su come sta andando!', cosa: { allenamenti: true, pasti: true, pesi: true, note: true } };
export const impostazioniApp = (db) => ({ ...PREDEFINITE, ...(db?.appPaziente || {}), cosa: { ...PREDEFINITE.cosa, ...(db?.appPaziente?.cosa || {}) } });

// «333 123 4567», «+39 333…», «0039…» → cifre col prefisso internazionale, come le vuole WhatsApp. '' se non è un numero.
export const numeroWhatsApp = (v) => {
    let n = String(v || '').trim();
    const piu = n.startsWith('+');
    n = n.replace(/\D/g, '');
    if (n.startsWith('00')) n = n.slice(2);
    else if (!piu && /^3\d{8,9}$/.test(n)) n = '39' + n;
    return n.length >= 8 && n.length <= 15 ? n : '';
};

const B64 = (v, byte) => typeof v === 'string' && /^[A-Za-z0-9_-]+$/.test(v) && b64u.dec(v).length === byte;

// Voce da mettere nel piano. `chiave` = quella dell'archivio (chiavi.js).
export const vociStudio = ({ db, chiave, pid, psk, nomeStudio = '' }) => {
    const i = impostazioniApp(db);
    return {
        t: 'studio', v: 1, pk: chiavePubblica(chiave), pid: b64u.enc(pid), k: b64u.enc(psk),
        nome: testo(i.nome || nomeStudio, 80), tel: numeroWhatsApp(i.telefono),
        ogni: i.richiesta ? Math.round(numero(Number(i.ogniGiorni), 1, 90) ?? 7) : 0,
        testo: testo(i.testo || PREDEFINITE.testo, 200),
        cosa: Object.fromEntries(Object.keys(PREDEFINITE.cosa).map((k) => [k, i.cosa[k] !== false])),
    };
};

// Controllo di una voce `studio` ricevuta. Lancia se qualcosa non torna.
export const leggiStudio = (m) => {
    if (!m || m.t !== 'studio' || m.v !== 1 || !B64(m.pk, 1216) || !B64(m.pid, 9) || !B64(m.k, 32)) throw new Error('PIANO_NON_VALIDO');
    const visto = m.visto || {};
    return {
        pk: m.pk, pid: m.pid, k: m.k, nome: testo(m.nome, 80), tel: /^\d{8,15}$/.test(m.tel) ? m.tel : '',
        ogni: Math.round(numero(m.ogni, 0, 90) ?? 0), testo: testo(m.testo, 200),
        cosa: Object.fromEntries(Object.keys(PREDEFINITE.cosa).map((k) => [k, m.cosa?.[k] !== false])),
        visto: { rp: typeof visto.rp === 'string' ? visto.rp.slice(0, 24) : '' },
    };
};
