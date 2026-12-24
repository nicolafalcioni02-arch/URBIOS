// Hacker mode — comandi per muoversi nello studio e cercare: schermate, sezioni delle impostazioni, database.
import { r } from '../testo';
import { elencoPazienti } from '../anagrafica';
import { cercaPazienti, righeAlimenti, righeEsercizi, righeRicette } from './ricerca';

const VISTE = [['aggiornamenti', /^(aggiornamenti|messaggi)$/], ['agenda', /^(agenda|calendario)$/], ['fatture', /^(fatture|fattura|contabilita|contabilità)$/], ['ricette', /^(ricette|chef|cucina|menu|menù)$/]];
const SEZIONI = [
    ['app', /\bapp\b|whatsapp/], ['profilo', /profilo/], ['fatturazione', /fatturazione/], ['documenti', /documenti|privacy/], ['agenda', /orari|agenda|visite/], ['aspetto', /aspetto|grafica/],
    ['formule', /formule/], ['dati', /dati|importa|esporta/], ['salvataggio', /salvataggio|backup/], ['sicurezza', /sicurezza|password|cifra/],
];

export const COMANDI_STUDIO = [
    {
        id: 'vai', alias: [], gruppo: 'Muoversi', uso: 'vai <agenda | fatture | ricette | aggiornamenti>', fa: 'aprire agenda, contabilità, Chef o gli aggiornamenti dei pazienti',
        esegui: ({ arg }) => {
            const v = VISTE.find(([, re]) => re.test(arg.toLowerCase()));
            return v ? { righe: [], azione: 'vista', vista: v[0], dice: `apre ${v[0]}` } : { righe: [r('Dove? Scrivi vai agenda, vai fatture, vai ricette o vai aggiornamenti.')] };
        },
    },
    {
        id: 'cerca', alias: ['trova', 'find'], gruppo: 'Muoversi', uso: 'cerca <nome, email, telefono, codice fiscale>', fa: 'cercare un paziente da un dato',
        diretto: (a) => /^\S+$/.test(a) || /@|\d{5}/.test(a),
        esegui: ({ arg, db }) => {
            const l = cercaPazienti(arg, db.pazienti || []).slice(0, 30);
            return l.length ? { righe: elencoPazienti(l, db), scelte: l.map((p) => p.id) } : { righe: [r(arg ? `Nessun paziente per «${arg}»` : 'Che cosa? Scrivi cerca seguito da un nome, email, telefono o codice fiscale.')] };
        },
    },
    { id: 'alimento', alias: ['alimenti'], gruppo: 'Cercare', diretto: (a) => !/^(per|senza|con|di|in|nel)\b/i.test(a), uso: 'alimento <nome>', fa: 'vedere i valori di un alimento', esegui: ({ arg, db }) => ({ righe: arg ? righeAlimenti(arg, db) : [r('Scrivi alimento seguito dal nome: alimento pane integrale')] }) },
    { id: 'esercizio', alias: ['esercizi'], gruppo: 'Cercare', diretto: (a) => !/^(per|senza|con|di|in|nel)\b/i.test(a), uso: 'esercizio <nome o gruppo>', fa: 'cercare un esercizio', esegui: ({ arg, db }) => ({ righe: righeEsercizi(arg, db) }) },
    { id: 'ricetta', alias: ['ricette'], gruppo: 'Cercare', diretto: (a) => !/^(per|senza|con|di|in|nel)\b/i.test(a), uso: 'ricetta [nome]', fa: 'vedere ricette e ingredienti', esegui: ({ arg, db }) => ({ righe: righeRicette(arg, db) }) },
    {
        id: 'impostazioni', alias: ['config'], gruppo: 'Schermo', uso: 'impostazioni [sezione]', fa: 'aprire le impostazioni di URBIOS',
        esegui: ({ arg }) => ({ righe: [], azione: 'impostazioni', sezione: SEZIONI.find(([, re]) => arg && re.test(arg.toLowerCase()))?.[0] }),
    },
];
