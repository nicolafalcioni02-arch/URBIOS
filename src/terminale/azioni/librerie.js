// Hacker mode, azioni — ciò che si salva per riusarlo: pasti e ricette (diet_meal_library), libro delle diete
// (diet_book), libro delle schede (training_book), database degli esercizi.
import { aggiornaDettagli, dayTotals, genId, nomePiano, nuovoPiano, pianiDieta } from '../../rotta/logic/dieta';
import { bookEntryFrom as vocePiano, planFromBookEntry } from '../../components/patient/diet/guided/guidedLogic';
import { isRecipe, makeRecipe, mealItemsCopy, recipeToItem } from '../../components/patient/diet/guided/recipeLogic';
import { bookEntryFrom as voceScheda, schedaFromBook } from '../../components/patient/training/guided/trainingGuidedLogic';
import { archivioEsercizi, nomeScheda, schedaScelta } from '../../rotta/logic/scheda';
import { az, azP, conferma, errore, it, leggo, nomePaziente, normalize, num, ok, r, scriviP, sotto, tabella } from './comune';
import { conGiorni, dove, mappaPasti, pastiDi, suPiano, totale, vociDi } from './piano';
import { alimentoCerca } from './nutrienti';

// una scrittura su un elenco dell'archivio (non di un paziente)
const scriviL = (lista, prima, dopo, frase, note = [], extra = {}) => ({
    righe: [ok(frase), ...note.map(sotto), sotto('annulla  per tornare indietro')], dice: frase,
    scrivi: { lista, id: (prima || dopo)[extra.chiave || 'id'], prima, dopo, testo: frase, inTesta: true, ...extra },
});
const trova = (l, nome, campo) => {
    const q = normalize(nome);
    const esatti = l.filter((x) => normalize(x[campo]) === q);
    const t = esatti.length ? esatti : l.filter((x) => normalize(x[campo]).includes(q));
    return { uno: t.length === 1 || esatti.length ? t[0] : null, molti: t };
};
const scegli = (l, nome, campo, che, riga) => {
    const { uno, molti } = trova(l, nome, campo);
    if (uno) return { uno };
    return { esito: molti.length ? { righe: [r(`Più ${che} per «${nome}»:`, 'warn'), { t: '', prova: molti.slice(0, 8).map((x) => riga(x[campo])) }] } : errore(`Non trovo «${nome}» fra ${che}`, `${che}  per l’elenco`) };
};
const nomeNuovo = (s) => s.trim().replace(/^./, (c) => c.toUpperCase());
const pasti = (db) => db.diet_meal_library || [];
const diete = (db) => db.diet_book || [];
const schede = (db) => db.training_book || [];
const oggi = () => new Date().toLocaleDateString('it-IT');

