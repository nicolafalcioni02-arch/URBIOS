// Rotta — la riga: un solo posto in cui scrivere. Riconosce misure (anche una visita intera), dati esterni, nomi, comandi; il resto è una nota.
import { normalize } from '../../ai/foodMatcher';
import { cerca } from './comando';
import { CAMPI, campo } from './corpo';
import { it, num } from './base';

const NOMI = { statura: 'altezza', petto: 'cm_torace', bacino: 'cm_fianchi_max', sottoscapolare: 'pl_sottoscap', ascellare: 'pl_ascellare', iliaca: 'pl_sovrailiaca' };
CAMPI.forEach((c) => { const n = normalize(c.nome); if (c.gruppo !== 'pliche' || !NOMI[n]) NOMI[c.gruppo === 'pliche' && ['coscia', 'polpaccio'].includes(n) ? `plica ${n}` : n] = c.k; });
const RE = /(?:^|[\s,;])(plic[ah]e?\s+)?([a-zà-ú]{3,}(?:\s+(?:dx|sx|destr[ao]|sinistr[ao]))?)\s*:?\s*(\d{1,3}(?:[.,]\d+)?)\s*(kg|cm|mm|%)?(?=$|[\s,;])/gi;

// «peso 81,2 vita 88 stanco» → { misure: { peso, cm_vita_min }, resto: 'stanco' }
export const leggiMisure = (testo) => {
    const t = String(testo).trim(), solo = t.match(/^(\d{2,3}(?:[.,]\d+)?)\s*(kg)?$/i), misure = {};
    if (solo && (solo[2] || /[.,]/.test(solo[1]) || solo[1].length >= 2) && num(solo[1]) >= 20) return { misure: { peso: num(solo[1]) }, resto: '' };
    let resto = t;
    [...t.matchAll(RE)].forEach((m) => {
        const [parola, lato] = normalize(m[2]).split(' ');
        let v = num(m[3]);
        if (/^(altezza|statura)$/.test(parola) && v < 3) v = Math.round(v * 100);
        if (/^(bia|grasso)$/.test(parola) || (parola === 'grassa' && m[4] === '%')) { if (v > 2 && v < 75) { misure.bia = v; resto = resto.replace(m[0].trim(), ' '); } return; }
        const k = NOMI[m[1] ? `plica ${parola}` : parola] || NOMI[parola], c = k && campo(m[1] && !k.startsWith('pl_') ? `pl_${parola}` : k);
        if (!c || v < c.min || v > c.max) return;
        misure[c.lati && lato ? `${c.k}_${/^d/.test(lato) ? 'dx' : 'sx'}` : c.k] = v;
        resto = resto.replace(m[0].replace(/^[\s,;]+/, ''), ' ');
    });
    return { misure, resto: Object.keys(misure).length ? resto.replace(/\bmassa\b/gi, '').replace(/\s+/g, ' ').replace(/\s+([,;.])/g, '$1').replace(/([,;])(?:\s*[,;])+/g, '$1').replace(/^[\s,;.]+|[\s,;]+$/g, '') : t };
};
export const diciMisure = (m) => Object.entries(m).map(([k, v]) => { if (k === 'bia') return `BIA ${it(v, 1)}%`; const lato = k.match(/_(dx|sx)$/), c = campo(lato ? k.slice(0, -3) : k); return `${c.gruppo === 'pliche' ? 'plica ' : ''}${c.nome.toLowerCase()}${lato ? ` ${lato[1]}` : ''} ${it(v, 1)} ${c.u}`; }).join(', ');

// «2100 kcal c240 p130 g70» · «corsa 3 volte 45 min»: il dato di un altro professionista, già compilato
const leggiEsterno = (t) => {
    const kcal = t.match(/(\d{3,4}|\d\.\d{3})\s*kcal/i), g = (re) => { const m = t.match(re); return m ? num(m[1] || m[2]) : ''; };
    if (kcal) return { ambito: 'dieta', kcal: num(kcal[1].replace('.', '')), c: g(/\bc(?:arbo\w*)?\s*(\d{2,3})\b|(\d{2,3})\s*c\b/i), p: g(/\bp(?:rot\w*)?\s*(\d{2,3})\b|(\d{2,3})\s*p\b/i), f: g(/\b[gf](?:rassi)?\s*(\d{2,3})\b|(\d{2,3})\s*f\b/i) };
    const s = t.match(/(\d)\s*(?:volte|sedute|allenamenti)\b/i);
    if (!s) return null;
    const tipo = [[/corsa|corre/i, 'Corsa'], [/bici|cicl/i, 'Ciclismo'], [/nuot/i, 'Nuoto'], [/calc|basket|pallavolo|squadra/i, 'Sport di squadra'], [/corpo libero|calist/i, 'Corpo libero'], [/pesi|palestra|sala/i, 'Pesi']].find(([re]) => re.test(t))?.[1] || '';
    return { ambito: 'allenamento', sedute: num(s[1]), minuti: g(/(\d{2,3})\s*min/i), tipo };
};

// Le voci sotto la riga, dalla più probabile: Invio fa la prima. In fondo c'è sempre la nota, così niente di scritto va perso.
export const capisci = (testo, { pazienti, voci, conPaziente }) => {
    const t = testo.trim();
    if (!t) return voci.filter((v) => v.subito);
    const out = [], { misure, resto } = leggiMisure(t), est = conPaziente ? leggiEsterno(t) : null;
    if (conPaziente && Object.keys(misure).length) out.push({ id: 'misure', tipo: 'misure', nome: diciMisure(misure), sotto: resto ? `nella visita di oggi, con la nota «${resto}»` : 'nella visita di oggi', misure, resto });
    if (est) out.push({ id: 'esterno-letto', tipo: 'esterno', nome: est.ambito === 'dieta' ? `${it(est.kcal)} kcal` : `${est.tipo ? `${est.tipo}, ` : ''}${est.sedute} sedute a settimana`, sotto: 'dato di un professionista esterno', dati: est });
    const altri = cerca(t, { pazienti, voci }).filter((x) => x.tipo !== 'misura').map((x) => (x.tipo === 'paziente' ? { ...x, sotto: ['apri', String(pazienti.find((y) => y.id === x.pid)?.dataNascita || '').slice(0, 4)].filter(Boolean).join(', ') } : x));
    const nota = conPaziente && t.length > 2 ? [{ id: 'nota', tipo: 'nota', nome: `«${t}»`, sotto: 'scrivi come nota' }] : [];
    // una frase è una nota, non la ricerca di un nome che le somiglia
    const frase = t.split(/\s+/).length > 3;
    return [...out, ...(frase && !out.length ? [...nota, ...altri] : [...altri, ...nota])].slice(0, 7);
};
