// Hacker mode — documenti, consensi, checklist. In URBIOS i documenti seguiti sono due: incarico e privacy.
import { di, non, con, chi, persona, pazienti, DOCS, docOf, statoDoc, daFirmare, nomePaziente, tabella, r } from './comune';

const DUE = 'Per ogni paziente URBIOS segue due documenti: lettera di incarico e informativa privacy';
const uno = (p) => con([r(`${nomePaziente(p)} · documenti`), ...tabella([['documento', 'stato'], ...DOCS.map((d) => [d.label, statoDoc(p, d)])])], [], [`stampa l’incarico di ${nomePaziente(p)}`]);
const mancanti = (c, titolo, prima = '') => (persona(c) ? uno(persona(c)) : chi(daFirmare(c), `${prima}${titolo}`, `${prima}I due documenti risultano firmati da tutti.`, 'da fare', (p) => DOCS.filter((d) => docOf(p, d.id).stato !== 'firmato').map((d) => d.label.split(' ')[0].toLowerCase()).join(', ')));
const stato = (c) => (persona(c) ? uno(persona(c)) : mancanti(c, 'Documenti non ancora firmati'));
const stampa = (frase) => (c) => { const p = persona(c); return di(frase, p ? [] : ['stampa l’incarico di <nome>'], p ? [`stampa l’incarico di ${nomePaziente(p)}`] : []); };
const senzaArchivio = (cosa) => () => non(`${cosa}`, [DUE, 'Non c’è un archivio di file caricati']);

export const DOCUMENTI = [
    [/\b(carico|caricare|allego)\b.*\bdocumento\b|\bdocumento\b.*\b(carico|caricare)\b/, senzaArchivio('carica file nella cartella')],
    [/\ballega\w*\b.*\bdocumento\b.*\b(piu|tutti)\b/, senzaArchivio('allega un documento a più pazienti')],
    [/\bdocumenti mancanti\b|\bcontrolla\w* documenti\b/, (c) => mancanti(c, 'Documenti mancanti')],
    [/\bchecklist\w*\b.*\bincomplet/, (c) => mancanti(c, 'Documenti incompleti', 'Non ci sono checklist. ')],
    [/\b(crea\w*|assegna\w*)\b.*\bchecklist\b|\bchecklist\b/, () => non('ha checklist personalizzate', [DUE], ['documenti non firmati'])],
    [/\bscadenza\b.*\bconsenso\b.*\bverific|\bverific\w*\b.*\bscadenza\b.*\bconsenso/, stato],
    [/\bconsensi in scadenza\b|\bin scadenza\b.*\bconsens|\bdocumenti scaduti\b|\breport documenti scaduti\b/, (c) => mancanti(c, 'Non ancora firmati', 'In URBIOS i consensi non scadono. ')],
    [/\bgenera\w*\b.*\bconsenso\b.*\btemplate\b|\bconsenso da template\b/, stampa('Il consenso si genera dal testo dello studio con la stampa di incarico e privacy.')],
    [/\b(duplica\w*)\b.*\btemplate\b(?!.*\bcheck)/, () => non('duplica i testi dei documenti', ['Sono due e si modificano in Documenti e privacy'], ['impostazioni documenti'])],
    [/\bcampo\b.*\bobbligatorio\b.*\btemplate\b/, () => non('ha campi obbligatori da aggiungere', ['Il testo dei documenti è libero: si scrive quello che serve'], ['impostazioni documenti'])],
    [/\btemplate\w* dei documenti\b|\bimposto i template\b/, () => di('I testi di lettera di incarico e privacy si impostano in Documenti e privacy.', [], ['impostazioni documenti'])],
    [/\bversion\w*\b.*\bdocument|\bversione precedente\b|\bconfrontare due versioni\b$/, () => non('tiene le versioni dei documenti', ['Il testo è quello attuale in Documenti e privacy'], ['impostazioni documenti'])],
    [/\bregistro la firma\b|\bfirma del (cliente|paziente)\b/, () => di('La firma si segna nella cartella del paziente, in Documenti: stato «Firmato» con la data.', [], ['documenti non firmati', 'impostazioni aspetto'])],
    [/\b(e firmato|documento e firmato|verific\w* .*firmato)\b/, stato],
    [/\b(documenti )?non firmati\b/, (c) => mancanti(c, 'Documenti non ancora firmati')],
    [/\b(invia\w*)\b.*\bdocumento\b.*\bfirma\b|\bper firma\b/, stampa('Si stampa il documento; da «PDF e invio» si apre l’email. La firma si segna poi a mano.')],
    [/\bpdf firmato\b/, () => non('conserva la copia firmata', ['Resta segnata la data della firma nella cartella'])],
    [/\bscadenza di un documento\b|\bimpostare la scadenza\b/, () => non('mette scadenze ai documenti', [DUE])],
    [/\barchivi\w*\b.*\bdocument|\barchivio documenti\b|\bcercare un documento\b|\bcercare per tag\b|\bfiltra\w* per tipo documento\b|\bfiltra\w*\b.*\btipo documento\b/, senzaArchivio('ha un archivio di documenti da cercare')],
    [/\besporta\w*\b.*\belenco documenti\b/, (c) => mancanti(c, 'Documenti non ancora firmati', 'Non c’è un file da esportare. ')],
    [/\bnota su un documento\b/, () => non('mette note sui documenti', ['C’è la nota sul paziente: nota <testo>'])],
    [/\b(limitare|blocca\w*) il download\b|\bdownload di un documento\b/, () => non('gestisce i download', ['I PDF che salvi restano sul tuo computer'])],
    [/\bcartell\w*\b.*\bper (cliente|paziente)\b/, () => non('crea cartelle condivise', ['Ogni paziente ha la sua scheda dentro il file dell’archivio'])],
    [/\breport documentale\b/, stato],
    [/\beliminare definitivamente\b.*\bdocumento\b/, () => non('conserva file di documenti da eliminare', ['I PDF salvati si cancellano dal computer; lo stato della firma si cambia dalla cartella'])],
];