const pastiSalvati = [
    suPiano(/^salva(?: (?:il|la|lo))? (.+?) (?:nella libreria|in libreria|tra i pasti(?: salvati)?|nei pasti)(?: (?:come|chiamato) (.+))?$/i, 'salva colazione in libreria come Colazione di casa', 'tenere un pasto per riusarlo', (m, c, x) => {
        const d = dove(m[1], x);
        if (!d?.pasto) return errore('Quale pasto? salva pranzo in libreria', 'salva dieta nel libro  per tutto il piano');
        const items = d.giorni.map((i) => pastiDi(x, i, d.pasto).flatMap((y) => y.items || [])).find((l) => l.length);
        if (!items) return errore(`${d.pasto} è vuoto`);
        const nome = nomeNuovo(m[2] || `${d.pasto} di ${c.p.nome}`), vecchio = trova(pasti(c.db), nome, 'title').uno;
        if (vecchio && normalize(vecchio.title) === normalize(nome)) return errore(`«${nome}» c’è già in libreria`, `elimina pasto salvato ${nome}`);
        const voce = { id: `lib-${Date.now()}`, title: nome, items: mealItemsCopy({ items }), totals: dayTotals({ meals: [{ items }] }), savedAt: oggi(), note: '' };
        return scriviL('diet_meal_library', undefined, voce, `Salvato in libreria «${nome}»: ${items.length} alimenti, ${it(totale(items))} kcal`);
    }, { libero: true }),
    leggo(/^(?:libreria(?: pasti)?|pasti salvati|ricette e pasti salvati)$/i, 'pasti salvati', 'la libreria di pasti e ricette', (m, c) => ({
        righe: pasti(c.db).length ? [r(`Libreria: ${pasti(c.db).length}`, 'acc'), ...tabella([['nome', 'tipo', 'kcal', 'alimenti'], ...pasti(c.db).map((x) => [x.title, isRecipe(x) ? `ricetta · ${x.servings} porzioni` : 'pasto', it(isRecipe(x) ? x.totals.kcal / x.servings : totale(x.items || [])), (x.items || []).map((v) => v.name).join(', ').slice(0, 60)])]), sotto('usa <nome> a pranzo  per metterlo nel piano')] : [sotto('Vuota: salva colazione in libreria come Colazione veloce')],
    })),
    suPiano(/^(?:usa|inserisci|aggiungi)(?: (?:il|la))?(?: pasto salvato| ricetta| pasto)? (.+?) (?:a|al|alla|in|nel|nella) ((?:colazione|spuntino|pranzo|merenda|cena).*)$/i, 'usa Colazione veloce a cena', 'mettere nel piano un pasto o una ricetta salvati', (m, c, x) => {
        if (!pasti(c.db).length) return null;
        const d = dove(m[2], x);
        if (!d?.pasto || !trova(pasti(c.db), m[1], 'title').molti.length) return null;
        const { uno, esito } = scegli(pasti(c.db), m[1], 'title', 'pasti salvati', (n) => `usa ${n} a ${m[2]}`);
        if (!uno) return esito;
        const nuovi = () => (isRecipe(uno) ? [recipeToItem(uno)] : mealItemsCopy(uno));
        return conGiorni(c, x, mappaPasti(x, d, (y) => ({ ...y, items: [...(y.items || []), ...nuovi()] })), 'dalla libreria', `${d.detto}: aggiunto «${uno.title}»${isRecipe(uno) ? ' (1 porzione)' : ''}`);
    }, { vago: true }),
    az(/^(?:elimina|cancella|togli)(?: (?:il|la))? (?:pasto salvato|ricetta(?: salvata)?) (.+)$/i, 'elimina pasto salvato Colazione veloce', 'togliere dalla libreria (chiede conferma)', (m, c) => {
        const { uno, esito } = scegli(pasti(c.db), m[1], 'title', 'pasti salvati', (n) => `elimina pasto salvato ${n}`);
        return uno ? conferma(scriviL('diet_meal_library', uno, undefined, `Tolto «${uno.title}» dalla libreria`), `Tolgo «${uno.title}» dalla libreria?`) : esito;
    }, { libero: true }),
    az(/^rinomina(?: il| la)? (?:pasto salvato|ricetta) (.+?) in (.+)$/i, 'rinomina pasto salvato Colazione veloce in Colazione corta', 'cambiare nome in libreria', (m, c) => {
        const { uno, esito } = scegli(pasti(c.db), m[1], 'title', 'pasti salvati', (n) => `rinomina pasto salvato ${n} in ${m[2]}`);
        return uno ? scriviL('diet_meal_library', uno, { ...uno, title: nomeNuovo(m[2]) }, `«${uno.title}» ora si chiama «${nomeNuovo(m[2])}»`) : esito;
    }, { libero: true }),
    az(/^(?:nuova|crea(?: una)?) ricetta (.+?) ?: ?(.+?)(?:[ ,]+(\d{1,2}) porzioni)?(?:[ ,]+peso finale (\d{2,4}) ?g?)?$/i, 'nuova ricetta Porridge: latte di capra 200, miele 10, 2 porzioni', 'una ricetta dagli ingredienti, con i valori calcolati', (m, c) => {
        const ingredienti = [];
        for (const pezzo of m[2].split(/[,;+]+| e (?=[a-zà-ù])/i).map((s) => s.trim()).filter(Boolean)) {
            const q = pezzo.match(/^(.+?) (\d{1,4}) ?(?:g|gr|grammi|ml)?$/i) || pezzo.match(/^(\d{1,4}) ?(?:g|gr|grammi|ml)? (?:di )?(.+)$/i);
            if (!q) return errore(`Di «${pezzo}» manca la quantità`, 'nuova ricetta Porridge: avena 60, latte 200, 2 porzioni');
            const [nome, grammi] = /^\d/.test(q[1]) ? [q[2], +q[1]] : [q[1], +q[2]];
            const { uno, trovati } = alimentoCerca(c.db, nome);
            if (!uno) return trovati.length ? { righe: [r(`Più alimenti per «${nome}»: riscrivi la ricetta col nome intero`, 'warn'), ...trovati.map((f) => sotto(f.name))] } : errore(`«${nome}» non è nell’archivio alimenti`, `nuovo alimento ${nome} …`);
            ingredienti.push({ name: uno.name, weight: grammi, kcal: num(uno.energy_kcal ?? uno.kcal), p: num(uno.proteins ?? uno.p), c: num(uno.available_carbohydrates ?? uno.c), f: num(uno.lipids ?? uno.f) });
        }
        const nome = nomeNuovo(m[1]);
        if (pasti(c.db).some((x) => normalize(x.title) === normalize(nome))) return errore(`«${nome}» c’è già in libreria`);
        const ricetta = makeRecipe({ title: nome, servings: m[3] || 1, finalWeight: m[4], ingredients: ingredienti });
        return scriviL('diet_meal_library', undefined, ricetta, `Ricetta «${nome}»: ${it(ricetta.per100.kcal)} kcal per 100 g · ${it(ricetta.portionGrams)} g a porzione`, ['valori calcolati dagli ingredienti; usa ' + nome + ' a pranzo']);
    }, { libero: true }),
];

