// Hacker mode — alimenti, ricette, piani e diari.
import { archivioAlimenti, pianiDieta, nomePiano } from '../../rotta/logic/dieta';
import { di, non, con, cartella, chi, persona, pazienti, diChi, giornoBreve, nomePaziente, tabella, r, sotto, it } from './comune';
import { righeRicette, ricette } from './ricerca';

const RICETTE = ['vai ricette'];
const inRicette = (frase, note) => () => di(frase, note || [], RICETTE);
const nelPiano = (cosa, note) => () => cartella(`${cosa} nel piano alimentare`, note);
const stampaDieta = (frase) => (c) => { const p = persona(c); return di(frase, p ? [] : ['stampa la dieta di <nome>'], p ? [`stampa la dieta di ${nomePaziente(p)}`] : []); };

const conPiano = (c) => pazienti(c).filter((p) => pianiDieta(p).some((x) => !x.bozza));
const piani = (c) => {
    const p = persona(c);
    const l = (p ? [p] : pazienti(c)).flatMap((q) => pianiDieta(q).map((x) => ({ q, x }))).filter(({ x }) => !c.per || (x.t >= c.per.da && x.t < c.per.a));
    return l.length ? con([r(`Piani alimentari${p ? ` di ${nomePaziente(p)}` : ''}${c.per ? ` ${c.per.detto}` : ''}: ${l.length}`), ...tabella([['data', 'paziente', 'piano'], ...l.slice(-30).map(({ q, x }) => [giornoBreve(x.t), nomePaziente(q), nomePiano(x)])])]) : di(`Nessun piano alimentare${p ? ` per ${nomePaziente(p)}` : ''}${c.per ? ` ${c.per.detto}` : ''}.`);
};
const esclusi = (c) => {
    const p = persona(c);
    if (!p) return diChi('Allergie e intolleranze', 'allergie di');
    const scritto = String(p.allergie || '').trim();
    return di(scritto ? `${nomePaziente(p)} · scritto in cartella: ${scritto}` : `${nomePaziente(p)}: nessuna allergia o intolleranza scritta.`, ['URBIOS non controlla il piano contro le allergie: si leggono insieme'], [`che dieta ha ${nomePaziente(p)}?`]);
};
const diario = (c) => {
    const l = (persona(c) ? [persona(c)] : pazienti(c)).filter((p) => p.rotta?.diario?.voci?.length);
    return chi(l, 'Con un diario importato', persona(c) ? `${nomePaziente(persona(c))}: nessun diario importato.` : 'Nessun diario alimentare importato.', 'voci', (p) => String(p.rotta.diario.voci.length));
};
const inRotta = (cosa, note) => () => di(`${cosa} nell’aspetto Rotta, alla voce Diario.`, note || [], ['impostazioni aspetto']);
const senzaValori = (c) => {
    const base = archivioAlimenti(c.db), l = base.filter((f) => [f.energy_kcal ?? f.kcal].every((v) => v === undefined || v === null || v === ''));
    return l.length ? con([r(`Alimenti senza kcal: ${l.length} su ${base.length}`), ...tabella([['alimento', 'categoria'], ...l.slice(0, 15).map((f) => [f.name, f.category || '—'])])]) : di(`Tutti i ${it(base.length)} alimenti del database hanno le kcal.`);
};
const menu = (c) => c.db.chef_menus || [];

