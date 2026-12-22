// Rotta — ciò che non aveva un posto nell'archivio: dati di un professionista esterno, diario del paziente, obiettivi, appunti.
// Vive in paziente.rotta, quindi nel file archivio come tutto il resto. I testi liberi hanno chiavi "nota…".
//   esterni:   [{ id, ambito:'dieta'|'allenamento', da, a, inserito, … }]
//   diario:    { importazioni:[{ id, quando, formato, file, voci }], voci:[{ id, imp, data, tipo, … }] }
//   obiettivi: [{ id, ind, valore, entro, scritto }]
//   appunti:   [{ id, quando, origine, nota }]
//   scenari:   [{ id, nome, ind, valore, entro, macro }]   valori in prova, vedi scenario.js
//   pause:     [{ id, da, a, nota }]   interruzioni
import { ms, num, oggiIso, uid } from './base';

export const VUOTA = { esterni: [], diario: { importazioni: [], voci: [] }, obiettivi: [], appunti: [], scenari: [], pause: [] };
export const memoria = (p) => {
    const r = p?.rotta || {};
    return { esterni: r.esterni || [], diario: { importazioni: r.diario?.importazioni || [], voci: r.diario?.voci || [] }, obiettivi: r.obiettivi || [], appunti: r.appunti || [], scenari: r.scenari || [], pause: r.pause || [] };
};
export const conMemoria = (p, fn) => ({ ...p, rotta: { ...(p.rotta || {}), ...fn(memoria(p)) } });

// ---- dati esterni ----
export const REGIMI = ['Mediterranea', 'Vegetariana', 'Vegana', 'Chetogenica', 'Digiuno intermittente', 'Altro'];
export const TIPI_ALLENAMENTO = ['Pesi', 'Corsa', 'Ciclismo', 'Nuoto', 'Sport di squadra', 'Corpo libero', 'Altro'];
export const nuovoEsterno = (ambito) => ({ id: uid('est'), ambito, da: oggiIso(), a: '', inserito: oggiIso(), nota: '', ...(ambito === 'dieta' ? { kcal: '', c: '', p: '', f: '', regime: '' } : { tipo: '', sedute: '', minuti: '', volume: '', carichi: [] }) });
export const esternoPieno = (e) => (e.ambito === 'dieta' ? [e.kcal, e.c, e.p, e.f, e.regime, e.nota] : [e.tipo, e.sedute, e.minuti, e.volume, e.nota, ...(e.carichi || []).map((x) => x.kg)]).some((x) => String(x ?? '').trim());
export const salvaEsterno = (p, e) =>
    conMemoria(p, (m) => ({ esterni: [...m.esterni.filter((x) => x.id !== e.id), { ...e, carichi: e.carichi ? e.carichi.filter((x) => String(x.nome).trim() && num(x.kg) > 0) : undefined }].sort((a, b) => (ms(a.da) || 0) - (ms(b.da) || 0)) }));
export const togliEsterno = (p, id) => conMemoria(p, (m) => ({ esterni: m.esterni.filter((x) => x.id !== id) }));
// kcal scritte, oppure ricavate dai grammi se ci sono tutti e tre (4/4/9)
export const kcalEsterno = (e) => {
    if (num(e.kcal) > 0) return { kcal: num(e.kcal), daMacro: false };
    const [c, p, f] = [num(e.c), num(e.p), num(e.f)];
    return c !== null && p !== null && f !== null ? { kcal: c * 4 + p * 4 + f * 9, daMacro: true } : { kcal: null, daMacro: false };
};
export const inOrdine = (e) => !e.a || !e.da || ms(e.a) >= ms(e.da);

// ---- obiettivi scritti dal professionista ----
export const salvaObiettivo = (p, o) => conMemoria(p, (m) => ({ obiettivi: [...m.obiettivi.filter((x) => x.ind !== o.ind), { id: uid('ob'), scritto: oggiIso(), ...o }] }));
export const togliObiettivo = (p, ind) => conMemoria(p, (m) => ({ obiettivi: m.obiettivi.filter((x) => x.ind !== ind) }));

// ---- interruzioni ----
export const salvaPausa = (p, x) => conMemoria(p, (m) => ({ pause: [...m.pause.filter((y) => y.id !== x.id), { ...x, id: x.id || uid('pau') }] }));
export const togliPausa = (p, id) => conMemoria(p, (m) => ({ pause: m.pause.filter((y) => y.id !== id) }));

// ---- appunti ----
export const salvaAppunto = (p, nota, origine = 'scritto da te') => conMemoria(p, (m) => ({ appunti: [{ id: uid('app'), quando: oggiIso(), origine, nota: String(nota).slice(0, 20000) }, ...m.appunti] }));
export const togliAppunto = (p, id) => conMemoria(p, (m) => ({ appunti: m.appunti.filter((x) => x.id !== id) }));

// ---- diario: ogni importazione si toglie in blocco ----
export const salvaImportazione = (p, { formato, file = '', voci }) => {
    const id = uid('imp');
    const nuove = voci.map((v) => ({ ...v, id: uid('v'), imp: id }));
    return { id, p: conMemoria(p, (m) => ({ diario: { importazioni: [{ id, quando: oggiIso(), origine: 'diario del paziente', formato, file, voci: nuove.length }, ...m.diario.importazioni], voci: [...m.diario.voci, ...nuove] } })) };
};
export const togliImportazione = (p, id) => conMemoria(p, (m) => ({ diario: { importazioni: m.diario.importazioni.filter((x) => x.id !== id), voci: m.diario.voci.filter((v) => v.imp !== id) } }));
export const togliVoce = (p, id) => conMemoria(p, (m) => ({ diario: { ...m.diario, voci: m.diario.voci.filter((v) => v.id !== id) } }));
