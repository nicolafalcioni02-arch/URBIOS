// Hacker mode, azioni — la scheda di allenamento aperta: sedute, esercizi, serie, massimali.
// Scrive nello stesso formato del modulo Allenamento (rotta/logic/scheda.js).
import { aggiornaScheda, archivioEsercizi, blankDay, conRiscaldamento, duplicaSettimana, esercizioDa, genId, getMassimali, nomeScheda, normName, nuovaScheda, quanteSerie, salvaMassimale, schedaScelta, schedeDi, scriviSerie, testoSerie, togliScheda, versioneScheda } from '../../rotta/logic/scheda';
import { leggiEsercizio } from '../../rotta/lettori/esercizi';
import { massimale } from '../../rotta/logic/calcoli';
import { azP, conferma, dire, errore, giornoBreve, it, nomePaziente, num, r, scriviP, sotto, tabella, trovaPaziente } from './comune';

// la scheda su cui si lavora: quella in uso, altrimenti l'ultima
const suScheda = (re, uso, fa, fai, altro) => azP(re, uso, fa, (m, c) => {
    const s = schedaScelta(c.p);
    return s ? fai(m, c, s) : errore(`${nomePaziente(c.p)}: nessuna scheda di allenamento`, 'nuova scheda  per cominciarne una');
}, altro);
const scrivi = (c, s, fn, testo, frase, note) => scriviP(c.p, aggiornaScheda(c.p, s.id, fn), testo, `${nomeScheda(s)} · ${frase}`, note);

const giorni = (s) => s.weeks?.[0]?.days || [];
// «A», «2», «gambe» → indice della seduta
const seduta = (s, t) => {
    if (!t) return 0;
    const q = normName(t);
    if (/^\d$/.test(q)) return +q - 1;
    let i = giorni(s).findIndex((d) => normName(d.title) === normName(`seduta ${q}`) || normName(d.title) === q);
    if (i < 0 && /^[a-g]$/.test(q)) i = q.charCodeAt(0) - 97;
    if (i < 0) i = giorni(s).findIndex((d) => normName(d.title).includes(q));
    return i;
};
const perTutte = (w, i, fn) => ({ ...w, days: w.days.map((d, k) => (k === i || i === null ? fn(d) : d)) });
const uguale = (e, nome) => normName(e.name).includes(normName(nome));
const ha = (s, nome) => s.weeks.some((w) => w.days.some((d) => d.exercises.some((e) => e.name && uguale(e, nome))));
// cambia un esercizio ovunque compaia nella scheda; se non c'è, null: la riga può voler dire altro
const suEsercizio = (re, uso, fa, n, fai, altro) => azP(re, uso, fa, (m, c) => {
    const s = schedaScelta(c.p);
    if (!s || !ha(s, m[n])) return null;
    const { cambia, frase, testo } = fai(m);
    return scrivi(c, s, (y) => ({ ...y, weeks: y.weeks.map((w) => perTutte(w, null, (d) => ({ ...d, exercises: d.exercises.flatMap((e) => (e.name && uguale(e, m[n]) ? cambia(e) : [e])) }))) }), testo, frase, x(s));
}, { vago: true, ...altro });
const x = (s) => (s.weeks.length > 1 ? [`in tutte le ${s.weeks.length} settimane`] : []);

const righeSeduta = (d, i) => [r(`SEDUTA ${i + 1} · ${(d.title || '').toUpperCase()}`, 'acc'), ...(d.exercises.filter((e) => e.name).length ? tabella([['esercizio', 'serie', 'recupero', 'note'], ...d.exercises.filter((e) => e.name).map((e) => [e.name, testoSerie(e) || `${e.sets.length} serie`, e.sets.find((y) => y.rec)?.rec || '—', e.note || ''])]) : [sotto('vuota')])];
const lista = (s) => ({ righe: [r(`${nomeScheda(s)} · ${s.weeks.length} ${s.weeks.length === 1 ? 'settimana' : 'settimane'}`, 'ok'), ...giorni(s).flatMap(righeSeduta), sotto('settimana 1 · seduta A · aggiungi squat 4x8 80kg')] });

const valore = (parole, k, uso, fa, forma, scritto) => suEsercizio(new RegExp(`^(?:${parole}) (.+?) (?:a |: )?(${forma})$`, 'i'), uso, fa, 1, (m) => ({
    cambia: (e) => [scriviSerie(e, k, scritto ? scritto(m[2]) : m[2].replace(',', '.'))], frase: `${m[1]}: ${k === 'load' ? `${m[2]} kg` : k === 'reps' ? `${m[2]} ripetizioni` : k === 'rec' ? `recupero ${m[2]}''` : `RPE ${m[2]}`}`, testo: 'serie',
}));