const libroDiete = [
    suPiano(/^salva(?: (?:la )?(?:dieta|questa dieta|il piano))? (?:nel libro(?: delle diete)?|nel libro diete)(?: (?:come|chiamata) (.+))?$/i, 'salva dieta nel libro come Base estiva', 'tenere il piano come modello', (m, c, x, d) => {
        const nome = nomeNuovo(m[1] || nomePiano(x));
        if (diete(c.db).some((e) => normalize(e.name) === normalize(nome))) return errore(`«${nome}» c’è già nel libro`, `elimina dieta dal libro ${nome}`);
        const voce = vocePiano({ name: nome, calcData: d.diet_calc_data || {}, targets: d.diet_targets, dietDays: x.giorni, visit: x.visita });
        return scriviL('diet_book', undefined, voce, `«${nome}» salvata nel libro delle diete (senza il nome del paziente)`);
    }, { libero: true }),
    leggo(/^(?:libro(?: delle)? diete|diete (?:salvate|nel libro)|modelli di dieta)$/i, 'libro diete', 'le diete salvate come modello', (m, c) => ({
        righe: diete(c.db).length ? [r(`Libro delle diete: ${diete(c.db).length}`, 'acc'), ...tabella([['nome', 'kcal', 'giorni', 'salvata il'], ...diete(c.db).map((e) => [e.name, e.kcal ? it(e.kcal) : '—', e.plan.length, e.savedAt])]), sotto('usa dal libro la dieta <nome>')] : [sotto('Vuoto: salva dieta nel libro come Base 2000')],
    })),
    azP(/^(?:usa|applica|prendi) (?:dal libro (?:la )?dieta|la dieta del libro) (.+)$/i, 'usa dal libro la dieta Base 2000', 'un piano nuovo (in bozza) da un modello', (m, c) => {
        const { uno, esito } = scegli(diete(c.db), m[1], 'name', 'diete del libro', (n) => `usa dal libro la dieta ${n}`);
        if (!uno) return esito;
        const [con] = nuovoPiano(c.p, { nome: uno.name }), nuovo = pianiDieta(con).slice(-1)[0];
        const d = nuovo.visita.dettagli, piano = planFromBookEntry(uno, d.diet_calc_data || {});
        const dopo = aggiornaDettagli(con, nuovo.id, { diet_plan_data: piano.days, diet_calc_data: piano.calc, diet_targets: piano.targets, diet_supplements: uno.supplements || [], diet_notes: uno.advice || [] });
        return scriviP(c.p, dopo, 'piano dal libro', `Nuovo piano in bozza per ${nomePaziente(c.p)} da «${uno.name}»`, ['grammi e alimenti sono quelli del modello: allergie e quantità vanno ricontrollate da te']);
    }, { libero: true }),
    az(/^(?:elimina|cancella|togli) (?:dal libro (?:la )?dieta|la dieta dal libro|dieta dal libro) (.+)$/i, 'elimina dieta dal libro Base 2000', 'togliere un modello (chiede conferma)', (m, c) => {
        const { uno, esito } = scegli(diete(c.db), m[1], 'name', 'diete del libro', (n) => `elimina dieta dal libro ${n}`);
        return uno ? conferma(scriviL('diet_book', uno, undefined, `Tolta «${uno.name}» dal libro delle diete`), `Tolgo «${uno.name}» dal libro delle diete?`) : esito;
    }, { libero: true }),
];

