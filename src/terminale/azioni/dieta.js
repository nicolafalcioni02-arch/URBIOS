// Hacker mode, azioni — il piano alimentare più recente: pasti, alimenti, giorni, obiettivi scritti da te.
// Scrive gli stessi campi della Dieta (rotta/logic/dieta.js).
import { aggiornaDettagli, conGrammi, dayTotals, genId, giornoVuoto, kcalObiettivo, nomePiano, nuovaVersione, nuovoPiano, obiettivoGiorno, scriviObiettivi, togliPiano, voceDa } from '../../rotta/logic/dieta';
import { azP, conferma, dire, errore, it, nomePaziente, normalize, num, r, scriviP, sotto, tabella, trovaPaziente } from './comune';
import { suPiano, totale } from './piano';
import { alimentoCerca } from './nutrienti';

const PASTI = '(colazione|spuntino(?: (?:mattina|pomeriggio|sera|mattutino|pomeridiano))?|pranzo|merenda|cena|pre[- ]?workout|post[- ]?workout)';
const stesso = (titolo, voluto) => {
    const a = normalize(titolo), b = normalize(voluto).replace('merenda', 'spuntino pomeriggio').replace('mattutino', 'mattina').replace('pomeridiano', 'pomeriggio');
    return a === b || a.startsWith(b);
};
const scrivi = (c, x, patch, testo, frase, note) => scriviP(c.p, aggiornaDettagli(c.p, x.id, patch), testo, `${nomePiano(x)} · ${frase}`, note);
const indiceGiorno = (x, n) => (n ? +n - 1 : 0);
const pastoDi = (x, nome, n) => {
    const g = x.giorni[indiceGiorno(x, n)];
    return g ? { g, pasto: g.meals.find((y) => stesso(y.title, nome)), i: indiceGiorno(x, n) } : {};
};
const conPasto = (x, i, pasto, items) => ({ diet_plan_data: x.giorni.map((g, k) => (k === i ? { ...g, meals: g.meals.map((y) => (y.id === pasto.id ? { ...y, items } : y)) } : g)) });
const voceNelPasto = (pasto, nome) => (pasto.items || []).find((v) => normalize(v.name).includes(normalize(nome)));
const senzaPasto = (nome, n) => errore(`Nel piano non c’è «${nome}»${n ? ` nel giorno ${n}` : ''}`, 'mostra dieta  per giorni e pasti');

const GIORNO = '(?: (?:del )?giorno (\\d))?';

const righePasto = (pasto) => [r(`${pasto.title}${(pasto.items || []).length ? ` · ${it(totale(pasto.items))} kcal` : ''}`, 'acc'), ...((pasto.items || []).length ? pasto.items.map((v) => r(`${v.name} · ${it(num(v.weight))} g`)) : [sotto('vuoto')])];

