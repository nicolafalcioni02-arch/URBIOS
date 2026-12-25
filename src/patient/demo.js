// MODALITÀ PROVA (solo in sviluppo, `import.meta.env.DEV`): salta l'accesso e usa dati finti, in memoria.
// Non tocca cassaforte, chiavi né IndexedDB; non viene inclusa nella versione pubblicata.
import { creaBackup } from './backup.js';
const SQ = 'Squat bulgaro con bilanciere olimpico, presa larga e pausa al fondo';
const ex = (nome, serie, carico, rec, extra = {}) => ({ nome, ss: '', serie, carico, pct: '', rpe: '', tempo: '', rec, note: '', ...extra });
// otto settimane da cinque allenamenti, per provare la strada quando è lunga
const GIORNI = [
    { titolo: 'Lower body', nota: '', esercizi: [ex(SQ, '4x10', '70', '35s', { rpe: '8', tempo: '3-1-2-1', note: 'Schiena neutra, scendi sotto il parallelo.' }), ex('Stacco rumeno', '3x12', '50', '35s', { rpe: '7', tempo: '1-1-1-1' }), ex('Affondi con manubri', '3x10', '16', '35s', { tempo: '2-0-1' }), ex('Calf in piedi', '4x15', '40', '45s')] },
    { titolo: 'Upper body', nota: '', esercizi: [ex('Panca piana', '4x8', '60', '2 min', { rpe: '8', tempo: '3-1-1-0', ss: 'A' }), ex('Rematore con manubrio', '3x10', '24', '90s', { ss: 'A' }), ex('Military press', '3x8', '35', '35s'), ex('Curl con manubri', '3x12 + 2 drop', '12', '35s', { drop: '2|10|30;2|10|20' })] },
    { titolo: 'Full body', nota: 'Veloce: 3 giri, riposo breve.', esercizi: [ex('Goblet squat', '3x12', '20', '45s'), ex('Piegamenti', '3x10', '', '45s'), ex('Plank', '3x1', '', '30s', { note: '40 secondi a serie.' })] },
    { titolo: 'Schiena e bicipiti', nota: '', esercizi: [ex('Lat machine', '4x10', '45', '90s'), ex('Rematore con manubrio', '3x10', '24', '90s'), ex('Curl con manubri', '3x12', '12', '45s')] },
    { titolo: 'Spalle e core', nota: '', esercizi: [ex('Military press', '3x8', '35', '90s'), ex('Alzate laterali', '3x15', '8', '45s'), ex('Plank', '3x1', '', '30s', { note: '40 secondi a serie.' })] },
];
const DOCS = {
    t1: { docId: 't1', kind: 'training', title: 'Scheda forza (prova)', rev: 2, at: 1793000000, body: { sesso: 'F', settimane: Array.from({ length: 8 }, (_, w) => {
        const scarico = w % 4 === 3;
        return { titolo: `Settimana ${w + 1}`, scarico, nota: w === 0 ? 'Settimana di adattamento: lascia 2 ripetizioni di scorta.' : scarico ? 'Scarico: carichi al 70%.' : '', giorni: structuredClone(GIORNI) };
    }) } },
    t2: { docId: 't2', kind: 'training', title: 'Mobilità (prova)', rev: 1, at: 1793000000, body: { settimane: [{ titolo: 'Settimana 1', scarico: false, nota: '', giorni: [
        { titolo: 'Mobilità e core', nota: '', esercizi: [ex('Cat-cow', '2x10', '', '20s'), ex('Dead bug', '3x8', '', '30s'), ex('Ponte glutei', '3x12', '', '30s')] },
    ] }] } },
    d1: { docId: 'd1', kind: 'diet', title: 'Piano alimentare', rev: 3, at: 1793000000, body: { micro: [{"n":"Mirtilli","v":"13,0.02,0.05,0.5,0,0,0,0,0,15,0,0,0,41,31,0,160,2,0.7"},{"n":"Noci","v":"6,0.58,0.17,0.8,0,0,0,0,0,0,0,0,0,131,238,0,0,3,2.6"},{"n":"Riso basmati integrale","v":"0,0.48,0.05,4.7,0,0,0,0,0,0,0,0.7,0,32,221,0,214,9,1.6"},{"n":"Salmone al vapore","v":"13,0.2,0.15,7,0,0,0,0,0,0,0,0,0,27,280,0,310,98,0.7"},{"n":"Zucchine","v":"6,0.08,0.12,0.7,0,0,0,0,0,11,0,0,0,18,55,22,290,1,0.5,0.28,0.47,0.22"},{"n":"Yogurt greco","v":"38,0.04,0.19,0.11,0,0,0,16,0,1,0,0.08,0,125,105,12,170,48,0.1,0.41,0,0,2"},{"n":"Mela","v":"8,0.02,0.02,0.3,0,0,0,0,0,6,0,0,0,7,12,0,125,2,0.3,0,0.03"},{"n":"Pollo alla piastra","v":"0,0.1,0.2,8.3,0,0,0,0,0,0,0,0,0,4,210,32,370,33,0.4,0.7,0.05,0,10"},{"n":"Patate al forno","v":"3,0.1,0.04,2.5,0,0,0,38,0,16,0,0,0,10,54,28,570,7,0.6,1.24,0.19"},{"n":"Insalata mista","v":"229,0.05,0.18,0.7,0,0,0,0,0,6,0,0,0,45,31,0,240,9,0.8"}], obiettivo: { kcal: 2200, p: 150, c: 240, f: 65 }, indicazioni: ['Bevi almeno 2 litri d’acqua al giorno.'], giorni: [
        { titolo: 'Giorno allenamento', pasti: [
            { nome: 'Colazione', voci: [{ n: 'Pancake proteici', g: 120, kcal: 300, mm: { p: 20, c: 30, f: 6 } }, { n: 'Mirtilli', g: 80, kcal: 45, mm: { p: 1, c: 14, f: 0 } }, { n: 'Noci', g: 20, kcal: 130, mm: { p: 15, c: 14, f: 65 } }] },
            { nome: 'Pranzo', voci: [{ n: 'Riso basmati integrale', g: 90, kcal: 320, mm: { p: 8, c: 77, f: 3 } }, { n: 'Salmone al vapore', g: 150, kcal: 310, mm: { p: 22, c: 0, f: 13 } }, { n: 'Zucchine', g: 200, kcal: 34, mm: { p: 1, c: 3, f: 0 } }], alternative: [{ i: 0, n: 'Pasta integrale', g: 90, kcal: 320, mm: { p: 13, c: 67, f: 3 } }] },
            { nome: 'Spuntino', voci: [{ n: 'Yogurt greco', g: 170, kcal: 100, mm: { p: 10, c: 4, f: 2 } }, { n: 'Mela', g: 150, kcal: 78, mm: { p: 0, c: 14, f: 0 } }] },
            { nome: 'Cena', voci: [{ n: 'Pollo alla piastra', g: 160, kcal: 260, mm: { p: 31, c: 0, f: 4 } }, { n: 'Patate al forno', g: 200, kcal: 170, mm: { p: 2, c: 20, f: 3 } }, { n: 'Insalata mista', g: 150, kcal: 30, mm: { p: 1, c: 3, f: 0 } }] },
        ] },
        { titolo: 'Giorno riposo', pasti: [
            { nome: 'Colazione', voci: [{ n: 'Fiocchi d\'avena', g: 60, kcal: 220 }, { n: 'Latte parzialmente scremato', g: 200, kcal: 92, mm: { p: 3, c: 5, f: 2 } }] },
            { nome: 'Pranzo', voci: [{ n: 'Pasta di farro', g: 80, kcal: 270, mm: { p: 14, c: 66, f: 3 } }, { n: 'Legumi', g: 150, kcal: 180, mm: { p: 9, c: 20, f: 1 } }] },
            { nome: 'Cena', voci: [{ n: 'Merluzzo', g: 200, kcal: 160, mm: { p: 18, c: 0, f: 1 } }, { n: 'Verdure grigliate', g: 250, kcal: 70, mm: { p: 2, c: 5, f: 2 } }] },
        ] },
    ] } },
};

