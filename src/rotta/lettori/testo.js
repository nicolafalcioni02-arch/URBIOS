// Lettore di testo libero (incollato o .txt). Tollera formati, abbreviazioni ed errori di battitura; ciò che non capisce resta
// com'è scritto, attaccato al suo giorno. Uscita: righe normalizzate (vedi README, «Aggiungere un formato»).
import { distanza, GIORNO, isoDi, ms, num, oggiIso } from '../logic/base';
import { dividiAlimenti, leggiAlimento } from './quantita';
import { leggiEsercizio } from './esercizi';

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const SETT = ['domenica', 'lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato'];
const senza = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const meseDi = (w) => { const x = senza(w); if (x.length < 3) return -1; const i = MESI.findIndex((m) => m === x || (x.length <= 4 && m.startsWith(x))); return i >= 0 ? i : MESI.findIndex((m) => x.length > 4 && distanza(m, x, 2) <= 1); };
const giornoSett = (w) => { const x = senza(w).replace(/[^a-z]/g, ''); if (x.length < 3) return -1; const i = SETT.findIndex((g) => g === x || (x.length === 3 && g.startsWith(x))); return i >= 0 ? i : SETT.findIndex((g) => x.length > 4 && distanza(g, x, 2) <= (x.length > 6 ? 2 : 1)); };

const valida = (a, m, g) => { const d = new Date(a, m, g, 12); return d.getMonth() === m && d.getDate() === g ? d.getTime() : null; };
// senza anno: la data più recente che non sia nel futuro (un diario parla di giorni già passati)
const conAnno = (g, m, a, oggi) => {
    if (a) return valida(a < 100 ? 2000 + a : a, m, g);
    const y = new Date(oggi).getFullYear(), t = valida(y, m, g);
    return t !== null && t > oggi + GIORNO ? valida(y - 1, m, g) : t;
};

