// Hacker mode — attrezzature, report, esportazioni, collegamenti, log.
import { di, non, persona, nomePaziente } from './comune';

const DATI = ['impostazioni dati'];
const report = () => di('I report a schermo si chiedono con una domanda; in PDF si stampano i documenti di un paziente, in CSV si esporta da Importa ed esporta.', ['Per esempio: report incassi · report pazienti attivi · report no-show'], ['report incassi', 'report pazienti attivi', 'impostazioni dati']);
const collegamenti = () => di('URBIOS lavora sul tuo computer.', ['Non ci sono integrazioni con altri servizi']);

export const VARIE = [
    [/\b(attrezz\w*|manutenzion\w*|prestit\w*|restituzione|sala|attrezzi)\b/, () => non('ha un inventario di attrezzature, sale o prestiti', ['Il Magazzino di Laboratorio tiene reagenti e materiali di laboratorio'])],
    [/\b(sotto scorta|scorta minima|lista di riordino|riordino|inventario)\b/, () => non('ha scorte o un inventario per lo studio', ['Scorte e scadenze ci sono nel Magazzino di Laboratorio'])],
    [/\betichetta\b/, () => non('stampa etichette')],
    [/\breport\b.*\b(ricorrente)\b|\bprogrammare un report\b/, () => non('programma report ricorrenti')],
    [/\binvia\w* un report\b/, () => non('invia report', ['I documenti di un paziente hanno «PDF e invio» nella stampa'])],
    [/\bcronologia dei report\b|\breport generati\b/, () => non('tiene la cronologia dei report')],
    [/\breport in pdf\b|\breport in excel\b|\besporta\w* un report\b/, report],
    [/\bbackup manuale\b/, () => di('Il backup a mano è salva: scrive il file dell’archivio.', [], ['salva'])],
    [/\besporta\w* tutti i dati di un\b|\bdati di un (cliente|paziente)\b/, (c) => di(`Da Importa ed esporta si sceglie${persona(c) ? ` ${nomePaziente(persona(c))}` : ' il paziente'} e si esportano i suoi dati.`, [], DATI)],
    [/\bimporta\w* dati\b|\bda un altro software\b/, () => di('Si importano file CSV, liste JSON e archivi URBIOS, con il resoconto prima di unire.', [], DATI)],
    [/\bintegrazion/, collegamenti],
    [/\b(log|sincronizzazione)\b/, () => non('mostra un log delle attività o degli errori')],
    [/\bfunzioni\b.*\b(usate|usato)\b/, () => non('misura come viene usato', ['Niente statistiche e niente invii in rete'])],
    [/\breport inventario\b/, () => non('ha un inventario per lo studio')],
    [/^(?!.*\bstamp).*\breport\b/, report],
];
