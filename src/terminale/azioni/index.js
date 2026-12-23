// Hacker mode, azioni — i comandi scritti per intero che fanno qualcosa: qui si sceglie quello giusto,
// si elencano (`comandi`) e si propongono col Tab. Una voce per comando, un file per argomento.
import { normalize } from '../../ai/foodMatcher';
import { r, sotto, tabella, no } from '../testo';
import { nonRisponde } from '../domande/limiti';
import { ANAGRAFICA } from './anagrafica';
import { AGENDA_AZIONI } from './agenda';
import { CLINICA } from './clinica';
import { FATTURE_AZIONI } from './fatture';
import { DIETA } from './dieta';
import { ALLENAMENTO_AZIONI } from './allenamento';
import { CALCOLI } from './calcoli';
import { NUTRIENTI } from './nutrienti';
import { PASTI_AZIONI } from './pasti';
import { SOSTITUTI } from './sostituti';
import { ALIMENTI } from './alimenti';
import { LIBRERIE } from './librerie';
import { PROGRAMMA } from './programma';
import { STUDIO_AZIONI } from './studio';
import { SCHERMO } from './schermo';
import { az, leggo, trovaPaziente } from './comune';

export const GRUPPI = [
    ['anagrafica', 'Dati del paziente e contatti', ANAGRAFICA],
    ['agenda', 'Appuntamenti', AGENDA_AZIONI],
    ['visite', 'Visite, parametri, esami, documenti', CLINICA],
    ['fatture', 'Fatture', FATTURE_AZIONI],
    ['dieta', 'Piano alimentare', DIETA],
    ['pasti', 'Copiare, spostare, scambiare giorni e pasti; quantità; lista della spesa', PASTI_AZIONI],
    ['sostituti', 'Sostituti degli alimenti del piano', SOSTITUTI],
    ['alimenti', 'Archivio alimenti: nuovi, correzioni, categorie', ALIMENTI],
    ['allenamento', 'Schede e massimali', ALLENAMENTO_AZIONI],
    ['programma', 'Settimane, superserie, progressioni e conti della scheda', PROGRAMMA],
    ['librerie', 'Pasti e ricette salvati, libro delle diete e delle schede, database esercizi', LIBRERIE],
    ['studio', 'Orari, durate, sedi e listino', STUDIO_AZIONI],
    ['calcoli', 'Conti e conversioni', CALCOLI],
    ['nutrienti', 'Vitamine, minerali, grassi di pasti, giorni, settimana, sostituti, alimenti', NUTRIENTI],
    ['schermo', 'Terminale, ricerche, esportazioni', SCHERMO],
];

// «comandi», «comandi dieta»: l'elenco, una riga per comando, da toccare
const elencoComandi = (quale) => {
    const g = quale && GRUPPI.find(([id]) => id.startsWith(normalize(quale)));
    if (!g) {
        return { righe: [r(`${QUANTI} comandi. Scegli un argomento:`, 'acc'), { t: '', prova: GRUPPI.map(([id]) => `comandi ${id}`) }, ...tabella([['argomento', 'che cosa', 'quanti'], ...GRUPPI.map(([id, nome, l]) => [id, nome, l.length])]), sotto('aiuto  per i comandi di base · domande  per chiedere a parole')] };
    }
    const [id, nome, l] = g;
    const righe = tabella([['scrivi', 'che cosa fa'], ...l.map((a) => [a.uso, a.fa])]);
    return { righe: [r(nome.toUpperCase(), 'acc'), ...righe.map((x, i) => (i ? { ...x, [l[i - 1].leggi ? 'cmd' : 'metti']: l[i - 1].uso } : x)), sotto(id === 'anagrafica' || id === 'visite' || ['dieta', 'pasti', 'sostituti', 'allenamento', 'programma'].includes(id) ? 'Servono un paziente aperto, oppure «di <nome>» in coda. Ogni riga è un esempio: cambia i valori.' : 'Ogni riga è un esempio: cambia i valori.'), sotto('Toccando una riga che scrive, l’esempio va sulla riga di comando: lo correggi e premi Invio.')] };
};
const ELENCO = leggo(/^(?:comandi|tutti i comandi)(?: (\S+))?$/i, 'comandi', 'l’elenco di tutti i comandi', (m) => elencoComandi(m[1]));
// i dati dello studio passano per primi: «indirizzo studio: …» non è l’indirizzo del paziente
const TUTTE = [ELENCO, ...STUDIO_AZIONI, ...GRUPPI.filter((g) => g[2] !== STUDIO_AZIONI).flatMap((g) => g[2])];
export const QUANTI = TUTTE.length;
export const TUTTI_I_COMANDI = TUTTE;

const DOMANDA = /^(puoi|potresti|riesci|mi puoi|posso|si pu[oò]|dove|come|quali|quale|qual|quant\w*|chi|quando|che|cosa|perch[eé]|hai|ho|c['’]è|ci sono)(?![a-zà-ù])/i;

// riga → esito, o null se non è uno di questi comandi
export const azione = (testo, ctx) => {
    const t = testo.replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '');
    const domanda = /\?$/.test(t) || DOMANDA.test(t);
    const frase = t.replace(/\s*\?$/, '');
    // valutazioni e indicazioni non le legge nessun comando: le rifiuta domande/limiti
    const fuori = nonRisponde(normalize(frase));
    for (const a of TUTTE) {
        if ((domanda && !a.leggi) || (fuori && a.leggi)) continue;
        let riga = frase, c = ctx;
        // «telefono di Pino»: vale per Pino anche con un altro paziente aperto
        if (!a.libero) {
            const coda = frase.match(/^(.+?) (?:di|a|per) ([^\d].*)$/i);
            const chi = coda && a.re.test(coda[1]) ? trovaPaziente(coda[2], ctx.db) : null;
            if (chi) { riga = coda[1]; c = { ...ctx, p: chi }; }
        }
        const mezzo = !a.libero && c === ctx && frase.match(/^(.+?) di ([a-zà-ù'’]+(?: [a-zà-ù'’]+)?) ((?=\S*[\d@])\S.*)$/i);
        const suo = mezzo && a.re.test(`${mezzo[1]} ${mezzo[3]}`) ? trovaPaziente(mezzo[2], ctx.db) : null;
        if (suo) { riga = `${mezzo[1]} ${mezzo[3]}`; c = { ...ctx, p: suo }; }
        const m = riga.match(a.re);
        if (!m) continue;
        if (a.p && !c.p) {
            if (a.vago) continue;
            return { righe: [no('Prima apri un paziente: apri <nome>'), sotto(`oppure: ${frase} di <nome>`)] };
        }
        const esito = a.fai(m, c);
        if (esito) return c !== ctx && esito.apri === undefined ? { ...esito, pid: c.p.id } : esito;
    }
    return null;
};

// Tab: i comandi che cominciano come ciò che è scritto
export const proposte = (testo) => {
    const q = normalize(testo);
    return q.length < 3 ? [] : TUTTE.filter((a) => normalize(a.uso).startsWith(q)).slice(0, 6).map((a) => ({ riga: a.uso, nome: a.uso, spiega: a.fa }));
};
export { az };
