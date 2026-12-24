// Unione degli aggiornamenti arrivati dal paziente (`patient.dallApp`) letti su due dispositivi diversi (PURA).
// Sono dati che si accumulano: si tiene tutto; dove la stessa voce differisce vale chi ha il rapporto più recente.
const MAPPE = ['allenamenti', 'pasti', 'extra', 'note', 'pesi'];

const unici = (lista, chiave, meglio = (a) => a) => {
    const m = new Map();
    for (const x of lista) { const k = chiave(x), c = m.get(k); m.set(k, c ? meglio(c, x) : x); }
    return [...m.values()];
};

export const unisciDallApp = (mio, altro) => {
    const [nuovo, vecchio] = (altro.ultimo || 0) > (mio.ultimo || 0) ? [altro, mio] : [mio, altro];
    const out = { ...vecchio, ...nuovo };
    for (const c of MAPPE) out[c] = { ...(vecchio[c] || {}), ...(nuovo[c] || {}) };
    out.messaggi = unici([...(mio.messaggi || []), ...(altro.messaggi || [])], (x) => `${x.il}|${x.testo}`).sort((a, b) => a.il - b.il).slice(-60);
    out.arrivi = unici([...(mio.arrivi || []), ...(altro.arrivi || [])], (x) => `${x.il}|${x.seq}`, (a, b) => (b.su < a.su ? b : a)).sort((a, b) => a.su - b.su || a.il - b.il).slice(-60);
    out.rp = nuovo.rp || vecchio.rp || null;
    out.controllo = nuovo.controllo || vecchio.controllo || null;
    if (nuovo.tagliato || vecchio.tagliato) out.tagliato = nuovo.tagliato || vecchio.tagliato;
    out.buco = nuovo.buco && vecchio.seq !== nuovo.seq - 1 ? nuovo.buco : false;   // `buco` = da che giorno può mancare qualcosa
    const letto = Math.max(mio.letto || 0, altro.letto || 0);
    if (letto) out.letto = letto;
    return out;
};
