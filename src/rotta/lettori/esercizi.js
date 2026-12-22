// Legge una riga di allenamento: «panca 4x8 60 kg», «squat 3 serie da 10 a 80», «panca 60kg 8/8/7», «plank 3x45''», «corsa 30 min».
// Serve sia al diario sia alla scrittura veloce della scheda. → { nome, serie:[{reps,kg,sec,pct,rpe}], rec, rpe, minuti, km, nota } | null
import { num } from '../logic/base';

const X = '[x×*]';
const CARDIO = /\b(corsa|corso|corsetta|camminat[ae]|camminato|passeggiata|bici|bicicletta|cyclette|ellittica|nuoto|nuotato|tapis(?: roulant)?|vogatore|spinning|escursione|trekking|calcetto|padel|tennis|yoga|pilates|stretching|hiit)\b/i;
const pulisci = (s) => String(s || '').replace(/^[\s\-–•*.,:;)\d]*(?=[a-zà-ú])/i, '').replace(/[\s\-–:,;(@]+$/g, '').replace(/\b(?:da|a|con|per|di)\s*$/i, '').replace(/\s{2,}/g, ' ').trim();

export const leggiEsercizio = (testo, { scheda = false } = {}) => {
    let t = ` ${String(testo || '').replace(/[’`´]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim()} `;
    if (!/[a-zà-ú]{2}/i.test(t)) return null;
    let nota = '';
    t = t.replace(/\(([^)]*)\)/g, (tutto, x) => { if (/\d/.test(x) && !/[a-z]{4}/i.test(x)) return ` ${x} `; nota = [nota, x.trim()].filter(Boolean).join('; '); return ' '; });
    const togli = (re) => { const m = t.match(re); if (m) t = t.replace(m[0], ' '); return m; };
    const mRec = togli(/\b(?:rec(?:upero)?|rest|pausa)\.?:?\s*(\d+)(?:\s*'\s*(\d+)|\s*(''|"|sec(?:ondi)?\b|s\b|min(?:uti)?\b|m\b|'))?(?:''|")?/i);
    const rec = mRec ? (mRec[2] ? +mRec[1] * 60 + +mRec[2] : /^(?:min|m$|')/.test(mRec[3] || '') && mRec[3] !== "''" ? +mRec[1] * 60 : +mRec[1] <= 5 && !mRec[3] ? +mRec[1] * 60 : +mRec[1]) : null;
    const mRpe = togli(/(?:\brpe\s*:?\s*|@\s*)(10|\d(?:[.,]\d)?)(?![\d%.,]|\s*(?:kg|%))/i);
    const rpe = mRpe ? num(mRpe[1]) : null;
    const mPct = togli(/[@a]?\s*(\d{2,3})\s*%/);
    const pct = mPct ? num(mPct[1]) : null;
    const fatto = (nome, serie, resto = '') => ({ nome: pulisci(nome) || pulisci(testo), serie: serie.map((s) => ({ ...s, ...(pct ? { pct } : {}) })), rec, rpe, nota: [nota, pulisci(resto)].filter(Boolean).join('; ') });
    let m;

    // a tempo: 3x45'' · 3 x 1 min
    m = t.match(new RegExp(String.raw`^(.*?)(\d{1,2})\s*${X}\s*(\d+)\s*(''|"|sec(?:ondi)?\b|s\b|'|min(?:uti)?\b)(.*)$`, 'i'));
    if (m) { const sec = +m[3] * (/^(?:'|min)/.test(m[4]) && m[4] !== "''" ? 60 : 1); return fatto(m[1], Array.from({ length: Math.min(20, +m[2]) }, () => ({ sec })), m[5]); }

    // carico × ripetizioni, più volte: 60x8, 60x8, 62,5x6 · 60kg x 8
    const coppie = [...t.matchAll(new RegExp(String.raw`(\d+(?:[.,]\d+)?)\s*(kg|kili|chili)?\s*${X}\s*(\d{1,3})(?!\s*(?:kg|${X}|[-–/]\d))\b`, 'gi'))];
    if (coppie.length && (coppie.some((c) => c[2]) || coppie.length > 1 || num(coppie[0][1]) > 12)) {
        const primo = t.indexOf(coppie[0][0]);
        const ultimo = coppie[coppie.length - 1];
        return fatto(t.slice(0, primo), coppie.map((c) => ({ reps: +c[3], kg: num(c[1]) })), t.slice(t.lastIndexOf(ultimo[0]) + ultimo[0].length));
    }

    // serie × ripetizioni [carico]: 4x8 60 kg · 3 x 8-12 x 60 · 4x8@60 · 4x8/8/7 60
    m = t.match(new RegExp(String.raw`^(.*?)(\d{1,2})\s*(?:serie|sets?)?\s*${X}\s*(\d{1,3}(?:\s*[-–]\s*\d{1,3}|(?:\s*\/\s*\d{1,3})+)?|max|amrap|cedimento)\s*(?:rip(?:etizioni|\.)?|reps?)?(?:\s*(?:${X}|@|,|-|a|con)?\s*(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+(?:[.,]\d+)?)*)\s*(kg|kili|chili|k\b)?)?(.*)$`, 'i'));
    if (!m) { const s = t.match(/^(.*?)(\d{1,2})\s*(?:serie|sets?)\s*(?:da|di|x|per)?\s*(\d{1,3}(?:\s*[-–]\s*\d{1,3})?)\s*(?:rip(?:etizioni|\.)?|reps?)?(?:\s*(?:a|con|x|@)?\s*(\d+(?:[.,]\d+)?)\s*(kg|kili|chili)?)?(.*)$/i); if (s) m = s; }
    if (m) {
        const n = Math.min(20, Math.max(1, +m[2])), reps = m[3].replace(/\s/g, '');
        const kg = String(m[4] || '').split('/').map(num).filter((x) => x > 0);
        const lista = reps.includes('/') ? reps.split('/').map(Number) : null;
        const serie = Array.from({ length: lista ? Math.max(n, lista.length) : n }, (_, i) => ({ reps: lista ? lista[Math.min(i, lista.length - 1)] : /^\d+$/.test(reps) ? +reps : reps, ...(kg.length ? { kg: kg[Math.min(i, kg.length - 1)] } : {}) }));
        return fatto(m[1], serie, m[6]);
    }

    // carico e ripetizioni in fila: panca 60kg 8/8/7 · 8-8-7 con 60 kg
    const mk = t.match(/(\d+(?:[.,]\d+)?)\s*(?:kg|kili|chili)\b/i);
    const fila = t.match(/\b(\d{1,2}(?:\s*[/\-,]\s*\d{1,2}){1,9})\b(?!\s*(?:kg|%))/);
    if (fila && (mk || /\//.test(fila[1]))) {
        const nome = t.slice(0, Math.min(...[mk?.index, fila.index].filter((x) => x !== undefined)));
        if (pulisci(nome)) return fatto(nome, fila[1].split(/[/\-,]/).map((x) => ({ reps: +x, ...(mk ? { kg: num(mk[1]) } : {}) })), t.replace(nome, '').replace(mk?.[0] || '', '').replace(fila[0], ''));
    }

    // cardio: minuti e/o chilometri
    if (CARDIO.test(t)) {
        const min = t.match(/(\d+)\s*(?:'(?!')|min(?:uti)?\b)/i), ore = t.match(/(\d+|un'?|mezz')\s*(?:ora|ore|h)\b(?:\s*e mezza)?/i), km = t.match(/(\d+(?:[.,]\d+)?)\s*km\b/i);
        const o = ore ? (/^un/i.test(ore[1]) ? 60 : /^mezz/i.test(ore[1]) ? 30 : +ore[1] * 60) + (/mezza/i.test(ore[0]) && !/^mezz/i.test(ore[1]) ? 30 : 0) : 0;
        const minuti = o + (min ? +min[1] : 0) || null;
        if (minuti || km) { const nome = t.replace(min?.[0] || '', ' ').replace(ore?.[0] || '', ' ').replace(km?.[0] || '', ' '); return { nome: pulisci(nome), serie: minuti ? [{ sec: minuti * 60 }] : [], minuti, km: km ? num(km[1]) : null, rec, rpe, nota }; }
    }
    // solo il carico: «panca 65 kg»
    if (mk && pulisci(t.slice(0, mk.index)).split(' ').length <= 5) { const nome = pulisci(t.slice(0, mk.index)); if (nome) return fatto(nome, [{ kg: num(mk[1]) }], t.slice(mk.index + mk[0].length)); }
    return scheda ? fatto(t, []) : null;
};
