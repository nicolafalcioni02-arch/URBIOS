// Pulizia dei dati di uno scambio. Arrivano da fuori (anche un messaggio scritto apposta per far danni):
// si ricostruisce un oggetto nuovo tenendo solo campi noti, con tipi e lunghezze controllati.
const ID = /^[\w.|:-]{1,120}$/, DATA = /^\d{4}-\d{2}-\d{2}$/, VIETATI = new Set(['__proto__', 'constructor', 'prototype']);

export const testo = (v, max = 120) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B-\u001F]/g, '').slice(0, max) : '');
export const numero = (v, min = 0, max = 1e6) => (Number.isFinite(v) && v >= min && v <= max ? v : null);
export const idOk = (v) => typeof v === 'string' && ID.test(v) && !VIETATI.has(v);
export const dataOk = (v) => typeof v === 'string' && DATA.test(v) && !Number.isNaN(Date.parse(v));
export const lista = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
const senzaVuoti = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== ''));

const b64Lungo = (v, lettere) => typeof v === 'string' && v.length === lettere && /^[A-Za-z0-9_-]+$/.test(v);
// chiave con cui ridare il diario (ricavata sul telefono dalla passphrase): pubblica + sale
const rp = (v) => (v && b64Lungo(v.pub, 1622) && b64Lungo(v.salt, 22) ? { pub: v.pub, salt: v.salt } : null);

const serie = (s) => senzaVuoti({ kg: numero(s?.kg, 0, 2000), reps: numero(s?.reps, 0, 10000), rpe: numero(s?.rpe, 0, 10), note: testo(s?.note, 200), drop: s?.drop ? lista(s.drop, 10).map((x) => senzaVuoti({ kg: numero(x?.kg, 0, 2000), reps: numero(x?.reps, 0, 10000) })) : null });
const esercizio = (e) => ({ n: testo(e?.n), i: numero(e?.i, 0, 500) ?? 0, serie: lista(e?.serie, 40).map(serie) });
const macro = (m) => (m && typeof m === 'object' ? { p: numero(m.p, 0, 1000) ?? 0, c: numero(m.c, 0, 1000) ?? 0, f: numero(m.f, 0, 1000) ?? 0 } : null);
// a = aggiunto dal paziente · p = grammi previsti (se diversi) · mm = macro per 100 g · piano = valori del piano
const voce = (v) => senzaVuoti({ n: testo(v?.n), g: numero(v?.g, 0, 100000), b: numero(v?.b, 0, 100000), kcal: numero(v?.kcal, 0, 100000), was: testo(v?.was),
    a: v?.a === true ? true : null, p: numero(v?.p, 0, 100000), mm: macro(v?.mm), piano: v?.piano === true ? true : null });

const RECORD = {
    allenamenti: (r) => ({ scheda: testo(r.scheda), giorno: testo(r.giorno), sett: numero(r.sett, 0, 200), min: numero(r.min, 0, 1000), esercizi: lista(r.esercizi, 60).map(esercizio) }),
    pasti: (r) => ({ pasto: testo(r.pasto), giorno: testo(r.giorno), kcal: numero(r.kcal, 0, 100000), voci: lista(r.voci, 60).map(voce) }),
    extra: (r) => ({ nome: testo(r.nome), g: numero(r.g, 0, 100000), kcal: numero(r.kcal, 0, 100000), quando: testo(r.quando, 40), il: numero(r.il, 0, 1e14), mm: macro(r.mm) }),
};

const voci = (l, max, fa) => lista(l, max).filter((r) => r && idOk(r.id) && dataOk(r.data)).map((r) => senzaVuoti({ id: r.id, data: r.data, ...fa(r) }));

// → dati puliti di un rapporto (o del diario di ripristino)
export const pulisci = (d) => ({
    v: 1,
    seq: numero(d?.seq, 0, 1e9) ?? 0,
    il: numero(d?.il, 0, 1e14) ?? 0,
    dal: dataOk(d?.dal) ? d.dal : null,
    tagliato: dataOk(d?.tagliato) ? d.tagliato : null,
    messaggio: testo(d?.messaggio, 600),
    controllo: dataOk(d?.controllo) ? d.controllo : null,
    rp: rp(d?.rp),
    allenamenti: voci(d?.allenamenti, 1500, RECORD.allenamenti),
    pasti: voci(d?.pasti, 4000, RECORD.pasti),
    extra: voci(d?.extra, 2000, RECORD.extra),
    pesi: lista(d?.pesi, 1000).filter((p) => p && dataOk(p.data) && numero(p.kg, 1, 500) !== null).map((p) => ({ data: p.data, kg: p.kg })),
    note: lista(d?.note, 1000).filter((n) => n && idOk(n.id) && testo(n.testo, 600)).map((n) => ({ id: n.id, il: numero(n.il, 0, 1e14) ?? 0, tipo: ['esercizio', 'pasto'].includes(n.tipo) ? n.tipo : 'generale', su: testo(n.su), testo: testo(n.testo, 600) })),
});
