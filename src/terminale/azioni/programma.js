// Hacker mode, azioni — la programmazione della scheda: settimane e sedute da copiare, superserie, tempo,
// percentuali, scarico, progressioni e i conti della scheda (serie per muscolo, tonnellaggio, durata).
import { ssCanon } from '../../components/patient/training/guided/trainingGuidedLogic';
import { cloneWeeks } from '../../components/patient/training/logic/trainingModel';
import { aggiornaScheda, analisi, blankDay, blankSet, genId, getMassimali, isWorkSet, nomeScheda, normName, progressione, schedaScelta, scriviSerie } from '../../rotta/logic/scheda';
import { azP, conferma, errore, it, leggo, nomePaziente, num, r, scriviP, sotto, tabella, trovaPaziente } from './comune';

// senza scheda: i comandi dalle parole generiche (vago) tacciono, gli altri lo dicono
const su = (re, uso, fa, fai, altro = {}) => azP(re, uso, fa, (m, c) => {
    const s = schedaScelta(c.p);
    return s ? fai(m, c, s) : altro.vago ? null : errore(`${nomePaziente(c.p)}: nessuna scheda di allenamento`, 'nuova scheda  per cominciarne una');
}, altro);
const scrivi = (c, s, weeks, testo, frase, note) => scriviP(c.p, aggiornaScheda(c.p, s.id, { weeks }), testo, `${nomeScheda(s)} · ${frase}`, note);
const giorni = (s) => s.weeks?.[0]?.days || [];
const seduta = (s, t) => {
    const q = normName(t).replace(/^seduta /, '');
    if (/^\d$/.test(q)) return giorni(s)[+q - 1] ? +q - 1 : -1;
    let i = giorni(s).findIndex((d) => normName(d.title) === `seduta ${q}` || normName(d.title) === q);
    if (i < 0 && /^[a-g]$/.test(q) && giorni(s)[q.charCodeAt(0) - 97]) i = q.charCodeAt(0) - 97;
    return i;
};
const piene = (d) => (d?.exercises || []).some((e) => e.name);
const uguale = (e, nome) => !!e.name && normName(e.name).includes(normName(nome));
const ha = (s, nome) => s.weeks.some((w) => w.days.some((d) => d.exercises.some((e) => uguale(e, nome))));
const suGiorni = (s, fn) => s.weeks.map((w) => ({ ...w, days: w.days.map(fn) }));
const suEsercizi = (s, nome, fn) => suGiorni(s, (d) => ({ ...d, exercises: d.exercises.map((e) => (uguale(e, nome) ? fn(e) : e)) }));
const copiaSeduta = (d) => cloneWeeks([{ days: [d] }])[0].days[0];
const settimana = (s, n) => s.weeks[+n - 1];

