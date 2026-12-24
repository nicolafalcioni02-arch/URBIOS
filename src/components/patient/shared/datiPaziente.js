// Ciò che il paziente ha mandato, pronto per gli editor di dieta e allenamento. PURO: nessuna scrittura.
// Esercizi e pasti si abbinano per nome, senza badare a maiuscole e spazi.
import { giornate, haDati, perEsercizio, perPasto, pesi, tutteLeNote } from '../../../connect/scambio/letture.js';

const pulito = (s) => String(s || '').trim().replace(/\s+/g, ' ');
export const chiave = (s) => pulito(s).toLowerCase();

const ognuno = (mappa, f) => Object.fromEntries(Object.entries(mappa || {}).map(([k, v]) => [k, f(v)]));
// le letture confrontano senza maiuscole: qui si tolgono anche gli spazi di troppo
const allinea = (d) => ({
    ...d,
    allenamenti: ognuno(d.allenamenti, (a) => ({ ...a, esercizi: (a.esercizi || []).map((e) => ({ ...e, n: pulito(e.n) })) })),
    pasti: ognuno(d.pasti, (p) => ({ ...p, pasto: pulito(p.pasto) })),
    note: ognuno(d.note, (n) => ({ ...n, su: pulito(n.su) })),
});

// → null se il paziente non ha ancora mandato niente
export const indice = (dallApp) => {
    if (!haDati(dallApp)) return null;
    const d = allinea(dallApp);
    const note = tutteLeNote(d);
    const esercizi = perEsercizio(d);
    // una nota su un esercizio mai registrato non va persa
    for (const n of note) {
        const k = chiave(n.su);
        if (n.tipo === 'esercizio' && !esercizi.has(k)) esercizi.set(k, { nome: n.su, volte: 0, massimo: 0, ultimo: null, note: note.filter((x) => x.tipo === 'esercizio' && chiave(x.su) === k) });
    }
    return {
        esercizi,
        pasti: perPasto(d),
        pesi: pesi(d).reverse(), // dal più recente
        generali: note.filter((n) => n.tipo === 'generale' || n.tipo === 'messaggio'),
        extra: giornate(d).flatMap((g) => g.extra).slice(0, 8),
        ultimo: d.ultimo || d.arrivi[d.arrivi.length - 1]?.il || 0,
    };
};

export const numero = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
export const breve = (v) => {
    const d = new Date(v);
    return v && !isNaN(d) ? d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) : '';
};
const quante = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;
export const note = (n) => (n ? quante(n, 'nota', 'note') : '');
export const volte = (n) => quante(n, 'volta', 'volte');

// serie uguali raccolte: «3 × 8 × 40 kg». `aTempo`: il numero salvato come ripetizioni sono secondi
export const fraseSerie = (serie, aTempo = false) => {
    const gruppi = [];
    for (const s of serie || []) {
        const testo = [s.reps && `${s.reps}${aTempo ? ' s' : ''}`, s.kg && `${numero(s.kg)} kg`].filter(Boolean).join(' × ');
        const ultimo = gruppi[gruppi.length - 1];
        if (ultimo && ultimo.testo === testo) ultimo.n++;
        else gruppi.push({ n: 1, testo });
    }
    return gruppi.map((g) => (!g.testo ? quante(g.n, 'serie', 'serie') : `${g.n} × ${g.testo}${!aTempo && !g.testo.includes('kg') ? ' rip.' : ''}`)).join(' · ');
};

// il carico di lavoro dell'ultima volta: il più alto usato in quella seduta
export const caricoUltimo = (v) => Math.max(0, ...(v?.ultimo?.serie || []).map((s) => s.kg || 0)) || null;

// la riga corta accanto a un esercizio: «ultima: 40 kg × 8 · 1 nota»
export const segnoEsercizio = (v, aTempo = false) => {
    let ultima = '';
    const serie = v.ultimo?.serie || [];
    if (serie.length) {
        const s = serie.reduce((a, b) => ((b.kg || 0) > (a.kg || 0) ? b : a));
        const reps = s.reps ? `${s.reps}${aTempo ? ' s' : ''}` : '';
        ultima = `ultima: ${s.kg ? [`${numero(s.kg)} kg`, reps].filter(Boolean).join(' × ') : reps ? (aTempo ? reps : `${reps} rip.`) : quante(serie.length, 'serie', 'serie')}`;
    }
    return [ultima, note(v.note.length)].filter(Boolean).join(' · ');
};

export const segnoPasto = (v) => [v.registrati && `segnato ${volte(v.registrati)}`, v.registrati && v.kcal && `media ${v.kcal} kcal`, note(v.note.length)].filter(Boolean).join(' · ');

// sostituzioni uguali raccolte: [{ da, a, n }]
export const sostituzioni = (v) => {
    const m = new Map();
    for (const x of v.sostituzioni) {
        const k = `${chiave(x.da)}|${chiave(x.a)}`;
        m.set(k, { da: x.da, a: x.a, n: (m.get(k)?.n || 0) + 1 });
    }
    return [...m.values()];
};
