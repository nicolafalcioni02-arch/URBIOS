// Hacker mode — esercizi, schede, presenze e sedute.
import { archivioEsercizi, schedeDi, nomeScheda, schedaScelta } from '../../rotta/logic/scheda';
import { di, non, con, cartella, chi, persona, pazienti, diChi, giornoBreve, nomePaziente, tabella, r, sotto, appuntamenti, chiDi, quando, it } from './comune';
import { righeEsercizi } from './ricerca';

const nellaScheda = (cosa, note) => () => cartella(`${cosa} nella scheda di allenamento`, note);
const stampaScheda = (frase) => (c) => { const p = persona(c); return di(frase, p ? [] : ['stampa la scheda di <nome>'], p ? [`stampa la scheda di ${nomePaziente(p)}`] : []); };
const conScheda = (c) => pazienti(c).filter((p) => schedeDi(p).some((s) => !s.bozza && !s.vuota));
const attive = (c) => chi(conScheda(c), 'Con una scheda di allenamento', 'Nessun paziente ha una scheda.', 'scheda', (p) => nomeScheda(schedaScelta(p)));

const elencoSchede = (c, titolo) => {
    const p = persona(c);
    const l = (p ? [p] : pazienti(c)).flatMap((q) => schedeDi(q).map((s) => ({ q, s }))).filter(({ s }) => !c.per || (s.t >= c.per.da && s.t < c.per.a));
    return l.length ? con([r(`${titolo}${p ? ` di ${nomePaziente(p)}` : ''}${c.per ? ` ${c.per.detto}` : ''}: ${l.length}`), ...tabella([['data', 'paziente', 'scheda', 'obiettivo'], ...l.slice(-30).map(({ q, s }) => [giornoBreve(s.t), nomePaziente(q), nomeScheda(s), s.obiettivo || '—'])])]) : di(`Nessuna scheda${p ? ` per ${nomePaziente(p)}` : ''}${c.per ? ` ${c.per.detto}` : ''}.`);
};
// le sedute della prima settimana della scheda in uso
const sedute = (p) => (schedaScelta(p)?.weeks?.[0]?.days || []).map((g) => ({ nome: g.title || 'Seduta', esercizi: g.exercises || [] }));
const serie = (c) => {
    const p = persona(c);
    if (!p) return diChi('Serie e volume', 'scheda di');
    const l = sedute(p);
    if (!l.length) return di(`${nomePaziente(p)} non ha una scheda con esercizi.`);
    const conta = (g) => g.esercizi.reduce((s, e) => s + (e.sets || []).filter((x) => !x.warmup && x.type !== 'warmup').length, 0);
    return con([r(`${nomePaziente(p)} · ${nomeScheda(schedaScelta(p))}, prima settimana`), ...tabella([['seduta', 'esercizi', 'serie'], ...l.map((g) => [g.nome, String(g.esercizi.length), String(conta(g))])])], [`Totale serie: ${l.reduce((s, g) => s + conta(g), 0)} (senza riscaldamento). L’analisi del volume per muscolo è nella scheda`]);
};
const doppioni = (c) => {
    const p = persona(c);
    if (!p) return diChi('Esercizi ripetuti', 'scheda di');
    const l = sedute(p).flatMap((g) => { const nomi = g.esercizi.map((e) => String(e.name || '').trim().toLowerCase()).filter(Boolean); return [...new Set(nomi.filter((n, i) => nomi.indexOf(n) !== i))].map((n) => [g.nome, n]); });
    return l.length ? con([r('Esercizi scritti due volte nella stessa seduta'), ...tabella([['seduta', 'esercizio'], ...l])]) : di(`${nomePaziente(p)}: nessun esercizio ripetuto nella stessa seduta (prima settimana).`);
};
const presenzePaziente = (c) => {
    const p = persona(c);
    const l = appuntamenti(c, (a) => a.pid && (!p || a.pid === p.id) && a.stato === 'completato');
    return l.length ? con([r(`Presenze${p ? ` di ${nomePaziente(p)}` : ''}: ${l.length}`), ...tabella([['quando', 'paziente'], ...l.slice(-30).map((a) => [quando(a), chiDi(c, a)])])]) : di(`Nessuna presenza segnata${p ? ` per ${nomePaziente(p)}` : ''}.`, ['La presenza è l’appuntamento con stato «Completato»'], ['vai agenda']);
};