const copie = [
    su(/^copia(?: la)? settimana (\d{1,2}) (?:su|sulla|in|nella)(?: settimana)? (\d{1,2})$/i, 'copia settimana 1 su settimana 2', 'ricopiare una settimana su un’altra', (m, c, s) => {
        const da = settimana(s, m[1]), a = +m[2] - 1;
        if (!da || +m[1] === +m[2] || a < 0 || a > s.weeks.length) return errore('Quella settimana non c’è', `la scheda ha ${s.weeks.length} settimane`);
        const [nuova] = cloneWeeks([da]);
        nuova.title = s.weeks[a]?.title || `Settimana ${a + 1}`;
        const weeks = a < s.weeks.length ? s.weeks.map((w, i) => (i === a ? nuova : w)) : [...s.weeks, nuova];
        const esito = scrivi(c, s, weeks, 'settimana copiata', `settimana ${m[1]} copiata sulla ${m[2]}`);
        return s.weeks[a]?.days.some(piene) ? conferma(esito, `Sovrascrivo la settimana ${m[2]}?`) : esito;
    }, { vago: true }),
    su(/^copia(?: la)? seduta (\w+) (?:su|sulla|in|nella)(?: seduta)? (\w+)$/i, 'copia seduta A su seduta B', 'ricopiare una seduta su un’altra (tutte le settimane)', (m, c, s) => {
        const da = seduta(s, m[1]), a = seduta(s, m[2]);
        if (da < 0 || a < 0 || da === a) return errore('Quella seduta non c’è');
        const weeks = s.weeks.map((w) => ({ ...w, days: w.days.map((d, i) => (i === a && w.days[da] ? { ...d, exercises: copiaSeduta(w.days[da]).exercises } : d)) }));
        const esito = scrivi(c, s, weeks, 'seduta copiata', `seduta ${m[1].toUpperCase()} copiata sulla ${m[2].toUpperCase()}`);
        return piene(giorni(s)[a]) ? conferma(esito, `Sovrascrivo la seduta ${m[2].toUpperCase()}?`) : esito;
    }, { vago: true }),
    su(/^duplica(?: la)? seduta (\w+)$/i, 'duplica seduta A', 'aggiungere una copia di una seduta', (m, c, s) => {
        const i = seduta(s, m[1]);
        if (i < 0) return errore(`La seduta ${m[1]} non c’è`);
        return scrivi(c, s, s.weeks.map((w) => (w.days[i] ? { ...w, days: [...w.days, { ...copiaSeduta(w.days[i]), title: `${w.days[i].title || `Seduta ${m[1].toUpperCase()}`} (copia)` }] } : w)), 'seduta copiata', `copiata la seduta ${m[1].toUpperCase()}`);
    }),
    su(/^copia(?: la)? seduta (\w+) (?:a|per) (.+)$/i, 'copia seduta A a Pino', 'mettere una seduta nella scheda di un altro paziente', (m, c, s) => {
        const i = seduta(s, m[1]), p = trovaPaziente(m[2], c.db), y = p && schedaScelta(p);
        if (i < 0) return errore(`La seduta ${m[1]} non c’è`);
        if (!p || p.id === c.p.id || !y) return errore(p && !y ? `${nomePaziente(p)} non ha una scheda` : `Non trovo un altro paziente «${m[2]}»`);
        const weeks = y.weeks.map((w, k) => ({ ...w, days: [...w.days, copiaSeduta((s.weeks[k] || s.weeks[0]).days[i])] }));
        return { ...scriviP(p, aggiornaScheda(p, y.id, { weeks }), 'seduta copiata', `seduta aggiunta alla scheda di ${nomePaziente(p)}`, ['i carichi sono quelli dell’originale']), pid: c.p.id };
    }, { libero: true }),
    su(/^sposta(?: la)? seduta (\w+) (?:in posizione|al posto|al numero) (\d)$/i, 'sposta seduta B in posizione 1', 'cambiare l’ordine delle sedute', (m, c, s) => {
        const i = seduta(s, m[1]), a = Math.min(+m[2], giorni(s).length) - 1;
        if (i < 0 || a < 0) return errore('Quella seduta non c’è');
        const weeks = s.weeks.map((w) => { const l = w.days.filter((_, k) => k !== i); return w.days[i] ? { ...w, days: [...l.slice(0, a), w.days[i], ...l.slice(a)] } : w; });
        return scrivi(c, s, weeks, 'ordine delle sedute', `la seduta ${m[1].toUpperCase()} ora è la numero ${a + 1}`);
    }),
    su(/^sposta(?: l['’]esercizio)? (.+?) (su|gi[uù])$/i, 'sposta squat su', 'cambiare l’ordine degli esercizi', (m, c, s) => {
        if (!ha(s, m[1])) return null;
        const passo = /su/i.test(m[2]) ? -1 : 1;
        const weeks = suGiorni(s, (d) => {
            const i = d.exercises.findIndex((e) => uguale(e, m[1])), a = i + passo;
            if (i < 0 || a < 0 || a >= d.exercises.length) return d;
            const l = [...d.exercises];
            [l[i], l[a]] = [l[a], l[i]];
            return { ...d, exercises: l };
        });
        return scrivi(c, s, weeks, 'ordine degli esercizi', `${m[1]} spostato ${passo < 0 ? 'su' : 'giù'}`);
    }, { vago: true }),
];

// le sigle A, B… seguono la posizione, come nell'editor
const conSigle = (l) => { const sigle = ssCanon(l.map((e) => e.ss || '')); return l.map((e, i) => ({ ...e, ss: sigle[i] })); };
const tecniche = [
    su(/^(?:superserie|metti in superserie) (.+?) (?:e|con|\+) (.+)$/i, 'superserie panca e squat', 'unire due esercizi in superserie', (m, c, s) => {
        let fatte = 0;
        const weeks = suGiorni(s, (d) => {
            const a = d.exercises.find((e) => uguale(e, m[1])), b = d.exercises.find((e) => uguale(e, m[2]) && e !== a);
            if (!a || !b) return d;
            fatte++;
            const sigla = `tmp-${genId()}`, l = d.exercises.filter((e) => e !== b);
            l.splice(l.indexOf(a) + 1, 0, b);
            return { ...d, exercises: conSigle(l.map((e) => (e === a || e === b ? { ...e, ss: sigla } : e))) };
        });
        return fatte ? scrivi(c, s, weeks, 'superserie', `superserie ${m[1]} + ${m[2]}`) : errore(`Non trovo «${m[1]}» e «${m[2]}» nella stessa seduta`);
    }),
    su(/^(?:togli|elimina|sciogli)(?: la)? superserie (?:a |di |da )?(.+)$/i, 'togli superserie panca', 'sciogliere una superserie', (m, c, s) => {
        const weeks = suGiorni(s, (d) => {
            const sigle = new Set(d.exercises.filter((e) => uguale(e, m[1]) && e.ss).map((e) => e.ss));
            return sigle.size ? { ...d, exercises: conSigle(d.exercises.map((e) => (sigle.has(e.ss) ? { ...e, ss: '' } : e))) } : d;
        });
        return scrivi(c, s, weeks, 'superserie', `sciolta la superserie di ${m[1]}`);
    }),
    su(/^tempo (.+?) (\d[-–x ]?\d[-–x ]?\d(?:[-–x ]?\d)?)$/i, 'tempo squat 3-1-1', 'il tempo di esecuzione delle serie', (m, c, s) => (ha(s, m[1]) ? scrivi(c, s, suEsercizi(s, m[1], (e) => scriviSerie(e, 'tempo', m[2])), 'tempo', `${m[1]}: tempo ${m[2]}`) : null), { vago: true }),
    su(/^(?:percentuale|intensit[aà]) (.+?) (\d{2,3}) ?%?$/i, 'percentuale squat 75%', 'il carico in percentuale del massimale', (m, c, s) => {
        if (!ha(s, m[1])) return null;
        const kg = Object.entries(getMassimali(c.p)).find(([k]) => k.includes(normName(m[1])))?.[1]?.value;
        return scrivi(c, s, suEsercizi(s, m[1], (e) => scriviSerie(e, 'pct', m[2])), 'percentuale', `${m[1]}: ${m[2]}% del massimale`, num(kg) > 0 ? [`massimale salvato ${it(num(kg), 1)} kg × ${m[2]}% = ${it((num(kg) * m[2]) / 100, 1)} kg`] : []);
    }, { vago: true }),
    su(/^(?:(?:aggiungi )?drop ?set|serie drop) (?:a |di |su )?(.+?)(?: (\d{1,3}(?:[.,]\d+)?) ?kg)?$/i, 'drop set squat 40 kg', 'aggiungere una serie drop', (m, c, s) => (ha(s, m[1]) ? scrivi(c, s, suEsercizi(s, m[1], (e) => {
        const ultima = e.sets.filter(isWorkSet).slice(-1)[0] || blankSet();
        return { ...e, sets: [...e.sets, { ...ultima, id: genId(), tipo: 'drop', load: m[2] ? m[2].replace(',', '.') : ultima.load }] };
    }), 'drop set', `${m[1]}: aggiunta una serie drop${m[2] ? ` a ${m[2]} kg` : ''}`) : errore(`Nella scheda non c’è «${m[1]}»`))),
    su(/^(?:(togli) )?(?:settimana di )?scarico (?:la )?(?:settimana )?(\d{1,2})$/i, 'scarico settimana 1', 'segnare una settimana come scarico', (m, c, s) => (settimana(s, m[2]) ? scrivi(c, s, s.weeks.map((w, i) => (i === +m[2] - 1 ? { ...w, kind: m[1] ? '' : 'deload' } : w)), 'scarico', `settimana ${m[2]} ${m[1] ? 'non è più di scarico' : 'segnata di scarico'}`, ['serie e carichi restano quelli scritti']) : errore(`La settimana ${m[2]} non c’è`))),
    su(/^nota(?: della| alla)? settimana (\d{1,2}) ?: ?(.+)$/i, 'nota settimana 1: tecnica', 'scrivere una nota a una settimana', (m, c, s) => (settimana(s, m[1]) ? scrivi(c, s, s.weeks.map((w, i) => (i === +m[1] - 1 ? { ...w, note: m[2] } : w)), 'nota di settimana', `settimana ${m[1]}: «${m[2]}»`) : errore(`La settimana ${m[1]} non c’è`)), { libero: true }),
    su(/^nota(?: della| alla)? seduta (\w+) ?: ?(.+)$/i, 'nota seduta A: riscaldare bene le spalle', 'scrivere una nota a una seduta', (m, c, s) => {
        const i = seduta(s, m[1]);
        return i < 0 ? errore(`La seduta ${m[1]} non c’è`) : scrivi(c, s, s.weeks.map((w) => ({ ...w, days: w.days.map((d, k) => (k === i ? { ...d, note: m[2] } : d)) })), 'nota di seduta', `seduta ${m[1].toUpperCase()}: «${m[2]}»`);
    }, { libero: true }),
    su(/^progressione(?: (lineare|doppia|a onde|onda))?(?: di| per)? (\d{1,2}) settimane(?: (?:di |con )?\+? ?(\d+(?:[.,]\d+)?) ?(kg|%))?( senza scarico)?$/i, 'progressione 4 settimane 2,5 kg', 'generare le settimane successive dall’ultima', (m, c, s) => {
        const modello = /doppia/i.test(m[1] || '') ? 'doppia' : /ond/i.test(m[1] || '') ? 'onda531' : 'lineare';
        const n = +m[2], aumento = m[3] ? num(m[3]) : 2.5, unita = m[4] === '%' ? 'pct' : 'kg';
        if (n < 2 || n > 16) return errore('Fra 2 e 16 settimane');
        if (!giorni(s).some(piene)) return errore('Prima scrivi gli esercizi della settimana di partenza');
        const nuova = progressione(s, s.weeks[s.weeks.length - 1].id, { modello, settimane: n, aumento, unita, scarico: !m[5] }, getMassimali(c.p));
        return scrivi(c, s, nuova.weeks, 'progressione', `${n} settimane (${modello === 'onda531' ? 'a onde' : modello}) dall’ultima`, [`aumento ${it(aumento, 1)} ${unita === 'kg' ? 'kg' : '%'} a settimana, carichi al passo di 2,5 kg${m[5] || modello === 'onda531' ? '' : ' · l’ultima di scarico: 60% delle serie, 90% del carico'}`]);
    }),
];

const conti = (c, s) => analisi(c.p, s).weeks;
const letture = [
    su(/^(?:volume|serie per muscolo)(?: (?:della )?scheda)?$/i, 'serie per muscolo', 'le serie di ogni muscolo, settimana per settimana', (m, c, s) => {
        const w = conti(c, s).slice(0, 6), muscoli = [...new Set(w.flatMap((x) => Object.keys(x.muscles)))].sort((a, b) => a.localeCompare(b, 'it'));
        if (!muscoli.length) return errore('La scheda non ha ancora esercizi con un gruppo muscolare');
        return { righe: [r(`${nomeScheda(s)} · serie per muscolo`, 'acc'), ...tabella([['muscolo', ...w.map((x, i) => `sett. ${i + 1}`)], ...muscoli.map((n) => [n, ...w.map((x) => (x.muscles[n] ? it(x.muscles[n].weighted, 1) : '—'))])]), sotto('serie di lavoro: 1 per il muscolo principale, 0,5 per i secondari')] };
    }, { leggi: true }),
    su(/^(?:analisi|riepilogo|numeri|totali)(?: della)? scheda$|^(?:tonnellaggio|durata scheda|durata delle sedute)$/i, 'analisi scheda', 'serie, tonnellaggio e durata per settimana', (m, c, s) => {
        const w = conti(c, s);
        return { righe: [r(`${nomeScheda(s)} · conti per settimana`, 'acc'), ...tabella([['settimana', 'sedute', 'serie', 'tonnellaggio kg', 'minuti', 'RPE medio'], ...w.map((x, i) => [`${i + 1}${x.kind === 'deload' ? ' · scarico' : ''}`, x.trainingDays, it(x.workSets), it(x.volumeLoad), it(x.minutes), x.avgRpe === null ? '—' : it(x.avgRpe, 1)])]), sotto('tonnellaggio = somma di ripetizioni × kg · minuti calcolati da serie, ripetizioni e recuperi (o scritti da te)')] };
    }, { leggi: true }),
];

export const PROGRAMMA = [...copie, ...tecniche, ...letture];