// storico finto: ogni esercizio fatto 4-5 volte negli ultimi giorni, con date relative a oggi
const ago = (n) => { const t = new Date(Date.now() - n * 86400000); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const makeHist = () => {
    const out = {}, offs = { [SQ]: [2, 5, 9, 16, 23], 'Stacco rumeno': [2, 5, 9, 16], 'Affondi con manubri': [2, 9, 16], 'Calf in piedi': [5, 16], 'Panca piana': [3, 6, 10, 17, 24], 'Rematore con manubrio': [3, 10, 17], 'Military press': [3, 6, 17], 'Curl con manubri': [6, 10], 'Goblet squat': [4, 11], 'Piegamenti': [4, 11], 'Plank': [4], 'Dead bug': [1, 8], 'Ponte glutei': [1, 8] };
    for (const [n, days] of Object.entries(offs)) out[n] = days.slice().reverse().map((k, i) => ({ date: ago(k), sets: Array.from({ length: 3 + (i % 2) }, () => ({ kg: 40 + (i >> 1) * 2.5, reps: 8 + (i % 2) * 2, rpe: 7 + (i % 3) })) }));
    return out;
};
export const createDemoRuntime = ({ onChange }) => {
    const meals = {}; Array.from({ length: 38 }, (_, i) => [i + 1, 3 + (i % 2), 1950 + ((i * 97) % 450) - Math.floor(i / 7) * 40]).filter(([n]) => n % 5 !== 0).forEach(([n, c, k]) => { for (let m = 0; m < c; m++) meals[`d1|0|${m}|${ago(n)}`] = { items: [], list: [], kcal: Math.round(k / c), at: 1 }; });
    const log = { tools: { notes: [{ t: 'Ho avuto un po’ di mal di schiena dopo lo stacco, soprattutto lunedì.', at: Date.now() - 86400000 * 3 }, { t: 'Il pranzo di sabato era fuori casa: ho mangiato più carboidrati del previsto.', at: Date.now() - 86400000 }], visit: '2026-11-24' }, sessions: {}, meals, extras: {}, hist: { ...makeHist(), [SQ]: [{ date: '2026-10-21', sets: [{ kg: 67.5, rpe: 8 }, { kg: 67.5, rpe: 8 }, { kg: 67.5, rpe: 9 }, { kg: 67.5, rpe: 9, note: 'Ultima serie dura' }] }, { date: '2026-10-28', sets: [{ kg: 70, rpe: 7 }, { kg: 70, rpe: 7 }, { kg: 70, rpe: 7 }, { kg: 70, rpe: 7 }] }, ...makeHist()[SQ].slice(-2), { date: '2026-11-05', sets: [{ kg: 50, reps: 8, rpe: 4 }, { kg: 60, reps: 6, rpe: 8 }, { kg: 100, reps: 1, rpe: 4 }] }] }, weights: [{ date: ago(35), kg: 74.1, at: 1 }, { date: ago(28), kg: 73.6, at: 1 }, { date: ago(21), kg: 73.2, at: 1 }, { date: ago(14), kg: 72.9, at: 1 }, { date: ago(7), kg: 72.6, at: 1 }, { date: ago(1), kg: 72.4, at: 1 }], last: { [SQ]: 70, 'Panca piana': 55 } };
    // ?lungo: testi molto lunghi (e parole senza spazi) per provare il layout
    if (/[?&]lungo/.test(location.search)) {
        const W = ' con una descrizione davvero molto lunga per provare come va a capo il testo', U = 'Supercalifragilistichespiralidosissimo-esercizio-isometrico-unilaterale';
        let i = 0; const lng = (o) => { if (Array.isArray(o)) o.forEach(lng); else if (o && typeof o === 'object') for (const k of Object.keys(o)) { if (['titolo', 'title', 'nome', 'n'].includes(k) && typeof o[k] === 'string') { i++; o[k] = o[k] + W + (i % 3 === 0 ? ' ' + U : ''); } else if (['note', 'nota'].includes(k) && typeof o[k] === 'string') o[k] = (o[k] || 'Nota') + W + W + W + ' ' + U; else lng(o[k]); } };
        lng(Object.values(DOCS));
    }
    if (/[?&]vuoto/.test(location.search)) { log.sessions = {}; log.meals = {}; log.extras = {}; log.hist = {}; log.weights = []; log.last = {}; log.tools = {}; }
    if (typeof window !== 'undefined') { window.__demoLog = log; window.__demoChange = onChange; }
    // Scambio finto: nessuna crittografia, testo di esempio. ?lungo dà anche un messaggio lungo (si incolla a mano).
    // ?recupero = c'è un diario da riavere (vale una passphrase di 12 caratteri) · ?cambio = il piano incollato arriva da un altro
    // ?nostudio = piano senza professionista. Per provare «Aggiungi»: incolla «URBIOS1:AAAA#».
    const q = (typeof location !== 'undefined' && location.search) || '';
    let studio = /[?&]nostudio/.test(q) ? null : { nome: 'Studio Rossi', tel: '', testo: 'Ehi, come va? Aggiornami su come sta andando!', ogni: 7, cosa: { allenamenti: true, pasti: true, pesi: true, note: true } };
    let ultimoInvio = 0, seq = 0, inAttesa = /[?&]recupero/.test(q);
    const scambio = {
        stato: () => ({ studio, ultimoInvio, pronto: !!studio, ripristinoInAttesa: inAttesa }),
        impostaRipristino: async () => {},
        ripristina: async (p) => { if (p.length < 12) throw new Error('PASSPHRASE'); inAttesa = false; onChange(); return 24; },
        scartaRipristino: async () => { inAttesa = false; onChange(); },
        rapporto: async () => ({
            testo: 'URBIOSR:' + 'RXNlbXBpb0RpUHJvdmFVUkJJT1M'.repeat(/[?&]lungo/.test(q) ? 1600 : 12) + '#', il: Date.now(), seq: seq + 1,
            conteggi: { allenamenti: 3, pasti: 12, pesi: 2, note: (log.tools.notes || []).length + (log.tools.notePiano || []).length },
        }),
        inviato: async (r) => { if (r.seq !== seq + 1) return; seq = r.seq; ultimoInvio = r.il; onChange(); },
        daAggiornare: () => (studio && !ultimoInvio ? { testo: studio.testo, nome: studio.nome } : null),
    };
    const aggiorna = async (fn) => { fn(log); onChange(); };
    return {
        demo: true,
        status: () => ({ consent: null }),
        scambio,
        importa: async (bytes, { destinatario } = {}) => {
            if (/[?&]cambio/.test(q) && !destinatario) return { nuovi: 0, vecchi: 0, kinds: [], cambio: { nome: 'Studio Bianchi', tel: '390000000000', prima: studio } };
            if (destinatario === 'nuovo') studio = { ...studio, nome: 'Studio Bianchi' };
            return { nuovi: 1, vecchi: 0, kinds: ['diet'], ripristino: inAttesa };
        },
        docs: { list: () => Object.values(DOCS).filter((d) => !/[?&]solo=/.test(location.search) || (location.search.includes('solo=dieta') ? d.kind === 'diet' : location.search.includes('solo=scheda') && d.kind === 'training')).map((d) => ({ ...d, body: undefined })), get: (id) => DOCS[id], conflicts: () => [] },
        log: { get: () => log, update: aggiorna },
        backup: creaBackup({ log: () => log, aggiorna, documenti: () => [], aggiungi: () => {} }),
        stop() {}, forgetAll: async () => {},
    };
};
