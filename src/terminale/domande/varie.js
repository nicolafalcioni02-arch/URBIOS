// Hacker mode — come si fa, fatture, calcoli al volo, data e ora, saluti.
import { allInvoices, computeTotals, euro, label } from '../../invoices/invoiceLogic';
import { massimale } from '../../rotta/logic/calcoli';
import { NON_VALUTA } from './limiti';
import { giornoBreve, it, nel, no, nomePaziente, ok, quanti, r, sotto, tabella } from './comune';

// [parole che devono esserci (tutte), risposta]: la prima che combacia
const COME = [
    [[/\b(invia\w*|manda\w*|spedisci)\b/], ['Apri la stampa, lì trovi “PDF e invio”: stampa la dieta di <nome>']],
    [[/\b(annull\w*|indietro|sbagliat\w*|errore|ripristin\w*)\b/], ['annulla   toglie l’ultima scrittura (anche più volte)']],
    [[/\b(cancell\w*|elimin\w*|togl\w*|rimuov\w*)\b/, /\bpaziente\b/], ['elimina paziente <nome>   (prima chiede conferma)', 'Per tenerlo da parte: archivia paziente. Appena fatto: annulla']],
    [[/\b(sposta\w*|disd\w*|cancell\w*|togl\w*|elimin\w*)\b/, /\bappuntamenti\b/], ['sposta appuntamento a venerdì alle 10 · disdici appuntamento · elimina appuntamento', 'con il paziente aperto, o con «di <nome>» in coda · comandi agenda']],
    [[/\b(modific\w*|cambi\w*|corregg\w*|aggiorn\w*)\b/, /\b(dati|anagrafica|telefono|email|indirizzo|allergie|patologie|farmaci)\b/], ['apri <nome>, poi: telefono 333 1234567 · email nome@esempio.it · aggiungi allergia lattosio', 'comandi anagrafica   per tutti']],
    [[/\b(prenot\w*|fiss\w*|appuntamenti)\b/], ['apri <nome>, poi: prenota domani 15:30 controllo', 'oppure solo prenota e ti chiedo il resto']],
    [[/\b(not[ae]|appunt[oi])\b/], ['apri <nome>, poi: nota <testo>']],
    [[/\b(peso|misur\w*|pliche|circonferenz\w*|visita)\b/], ['apri <nome>, poi scrivi le misure: peso 81,2 vita 88 plica addome 18', 'oppure misura e ti chiedo una cosa alla volta']],
    [[/\b(dieta|scheda)\b/], ['comandi dieta · comandi allenamento   per scriverla da qui', 'che dieta ha <nome>?   per leggerla']],
    [[/\b(stamp\w*|pdf|report|referto)\b/], ['stampa la dieta di <nome>   (anche: la scheda, la visita, i grafici, la fattura)']],
    [[/\bfattur\w*\b/], ['apri <nome>, poi: fattura prima visita 80 · poi fattura 3 pagata', 'comandi fatture   per tutte']],
    [[/\b(esport\w*|backup|copia|importa\w*)\b/], ['esporta pazienti · esporta visite · esporta agenda · esporta fatture', 'Il salvataggio di tutto, e importare: impostazioni → Importa ed esporta']],
    [[/\b(salv\w*)\b/], ['salva']],
    [[/\b(aspetto|colori?|tema|font|carattere|grafica|schermata)\b/], ['colori   per colori, carattere e grandezza', 'Per cambiare grafica a tutto URBIOS: impostazioni → Aspetto']],
    [[/\b(esc\w*|chiud\w*)\b/], ['apri <nome>   passa a un altro paziente, anche se ne hai già uno aperto', 'chiudi esce dal paziente, esci chiude l’archivio']],
    [[/\b(cerc\w*|trov\w*|apr\w*)\b/], ['apri <nome>   (basta anche una parte del nome)']],
    [[/\b(aggiung\w*|cre\w*|inser\w*|registr\w*|nuovo|metto)\b/], ['nuovo Mario Rossi M 3/4/1990', 'oppure solo nuovo e ti chiedo il resto']],
];
const come = {
    id: 'come',
    se: (c) => /^(crea\w*|fai|fammi(?! vedere)|prepara\w*|compila\w*|modifica\w*|cambia|aggiorna\w*|elimina\w*|cancella\w*|togli|rimuovi|sposta|disdici|invia\w*|manda\w*|spedisci|esporta\w*)\b.*\b(dieta|scheda|fattura|appuntamenti|anagrafica)\b/.test(c.t) || !/\bcome (lo|la|li) (chiamo|contatto)\b/.test(c.t) && /\bcome (torno|faccio|posso|si fa)\b|^(come(?! (va|sta|stanno|procede|si chiama|e andat\w)\b)|in che modo|si puo|posso|voglio|vorrei|devo|dove (si|posso|trovo|cambio|faccio|metto|stampo|vedo le impostazioni))\b/.test(c.t),
    fai: (c) => {
        const g = COME.find(([re]) => re.every((x) => x.test(c.t)));
        return { righe: g ? g[1].map((x, i) => (i ? sotto(x) : ok(x))) : [sotto('aiuto  per l’elenco dei comandi · domande  per cosa puoi chiedere')] };
    },
};

