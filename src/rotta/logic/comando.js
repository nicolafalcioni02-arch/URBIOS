// Rotta — comando rapido: una casella per cercare un paziente, aprire qualsiasi cosa o scrivere una misura al volo.
import { normalize } from '../../ai/foodMatcher';
import { distanza, num } from './base';
import { CAMPI } from './corpo';
import { leggiEsercizio } from '../lettori/esercizi';
import { massimale } from './calcoli';
import { it } from './base';

export const punteggio = (q, testo) => {
    const t = normalize(testo), parole = t.split(' ');
    if (!q) return 1;
    if (t === q) return 5;
    if (t.startsWith(q)) return 4;
    if (q.split(' ').every((w) => parole.some((x) => x.startsWith(w)))) return 3;
    if (q.length > 2 && t.includes(q)) return 2;
    return q.length > 3 && parole.some((x) => distanza(x, q, 1) <= 1) ? 1 : 0;
};
export const nomePaziente = (p) => `${p?.nome || ''} ${p?.cognome || ''}`.trim() || 'Senza nome';

// voci: [{ id, nome, altri, tasto, fai }]
export const cerca = (testo, { pazienti = [], voci = [] }) => {
    const q = normalize(testo), out = [];
    // «peso 82,4» · «vita 91»: si apre la visita con quel campo già scritto
    const m = String(testo).trim().match(/^([a-zà-ú ]{3,})\s+(\d{1,3}(?:[.,]\d+)?)\s*(?:kg|cm|mm)?$/i) || (/^\d{2,3}(?:[.,]\d+)?\s*kg?$/i.test(String(testo).trim()) ? [0, 'peso', String(testo).match(/[\d.,]+/)[0]] : null);
    const c = m && CAMPI.find((x) => x.gruppo !== 'pliche' && normalize(x.nome) === normalize(m[1]));
    if (c && num(m[2]) >= c.min && num(m[2]) <= c.max) out.push({ id: `misura-${c.k}`, nome: `${c.nome} ${m[2]} ${c.u}`, sotto: 'nella visita di oggi', tipo: 'misura', campo: c.k, valore: String(num(m[2])), forte: true });
    const e = !c && /\d/.test(testo) ? leggiEsercizio(testo) : null, s = e?.serie.find((x) => x.kg && Number(x.reps) > 0);
    if (s) { const r = massimale(s.kg, s.reps); if (r) out.push({ id: 'rm', nome: `${e.nome} ${it(s.kg, 1)} kg × ${s.reps}`, sotto: `massimale stimato ${it(r.average, 1)} kg, media di ${Object.keys(r.byFormula).length} formule`, tipo: 'massimale', esercizio: e.nome, kg: s.kg, reps: s.reps }); }
    const v = voci.map((x) => ({ ...x, tipo: 'azione', p: Math.max(punteggio(q, x.nome), ...(x.altri || []).map((y) => punteggio(q, y))) })).filter((x) => x.p);
    const p = pazienti.map((x) => ({ id: `p-${x.id}`, pid: x.id, nome: nomePaziente(x), tipo: 'paziente', p: Math.max(punteggio(q, nomePaziente(x)), punteggio(q, `${x.cognome} ${x.nome}`)) })).filter((x) => x.p);
    const ord = (l) => l.sort((a, b) => b.p - a.p);
    return [...out, ...(q ? [...ord([...p.slice(), ...v])] : [...p.slice(0, 6), ...v])].slice(0, 12);
};

export const filtraPazienti = (testo, pazienti) => { const q = normalize(testo); return q ? pazienti.map((x) => [x, Math.max(punteggio(q, nomePaziente(x)), punteggio(q, `${x.cognome} ${x.nome}`))]).filter(([, v]) => v).sort((a, b) => b[1] - a[1]).map(([x]) => x) : pazienti; };
