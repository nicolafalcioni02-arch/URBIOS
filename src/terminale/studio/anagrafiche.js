// Hacker mode — pazienti e anagrafiche.
import { di, non, con, cartella, chi, elenco, pazienti, persona, diChi, DOCS, daFirmare, statoDoc, nomePaziente, ultimaVisita, giornoBreve, tabella, r, sotto } from './comune';
import { tutteLeNote } from '../domande/cartella';
import { elencoPazienti } from '../anagrafica';
import { cercaPazienti } from './ricerca';

const vuoto = (k) => (c) => pazienti(c).filter((p) => !String(p[k] || '').trim());

const trovati = (c, l, cosa) => (l.length ? { righe: elencoPazienti(l, c.db), scelte: l.map((p) => p.id) } : di(`Nessun paziente con ${cosa}.`));
// se nella domanda c'è già il dato (email, numero, codice fiscale) si cerca; altrimenti si dice come
const cerca = (cosa, esempio) => (c) => {
    const dato = c.testo.match(/[\w.+-]+@[\w.-]+\.\w+|\b[a-z]{6}\d\d[a-z]\d\d[a-z]\d{3}[a-z]\b|\+?\d[\d\s]{5,}\d/i)?.[0];
    return dato ? trovati(c, cercaPazienti(dato, pazienti(c)), dato) : di(`Si cerca ${cosa}: scrivi cerca ${esempio}`, ['cerca trova anche nome, codice fiscale, email, telefono e città']);
};

// stessi nome e cognome, o stesso codice fiscale
const doppi = (c) => {
    const chiave = (p) => [nomePaziente(p).toLowerCase(), String(p.cf || '').toUpperCase()];
    const l = pazienti(c).filter((p) => pazienti(c).some((q) => q !== p && (chiave(q)[0] === chiave(p)[0] || (chiave(p)[1] && chiave(q)[1] === chiave(p)[1]))));
    return l.length ? trovati(c, l, 'lo stesso nome') : di('Non ci sono schede con lo stesso nome o codice fiscale.');
};

