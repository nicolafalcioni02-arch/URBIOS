// Hacker mode — "il peso di Pietro" quando Pietro non c’è: si dice, invece di rispondere su un altro.
import { NOTE, canonico, periodo, pulisci } from './capire';
import { misuraDi } from './misure';
import { no, sotto } from './comune';

const COMUNI = new Set('lui lei loro tutti tutte tutto oggi studio cartella agenda archivio settimana mese anno piu meno sempre solo quanto adesso ora casa sera giorno tempo volta inizio pranzo cena colazione merenda spuntino sangue pazienti paziente dieta scheda visita peso vita testa punto caso nome panca squat stacco petto gambe braccia schiena chi che cosa allenamento stampa fattura lettera privacy consenso grafici andamento misure report referto pdf'.split(' '));
export const nomeIgnoto = (c) => {
    const m = pulisci(c.grezzo).match(/\b(?:di|per|su|a|del paziente|pesa|viene|soffre|prende|abita) ([a-z]{3,})$/);
    const w = m?.[1];
    return w && !COMUNI.has(w) && !NOTE.has(w) && canonico(w) === w && !periodo(w) && !misuraDi(w, c.db.rangeEmato) ? w : null;
};
export const nonInArchivio = (nome) => [no(`In archivio non c’è nessun paziente «${nome}»`), sotto('scrivi un altro nome, oppure pazienti per l’elenco')];