export const ALLENAMENTO = [
    [/\blibreria esercizi\b.*\bapri|\bapri\w*\b.*\blibreria esercizi\b/, (c) => di(`${it(archivioEsercizi(c.db).length)} esercizi in libreria. Si cercano da qui: esercizio <nome o gruppo>.`, ['La libreria completa si apre dalla scheda di un paziente'], ['esercizio panca'])],
    [/\bcercare un esercizio\b|\bgruppo muscolare\b/, (c) => con(righeEsercizi('', c.db), ['Per esempio: esercizio panca, esercizio petto'])],
    [/\besercizi per attrezzatura\b|\bmancanti di attrezzatura\b|\battrezzatura disponibile\b/, () => non('registra l’attrezzatura degli esercizi', ['Di ognuno ci sono nome, gruppo muscolare e tipo'], ['esercizio'])],
    [/\besercizi per livello\b/, () => non('dà un livello agli esercizi', ['Di ognuno ci sono nome, gruppo muscolare e tipo'], ['esercizio'])],
    [/\b(esercizi senza video|video a un esercizio|aggiungere un video)\b/, nellaScheda('URBIOS non ha video; agli esercizi si mettono le foto,')],
    [/\bnuovo esercizio\b/, () => di('Un esercizio nuovo si scrive da qui.', ['nuovo esercizio <nome> gruppo <muscolo>'], ['comandi librerie'])],
    [/\bduplica\w* un esercizio\b/, nellaScheda('Non c’è «duplica»: si aggiunge un esercizio dal database,')],
    [/\bimporta\w* esercizi\b/, () => di('Gli esercizi si importano da CSV in Importa ed esporta.', [], ['impostazioni dati'])],
    [/\besporta\w*\b.*\blibreria esercizi\b/, () => di('La libreria esercizi si esporta in CSV da Importa ed esporta.', [], ['impostazioni dati'])],
    [/\bcreo una scheda\b|\bcrea\w* una scheda allenamento\b/, nellaScheda('La scheda si crea dall’allenamento,')],
    [/\bscheda da template\b/, () => di('Le schede modello stanno nel libro delle schede.', ['salva scheda nel libro come <nome> · usa dal libro la scheda <nome>'], ['libro schede'])],
    [/\bduplica\w* una scheda\b/, () => di('Si copiano schede, settimane e sedute.', ['duplica scheda · copia settimana 1 su settimana 2 · copia seduta A a <nome>'], ['comandi programma'])],
    [/\bschede attive\b|\breport schede\b/, attive],
    [/\bschede per obiettivo\b|\bfiltra\w*\b.*\bschede\b.*\bobiettivo\b/, (c) => elencoSchede(c, 'Schede con il loro obiettivo')],
    [/\bfiltra\w*\b.*\bschede\b/, (c) => elencoSchede(c, 'Schede')],
    [/\bserie ripetizioni\b|\bripetizioni e recupero\b/, nellaScheda('Serie, ripetizioni, carico e recupero si scrivono su ogni esercizio,')],
    [/\b(volume di una scheda|totale serie per seduta|serie per seduta)\b/, serie],
    [/\besercizi duplicati\b/, doppioni],
    [/\b(confrontare due schede|differenze tra versioni di una scheda)\b/, () => di('Le schede si confrontano nell’aspetto Rotta, alla voce Scheda.', [], ['impostazioni aspetto'])],
    [/\besporta\w* una scheda\b/, stampaScheda('La scheda si salva in PDF dalla stampa.')],
    [/\bstampa\w* una scheda\b(?!.*\bdi\b)|\bscheda in formato a4\b|\blista esercizi per una seduta\b/, stampaScheda('La stampa della scheda è in A4, seduta per seduta.')],
    [/\binvia\w* una scheda\b/, stampaScheda('Dalla stampa, «PDF e invio» apre l’email con il paziente.')],
    [/\binvio di una scheda\b|\bschede non inviate\b/, () => non('registra che cosa è stato inviato')],
    [/\bregistro la presenza\b|\bpresenza a una seduta\b/, () => di('La presenza si segna in agenda: l’appuntamento passa a «Completato».', [], ['vai agenda'])],
    [/\b(filtra\w*)\b.*\bpresenze\b.*\bistruttore\b/, () => non('divide le presenze per istruttore', ['C’è un professionista solo'], ['presenze della settimana'])],
    [/\b(filtra\w*)\b.*\bpresenze\b/, presenzePaziente],
    [/\bprova gratuita\b|\bprova in abbonamento\b|\bprove non convertite\b/, () => non('gestisce prove e abbonamenti', ['Una prova si può segnare come appuntamento con la sua nota'], ['vai agenda'])],
    [/\bfeedback senza risposta\b/, () => non('raccoglie feedback a cui rispondere')],
    [/\bfeedback\b/, () => di('Il riscontro dopo la seduta si scrive come nota: sul paziente o sull’esercizio nella scheda.', ['apri <nome>, poi nota <testo>'])],
    [/\bnota tecnica\b/, () => di('La nota tecnica si scrive sull’esercizio nella scheda, o come nota sul paziente.', ['apri <nome>, poi nota <testo>'])],
    [/\bfoto a una seduta\b|\bfoto per (cliente|paziente)\b/, () => non('raccoglie foto di sedute o di pazienti', ['Le foto si mettono agli esercizi, per mostrare l’esecuzione'])],
    [/\broutine per casa\b/, nellaScheda('Una routine per casa è una scheda come le altre:')],
    [/\besporta\w* le presenze\b/, () => non('esporta le presenze in CSV', ['L’agenda si esporta in .ics'], ['vai agenda'])],
    [/\bpresenze\b.*\b(cliente|paziente)\b/, presenzePaziente],
];
