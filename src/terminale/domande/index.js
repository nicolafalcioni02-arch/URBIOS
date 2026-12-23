// Hacker mode — domande a parole: si capisce la frase (capire.js), poi risponde la prima regola che la riconosce.
// Nessuna AI e nessuna rete; solo lettura. `ultimo` ricorda la domanda precedente, per i seguiti ("e domani?", "e Giulia?").
import { canonico, nominati, paroleDeiNomi, periodo, pulisci } from './capire';
import { misuraDi } from './misure';
import { nonRisponde } from './limiti';
import { STAMPA } from './stampa';
import { STUDIO } from '../studio';
import { GIUDIZIO, PERSONA, RIEPILOGO } from './persona';
import { INSIEME } from './insieme';
import { AGENDA } from './agenda';
import { FATTURE, VARIE_PRIMA } from './varie';
import { ARGOMENTI } from './esempi';
import { r, sotto } from '../testo';

const [ORARI, ANNULLATI, LIBERO, APPUNTAMENTI] = AGENDA;
const PERSONA_AGENDA = PERSONA.filter((x) => x.id === 'appuntamenti-paziente');
// vince la prima: le precise sopra, le generiche sotto
const REGOLE = [
    STUDIO, GIUDIZIO, STAMPA, ...VARIE_PRIMA, ORARI,
    ...PERSONA_AGENDA, ANNULLATI, LIBERO,
    ...INSIEME.slice(0, 4), FATTURE,
    ...INSIEME.slice(4),
    APPUNTAMENTI,
    ...PERSONA.filter((x) => x.id !== 'appuntamenti-paziente'),
    RIEPILOGO,
];

const INIZI = /^(puoi|potresti|riesci|filtra\w*|esporta\w*|genera\w*|qual|quale|quali|quant\w*|qnt|chi|quando|che|come|cosa|dove|da quando|da quanto|ho|hai|c e|ci sono|qualcuno|mostra\w*|dimmi|elenca\w*|dammi|fammi|cerca|trova|parlami|sono|a che|a chi|in che|si puo|posso|voglio|vorrei|devo|ciao|salve|buongiorno|buonasera|grazie|aiutami)\b/;
export const isDomanda = (t) => {
    const n = pulisci(t);
    if (/^(nota|echo|ai)\b/.test(n)) return false; // il testo che segue è libero, anche con il punto di domanda
    if (/^(m|misura|nuovo|crea|prenota|app)\b/.test(n) && !/\?\s*$/.test(t)) return false;
    return /\?\s*$/.test(t) || INIZI.test(n) || /\bchiama(no)?\b/.test(n);
};

const analizza = (testo, { db, p, ultimo, archivio }) => {
    const pazienti = db.pazienti || [];
    const grezzo = pulisci(testo);
    const chi = nominati(grezzo.split(' '), pazienti);
    const t = canonico(testo, paroleDeiNomi(pazienti));
    const collettivo = /^(chi(?! e\b)|quali|quanti (pazienti|uomini|donne)|elenca|a chi|qualcuno|c e qualcuno)\b|\b(pazienti|uomini|donne|maschi|femmine)\b/.test(t);
    return { db, p, ultimo, archivio, originale: testo, grezzo, t, chi, collettivo, per: periodo(t), mis: misuraDi(t, db.rangeEmato) };
};

const trovata = (c) => REGOLE.find((x) => x.se(c));
const conEsito = (regola, c) => {
    const esito = regola.fai(c);
    const pid = esito.pid || (c.chi.length === 1 ? c.chi[0].id : undefined) || c.ultimo?.pid;
    return { ...esito, dice: esito.dice || 'risponde alla domanda', ricorda: { testo: c.grezzo, id: regola.id, pid, attesa: !!esito.attesa } };
};

// "e Giulia?", "e domani?", "e la vita?", "e lui?": si riprende la domanda di prima cambiando solo ciò che è nuovo
const seguito = (testo, ctx) => {
    const resto = pulisci(testo).replace(/^(e|ed|invece|ma)\s+/, '').replace(/^(per|di|a|la|il|lo)\s+/, '');
    const prima = ctx.ultimo;
    const c = analizza(resto, ctx);
    const vecchia = REGOLE.find((x) => x.id === prima.id);
    if (!vecchia) return null;
    const prec = analizza(prima.testo, ctx);
    const soloChi = c.chi.length && !c.mis && !c.per && c.t.split(' ').length <= 3;
    if (soloChi) return conEsito(vecchia, { ...prec, chi: c.chi, collettivo: false, ultimo: prima });
    if (c.per && !c.mis && c.t.split(' ').length <= 4) return conEsito(vecchia, { ...prec, chi: c.chi.length ? c.chi : prec.chi, per: c.per, ultimo: prima });
    const prefisso = c.chi.length ? c : { ...c, chi: (ctx.db.pazienti || []).filter((x) => x.id === prima.pid), collettivo: false };
    const nuova = trovata(prefisso);
    return nuova && nuova.id !== 'riepilogo' ? conEsito(nuova, prefisso) : null;
};