export const ALIMENTAZIONE = [
    [/\bdatabase alimenti\b.*\b(apri\w*)|\bapri\w*\b.*\bdatabase alimenti\b/, (c) => di(`${it(archivioAlimenti(c.db).length)} alimenti nel database. Si cercano da qui: alimento <nome>.`, ['La scheda completa si apre dal piano alimentare di un paziente'], ['alimento pane'])],
    [/\bcercare un alimento per (nome|codice)\b|\balimento per (nome|codice)\b/, () => di('Scrivi alimento seguito dal nome o dal codice: alimento pane integrale.', [], ['alimento pane'])],
    [/\balimenti per categoria\b/, (c) => di('Scrivi alimento seguito dalla categoria.', [`Categorie: ${[...new Set(archivioAlimenti(c.db).map((f) => f.category).filter(Boolean))].slice(0, 20).join(', ')}`])],
    [/\balimenti per allergene\b|\bricette per allergene\b/, () => non('ha gli allergeni segnati su alimenti e ricette', ['Nei menù di Chef compaiono gli allergeni riconosciuti dai nomi degli ingredienti'], RICETTE)],
    [/\balimenti senza valori\b/, senzaValori],
    [/\bnuovo alimento\b|\binserisco un (nuovo )?alimento\b/, () => di('Un alimento nuovo si scrive da qui, con i valori per 100 g.', ['nuovo alimento Barretta 380 kcal 20p 45c 12g'], ['comandi alimenti'])],
    [/\bduplica\w* un alimento\b/, () => di('Si copia da qui.', ['duplica alimento <nome> come <nuovo nome>'], ['comandi alimenti'])],
    [/\bmodific\w*\b.*\bvalori\b.*\balimento\b/, () => di('I valori si correggono da qui.', ['imposta ferro 2,5 a <alimento> · porzione di <alimento> 30 · rinomina alimento <nome> in <nuovo>'], ['comandi alimenti'])],
    [/\bchi ha modificato un (alimento|esercizio)\b/, () => non('registra chi modifica i database', ['Lavora una persona sola'])],
    [/\bimporta\w* alimenti\b/, () => di('Gli alimenti si importano da CSV in Importa ed esporta.', [], ['impostazioni dati'])],
    [/\besporta\w*\b.*\bdatabase alimenti\b/, () => di('Il database alimenti si esporta in CSV da Importa ed esporta.', [], ['impostazioni dati'])],
    [/\bunita di misura\b.*\bdisponibil/, () => di('Alimenti e ricette in grammi, energia in kcal. Misure del corpo: kg, cm, pliche in mm.')],
    [/\b(convertire grammi in porzioni|porzioni standard|grammi in porzion)/, () => di('La porzione di un alimento si legge con alimento <nome>, nell’ultima colonna.', ['porzioni = grammi ÷ grammi di una porzione'], ['alimento pane'])],
    [/\bcreo una ricetta\b|\bcrea\w* una ricetta\b/, () => di('Una ricetta si scrive da qui, o in Chef URBIOS.', ['nuova ricetta <nome>: ingrediente grammi, ingrediente grammi, 2 porzioni'], ['pasti salvati'])],
    [/\bduplica\w* una ricetta\b/, inRicette('Non c’è «duplica ricetta»: si crea in Chef URBIOS.')],
    [/\btotale di una ricetta\b|\bingredienti di una ricetta\b/, (c) => con([r('Di quale? ricetta <nome> mostra ingredienti, totale e valori a porzione.'), ...righeRicette('', c.db)])],
    [/\bricette per tag\b/, (c) => con([sotto('Le ricette hanno le categorie, non i tag:'), ...righeRicette('', c.db)])],
    [/\bcosto\b|\bcosti\b/, () => non('registra il costo delle ricette', ['Ci sono ingredienti, grammi e valori nutrizionali'], RICETTE)],
    [/\bricette\b.*\bingredienti mancanti\b/, (c) => { const l = ricette(c.db).filter((x) => !x.items?.length); return l.length ? con([r(`Ricette senza ingredienti: ${l.length}`), ...tabella([['ricetta'], ...l.map((x) => [x.title])])], [], RICETTE) : di('Tutte le ricette hanno almeno un ingrediente.'); }],
    [/\bpiano alimentare da template\b/, () => di('I piani modello stanno nel libro delle diete.', ['salva dieta nel libro come <nome> · usa dal libro la dieta <nome>'], ['libro diete'])],
    [/\bduplica\w* un piano\b/, () => di('Si copiano piani, giorni e pasti.', ['duplica dieta · copia giorno 1 su giorno 2 · copia dieta a <nome>'], ['comandi pasti'])],
    [/\bpiani alimentari attivi\b|\breport piani\b/, (c) => chi(conPiano(c), 'Con un piano alimentare', 'Nessun paziente ha un piano alimentare.', 'piano', (p) => nomePiano(pianiDieta(p).filter((x) => !x.bozza).slice(-1)[0]))],
    [/\bfiltra\w*\b.*\bpiani\b.*\b(cliente|paziente|periodo)\b/, piani],
    [/\bsostituzion\w*\b.*\b(salvate|mostra)/, () => di('Le sostituzioni stanno dentro il piano di ciascuno.', ['apri <nome>, poi sostituti'], ['comandi sostituti'])],
    [/\bsostituzione\b/, () => di('Un sostituto si scrive accanto all’alimento.', ['sostituto <alimento>: <nuovo alimento>'], ['comandi sostituti'])],
    [/\b(piano contiene un allergene|alimenti esclusi)\b/, esclusi],
    [/\b(confrontare due piani|differenze tra versioni di un piano)\b/, () => di('I piani si confrontano nell’aspetto Rotta, alla voce Piano.', [], ['impostazioni aspetto'])],
    [/\besporta\w* un piano\b/, stampaDieta('Il piano si salva in PDF dalla stampa.')],
    [/\binvia\w* un piano\b/, stampaDieta('Dalla stampa, «PDF e invio» apre l’email con il paziente.')],
    [/\binvio di un piano\b|\bpiani non inviati\b/, () => non('registra che cosa è stato inviato')],
    [/\binserisco il diario\b/, () => di('Il diario del paziente si importa nell’aspetto Rotta. La stampa della dieta ha anche un diario vuoto da compilare.', [], ['impostazioni aspetto'])],
    [/\bimporta\w* un diario\b/, inRotta('Un diario si importa da file')],
    [/\bdiari (incompleti|senza note)\b|\bfiltra\w*\b.*\bdiari\b/, diario],
    [/\btotali di un diario\b|\bconfrontare diario\b|\bdiario e piano\b/, inRotta('Il diario si legge accanto al piano in vigore', ['I totali si calcolano dalle voci riconosciute'])],
    [/\besporta\w* un diario\b/, () => non('esporta il diario in un file a parte', ['Resta nell’archivio'])],
    [/\bfoto\b.*\bdiario\b/, () => non('raccoglie foto nel diario')],
    [/\b(crea\w*|fare) (una )?lista della spesa\b|\besporta\w* la lista della spesa\b|\blista per reparto\b|\braggruppare la lista\b/, stampaDieta('La lista della spesa esce con la stampa del piano (e in Chef per i menù).')],
    [/\bdispensa\b/, () => non('ha una dispensa nello studio', ['La spesa si ricava dal piano o dal menù; le scorte di laboratorio stanno nel Magazzino'])],
    [/\bmenu settimanale\b/, inRicette('I menù si compongono in Chef; i giorni di un piano si scrivono nella dieta del paziente.')],
    [/\bmenu senza ricette\b/, (c) => { const l = menu(c).filter((m) => !(m.sections || []).some((s) => s.dishes?.length)); return l.length ? con([r(`Menù senza ricette: ${l.length}`), ...tabella([['menù'], ...l.map((m) => [m.title || 'senza titolo'])])], [], RICETTE) : di(menu(c).length ? 'Tutti i menù hanno almeno una ricetta.' : 'Non ci sono menù in archivio.', [], RICETTE); }],
    [/\bstampa\w* un menu\b|\bmenu in formato a4\b/, inRicette('I menù si stampano da Chef URBIOS, in A4.')],
];