const fatture = {
    id: 'fatture',
    se: (c) => !c.chi.length && /\b(fattur\w*|incass\w*|guadagnat\w*|pagat\w*|pagament\w*|mi deve|mi devono|debit\w*|soldi)\b/.test(c.t),
    fai: (c) => {
        const tutte = allInvoices(c.db).filter((x) => x.inv.stato !== 'annullata');
        const aperte = /\b(non (ha|hanno)? ?pagat\w*|da incassare|devono|deve|aperte|sospes\w*|insolut\w*|debit\w*)\b/.test(c.t);
        const per = c.per;
        const l = tutte.filter((x) => (!aperte || x.inv.stato !== 'pagata') && (!per || nel(new Date(`${x.inv.data}T12:00`).getTime(), per)));
        const tot = l.reduce((s, x) => s + computeTotals(x.inv).totale, 0);
        const quando = per ? ` ${per.detto}` : '';
        if (!l.length) return { righe: [sotto(aperte ? `Niente da incassare${quando}` : `Nessuna fattura${quando}`)] };
        return { righe: [ok(`${aperte ? 'Da incassare' : 'Fatturato'}${quando}: ${euro(tot)}, ${quanti(l.length, 'fattura', 'fatture')}`), ...tabella([['numero', 'data', 'paziente', 'totale', 'stato'], ...l.slice(0, 15).map((x) => [label(x.inv), giornoBreve(x.inv.data), nomePaziente(x.patient), euro(computeTotals(x.inv).totale), x.inv.stato === 'pagata' ? 'pagata' : 'da incassare'])])] };
    },
};

export const righe1RM = (kg, reps) => {
    const m = +reps <= 20 ? massimale(kg, reps) : null;
    if (!m) return [no(`1RM non calcolato con ${reps} ripetizioni: le formule valgono per poche ripetizioni (fino a 20)`), sotto('si scrive carico × ripetizioni, es. 90x6')];
    return [ok(`1RM calcolato ${it(m.average, 1)} kg da ${String(kg).replace('.', ',')} kg × ${reps}`), sotto(`media delle formule: ${Object.keys(m.byFormula).join(', ')}`), ...(m.reliable ? [] : [sotto('oltre 10 ripetizioni il risultato è molto approssimativo')])];
};

const calcoli = {
    id: 'calcolo',
    se: (c) => (/\b(bmi|imc)\b/.test(c.t) && /\b\d{2,3}([.,]\d)? ?(kg)?\D+\d([.,]?\d{2})\b/.test(c.t)) || /\d+([.,]\d+)? ?(kg)? ?(x|per) ?\d{1,2}\b/.test(c.t),
    fai: (c) => {
        const s = c.t.match(/(\d+(?:[.,]\d+)?) ?(?:kg)? ?(?:x|per) ?(\d{1,2})\b/);
        if (s && !/\bbmi|imc\b/.test(c.t)) {
            return { righe: righe1RM(s[1].replace(',', '.'), s[2]) };
        }
        const n = (c.t.match(/\d+([.,]\d+)?/g) || []).map((x) => parseFloat(x.replace(',', '.')));
        const peso = n.find((x) => x >= 20 && x <= 350), alt = n.find((x) => x !== peso && ((x >= 1 && x <= 2.5) || (x >= 100 && x <= 230)));
        if (!peso || !alt) return { righe: [sotto('Scrivi: bmi 80 kg 180 cm')] };
        const m = alt > 3 ? alt / 100 : alt;
        return { righe: [ok(`BMI ${it(peso / m ** 2, 1)} = ${it(peso, 1)} kg ÷ (${it(m, 2)} m)²`)] };
    },
};

const adesso = {
    id: 'data-ora',
    se: (c) => /\b(che (giorno|ore|ora) (e|sono)|che data|quanto ne abbiamo|data di oggi)\b/.test(c.t),
    fai: () => ({ righe: [ok(`${new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`)] }),
};

const saluti = {
    id: 'saluto',
    se: (c) => /^(ok )?va bene( grazie)?$/.test(c.t) || /^(ciao|salve|buongiorno|buonasera|buonanotte|hey|ehi|hola|grazie|perfetto|ottimo|bravo|ok grazie|chi sei|cosa (sai|puoi) fare|che (sai|puoi) fare|aiutami|mi aiuti|non so (cosa|come)|a cosa servi)\b/.test(c.t),
    fai: (c) => {
        if (/^(grazie|perfetto|ottimo|bravo|ok|va bene)/.test(c.t)) return { righe: [ok('Di niente.')] };
        const utente = c.db.utente?.nome;
        return { righe: [ok(`Ciao${utente ? ` ${utente}` : ''}. Rispondo sui tuoi pazienti, l’agenda, le misure, le diete, le schede e le fatture, e scrivo quello che mi detti.`), r('Per esempio: chi ho domani? · quanto pesa Mario? · peso 81 vita 90'), sotto('domande  per gli esempi · aiuto  per i comandi'), sotto(NON_VALUTA)] };
    },
};

export const VARIE_PRIMA = [saluti, adesso, calcoli, come];
export const FATTURE = fatture;
export { r };