export const DIETA = [
    azP(/^(?:nuova|inizia(?: una)?|comincia(?: una)?) dieta(?: (?:da |di )?(\d{3,4})(?: kcal)?)?(?: (?:chiamata )?([a-zà-ù].*))?$/i, 'nuova dieta 1800', 'cominciare un piano (in bozza)', (m, c) => {
        const [dopo] = nuovoPiano(c.p, { kcal: m[1] ? +m[1] : null, nome: m[2] || '' });
        return scriviP(c.p, dopo, 'piano nuovo', `Nuovo piano in bozza per ${nomePaziente(c.p)}${m[1] ? `, ${it(+m[1])} kcal` : ''}`, ['aggiungi pane 60 a colazione']);
    }, { libero: true }),
    suPiano(/^duplica(?: la)? dieta$/i, 'duplica dieta', 'fare una nuova versione del piano', (m, c, x) => scriviP(c.p, nuovaVersione(c.p, x)[0], 'copia del piano', `Copiato «${nomePiano(x)}» in un nuovo piano di oggi`)),
    suPiano(/^copia(?: la)? dieta (?:a|su|per) (.+)$/i, 'copia dieta a Pino', 'copiare il piano su un altro paziente', (m, c, x) => {
        const p = trovaPaziente(m[1], c.db);
        if (!p || p.id === c.p.id) return errore(`Non trovo un altro paziente «${m[1]}» (o sono più di uno)`);
        return scriviP(p, nuovaVersione(p, x)[0], 'piano copiato', `«${nomePiano(x)}» copiato su ${nomePaziente(p)}`, ['allergie, preferenze e quantità vanno ricontrollate da te']);
    }, { libero: true }),
    suPiano(/^(?:rinomina(?: la)? dieta|nome dieta) (.+)$/i, 'rinomina dieta Massa', 'dare un nome al piano', (m, c, x, d) => scrivi(c, x, { diet_meta: { ...d.diet_meta, name: m[1] } }, 'nome del piano', `ora si chiama «${m[1]}»`), { libero: true }),
    suPiano(/^(?:kcal dieta|kcal del piano|kcal|calorie dieta) (\d{3,4})$/i, 'kcal 1900', 'scrivere le kcal del piano', (m, c, x, d) => scrivi(c, x, scriviObiettivi(d, { kcal: +m[1] }), 'kcal del piano', `${it(+m[1])} kcal`)),
    suPiano(/^macro(?: dieta)? (\d{1,2}) (\d{1,2}) (\d{1,2})$/i, 'macro 50 20 30', 'scrivere carboidrati, proteine, grassi (%)', (m, c, x, d) => {
        const macro = { c: +m[1], p: +m[2], f: +m[3] };
        if (macro.c + macro.p + macro.f !== 100) return errore(`La somma è ${macro.c + macro.p + macro.f}, non 100`);
        return scrivi(c, x, scriviObiettivi(d, { macro }), 'ripartizione del piano', `carboidrati ${macro.c}% · proteine ${macro.p}% · grassi ${macro.f}%`);
    }),
    suPiano(/^(?:attiva(?: la)? dieta|dieta attiva|metti in uso la dieta)$/i, 'attiva dieta', 'mettere in uso il piano', (m, c, x) => scriviP(c.p, { ...c.p, visite: c.p.visite.map((v) => (v.id === x.id ? { ...v, dietStatus: 'active' } : v)) }, 'stato del piano', `«${nomePiano(x)}» è in uso`)),
    suPiano(/^(?:dieta in bozza|metti la dieta in bozza)$/i, 'dieta in bozza', 'rimettere il piano in bozza', (m, c, x) => scriviP(c.p, { ...c.p, visite: c.p.visite.map((v) => (v.id === x.id ? { ...v, dietStatus: 'draft' } : v)) }, 'stato del piano', `«${nomePiano(x)}» è in bozza`)),
    suPiano(/^(?:elimina|cancella)(?: la)? dieta$/i, 'elimina dieta', 'togliere il piano (chiede conferma)', (m, c, x) => conferma(scriviP(c.p, togliPiano(c.p, x), 'eliminazione del piano', `Eliminato «${nomePiano(x)}»`), `Elimino il piano «${nomePiano(x)}» di ${nomePaziente(c.p)}?`)),
    suPiano(/^(?:mostra|apri|leggi|vedi)(?: la)? dieta$|^pasti$/i, 'mostra dieta', 'leggere giorni, pasti e alimenti', (m, c, x) => ({
        righe: [r(`${nomePiano(x)}${x.kcal ? ` · ${it(x.kcal)} kcal` : ''}${x.bozza ? ' · bozza' : ''}`, 'ok'), ...x.giorni.flatMap((g, i) => [r(`GIORNO ${i + 1} · ${(g.title || '').toUpperCase()} · ${it(totale(g.meals.flatMap((y) => y.items || [])))} KCAL`, 'acc'), ...g.meals.flatMap(righePasto)])],
    }), { leggi: true }),
    suPiano(new RegExp(`^(?:(?:mostra|cosa c['’]è a|leggi) )?${PASTI}${GIORNO}$`, 'i'), 'colazione', 'leggere un pasto', (m, c, x) => {
        const { pasto } = pastoDi(x, m[1], m[2]);
        return pasto ? { righe: righePasto(pasto) } : senzaPasto(m[1], m[2]);
    }, { leggi: true }),
    suPiano(new RegExp(`^(?:aggiungi|metti) (.+?) (\\d{1,4}) ?(?:g|gr|grammi|ml)? (?:a|al|alla|nella|nel) ${PASTI}${GIORNO}$`, 'i'), 'aggiungi latte 200 a colazione', 'mettere un alimento in un pasto', (m, c, x) => {
        const { pasto, i } = pastoDi(x, m[3], m[4]);
        if (!pasto) return senzaPasto(m[3], m[4]);
        const { uno, trovati } = alimentoCerca(c.db, m[1]);
        if (!uno) return trovati.length ? dire(r(`Più alimenti per «${m[1]}». Scrivi il nome intero:`, 'warn'), ...trovati.map((f) => `aggiungi ${f.name} ${m[2]} a ${m[3]}`)) : errore(`«${m[1]}» non è nell’archivio alimenti`, `alimento ${m[1]}  per cercare`);
        const items = [...(pasto.items || []), voceDa(uno, +m[2])];
        return scrivi(c, x, conPasto(x, i, pasto, items), 'alimento nel piano', `${pasto.title}: ${uno.name} ${m[2]} g`, [`${pasto.title}: ${it(totale(items))} kcal`]);
    }),
    suPiano(new RegExp(`^(?:togli|leva|rimuovi) (.+?) (?:da|dal|dalla) ${PASTI}${GIORNO}$`, 'i'), 'togli latte da colazione', 'togliere un alimento da un pasto', (m, c, x) => {
        const { pasto, i } = pastoDi(x, m[2], m[3]);
        const v = pasto && voceNelPasto(pasto, m[1]);
        return v ? scrivi(c, x, conPasto(x, i, pasto, pasto.items.filter((y) => y !== v)), 'alimento tolto', `${pasto.title}: tolto ${v.name}`) : errore(`In ${m[2]} non c’è «${m[1]}»`);
    }),
    suPiano(new RegExp(`^(?:grammi|porta|quantit[aà]) (.+?) (?:a )?(\\d{1,4}) ?(?:g|gr|grammi|ml)? (?:a|al|in|nel|nella|di) ${PASTI}${GIORNO}$`, 'i'), 'grammi latte 250 a colazione', 'cambiare i grammi di un alimento', (m, c, x) => {
        const { pasto, i } = pastoDi(x, m[3], m[4]);
        const v = pasto && voceNelPasto(pasto, m[1]);
        return v ? scrivi(c, x, conPasto(x, i, pasto, pasto.items.map((y) => (y === v ? conGrammi(y, +m[2]) : y))), 'quantità', `${pasto.title}: ${v.name} da ${it(num(v.weight))} a ${m[2]} g`) : errore(`In ${m[3]} non c’è «${m[1]}»`);
    }),
    suPiano(new RegExp(`^svuota(?: la| il| lo)? ${PASTI}${GIORNO}$`, 'i'), 'svuota cena', 'svuotare un pasto', (m, c, x) => {
        const { pasto, i } = pastoDi(x, m[1], m[2]);
        return pasto ? scrivi(c, x, conPasto(x, i, pasto, []), 'pasto svuotato', `${pasto.title}: svuotato`) : senzaPasto(m[1], m[2]);
    }),
    suPiano(/^(?:aggiungi|nuovo) giorno(?: (?:alla dieta )?(.+))?$/i, 'aggiungi giorno Allenamento', 'aggiungere un giorno al piano', (m, c, x, d) => {
        const nome = m[1] || `Giorno ${x.giorni.length + 1}`;
        return scrivi(c, x, { diet_plan_data: [...x.giorni, giornoVuoto(d.diet_calc_data || {}, nome)] }, 'giorno nuovo', `aggiunto il giorno ${x.giorni.length + 1} «${nome}»`);
    }, { libero: true }),
    suPiano(/^duplica(?: il)? giorno (\d)$/i, 'duplica giorno 1', 'copiare un giorno del piano', (m, c, x) => {
        const g = x.giorni[+m[1] - 1];
        if (!g) return errore(`Il giorno ${m[1]} non c’è`);
        const copia = { ...g, id: genId(), title: `${g.title} (copia)`, meals: g.meals.map((y) => ({ ...y, id: genId(), items: (y.items || []).map((v) => ({ ...v, id: genId() })) })) };
        return scrivi(c, x, { diet_plan_data: [...x.giorni, copia] }, 'giorno copiato', `copiato il giorno ${m[1]} «${g.title}»`);
    }),
    suPiano(/^(?:elimina|cancella|togli)(?: il)? giorno (\d)$/i, 'elimina giorno 2', 'togliere un giorno (chiede conferma)', (m, c, x) => {
        const g = x.giorni[+m[1] - 1];
        if (!g || x.giorni.length < 2) return errore(g ? 'È l’unico giorno: usa  elimina dieta' : `Il giorno ${m[1]} non c’è`);
        return conferma(scrivi(c, x, { diet_plan_data: x.giorni.filter((y) => y !== g) }, 'giorno eliminato', `eliminato il giorno «${g.title}»`), `Elimino il giorno ${m[1]} «${g.title}» dal piano?`);
    }),
    suPiano(/^rinomina(?: il)? giorno (\d) (.+)$/i, 'rinomina giorno 1 Riposo', 'dare un nome a un giorno', (m, c, x) => (x.giorni[+m[1] - 1] ? scrivi(c, x, { diet_plan_data: x.giorni.map((g, i) => (i === +m[1] - 1 ? { ...g, title: m[2] } : g)) }, 'nome del giorno', `il giorno ${m[1]} ora è «${m[2]}»`) : errore(`Il giorno ${m[1]} non c’è`)), { libero: true }),
    suPiano(/^kcal(?: del)? giorno (\d) (\d{3,4})$/i, 'kcal giorno 1 2100', 'kcal proprie di un giorno', (m, c, x, d) => (x.giorni[+m[1] - 1] ? scrivi(c, x, { diet_plan_data: x.giorni.map((g, i) => (i === +m[1] - 1 ? obiettivoGiorno(g, +m[2], d) : g)) }, 'kcal del giorno', `giorno ${m[1]}: ${it(+m[2])} kcal`) : errore(`Il giorno ${m[1]} non c’è`))),
    suPiano(/^totali(?: (?:della |di )?dieta| piano)?$/i, 'totali dieta', 'kcal e grammi di ogni giorno', (m, c, x, d) => ({
        righe: [r(`Totali · ${nomePiano(x)}`, 'acc'), ...tabella([['giorno', 'kcal', 'carboidrati', 'proteine', 'grassi', 'kcal scritte'], ...x.giorni.map((g) => { const t = dayTotals(g); return [g.title, it(t.kcal), `${it(t.c)} g`, `${it(t.p)} g`, `${it(t.f)} g`, kcalObiettivo(g, d) ? it(kcalObiettivo(g, d)) : '—']; })]), sotto('somma degli alimenti: valori per 100 g × grammi')],
    }), { leggi: true }),
    suPiano(/^(?:indicazione|nota dieta|nota al piano) ?: ?(.+)$/i, 'indicazione: bere durante il giorno', 'aggiungere una tua nota al piano', (m, c, x, d) => scrivi(c, x, { diet_notes: [...(d.diet_notes || []), m[1]] }, 'nota al piano', `nota: «${m[1]}»`), { libero: true }),
    suPiano(/^(?:togli|elimina|cancella)(?: la)? indicazione (\d{1,2})$/i, 'togli indicazione 1', 'togliere una nota dal piano', (m, c, x, d) => ((d.diet_notes || [])[+m[1] - 1] ? scrivi(c, x, { diet_notes: d.diet_notes.filter((_, i) => i !== +m[1] - 1) }, 'nota tolta', `tolta la nota ${m[1]}`) : errore(`La nota ${m[1]} non c’è`))),
    suPiano(/^indicazioni$/i, 'indicazioni', 'leggere le note del piano', (m, c, x, d) => dire(r(`Note del piano «${nomePiano(x)}»`, 'acc'), ...((d.diet_notes || []).length ? d.diet_notes.map((t, i) => `${i + 1}. ${typeof t === 'string' ? t : t.text || ''}`) : [sotto('nessuna')])), { leggi: true }),
    suPiano(/^integratore ([^\d|]+?) (\d+(?:[.,]\d+)? ?[a-zµμ]+)(?: (.+))?$/i, 'integratore vitamina D 2000 UI a colazione', 'trascrivere un integratore nel piano', (m, c, x, d) => scrivi(c, x, { diet_supplements: [...(d.diet_supplements || []), { id: genId(), name: m[1], dose: m[2], when: m[3] || '' }] }, 'integratore nel piano', `integratore ${m[1]} ${m[2]}${m[3] ? ` · ${m[3]}` : ''}`), { libero: true }),
    suPiano(/^(?:togli|elimina|cancella)(?: l['’])? ?integratore (.+)$/i, 'togli integratore vitamina D', 'togliere un integratore dal piano', (m, c, x, d) => {
        const s = (d.diet_supplements || []).find((y) => normalize(y.name).includes(normalize(m[1])));
        return s ? scrivi(c, x, { diet_supplements: d.diet_supplements.filter((y) => y !== s) }, 'integratore tolto', `tolto ${s.name}`) : errore(`Nel piano non c’è l’integratore «${m[1]}»`);
    }),
    suPiano(/^integratori dieta$/i, 'integratori dieta', 'leggere gli integratori del piano', (m, c, x, d) => dire(r(`Integratori · ${nomePiano(x)}`, 'acc'), ...((d.diet_supplements || []).length ? d.diet_supplements.map((s) => [s.name, s.dose, s.when].filter(Boolean).join(' · ')) : [sotto('nessuno')])), { leggi: true }),
];
