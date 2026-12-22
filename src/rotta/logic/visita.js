// Rotta — scrivere una visita. Stessi campi e stessa forma della Nuova visita: archivio, stampe e grafici li leggono già.
import { isIndependent } from '../../components/patient/diet/guided/guidedLogic';
import { fotografia } from '../../logic/womenStatus';
import { CAMPI, daPliche, masseGrasse, METODI, misura } from './corpo';
import { CHIAVI } from './figura';
import { visiteMisurate } from './quadro';
import { etaAl, num, oggiIso, sessoDi } from './base';

const f2 = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : '--');
const risultato = (fm, peso, densita, nome, conv) => ({ formula_densita: nome, formula_conv: conv, densita: densita ? densita.toFixed(4) : '--', fm_percent: f2(fm), fm_kg: f2((peso * fm) / 100), ffm_kg: f2(peso - (peso * fm) / 100) });
const eBia = (r) => /BIA/i.test(r?.formula_densita || '');
export const biaDi = (v) => { const r = [v?.dettagli?.risultati_metodo_A, v?.dettagli?.risultati_metodo_B].find(eBia); return r ? num(r.fm_percent) : null; };
export const metodoDi = (v) => { const n = [v?.dettagli?.risultati_metodo_A, v?.dettagli?.risultati_metodo_B].map((r) => r?.formula_densita); return Object.keys(METODI).find((m) => n.includes(METODI[m].nome)) || null; };
export const plicheDi = (p, v) => (v ? Object.keys(METODI).map((m) => daPliche(m, v.dettagli, sessoDi(p), etaAl(p, v.data))).filter(Boolean) : []);
const PLICHE = CAMPI.filter((c) => c.gruppo === 'pliche').map((c) => c.k);

// patch: campi delle misure, più `bia`, `metodo`, `note`, `data`. La massa grassa si ricalcola solo se cambia qualcosa da cui dipende.
export const conMisure = (p, v, patch) => {
    const { bia: nuovaBia, metodo, note, data, ...misure } = patch;
    const d = { ...(v.dettagli || {}) };
    Object.entries(misure).forEach(([k, x]) => { d[k] = x === null || x === undefined ? '' : String(x); });
    const y = { ...v, ...(data ? { data } : {}), ...(note !== undefined ? { note } : {}), ...('peso' in misure ? { peso: num(misure.peso) || '' } : {}), dettagli: d };
    if (!(['peso', ...PLICHE].some((k) => k in misure) || nuovaBia !== undefined || metodo || data)) return y;
    const bia = nuovaBia !== undefined ? nuovaBia : biaDi(v), peso = num(d.peso) || num(y.peso), l = plicheDi(p, y);
    // risultati scritti da altre schermate con metodi che qui non ci sono: restano com'erano finché non si toccano le misure da cui vengono
    if (!l.length && !(bia > 0) && nuovaBia === undefined && !PLICHE.some((k) => k in misure)) return y;
    const scelto = l.find((x) => x.metodo === (metodo || metodoDi(v))) || l[0], altro = l.find((x) => x !== scelto);
    const A = scelto && peso > 0 ? risultato(scelto.fm, peso, scelto.densita, scelto.nome, 'Siri') : null, B = bia > 0 && peso > 0 ? risultato(bia, peso, null, 'BIA', 'N/A') : null;
    const C = !B && altro && peso > 0 ? risultato(altro.fm, peso, altro.densita, altro.nome, 'Siri') : null, r = [A, B, C].filter(Boolean);
    delete d.risultati_metodo_A; delete d.risultati_metodo_B;
    if (r[0]) d.risultati_metodo_A = r[0];
    if (r[1]) d.risultati_metodo_B = r[1];
    return y;
};
const alPosto = (altre, x) => { // le altre schermate leggono la prima visita come la più recente
    const i = altre.findIndex((y) => String(y.data) <= String(x.data));
    return i < 0 ? [...altre, x] : [...altre.slice(0, i), x, ...altre.slice(i)];
};
export const visitaDiOggi = (p) => (p?.visite || []).find((v) => !isIndependent(v) && String(v.data).slice(0, 10) === oggiIso()) || null;

// → [paziente, id]. Senza id si scrive nella visita di oggi: se non c'è nasce, con ciò che era in sospeso.
export const scriviVisita = (p, id, patch, nuovoId = Date.now()) => {
    const v = id ? (p.visite || []).find((x) => x.id === id) : visitaDiOggi(p);
    if (v) { const n = conMisure(p, v, patch); return [{ ...p, visite: patch.data && patch.data !== v.data ? alPosto(p.visite.filter((x) => x.id !== v.id), n) : p.visite.map((x) => (x.id === v.id ? n : x)) }, v.id]; }
    const { peso, note, ...sospeso } = p.bozza || {}, u = visiteMisurate(p).slice(-1)[0]?.v;
    const base = { id: nuovoId, dietStatus: 'todo', data: oggiIso(), note: note || '', peso: num(peso) || '', dettagli: { ...fotografia(p), ...(num(u?.dettagli?.altezza) ? { altezza: u.dettagli.altezza } : {}), ...sospeso, ...(num(peso) ? { peso: String(peso) } : {}) } };
    return [{ ...p, bozza: undefined, bozzaAt: undefined, visite: alPosto(p.visite || [], conMisure(p, base, patch)) }, nuovoId];
};
// una visita che contiene un piano non si toglie da qui
export const togliVisita = (p, v) => ((v.dettagli?.diet_plan_data || []).length ? null : { ...p, visite: p.visite.filter((x) => x.id !== v.id) });

// La persona visita per visita, come la disegna la figura: `sue` sono le misure prese quel giorno, `note` le ultime note fino a lì (servono alla sagoma).
const memo = new WeakMap();
export const corpi = (p) => {
    if (!p) return [];
    if (memo.has(p)) return memo.get(p);
    let note = {}, statura = null;
    const vis = visiteMisurate(p), prima = vis.map(({ v }) => misura(v.dettagli, 'altezza')).find(Boolean) || null;
    const l = vis.map(({ v, t }) => {
        const d = v.dettagli || {}, sue = Object.fromEntries(CHIAVI.map((k) => [k, misura(d, k)]).filter(([, x]) => x));
        note = { ...note, ...sue }; statura = misura(d, 'altezza') || statura || prima;
        const peso = num(d.peso) || num(v.peso) || null, mg = masseGrasse(v, p)[0] || null;
        return { id: v.id, v, t, sue, note, statura, peso, mg };
    });
    memo.set(p, l);
    return l;
};