const libroSchede = [
    azP(/^salva(?: (?:la )?(?:scheda|questa scheda))? (?:nel libro(?: delle schede)?|nel libro schede)(?: (?:come|chiamata) (.+))?$/i, 'salva scheda nel libro come Forza base', 'tenere la scheda come modello', (m, c) => {
        const s = schedaScelta(c.p);
        if (!s) return errore(`${nomePaziente(c.p)}: nessuna scheda`);
        const nome = nomeNuovo(m[1] || nomeScheda(s));
        if (schede(c.db).some((e) => normalize(e.name) === normalize(nome))) return errore(`«${nome}» c’è già nel libro`, `elimina scheda dal libro ${nome}`);
        return scriviL('training_book', undefined, voceScheda({ name: nome, header: s, weeks: s.weeks }), `«${nome}» salvata nel libro delle schede (senza paziente e massimali)`);
    }, { libero: true }),
    leggo(/^(?:libro(?: delle)? schede|schede (?:salvate|nel libro)|modelli di scheda)$/i, 'libro schede', 'le schede salvate come modello', (m, c) => ({
        righe: schede(c.db).length ? [r(`Libro delle schede: ${schede(c.db).length}`, 'acc'), ...tabella([['nome', 'settimane', 'sedute', 'salvata il'], ...schede(c.db).map((e) => [e.name, e.weeks.length, e.weeks[0]?.days.length || 0, e.savedAt])]), sotto('usa dal libro la scheda <nome>')] : [sotto('Vuoto: salva scheda nel libro come Full body')],
    })),
    azP(/^(?:usa|applica|prendi) (?:dal libro (?:la )?scheda|la scheda del libro) (.+)$/i, 'usa dal libro la scheda Full body', 'una scheda nuova (in bozza) da un modello', (m, c) => {
        const { uno, esito } = scegli(schede(c.db), m[1], 'name', 'schede del libro', (n) => `usa dal libro la scheda ${n}`);
        if (!uno) return esito;
        const nuova = { id: genId(), ...schedaFromBook(uno, c.p) }, a = c.p.allenamento || {};
        return scriviP(c.p, { ...c.p, allenamento: { ...a, schede: [...(a.schede || []), nuova], attiva: nuova.id } }, 'scheda dal libro', `Scheda «${uno.name}» per ${nomePaziente(c.p)} (in bozza, in uso)`, ['i carichi sono quelli del modello']);
    }, { libero: true }),
    az(/^(?:elimina|cancella|togli) (?:dal libro (?:la )?scheda|la scheda dal libro|scheda dal libro) (.+)$/i, 'elimina scheda dal libro Full body', 'togliere un modello (chiede conferma)', (m, c) => {
        const { uno, esito } = scegli(schede(c.db), m[1], 'name', 'schede del libro', (n) => `elimina scheda dal libro ${n}`);
        return uno ? conferma(scriviL('training_book', uno, undefined, `Tolta «${uno.name}» dal libro delle schede`), `Tolgo «${uno.name}» dal libro delle schede?`) : esito;
    }, { libero: true }),
];

const daEsercizi = (c, prima, dopo, frase) => scriviL('training_exercise_db', prima, dopo, frase, [], { chiave: 'name', base: archivioEsercizi(c.db) });
const esercizi = [
    az(/^(?:nuovo|crea(?: un)?|inserisci(?: un)?|aggiungi(?: un)?) esercizio (?:al database )?(.+?),? (?:gruppo|muscolo) (.+)$/i, 'nuovo esercizio Ponte a una gamba gruppo Glutei', 'un esercizio nuovo nel database', (m, c) => {
        const nome = nomeNuovo(m[1]);
        return archivioEsercizi(c.db).some((e) => normalize(e.name) === normalize(nome)) ? errore(`«${nome}» c’è già`) : daEsercizi(c, undefined, { name: nome, group: nomeNuovo(m[2].toLowerCase()), type: 'Personalizzato' }, `Nuovo esercizio «${nome}» · ${nomeNuovo(m[2].toLowerCase())}`);
    }, { libero: true }),
    az(/^(?:elimina|cancella|togli)(?: l['’])? ?esercizio dal database (.+)$/i, 'elimina esercizio dal database Squat', 'togliere un esercizio dal database (chiede conferma)', (m, c) => {
        const { uno, esito } = scegli(archivioEsercizi(c.db), m[1], 'name', 'esercizi', (n) => `elimina esercizio dal database ${n}`);
        return uno ? conferma(daEsercizi(c, uno, undefined, `Tolto «${uno.name}» dal database esercizi`), `Tolgo «${uno.name}» dal database esercizi?`) : esito;
    }, { libero: true }),
];

export const LIBRERIE = [...pastiSalvati, ...libroDiete, ...libroSchede, ...esercizi];