export const rispondiDomanda = (testo, ctx) => {
    const n = pulisci(testo);
    if (ctx.ultimo && /^(e|ed|invece)\s+/.test(n) && !nonRisponde(n)) {
        const s = seguito(testo, ctx);
        if (s) return s;
    }
    let c = analizza(testo, ctx);
    // "lui", "lei", "suo": la persona di prima
    if (!c.chi.length && ctx.ultimo?.pid && /\b(lui|lei|suo|sua|suoi|sue)\b/.test(c.t)) c = { ...c, chi: (ctx.db.pazienti || []).filter((x) => x.id === ctx.ultimo.pid), collettivo: false };
    const regola = trovata(c);
    return regola ? conEsito(regola, c) : null;
};

// dopo "Di chi?" basta il nome: si riprende la domanda lasciata a metà
export const riprendi = (paziente, ctx) => {
    const regola = ctx.ultimo?.attesa && REGOLE.find((x) => x.id === ctx.ultimo.id);
    return regola ? conEsito(regola, { ...analizza(ctx.ultimo.testo, ctx), chi: [paziente], collettivo: false }) : null;
};

// "stampa…", "crea una dieta…": richieste da riconoscere prima di comandi e misure (non creano pazienti né scrivono)
export const isRichiesta = (testo, { db }) => {
    const t = canonico(testo, paroleDeiNomi(db.pazienti || []));
    return /\b(stamp\w*|pdf)\b/.test(t) && !/^(nota|echo|ai)\b/.test(t)
        || /^(crea\w*|fai|fammi(?! vedere)|prepara\w*|compila\w*|modifica\w*|cambia|aggiorna\w*|elimina\w*|cancella\w*|togli|rimuovi|sposta|disdici|invia\w*|manda\w*|spedisci|esporta\w*)\b.*\b(dieta|scheda|fattura|appuntamenti|anagrafica)\b/.test(t);
};

// ---- esempi: per argomento, per non riempire lo schermo ----
const nomeEsempio = ({ db, p }) => (p || db.pazienti?.[0])?.nome || 'Mario';
const con = (d, ctx) => d.replace(/\{n\}/g, nomeEsempio(ctx));
export const tutteLeDomande = (ctx) => ARGOMENTI.flatMap((a) => a.domande.map(([id, d]) => ({ argomento: a.id, id, testo: con(d, ctx) })));

export const elencoDomande = (ctx) => {
    const quale1 = pulisci(ctx.arg || '');
    const scelti = quale1 === 'tutte' ? ARGOMENTI : ARGOMENTI.filter((a) => quale1 && (a.id.startsWith(quale1) || pulisci(a.nome).includes(quale1)));
    if (scelti.length) return [...scelti.flatMap((a) => [r(a.nome.toUpperCase(), 'acc'), { t: '', prova: a.domande.map(([, d]) => con(d, ctx)) }]), sotto('Tocca una domanda o scrivila a modo tuo')];
    const n = ARGOMENTI.reduce((s, a) => s + a.domande.length, 0);
    return [
        r(`${n} esempi. Scegli un argomento:`, 'acc'),
        { t: '', prova: [...ARGOMENTI.map((a) => `domande ${a.id}`), 'domande tutte'] },
        sotto('Puoi dirlo come ti viene: con refusi e abbreviazioni, e poi “e domani?”, “e Giulia?”, “e lui?”'),
    ];
};

export const suggerisciDomande = (riga, ctx) => {
    const n = pulisci(riga);
    if (n.length < 3 || /^(nota|echo|ai|m|misura|nuovo|crea|prenota|app|domande|faq|aiuto|apri|cd)\b/.test(n) || !(INIZI.test(n) || n.includes(' '))) return [];
    const scritte = n.split(' ');
    return tutteLeDomande(ctx).filter((d) => { const x = pulisci(d.testo).split(' '); return scritte.every((s) => x.some((y) => y.startsWith(s))); })
        .slice(0, 5).map((d) => ({ riga: d.testo, nome: d.testo, spiega: d.argomento }));
};