// Data a inizio riga → { t, resto, presunta } | null
export const leggiData = (riga, { oggi, ultima, primo }) => {
    let r = riga.replace(/^[\s#*•\-–=_]+/, '').replace(/^data\s*:\s*/i, '');
    const w = r.match(/^([a-zà-ú']+)\.?/i);
    const s = w ? giornoSett(w[1]) : -1;
    const dopo = s >= 0 ? r.slice(w[0].length).replace(/^[\s,.:'’-]+/, '') : r;
    const libero = (x) => x.replace(/^[\s,:;.\-–=_*]+/, '');
    const chiude = (x) => !x.trim() || /^\s*[:,;.\-–=_*(]/.test(x) || /^\s+[a-zà-ú]/i.test(x);
    let m = dopo.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) { const t = valida(+m[1], +m[2] - 1, +m[3]); if (t) return { t, resto: libero(dopo.slice(m[0].length)) }; }
    m = dopo.match(/^(\d{1,2})\s*[/.\-]\s*(\d{1,2})(?:\s*[/.\-]\s*(\d{4}|\d{2}))?(?![\d/])/);
    if (m && +m[2] <= 12 && +m[1] <= 31) {
        const coda = dopo.slice(m[0].length);
        // «3/4 di mela» non è una data: senza anno né giorno della settimana, dopo ci vuole una pausa
        if (m[3] || s >= 0 ? chiude(coda) : !coda.trim() || /^\s*[:,;\-–]/.test(coda) || PASTO_INIZIO.test(coda)) { const t = conAnno(+m[1], +m[2] - 1, m[3] ? +m[3] : null, oggi); if (t) return { t, resto: libero(coda) }; }
    }
    m = dopo.match(/^(\d{1,2})°?\s+([a-zà-ú]{3,10})\.?(?:\s+(\d{4}))?/i);
    if (m && meseDi(m[2]) >= 0 && +m[1] <= 31) { const t = conAnno(+m[1], meseDi(m[2]), m[3] ? +m[3] : null, oggi); if (t && chiude(dopo.slice(m[0].length))) return { t, resto: libero(dopo.slice(m[0].length)) }; }
    if (s >= 0 && (!dopo.trim() || /^[\s,.'’]*[:\-–(]/.test(r.slice(w[0].length)) || PASTO_INIZIO.test(dopo) || /^\d{1,2}\s*$/.test(dopo))) {
        // solo il giorno della settimana: il primo dopo l'ultima data scritta, oppure l'ultimo passato
        const g = dopo.match(/^(\d{1,2})\s*$/);
        if (g) { for (let t = oggi, i = 0; i < 62; i++, t -= GIORNO) { const d = new Date(t); if (d.getDate() === +g[1] && d.getDay() === s) return { t, resto: '', presunta: true }; } }
        let t = ultima ? ultima + GIORNO : oggi - 6 * GIORNO;
        if (primo) t = Math.max(t, primo);
        while (new Date(t).getDay() !== s) t += GIORNO;
        return { t, resto: g ? '' : libero(dopo), presunta: true };
    }
    m = r.match(/^(?:giorno|gg|day)\s*(\d{1,2})\b(?!\s*[/.]\s*\d)/i);
    if (m) return { numero: +m[1], resto: libero(r.slice(m[0].length)), presunta: true };
    return null;
};

const PASTI = [
    ['Colazione', ['colazione', 'colaz', 'col', 'breakfast']],
    ['Spuntino Mattina', ['spuntino mattina', 'spuntino mattutino', 'spuntino del mattino', 'spuntino di meta mattina', 'spuntino meta mattina', 'meta mattina', 'spunt mattina']],
    ['Pranzo', ['pranzo', 'pr', 'lunch']],
    ['Spuntino Pomeriggio', ['spuntino pomeriggio', 'spuntino del pomeriggio', 'spuntino pomeridiano', 'spuntino di meta pomeriggio', 'meta pomeriggio', 'merenda', 'mer', 'merendina', 'spunt pomeriggio']],
    ['Cena', ['cena', 'dinner', 'sera', 'stasera', 'la sera']],
    ['Spuntino Sera', ['dopocena', 'dopo cena', 'spuntino sera', 'spuntino serale', 'prima di dormire']],
];
const PASTO_INIZIO = /^[\s,:\-–]*(?:colaz|spunt|pranz|merend|cena|dopo\s?cena|met[aà] |palestra|allename|seduta|scheda|workout|riposo|peso\b|not[ae]\b)/i;
const FUORI = /^fuori\s?(?:pasto|piano)/i;

// → { pasto, ora, resto }. Le abbreviazioni e gli errori di battitura valgono solo se dopo c'è una pausa (due punti, orario, fine riga).
export const leggiPasto = (riga, precedente) => {
    // «Pranzo (13:15) riso» e «Pranzo 13:15: riso» sono la stessa cosa
    const r = riga.replace(/^[\s*•\-–#]+/, '').replace(/^([^\d(]{3,25})\(\s*(?:ore|h\.?|alle)?\s*(\d{1,2})(?:[:.h,](\d{2}))?\s*\)\s*:?/i, (_, a, h, mi) => `${a}${h}:${mi || '00'}: `);
    const m = r.match(/^([a-zà-ú']+(?:\s+(?:di|del|della)?\s*[a-zà-ú']+){0,3}?)\.?\s*(?:\(?\s*(?:ore|h\.?|alle)?\s*(\d{1,2})(?:[:.h](\d{2}))?\s*\)?)?\s*([:\-–=]|$)/i);
    const ora = (h, mi) => (h !== undefined && +h < 24 ? `${String(+h).padStart(2, '0')}:${mi || '00'}` : '');
    if (m) {
        const n = senza(m[1]).replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
        if (FUORI.test(n)) return { pasto: 'Fuori pasto', ora: ora(m[2], m[3]), resto: r.slice(m[0].length).trim() };
        for (const [nome, forme] of PASTI) if (forme.includes(n) || forme.some((f) => f.length >= 5 && n.length >= 5 && distanza(f, n, 2) <= (f.length > 7 ? 2 : 1)) || (nome === 'Cena' && n.length > 2 && distanza('cena', n, 1) <= 1 && m[4] === ':')) return { pasto: nome, ora: ora(m[2], m[3]), resto: r.slice(m[0].length).trim() };
        if (/^spun?t/.test(n) || distanza('spuntino', n, 2) <= 2) return { pasto: ['Pranzo', 'Spuntino Pomeriggio'].includes(precedente) || (m[2] && +m[2] >= 13) ? 'Spuntino Pomeriggio' : precedente === 'Cena' ? 'Spuntino Sera' : 'Spuntino Mattina', ora: ora(m[2], m[3]), resto: r.slice(m[0].length).trim() };
    }
    // «a pranzo pasta 80g» · «pranzo pasta 80g»
    const x = r.replace(/^((?:a |per )?(?:colaz|spunt|merend|pranz))\.?(?=\s)/i, '$1:').replace(/^((?:a |per )?)(colaz|spunt|merend|pranz):/i, (_, a, b) => `${a}${{ c: 'colazione', s: 'spuntino', m: 'merenda', p: 'pranzo' }[b[0].toLowerCase()]}`).match(/^(?:a |per )?(colazione|pranzo|cena|stasera|sera|merenda|spuntino|dopocena)\b\s*(?:(?:ore|h|alle)\s*(\d{1,2})(?:[:.](\d{2}))?|(\d{1,2})[:.](\d{2}))?\s*(?:ho mangiato|mangiato|con)?[\s:,\-–]*(.*)$/i);
    if (x) { const t = leggiPasto(`${x[1]}:`, precedente); return { pasto: t.pasto, ora: ora(x[2] ?? x[4], x[3] ?? x[5]), resto: x[6].trim() }; }
    return null;
};

const NOTA = /^[\s*•\-–]*(?:n\.?b\.?|not[ae]|comment[oi]|osservazioni|sensazioni|come mi sento|come sto)\b\s*(?:del giorno|di oggi|generali)?\s*[:\-–.]?\s*/i;
const STATO = /^[\s*•\-–]*(fame|nott[ei]|svegliat[oa]|saziet[aà]|sonno|umore|energie?|stanchezza|stress|digestione|gonfiore|dolor[ei]|acqua bevuta|ciclo|dormito)\b/i;
// «mi sentivo stanca», «ero nervoso»: come sta, non che cosa ha mangiato
const SENTE = /^[\s*•\-–]*(?:mi (?:sento|sentiv[oa]|sono sentit[oa])|sono stat[oa]|ero|sto (?:bene|male)|stavo)\b/i;
const PESO = /^[\s*•\-–]*(?:peso|pesat[ao]|mi sono pesat[ao]|bilancia)\b[^\d]{0,25}(\d{2,3}(?:[.,]\d{1,2})?)\s*(?:kg|kili|chili)?\s*(?:$|[,.;(])/i;
const SEDUTA = /^[\s*•\-–]*(allenamento|allenament[oi]|palestra|seduta|workout|sessione|scheda|giorno|day)\b\s*([a-g]\b|\d\b)?\s*(?:\(([^)]*)\))?\s*[:\-–]?\s*(.*)$/i;
const SALTATO = /^(?:[\s:.\-–]*)(?:(?:pasto |seduta |allenamento )?saltat[oaie]|non (?:fatt[oa]|mangiato|cenato|pranzato|andat[oa]|allenat[oa])|niente|nulla|digiuno|riposo|no)\b[\s.!]*(.*)$/i;
// «saltata colazione», «niente pranzo»
const PASTO_SALTATO = /^[\s*•\-–]*(?:ho )?(?:saltat[oa]|niente|no)\s+(?:la |il |lo )?(colazione|pranzo|cena|merenda|spuntino)\b[\s:,.\-–]*(.*)$/i;
// «palestra: panca 4x8 70»: il titolo della seduta davanti al primo esercizio
const TITOLO = /^[\s*•\-–]*(allenamento|palestra|seduta|workout|sessione)\s*([a-g]\b|\d\b)?\s*[:\-–]\s*(?=\S)/i;
const conSerie = (x) => !!leggiEsercizio(x)?.serie.some((s) => s.reps || s.sec);
// più esercizi sulla stessa riga, divisi da virgole: solo se almeno due hanno serie proprie; il resto si riattacca al precedente
const dividiEsercizi = (s) => { const l = s.split(/\s*,\s+(?=[a-zà-ú])/i); return l.filter(conSerie).length < 2 ? [s] : l.reduce((a, x) => (a.length && !conSerie(x) ? [...a.slice(0, -1), `${a[a.length - 1]}, ${x}`] : [...a, x]), []); };
const FRASE = /(?:^|\s)(?:ho|mi|ero|non|avevo|stavo|sono|c'era|era|perch[eé]|poi|abbiamo|siamo|sentivo|troppo|meglio|peggio|quando|però|quindi)(?:\s|$)/i;
// voci di un diario che sono sensazioni o contesto, non cibo
const parole = (t) => t.trim().split(/\s+/).length;
const sembraNota = (t) => SENTE.test(t) || (parole(t) >= 4 && FRASE.test(t) && !/\d+\s*(?:g|gr|kg|ml)\b/i.test(t)) || parole(t) >= 12;

const ALTRO_PASTO = /\s*[,;.]\s+(?=(?:a |per )?(?:colazione|pranzo|cena|merenda|spuntino|dopocena)\b)/i;

let conta = 0;
export const nuovaRiga = (x) => ({ id: `r${++conta}`, tipo: 'grezzo', data: null, pasto: '', ora: '', seduta: '', testo: '', tieni: true, ...x });

export const rigaAlimento = (testo, x) => { const a = leggiAlimento(testo); return nuovaRiga({ ...x, tipo: 'alimento', testo, nome: a.nome, grammi: a.grammi, occhio: a.occhio, senzaUnita: a.senzaUnita, misura: a.misura, nota: a.nota }); };
export const rigaEsercizio = (testo, x, e = leggiEsercizio(testo)) => nuovaRiga({ ...x, tipo: 'esercizio', testo, nome: e.nome, serie: e.serie, minuti: e.minuti || null, km: e.km || null, rpe: e.rpe, nota: e.nota });

export const leggi = (testo, { oggi = oggiIso(), primoGiorno = null } = {}) => {
    const T = ms(oggi), righe = [], avvisi = [];
    let data = null, ultima = null, presunta = false, contesto = null, inNota = false, numeroBase = primoGiorno ? ms(primoGiorno) : null;
    const base = (n) => ({ data: data ? isoDi(data) : null, dataPresunta: presunta || undefined, n, ...(contesto?.pasto ? { pasto: contesto.pasto, ora: contesto.ora } : contesto?.seduta ? { seduta: contesto.seduta } : {}) });
    const nota = (t, n, extra = {}) => { if (t.trim()) righe.push(nuovaRiga({ ...base(n), ...extra, tipo: 'nota', testo: t.trim(), nota: t.trim() })); };

    const alimenti = (t, n) => {
        if (SALTATO.test(t) && contesto?.pasto) { const x = t.match(SALTATO); righe.push(nuovaRiga({ ...base(n), tipo: 'saltato', testo: t.trim(), nota: x[1].replace(/^[\s,(]+|[)\s]+$/g, '') })); return; }
        // una frase dopo un punto è una nota del pasto: «riso 80, pollo 150. Avevo molta fame»
        const [cibo, ...dopo] = t.split(/(?<=[a-zà-ú)\d])\.\s+(?=[A-ZÀ-Ú])/);
        const pezzi = dividiAlimenti(cibo);
        const frasi = []; // i pezzi di una stessa frase, divisi dalle virgole, tornano insieme
        pezzi.forEach((x) => { if (sembraNota(x) || STATO.test(x) || (frasi.length && !/\d/.test(x) && FRASE.test(x))) frasi.push(x); else righe.push(rigaAlimento(x, base(n))); });
        if (frasi.length) nota(frasi.join(', '), n);
        dopo.forEach((x) => (sembraNota(x) || !/\d/.test(x) ? nota(x, n) : dividiAlimenti(x).forEach((y) => righe.push(rigaAlimento(y, base(n))))));
    };
    const una = (t, n) => {
        const s = t.replace(/\s+/g, ' ').trim();
        if (!s || /^[-=_*#~.]{2,}$/.test(s)) return;
        // «colazione yogurt, pranzo pasta»: due pasti sulla stessa riga
        const pasti = s.split(ALTRO_PASTO);
        if (pasti.length > 1 && (leggiPasto(pasti[0], contesto?.pasto) || PASTO_SALTATO.test(pasti[0]))) { pasti.forEach((x) => una(x, n)); return; }
        let m;
        if ((m = s.match(PESO)) && !leggiEsercizio(s)?.serie.some((x) => x.reps)) { inNota = false; righe.push(nuovaRiga({ ...base(n), pasto: '', seduta: '', tipo: 'peso', testo: s, kg: num(m[1]) })); return; }
        if ((m = s.match(PASTO_SALTATO))) { const q = leggiPasto(`${m[1]}:`, contesto?.pasto); contesto = { pasto: q.pasto, ora: '' }; inNota = false; righe.push(nuovaRiga({ ...base(n), tipo: 'saltato', testo: s, nota: m[2].replace(/^[(]+|[)]+$/g, '') })); return; }
        if ((m = s.match(TITOLO)) && conSerie(s.slice(m[0].length))) { contesto = { seduta: m[2] ? `Seduta ${m[2].toUpperCase()}` : 'Allenamento' }; inNota = false; una(s.slice(m[0].length), n); return; }
        const p = leggiPasto(s, contesto?.pasto);
        if (p) { contesto = { pasto: p.pasto, ora: p.ora }; inNota = false; if (p.resto) alimenti(p.resto, n); return; }
        m = s.match(NOTA);
        if (m && m[0].trim() && (/[:\-–]\s*$/.test(m[0]) || s.length === m[0].trim().length || /^not[ae]\b/i.test(s))) { inNota = !s.slice(m[0].length).trim(); nota(s.slice(m[0].length), n); return; }
        if (STATO.test(s) && !leggiEsercizio(s)) { nota(s, n, /^\W*nott/i.test(s) ? { pasto: '', ora: '', seduta: '' } : {}); return; }
        m = s.match(SEDUTA);
        if (m && !leggiEsercizio(s)?.serie.some((x) => x.reps) && !(/^giorno|^day/i.test(m[1]) && !/[a-g]/i.test(m[2] || ''))) {
            const resto = m[4].trim(), salt = resto.match(SALTATO);
            contesto = { seduta: [m[1].toLowerCase() === 'scheda' || /^giorno|^seduta/i.test(m[1]) ? `${m[1]} ${m[2] || ''}` : m[2] ? `Seduta ${m[2].toUpperCase()}` : 'Allenamento', m[3]].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim().replace(/^./, (c) => c.toUpperCase()) };
            inNota = false;
            if (salt) { righe.push(nuovaRiga({ ...base(n), tipo: 'saltato', testo: s, nota: salt[1].replace(/^[\s,(]+|[)\s]+$/g, '') })); return; }
            if (/^(?:\d+\s*(?:min|')|durata)/i.test(resto) || /^\d{1,2}[:.]\d{2}$/.test(resto)) { una(resto, n); return; }
            if (!resto) { righe.push(nuovaRiga({ ...base(n), tipo: 'seduta', testo: s })); return; }
            if (!/\d/.test(resto) && parole(resto) <= 5) { contesto.seduta += ` ${resto}`; righe.push(nuovaRiga({ ...base(n), tipo: 'seduta', testo: s })); return; }
            una(resto, n); return;
        }
        m = s.match(/^[\s*•\-–]*(?:durata|tempo totale)?\s*:?\s*(\d{2,3})\s*(?:min(?:uti)?|')\s*(?:totali|di allenamento)?\s*(?:,?\s*rpe\s*(\d+(?:[.,]\d)?))?$/i) || s.match(/^[\s*•\-–]*rpe\s*(?:seduta)?\s*:?\s*()(\d+(?:[.,]\d)?)$/i);
        if (m && contesto?.seduta) { righe.push(nuovaRiga({ ...base(n), tipo: 'seduta', testo: s, minuti: m[1] ? +m[1] : null, rpe: m[2] ? num(m[2]) : null })); return; }
        const pezzi = s.split(/\s*;\s*|\s+\+\s+/).filter(Boolean).flatMap(dividiEsercizi);
        const es = pezzi.map((x) => leggiEsercizio(x));
        if (es.every((e) => e && (e.serie.length || e.km)) && (contesto?.seduta || !contesto || es.every((e) => e.serie.some((x) => x.reps && x.kg) || e.minuti))) {
            if (!contesto?.seduta) contesto = { seduta: 'Allenamento' };
            inNota = false;
            pezzi.forEach((x, i) => righe.push(rigaEsercizio(x, base(n), es[i])));
            return;
        }
        if (inNota) { nota(s, n); return; }
        if (contesto?.pasto) { if (sembraNota(s)) nota(s, n); else alimenti(s, n); return; }
        if (sembraNota(s) || (contesto?.seduta && !/\d/.test(s) && parole(s) >= 2)) { nota(s, n); return; }
        righe.push(nuovaRiga({ ...base(n), tipo: 'grezzo', testo: s }));
    };

    String(testo || '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').split('\n').forEach((riga, i) => {
        const d = leggiData(riga, { oggi: T, ultima, primo: numeroBase });
        if (!d) { una(riga, i + 1); return; }
        if (d.numero !== undefined) { if (numeroBase === null) numeroBase = ultima || T - 6 * GIORNO; data = numeroBase + (d.numero - 1) * GIORNO; } else data = d.t;
        // «martedì 23/12» quando il 23 è mercoledì: si tiene la data scritta, ma lo si dice e si può cambiare
        const w = d.numero === undefined ? giornoSett(riga.match(/[a-zà-ú']+/i)?.[0] || '') : -1, storta = w >= 0 && new Date(data).getDay() !== w;
        if (storta) avvisi.push(`«${riga.trim().split(/\s+/).slice(0, 2).join(' ')}»: quel giorno è ${['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'][new Date(data).getDay()]}. Si può cambiare la data.`);
        if (data > T + GIORNO / 2) avvisi.push(`${isoDi(data).split('-').reverse().join('/')} è dopo oggi.`);
        presunta = !!d.presunta || storta || data > T + GIORNO / 2; ultima = data; contesto = null; inNota = false;
        una(d.resto, i + 1);
    });
    // ciò che sta prima della prima data (un titolo, una premessa) si attacca al primo giorno: non si perde
    const prima = righe.find((r) => r.data)?.data;
    if (prima) righe.forEach((r) => { if (!r.data) { r.data = prima; r.dataPresunta = true; } });
    if (righe.some((r) => r.dataPresunta)) avvisi.push('Alcune date sono ricavate dal contesto (giorno della settimana, numero del giorno, ordine delle righe).');
    if (righe.some((r) => !r.data)) avvisi.push('Alcune righe non hanno una data.');
    return { righe, avvisi };
};

export default { id: 'testo', nome: 'Testo', estensioni: ['txt', 'md', 'text'], riconosce: () => 0.1, leggi };