export const ALLENAMENTO_AZIONI = [
    azP(/^(?:nuova|inizia(?: una)?|comincia(?: una)?) scheda(?: (?:da |di |con )?(\d) sedute)?$/i, 'nuova scheda 3 sedute', 'cominciare una scheda', (m, c) => scriviP(c.p, nuovaScheda(c.p, +(m[1] || 1))[0], 'scheda nuova', `Nuova scheda per ${nomePaziente(c.p)}, ${m[1] || 1} sedute`, ['aggiungi squat 4x8 80kg alla seduta A'])),
    suScheda(/^duplica(?: la)? scheda$/i, 'duplica scheda', 'fare una copia della scheda', (m, c, s) => scriviP(c.p, versioneScheda(c.p, s.id)[0], 'copia della scheda', `Copiata «${nomeScheda(s)}» (in bozza)`)),
    suScheda(/^copia(?: la)? scheda (?:a|su|per) (.+)$/i, 'copia scheda a Pino', 'copiare la scheda su un altro paziente', (m, c, s) => {
        const p = trovaPaziente(m[1], c.db);
        if (!p || p.id === c.p.id) return errore(`Non trovo un altro paziente «${m[1]}» (o sono più di uno)`);
        const originale = c.p.allenamento.schede.find((y) => y.id === s.id);
        const nuova = { ...structuredClone(originale), id: genId(), data: new Date().toLocaleDateString('en-CA'), stato: 'draft' };
        const a = p.allenamento || {};
        return scriviP(p, { ...p, allenamento: { ...a, schede: [...(a.schede || []), nuova] } }, 'scheda copiata', `«${nomeScheda(s)}» copiata su ${nomePaziente(p)}`, ['i carichi sono quelli dell’originale']);
    }, { libero: true }),
    suScheda(/^(?:rinomina(?: la)? scheda|nome scheda) (.+)$/i, 'rinomina scheda Forza', 'dare un nome alla scheda', (m, c, s) => scrivi(c, s, { titolo: m[1] }, 'nome della scheda', `ora si chiama «${m[1]}»`), { libero: true }),
    azP(/^(?:attiva|usa)(?: la)? scheda(?: (.+))?$/i, 'attiva scheda', 'mettere in uso una scheda', (m, c) => {
        const l = schedeDi(c.p), s = m[1] ? l.find((y) => normName(y.titolo).includes(normName(m[1]))) : l[l.length - 1];
        return s ? scriviP(c.p, { ...c.p, allenamento: { ...c.p.allenamento, attiva: s.id, schede: c.p.allenamento.schede.map((y) => (y.id === s.id ? { ...y, stato: 'active' } : y)) } }, 'scheda in uso', `«${nomeScheda(s)}» è la scheda in uso`) : errore(`Nessuna scheda «${m[1] || ''}»`, 'schede  per l’elenco');
    }),
    suScheda(/^(?:elimina|cancella)(?: la)? scheda$/i, 'elimina scheda', 'togliere la scheda (chiede conferma)', (m, c, s) => conferma(scriviP(c.p, togliScheda(c.p, s.id), 'eliminazione della scheda', `Eliminata «${nomeScheda(s)}»`), `Elimino la scheda «${nomeScheda(s)}» di ${nomePaziente(c.p)}?`)),
    suScheda(/^(?:mostra|apri|leggi|vedi)(?: la)? scheda$|^esercizi scheda$/i, 'mostra scheda', 'leggere sedute ed esercizi', (m, c, s) => lista(s), { leggi: true }),
    suScheda(/^seduta ([a-g]|\d)$/i, 'seduta A', 'leggere una seduta', (m, c, s) => { const i = seduta(s, m[1]); return giorni(s)[i] ? { righe: righeSeduta(giorni(s)[i], i) } : errore(`La seduta ${m[1]} non c’è`); }, { leggi: true }),
    suScheda(/^settimana (\d{1,2})$/i, 'settimana 1', 'leggere una settimana', (m, c, s) => (s.weeks[+m[1] - 1] ? { righe: [r(`${nomeScheda(s)} · settimana ${m[1]}`, 'ok'), ...s.weeks[+m[1] - 1].days.flatMap(righeSeduta)] } : errore(`La settimana ${m[1]} non c’è`)), { leggi: true }),
    suScheda(/^aggiungi (.+?)(?: (?:alla|nella|in) seduta ([\wà-ù]+))?$/i, 'aggiungi panca piana 4x8 60kg alla seduta A', 'mettere un esercizio in una seduta', (m, c, s) => {
        if (!m[2] && !/\d ?[x×] ?\d/.test(m[1])) return null;
        const letto = leggiEsercizio(m[1], { scheda: true }), i = seduta(s, m[2]);
        if (!letto) return errore('Scrivi: aggiungi squat 4x8 80kg');
        if (i < 0 || !giorni(s)[i]) return errore(`La seduta «${m[2]}» non c’è`);
        const e = esercizioDa(letto, archivioEsercizi(c.db));
        return scrivi(c, s, (y) => ({ ...y, weeks: y.weeks.map((w) => perTutte(w, i, (d) => ({ ...d, exercises: [...d.exercises.filter((z) => z.name), { ...structuredClone(e), id: genId() }] }))) }), 'esercizio aggiunto', `${giorni(s)[i].title}: ${e.name} ${testoSerie(e)}`, x(s));
    }, { vago: true }),
    suEsercizio(/^(?:togli|leva|rimuovi)(?: l['’]esercizio| esercizio)? (.+)$/i, 'togli squat', 'togliere un esercizio dalla scheda', 1, (m) => ({ cambia: () => [], frase: `tolto ${m[1]}`, testo: 'esercizio tolto' })),
    suEsercizio(/^sostituisci (.+?) con (.+)$/i, 'sostituisci squat con leg press', 'cambiare un esercizio con un altro', 1, (m) => ({ cambia: (e) => [{ ...e, name: m[2] }], frase: `${m[1]} → ${m[2]}`, testo: 'sostituzione' }), { libero: true }),
    suEsercizio(/^(?:serie|numero di serie) (.+?) (?:a )?(\d{1,2})$/i, 'serie squat 5', 'cambiare il numero di serie', 1, (m) => ({ cambia: (e) => [quanteSerie(e, +m[2])], frase: `${m[1]}: ${m[2]} serie`, testo: 'serie' })),
    valore('ripetizioni|reps', 'reps', 'ripetizioni squat 6', 'cambiare le ripetizioni', '\\d{1,3}(?:-\\d{1,3})?'),
    valore('carico|kg|peso', 'load', 'carico squat 90', 'cambiare il carico', '\\d{1,3}(?:[.,]\\d)?'),
    valore('recupero', 'rec', 'recupero squat 120', 'cambiare il recupero (secondi)', '\\d{2,3}', (v) => `${v}''`),
    valore('rpe', 'rpe', 'rpe squat 8', 'scrivere l’RPE', '\\d{1,2}(?:[.,]5)?'),
    suEsercizio(/^nota (?:all['’]?|all['’]esercizio |esercizio )(.+?) ?: ?(.+)$/i, 'nota esercizio squat: scendere piano', 'annotare un esercizio', 1, (m) => ({ cambia: (e) => [{ ...e, note: m[2] }], frase: `${m[1]}: «${m[2]}»`, testo: 'nota di esercizio' }), { libero: true }),
    suEsercizio(/^riscaldamento (.+)$/i, 'riscaldamento squat', 'mettere o togliere le serie di riscaldamento', 1, (m) => ({ cambia: (e) => [conRiscaldamento(e)], frase: `serie di riscaldamento di ${m[1]} (messe o tolte)`, testo: 'riscaldamento' })),
    suScheda(/^(?:aggiungi|nuova) seduta(?: (.+))?$/i, 'aggiungi seduta Gambe', 'aggiungere una seduta', (m, c, s) => {
        const titolo = m[1] || `Seduta ${'ABCDEFG'[giorni(s).length]}`;
        return scrivi(c, s, (y) => ({ ...y, weeks: y.weeks.map((w) => ({ ...w, days: [...w.days, { ...blankDay(), title: titolo, exercises: [] }] })) }), 'seduta nuova', `aggiunta «${titolo}»`, x(s));
    }, { libero: true }),
    suScheda(/^(?:elimina|cancella|togli)(?: la)? seduta (\w+)$/i, 'elimina seduta B', 'togliere una seduta (chiede conferma)', (m, c, s) => {
        const i = seduta(s, m[1]), d = giorni(s)[i];
        if (!d || giorni(s).length < 2) return errore(d ? 'È l’unica seduta: usa  elimina scheda' : `La seduta «${m[1]}» non c’è`);
        return conferma(scrivi(c, s, (y) => ({ ...y, weeks: y.weeks.map((w) => ({ ...w, days: w.days.filter((_, k) => k !== i) })) }), 'seduta eliminata', `eliminata «${d.title}»`, x(s)), `Elimino «${d.title}» dalla scheda?`);
    }),
    suScheda(/^rinomina(?: la)? seduta (\w) (.+)$/i, 'rinomina seduta A Gambe', 'dare un nome a una seduta', (m, c, s) => { const i = seduta(s, m[1]); return giorni(s)[i] ? scrivi(c, s, (y) => ({ ...y, weeks: y.weeks.map((w) => perTutte(w, i, (d) => ({ ...d, title: m[2] }))) }), 'nome della seduta', `la seduta ${m[1]} ora è «${m[2]}»`) : errore(`La seduta «${m[1]}» non c’è`); }, { libero: true }),
    suScheda(/^durata seduta (\w) (\d{2,3})(?: minuti| min)?$/i, 'durata seduta A 60', 'scrivere i minuti di una seduta', (m, c, s) => { const i = seduta(s, m[1]); return giorni(s)[i] ? scrivi(c, s, (y) => ({ ...y, weeks: y.weeks.map((w) => perTutte(w, i, (d) => ({ ...d, minutes: m[2] }))) }), 'durata della seduta', `${giorni(s)[i].title}: ${m[2]} minuti`) : errore(`La seduta «${m[1]}» non c’è`); }),
    suScheda(/^duplica(?: la)? settimana(?: (\d{1,2}))?$/i, 'duplica settimana', 'aggiungere una settimana copiando l’ultima', (m, c, s) => {
        const w = m[1] ? s.weeks[+m[1] - 1] : s.weeks[s.weeks.length - 1];
        return w ? scrivi(c, s, (y) => duplicaSettimana(y, w.id), 'settimana nuova', `aggiunta la settimana ${s.weeks.length + 1}`) : errore(`La settimana ${m[1]} non c’è`);
    }),
    suScheda(/^(?:elimina|cancella|togli)(?: la)? settimana (\d{1,2})$/i, 'elimina settimana 2', 'togliere una settimana (chiede conferma)', (m, c, s) => {
        if (!s.weeks[+m[1] - 1] || s.weeks.length < 2) return errore(`Non posso togliere la settimana ${m[1]}`);
        return conferma(scrivi(c, s, (y) => ({ ...y, weeks: y.weeks.filter((_, k) => k !== +m[1] - 1) }), 'settimana eliminata', `eliminata la settimana ${m[1]}`), `Elimino la settimana ${m[1]} dalla scheda?`);
    }),
    azP(/^(?:salva )?massimale (?!\d)(.+?) (\d{1,3}(?:[.,]\d+)?)(?: ?kg)?$/i, 'massimale panca piana 100', 'registrare un massimale', (m, c) => scriviP(c.p, salvaMassimale(c.p, m[1], num(m[2])), 'massimale', `${nomePaziente(c.p)} · massimale ${m[1]}: ${m[2]} kg`)),
    azP(/^salva massimale (.+?) (\d{1,3}(?:[.,]\d+)?) ?[x×] ?(\d{1,2})$/i, 'salva massimale squat 80x5', 'registrare il massimale calcolato dalle serie', (m, c) => {
        const calcolato = +m[3] <= 20 ? massimale(num(m[2]), +m[3]) : null;
        if (!calcolato) return errore('Le formule valgono per poche ripetizioni (fino a 20)');
        const kg = Math.round(calcolato.average * 10) / 10;
        return scriviP(c.p, salvaMassimale(c.p, m[1], kg, `da ${m[2]} × ${m[3]}`), 'massimale', `${nomePaziente(c.p)} · massimale ${m[1]}: ${it(kg, 1)} kg`, [`calcolato da ${m[2]} kg × ${m[3]} ripetizioni`]);
    }),
    azP(/^(?:cancella|togli|elimina)(?: il)? massimale (.+)$/i, 'cancella massimale squat', 'togliere un massimale', (m, c) => {
        const k = Object.values(getMassimali(c.p)).find((y) => normName(y.name).includes(normName(m[1])));
        return k ? scriviP(c.p, salvaMassimale(c.p, k.name, 0), 'massimale tolto', `Tolto il massimale di ${k.name} (${it(k.kg, 1)} kg)`) : errore(`Nessun massimale «${m[1]}»`);
    }),
    azP(/^massimali$/i, 'massimali', 'leggere i massimali', (m, c) => {
        const l = Object.values(getMassimali(c.p));
        return l.length ? { righe: [r(`Massimali di ${nomePaziente(c.p)}`, 'acc'), ...tabella([['esercizio', 'kg', 'data', 'come'], ...l.map((y) => [y.name, it(y.kg, 1), y.date ? giornoBreve(y.date) : '—', y.method || ''])])] } : dire(sotto('Nessun massimale registrato'));
    }, { leggi: true }),
];
