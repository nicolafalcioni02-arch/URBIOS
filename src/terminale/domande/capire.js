// Hacker mode — capire una frase: pulizia, refusi, sinonimi, di chi si parla, quale periodo. Puro, senza rete.
// Le regole di risposta leggono solo il testo "canonico" che esce da qui: i modi di dire si aggiungono in SINONIMI.
import { addDays, dateKey, fromKey, mondayOf } from '../../components/agenda/agendaLogic';
import { distanza } from '../../rotta/logic/base';

export const pulisci = (testo) =>
    String(testo || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/>/g, ' oltre ').replace(/</g, ' sotto ').replace(/['’`]/g, ' ')
        .replace(/[^a-z0-9%/:., -]+/g, ' ').replace(/[.,:-]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();

// parole verso cui si corregge un refuso (solo dalle 5 lettere in su)
const VOCABOLARIO = ('pazienti paziente clienti persone appuntamenti appuntamento agenda domani dopodomani settimana mattina pomeriggio giovedi venerdi martedi mercoledi lunedi sabato domenica ' +
    'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre scorsa scorso prossima prossimo questa questo ultimi ultima ultimo prima ' +
    'quanti quanto quando quali chiama chiamano peso pesava pesato altezza fianchi grasso magra pressione colesterolo glicemia trigliceridi insulina ferritina creatinina ' +
    'allergie intolleranze patologie farmaci medicine integratori obiettivo telefono cellulare email indirizzo lavoro compleanno compleanni libero liberi visita visite visto vista ' +
    'controllo controlli dieta calorie colazione pranzo merenda proteine carboidrati scheda allenamento esercizi massimale massimali fattura fatture fatturato pagato incassare ' +
    'donne uomini femmine maschi giovane anziano vecchio media massimo minimo differenza andamento cambiato perso preso mancano mancanti senza storico riepilogo riassunto ' +
    'annullati presentati orari studio codice fiscale nascita aggiungo prenoto annullo stampo salvo cancello sovrappeso consigli diabete ipertensione celiaco lattosio glutine ' +
    'stampa stampare stampami pesa lista dammi elenco conto chiamo vedere vedi fammi quante quanta situazione stampo faccio presentato richiamare settimane indicazioni anamnesi familiare esame valori misure giorni giorno scade finisce mangia prende assume soffre abita fatto fatte venuto venuti seguo tempo ' +
    'saturazione sonno stress battiti circonferenza polpaccio coscia braccio torace collo pliche esami sangue ematochimici ematochimico laboratorio antropometria annotazioni appunti cartella pazienza stanno della nella sulla dalla').split(' ');
export const NOTE = new Set(VOCABOLARIO);
const correggi = (parola, nomi) => {
    if (parola.length < 5 || NOTE.has(parola) || nomi.has(parola) || /\d/.test(parola)) return parola;
    const semplice = parola.replace(/(.)\1/, '$1'); // doppia di troppo: "pessa"
    if (NOTE.has(semplice)) return semplice;
    const max = parola.length >= 11 ? 2 : 1;
    let meglio = null, d = max + 1;
    VOCABOLARIO.forEach((v) => { if (v.length >= 5) { const x = distanza(parola, v, max); if (x < d) { d = x; meglio = v; } } });
    return meglio || parola;
};

// modi diversi di dire la stessa cosa → una parola sola
const SINONIMI = [
    [/\bnn\b/g, 'non'], [/\b(qnt|qnto|quanti ne)\b/g, 'quanti'], [/\bx\b(?! \d)/g, 'per'], [/\bsett\b/g, 'settimana'], [/\b(dmn|doma)\b/g, 'domani'],
    [/\b(numero|n) (di |dei |delle )?(pazienti|clienti|persone)\b/g, 'quanti pazienti'],
    [/\b(clienti|persone|assistiti|utenti|gente|pz|pts|paz)\b/g, 'pazienti'], [/\b(assistito|assistita|cliente|persona)\b/g, 'paziente'],
    [/\b(appuntamento|appuntam|appt|app|impegni|impegno|prenotazioni|prenotazione|prenotati|prenotate)\b/g, 'appuntamenti'],
    [/\b(chili|chilo|chilogrammi|chilogrammo|kili|kilogrammi)\b/g, 'kg'],
    [/\b(massa grassa|grasso corporeo|percentuale di grasso|body fat|bf|adipe|ciccia|fm)\b/g, 'grasso'],
    [/\b(massa magra|massa muscolare|muscoli|muscolo|ffm)\b/g, 'magra'],
    [/\b(giro vita|girovita|circonferenza vita|circonferenza della vita|pancia)\b/g, 'vita'],
    [/\b(giro fianchi|circonferenza fianchi|bacino)\b/g, 'fianchi'],
    [/\b(piano alimentare|piano nutrizionale|alimentazione|regime alimentare|menu|diete)\b/g, 'dieta'],
    [/\b(piano di allenamento|programma di allenamento|allenamenti|workout|schede|palestra)\b/g, 'scheda'],
    [/\b(medicine|medicina|medicinali|medicinale|terapia|terapie|pillole|farmaco)\b/g, 'farmaci'],
    [/\b(allergia|allergico|allergica|allergici|allergiche|allergeni)\b/g, 'allergie'],
    [/\b(intollerante|intolleranti|intolleranza)\b/g, 'intolleranze'],
    [/\b(patologia|malattie|malattia|disturbi|disturbo|problemi di salute)\b/g, 'patologie'],
    [/\b(mestiere|professione|occupazione)\b/g, 'lavoro'],
    [/\b(e mail|mail|posta elettronica)\b/g, 'email'],
    [/\b(numero di telefono|numero di cellulare|cellulare|cell|tel|recapito|recapiti|contatto|contatti|numero)\b/g, 'telefono'],
    [/\b(esami )?(ematochimic\w*|emato chimic\w*)\b|\besami di laboratorio\b/g, 'esami'],
    [/\b(scopo|traguardo)\b/g, 'obiettivo'], [/\b(cf|cod fiscale)\b/g, 'codice fiscale'], [/\b(bday|genetliaco)\b/g, 'compleanno'],
];

export const canonico = (testo, nomi = new Set()) => {
    const t = pulisci(testo).split(' ').map((w) => correggi(w, nomi)).join(' ');
    return SINONIMI.reduce((s, [re, con]) => s.replace(re, con), t);
};

// ---- di chi si parla ----
export const nominati = (parole, pazienti) => {
    const uguale = (w) => w && parole.some((x) => x === w || (w.length >= 5 && !NOTE.has(x) && distanza(x, w, 1) <= 1));
    const punti = pazienti.map((p) => {
        const nome = pulisci(p.nome).split(' '), cognome = pulisci(p.cognome).split(' ');
        return [p, (nome.every(uguale) ? 1 : 0) + (cognome.every(uguale) ? 2 : 0)];
    }).filter(([, v]) => v);
    const max = Math.max(0, ...punti.map(([, v]) => v));
    return punti.filter(([, v]) => v === max).map(([p]) => p);
};
export const paroleDeiNomi = (pazienti) => new Set(pazienti.flatMap((p) => pulisci(`${p.nome} ${p.cognome}`).split(' ')));

// ---- periodo ----
export const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const GIORNI = ['domenica', 'lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato'];
const NUMERI = { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, dodici: 12, quindici: 15, venti: 20, trenta: 30 };
export const numero = (s) => NUMERI[s] ?? (/^\d+$/.test(s) ? +s : null);
const UNITA = { g: 1, s: 7, m: 30, a: 365 };
const PASSATO = /\b(scors[oaie]|ultim[ie]|ieri|fa|ho visto|ho fatto|sono venut\w*|abbiamo fatto|fatte|fatti|visti|viste|fatturato|pesava|era|aveva)\b/;
const lungo = (d) => d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });

// → { da, a (escluso), detto, fascia, ora } oppure null se la frase non dice quando
export const periodo = (t) => {
    const oggi = fromKey(dateKey(new Date())), passato = PASSATO.test(t);
    const fascia = /\b(mattina|stamattina|domattina|mattino)\b/.test(t) ? [0, 13 * 60, 'mattina'] : /\bpomeriggio\b/.test(t) ? [13 * 60, 18 * 60, 'pomeriggio'] : /\b(sera|stasera|serata)\b/.test(t) ? [18 * 60, 24 * 60, 'sera'] : null;
    const o = t.match(/\b(?:alle|per le|ore) (\d{1,2})(?:[:.](\d{2}))?\b/);
    const ora = o && +o[1] < 24 ? +o[1] * 60 + +(o[2] || 0) : null;
    const fine = (da, a, detto) => ({ da, a, detto, fascia, ora });
    const giorno = (d, detto) => fine(d, addDays(d, 1), detto || lungo(d));
    const mese = (anno, m, detto) => fine(new Date(anno, m, 1), new Date(anno, m + 1, 1), detto || `a ${MESI[((m % 12) + 12) % 12]}`);
    const lun = mondayOf(oggi), y = oggi.getFullYear(), m = oggi.getMonth();
    let x;
    if ((x = t.match(/\b(?:prossim[ie]|ultim[ie]|da|negli|nei|nelle|in) (\d+|un|una|uno|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|dodici|quindici|venti|trenta) (giorn|settiman|mes|ann)\w*/))) {
        const g = numero(x[1]) * UNITA[x[2][0]];
        const indietro = /\b(ultim[ie]|da|negli)\b/.test(x[0]) && !/prossim/.test(x[0]);
        return indietro ? { ...fine(addDays(oggi, -g), addDays(oggi, 1), `negli ultimi ${g} giorni`), giorni: g } : { ...fine(oggi, addDays(oggi, g), `nei prossimi ${g} giorni`), giorni: g };
    }
    if ((x = t.match(/\b(?:tra|fra) (\d+|un|una|due|tre|quattro|cinque|sei|sette|dieci|quindici) (giorn|settiman|mes)\w*/))) return giorno(addDays(oggi, numero(x[1]) * UNITA[x[2][0]]));
    if (/\b(altro ieri|ieri l altro|avantieri|altroieri)\b/.test(t)) return giorno(addDays(oggi, -2), 'l’altro ieri');
    if (/\bieri\b/.test(t)) return giorno(addDays(oggi, -1), 'ieri');
    if (/\bdopodomani\b/.test(t)) return giorno(addDays(oggi, 2));
    if (/\b(domani|domattina)\b/.test(t)) return giorno(addDays(oggi, 1));
    if (/\b(oggi|stamattina|stasera|stamani|adesso|in giornata)\b/.test(t)) return giorno(oggi);
    if ((x = t.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?\b/))) {
        let d = new Date(x[3] ? +x[3] : y, +x[2] - 1, +x[1]);
        if (!x[3] && !passato && d < oggi) d = new Date(y + 1, +x[2] - 1, +x[1]);
        return giorno(d);
    }
    const im = MESI.findIndex((n) => new RegExp(`\\b${n}\\b`).test(t));
    if (im >= 0) {
        const anno = +(t.match(new RegExp(`${MESI[im]} (\\d{4})`))?.[1] || 0) || (passato ? (im > m ? y - 1 : y) : (im < m ? y + 1 : y));
        const g = t.match(new RegExp(`\\b(\\d{1,2}) ${MESI[im]}`));
        return g ? giorno(new Date(anno, im, +g[1])) : mese(anno, im);
    }
    if (/\b(settimana scorsa|scorsa settimana|settimana passata)\b/.test(t)) return fine(addDays(lun, -7), lun, 'la settimana scorsa');
    if (/\b(prossima settimana|settimana prossima|settimana che viene|settimana entrante)\b/.test(t)) return fine(addDays(lun, 7), addDays(lun, 14), 'la prossima settimana');
    if (/\b(weekend|fine settimana|week end)\b/.test(t)) return fine(addDays(lun, 5), addDays(lun, 7), 'nel fine settimana');
    if (/\b(questa settimana|in settimana|della settimana|la settimana)\b/.test(t)) return fine(lun, addDays(lun, 7), 'questa settimana');
    if (/\b(mese scorso|scorso mese|mese passato)\b/.test(t)) return mese(y, m - 1, 'il mese scorso');
    if (/\b(prossimo mese|mese prossimo|mese che viene)\b/.test(t)) return mese(y, m + 1, 'il mese prossimo');
    if (/\b(questo mese|del mese|nel mese|mensile)\b/.test(t)) return mese(y, m, 'questo mese');
    if (/\b(anno scorso|scorso anno|anno passato)\b/.test(t)) return fine(new Date(y - 1, 0, 1), new Date(y, 0, 1), 'l’anno scorso');
    if (/\b(quest anno|questo anno|dell anno|annuale)\b/.test(t)) return fine(new Date(y, 0, 1), new Date(y + 1, 0, 1), 'quest’anno');
    const ig = GIORNI.findIndex((n) => new RegExp(`\\b${n}\\b`).test(t));
    if (ig >= 0) return giorno(addDays(oggi, passato ? -(((oggi.getDay() - ig + 6) % 7) + 1) : ((ig - oggi.getDay() + 6) % 7) + 1));
    return fascia || ora !== null ? giorno(oggi) : null;
};
