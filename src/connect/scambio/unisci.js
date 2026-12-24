// Lato professionista: gli aggiornamenti del paziente si accumulano in `patient.dallApp`. PURO.
// Non si cancella mai: ciò che arriva si aggiunge o aggiorna la voce con lo stesso id.
const CATEGORIE = ['allenamenti', 'pasti', 'extra', 'note'];
const MASSIMI = { allenamenti: 1200, pasti: 4000, extra: 2000, pesi: 1200, note: 800 };
const giorno = (t) => new Date(t).toISOString().slice(0, 10);
const zero = () => ({ allenamenti: 0, pasti: 0, extra: 0, pesi: 0, note: 0 });
const vuoto = () => ({ v: 1, seq: 0, ultimo: 0, rp: null, controllo: null, allenamenti: {}, pasti: {}, extra: {}, pesi: {}, note: {}, messaggi: [], arrivi: [] });

const quando = (r) => r.data || giorno(r.il || 0);
// Archivio pieno: escono solo voci più vecchie di un anno, poi restano fuori le nuove. Un messaggio solo (anche falso)
// non può quindi svuotare il resto.
const capienza = (mappa, prima, max, ora) => {
    let troppe = Object.keys(mappa).length - max;
    if (troppe <= 0) return mappa;
    const soglia = giorno(ora - 365 * 86400000);
    const perData = (l) => l.sort((a, b) => quando(mappa[a]).localeCompare(quando(mappa[b])));
    const via = new Set(perData(Object.keys(mappa).filter((k) => Object.hasOwn(prima, k) && quando(mappa[k]) < soglia)).slice(0, troppe));
    troppe -= via.size;
    for (const k of perData(Object.keys(mappa).filter((x) => !Object.hasOwn(prima, x))).slice(0, troppe)) via.add(k);
    return Object.fromEntries(Object.entries(mappa).filter(([k]) => !via.has(k)));
};

// `d` = dati puliti di un rapporto (validare.js). → { dallApp, nuovi, doppio, buco }
export const unisciRapporto = (prima, d, ora = Date.now()) => {
    const p = { ...vuoto(), ...(prima || {}) };
    const nuovi = zero();
    if (p.arrivi.some((a) => a.il === d.il && a.seq === d.seq)) return { dallApp: p, nuovi, doppio: true, buco: false };
    // un telefono con l'orologio avanti non deve far sembrare vecchi gli invii dopo, né datare voci nel futuro
    const il = Math.min(d.il, ora), domani = giorno(ora + 2 * 86400000);
    const vecchio = il < p.ultimo;   // incollato in ritardo: aggiunge ciò che manca, non sovrascrive il più nuovo
    const out = { ...p };
    for (const c of CATEGORIE) {
        const m = { ...p[c] };
        for (const x of d[c] || []) {
            if (c !== 'note' && x.data > domani) continue;
            const r = c === 'note' ? { ...x, il: Math.min(x.il, ora) } : x;
            const c_e = Object.hasOwn(m, r.id);
            if (!c_e) nuovi[c]++;
            if (!c_e || !vecchio) m[r.id] = r;
        }
        out[c] = capienza(m, p[c], MASSIMI[c], ora);
    }
    const pesi = { ...p.pesi };
    for (const x of d.pesi || []) { if (x.data > domani) continue; if (!pesi[x.data]) nuovi.pesi++; if (!pesi[x.data] || !vecchio) pesi[x.data] = x; }
    out.pesi = capienza(pesi, p.pesi, MASSIMI.pesi, ora);
    if (d.messaggio) out.messaggi = [...p.messaggi, { il: d.il, testo: d.messaggio }].sort((a, b) => a.il - b.il).slice(-60);
    // manca un aggiornamento in mezzo: ne è saltato uno e questo non arriva abbastanza indietro
    const buco = !!(p.seq && d.seq > p.seq + 1 && d.dal && d.dal > giorno(p.ultimo));
    if (!vecchio) Object.assign(out, { seq: d.seq, ultimo: il, rp: d.rp || p.rp, controllo: d.controllo || p.controllo });
    else if (!out.rp) out.rp = d.rp || null;
    // `buco` = da che giorno può mancare qualcosa; si chiude quando arriva un invio che torna indietro fin lì
    out.buco = buco ? giorno(p.ultimo) : p.buco && d.dal && d.dal > p.buco ? p.buco : false;
    if (d.tagliato) out.tagliato = d.tagliato;   // il diario non stava in un messaggio: prima di quel giorno può mancare
    out.arrivi = [...p.arrivi, { il: d.il, seq: d.seq, su: ora, n: nuovi }].slice(-60);
    return { dallApp: out, nuovi, doppio: false, buco };
};

// Ciò che si ridà al paziente: tutti i pesi e le note, allenamenti e pasti degli ultimi `giorni`.
export const diarioPerRipristino = (dallApp, { giorni = 180, giorniPasti = Math.min(giorni, 60), now = Date.now() } = {}) => {
    const da = giorno(now - giorni * 86400000), pasti = giorno(now - giorniPasti * 86400000);
    const dopo = (m, d) => Object.values(m || {}).filter((r) => r.data >= d);
    return { v: 1, il: now, allenamenti: dopo(dallApp.allenamenti, da), pasti: dopo(dallApp.pasti, pasti), extra: dopo(dallApp.extra, pasti),
        pesi: Object.values(dallApp.pesi || {}), note: Object.values(dallApp.note || {}).slice(-200) };
};
