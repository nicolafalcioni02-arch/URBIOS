// Lato professionista: un testo incollato → aggiornamenti smistati sui pazienti, più «cosa c'è da leggere».
import { trovaRapporti, apriRapporto } from './rapporto.js';
import { unisciRapporto } from './unisci.js';

// Decifra tutti i messaggi del testo. → [{ patientId, dati } | { errore }]
export const apriMessaggi = (db, testo) => Promise.all(trovaRapporti(testo).map((bytes) => apriRapporto(db, bytes)
    .catch((e) => ({ errore: e?.message === 'PAZIENTE_SCONOSCIUTO' ? 'PAZIENTE_SCONOSCIUTO' : 'NON_SI_APRE' }))));

// PURO: si può richiamare dentro onUpdateDb(prev => …). → { db, esiti: [{ patientId, nome, nuovi, doppio, buco, messaggi }] }
export const applicaRapporti = (db, aperti, ora = Date.now()) => {
    const buoni = aperti.filter((a) => a.patientId).sort((a, b) => a.dati.il - b.dati.il);   // in ordine di tempo: niente buchi finti
    const nuoviPazienti = new Map(), esiti = new Map();
    for (const { patientId, dati } of buoni) {
        const p = nuoviPazienti.get(patientId) || (db.pazienti || []).find((x) => x.id === patientId);
        if (!p) continue;
        const r = unisciRapporto(p.dallApp, dati, ora);
        const e = esiti.get(patientId) || { patientId, nome: [p.nome, p.cognome].filter(Boolean).join(' '), nuovi: { allenamenti: 0, pasti: 0, extra: 0, pesi: 0, note: 0 }, doppio: true, buco: false, messaggi: [] };
        for (const k of Object.keys(e.nuovi)) e.nuovi[k] += r.nuovi[k];
        if (!r.doppio) {
            e.doppio = false;
            if (dati.messaggio) e.messaggi.push(dati.messaggio);
            nuoviPazienti.set(patientId, { ...p, dallApp: r.dallApp });
        }
        e.buco = !!r.dallApp.buco;
        if (dati.tagliato) e.tagliato = dati.tagliato;
        esiti.set(patientId, e);
    }
    const nuovo = nuoviPazienti.size ? { ...db, pazienti: db.pazienti.map((p) => nuoviPazienti.get(p.id) || p) } : db;
    return { db: nuovo, esiti: [...esiti.values()] };
};

export const daLeggere = (p) => !!p?.dallApp?.arrivi?.some((a) => a.su > (p.dallApp.letto || 0));
export const conNovita = (db) => (db?.pazienti || []).filter(daLeggere);

// Il professionista ha guardato i dati di quel paziente. Stesso db se non c'era niente di nuovo.
export const segnaLetto = (db, patientId, ora = Date.now()) => {
    const p = (db.pazienti || []).find((x) => x.id === patientId);
    if (!daLeggere(p)) return db;
    return { ...db, pazienti: db.pazienti.map((x) => (x === p ? { ...p, dallApp: { ...p.dallApp, letto: Math.max(ora, ...p.dallApp.arrivi.map((a) => a.su)) } } : x)) };
};

// Gli ultimi aggiornamenti di tutti, dal più recente. → [{ patientId, nome, il, su, n, messaggio, nuovo }]
export const ultimiArrivi = (db, max = 30) => (db?.pazienti || []).flatMap((p) => (p.dallApp?.arrivi || []).map((a) => ({
    ...a, patientId: p.id, nome: [p.nome, p.cognome].filter(Boolean).join(' '),
    messaggio: (p.dallApp.messaggi || []).find((m) => m.il === a.il)?.testo || '',
    nuovo: a.su > (p.dallApp.letto || 0),
}))).sort((a, b) => b.su - a.su || b.il - a.il).slice(0, max);