export const ANAGRAFICHE = [
    [/\bsenza (email|mail)\b/, (c) => chi(vuoto('email')(c), 'Senza email', 'Tutti hanno l’email scritta.', 'telefono', (p) => p.cellulare || '—')],
    [/\bsenza (telefono|numero)\b/, (c) => chi(vuoto('cellulare')(c), 'Senza telefono', 'Tutti hanno il telefono scritto.', 'email', (p) => p.email || '—')],
    [/\bsenza codice fiscale\b/, (c) => chi(vuoto('cf')(c), 'Senza codice fiscale', 'Tutti hanno il codice fiscale scritto.')],
    [/^(?!.*marketing).*\bsenza consenso\b/, (c) => chi(daFirmare(c, [DOCS[1]]), 'Informativa privacy non ancora firmata', 'L’informativa privacy risulta firmata da tutti.', 'informativa', (p) => statoDoc(p, DOCS[1]))],
    [/\bduplica\w*\b.*\b(scheda di un paziente|scheda del paziente|cliente|paziente)\b/, () => non('duplica la scheda di un paziente', ['Due schede per la stessa persona dividono lo storico'], ['nuovo'])],
    [/\b(unire|unisci|accorpa\w*)\b.*\bsched|\bschede duplicat/, (c) => { const d = doppi(c); return { ...d, righe: [sotto('URBIOS non unisce due schede. Quelle con lo stesso nome o codice fiscale:'), ...d.righe] }; }],
    [/\bcontatt\w* d emergenza\b|\bemergenza\b/, () => non('ha un campo per il contatto d’emergenza', ['Si può scrivere come nota: apri <nome>, poi nota emergenza: nome e numero'])],
    [/\bcodice fiscale\b.*\b(presente|esiste|gia)\b|\bverificare\b.*\bcodice fiscale\b/, (c) => { const cf = c.testo.match(/\b[a-z]{6}\d\d[a-z]\d\d[a-z]\d{3}[a-z]\b/i)?.[0]; return cf ? trovati(c, cercaPazienti(cf, pazienti(c)), cf.toUpperCase()) : di('Scrivi cerca seguito dal codice fiscale: dice se c’è già.'); }],
    [/\b(dove)\b.*\bcodice fiscale\b/, () => cartella('Il codice fiscale si scrive nei dati anagrafici')],
    [/\bcerc\w*\b(?!.*\b(alimento|attrezzo)\b).*\bcodice\b/, cerca('per codice fiscale', 'RSSMRA80A01H501U')],
    [/\bcerc\w*\b.*\bcognome\b/, () => di('Scrivi cerca <cognome>, oppure apri <cognome> per entrare.', [], ['pazienti'])],
    [/\bcerc\w*\b.*\b(email|mail)\b/, cerca('per email', 'mario@esempio.it')],
    [/\bcerc\w*\b.*\btelefono\b/, cerca('per numero di telefono', '333 1234567')],
    [/\bcampi\b.*\bobbligatori\b/, () => di('Per creare un paziente bastano nome e cognome.', ['nuovo chiede anche sesso e data di nascita (la data si può saltare). Il resto si aggiunge dalla cartella'], ['nuovo'])],
    [/\bdati anagrafici\b/, () => cartella('I dati anagrafici si scrivono nella scheda del paziente', ['Un paziente nuovo si crea da qui'], ['nuovo'])],
    [/\bcreati?\b.*\boggi\b/, () => non('segna il giorno in cui una scheda è stata creata')],
    [/\bstato (attivo|in pausa|ex)\b|\bpazienti attivi\b|\breport pazienti\b/, (c) => {
        const stato = /pausa/.test(c.body) ? 'In pausa' : /\bex\b/.test(c.body) ? 'Ex paziente' : 'Attivo';
        return chi(pazienti(c).filter((p) => (p.status || 'Attivo') === stato), `Stato «${stato}»`, `Nessun paziente con stato «${stato}».`);
    }],
    [/\bpazient\w* per sede\b|\bfiltra\w*\b.*\bpazient\w*\b.*\bsede\b/, () => non('lega un paziente a una sede', ['La sede si scrive sull’appuntamento'], ['agenda 30'])],
    [/\bpazient\w*\b.*\bper (personal trainer|nutrizionista|istruttore|professionista)\b/, () => non('divide i pazienti per professionista', ['L’archivio è di un professionista solo'])],
    [/\bappuntamenti scaduti\b/, (c) => {
        const l = (c.db.agenda || []).filter((a) => a.stato === 'confermato' && new Date(a.start) < new Date());
        return l.length ? con([r(`Passati e ancora «confermati»: ${l.length}`), ...tabella([['quando', 'paziente'], ...l.slice(-20).map((a) => [`${giornoBreve(a.start)} ${a.start.slice(11, 16)}`, nomePaziente(pazienti(c).find((p) => p.id === a.pid) || {}).trim() || a.titolo || '—'])])], ['Si segnano completati o non presentati dall’agenda'], ['vai agenda']) : di('Non ci sono appuntamenti passati rimasti da chiudere.');
    }],
    [/\borigine\b|\bcanale\b|\bacquisizione\b/, () => non('registra da dove arriva un contatto', ['Si può scrivere come nota sulla scheda'])],
    [/^(?!.*\bricette\b).*\b(tag|vip)\b/, () => non('ha etichette (tag)', ['Sui pazienti c’è lo stato: attivo, in pausa, ex paziente'], ['pazienti'])],
    [/\bnascondere\b.*\bnote\b/, () => non('ha collaboratori a cui nascondere le note', ['L’archivio si può cifrare con password'], ['impostazioni sicurezza'])],
    [/\bnote amministrative\b/, (c) => {
        const p = persona(c);
        if (/\b(inserisco|registro|scrivo)\b/.test(c.body)) return di('Non ci sono note amministrative separate: c’è la nota sul paziente.', ['apri <nome>, poi nota <testo>']);
        return p ? con([sotto('Le note non sono divise in amministrative e no:'), ...[].concat(tutteLeNote(p))]) : diChi('Le note', 'note');
    }],
    [/\besporta\w*\b.*\b(elenco )?(pazienti|anagrafic)/, () => di('Da qui: esporta pazienti (un file CSV).', [], ['comandi schermo'])],
    [/\brighe\b.*\b(import|errat)/, () => di('Importando un CSV, URBIOS mostra il resoconto prima di unire i dati.', [], ['impostazioni dati'])],
    [/\bimporta\w*\b.*\bpazient\w*\b|\bpazienti da un file\b/, () => di('I pazienti si importano da CSV in Importa ed esporta, dove c’è anche il modello vuoto.', [], ['impostazioni dati'])],
    [/\b(storico|cronologia)\b.*\banagrafic/, () => non('tiene lo storico delle modifiche anagrafiche', ['Restano i dati di adesso e lo storico delle visite'])],
    [/\bsenza appuntament\w* futuri\b/, (c) => {
        const ora = new Date(), l = pazienti(c).filter((p) => !(c.db.agenda || []).some((a) => a.pid === p.id && a.stato !== 'annullato' && new Date(a.start) > ora));
        return l.length ? elenco(l, `Senza un appuntamento in programma: ${l.length}`, 'ultima visita', (p) => { const u = ultimaVisita(p); return u ? giornoBreve(u.t) : '—'; }) : di('Tutti i pazienti hanno un appuntamento in programma.');
    }],
];
