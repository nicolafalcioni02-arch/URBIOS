// Hacker mode — le domande sullo studio («puoi…», «dove…», «quali account…»): si risponde con i dati,
// o dicendo dove si fa, o che URBIOS non lo fa. Solo lettura: da una domanda non parte nessuna azione.
import { pulisci } from '../domande/capire';
import { ACCESSO } from './accesso';
import { ANAGRAFICHE } from './anagrafiche';
import { CALENDARIO } from './calendario';
import { DOCUMENTI } from './documenti';
import { ALIMENTAZIONE } from './alimentazione';
import { ALLENAMENTO } from './allenamento';
import { MISURAZIONI } from './misurazioni';
import { SOLDI } from './soldi';
import { VARIE } from './varie';

// l'ordine conta: le voci precise di un tema stanno prima di quelle generiche di un altro
const VOCI = [...ANAGRAFICHE, ...DOCUMENTI, ...ALIMENTAZIONE, ...ALLENAMENTO, ...CALENDARIO, ...MISURAZIONI, ...SOLDI, ...ACCESSO, ...VARIE];

const INIZIO = /^(puoi|potresti|riesci a|mi puoi|si puo|posso|dove|come (faccio|si|posso)|quali|quale|qual e|filtra\w*|esporta\w*|genera\w*|mostrami (la|le|i|gli|il) (log|registro|lista d|fascia))\b/;
const corpo = (t) => t.replace(/-/g, ' ').replace(/^(mi )?(puoi|potresti|riesci a|si puo|posso)\s+/, '').replace(/^mostrar(mi|e)\b/, 'mostra')
    .replace(/\bclienti\b/g, 'pazienti').replace(/\bcliente\b/g, 'paziente');

export const STUDIO = {
    id: 'studio',
    se: (c) => {
        if (!INIZIO.test(c.grezzo)) return false;
        const body = corpo(c.grezzo);
        const voce = VOCI.find(([re]) => re.test(body));
        if (voce) { c.voce = voce[1]; c.body = body; }
        return !!voce;
    },
    fai: (c) => c.voce({ ...c, testo: c.originale || c.grezzo, t: c.t }),
};
export const corpoDi = (testo) => corpo(pulisci(testo));
