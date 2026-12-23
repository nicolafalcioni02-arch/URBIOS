// Hacker mode — accesso, sicurezza e privacy. Ogni voce: [che cosa riconosce, la risposta]. Vince la prima.
import { di, non, DOCS, chi, daFirmare, persona, con, statoDoc, r, nomePaziente } from './comune';

const DA_SOLO = 'è di una persona sola e lavora in locale: non ci sono account, ruoli né collaboratori';
const [INCARICO, PRIVACY] = DOCS;

const privacy = (c) => {
    const p = persona(c);
    if (p) return con([r(`${nomePaziente(p)} · ${PRIVACY.label.toLowerCase()}: ${statoDoc(p, PRIVACY)}`), r(`${INCARICO.label.toLowerCase()}: ${statoDoc(p, INCARICO)}`)], ['I testi: impostazioni documenti'], [`stampa il consenso di ${nomePaziente(p)}`, 'impostazioni documenti']);
    return di('Il consenso privacy si segue nella cartella di ogni paziente (da consegnare, consegnato, firmato).', ['I testi dell’informativa stanno in Documenti e privacy'], ['impostazioni documenti']);
};
const salvataggio = (c) => di(
    `${/notturn/.test(c.body) ? 'URBIOS non fa un backup notturno. ' : ''}${c.archivio?.demo ? 'Questa è la demo: non si salva niente.' : c.archivio?.daSalvare ? 'Ci sono modifiche non ancora salvate nel file.' : 'Non ci sono modifiche in attesa di salvataggio.'}`,
    ['Con Chrome o Edge il salvataggio automatico scrive l’archivio e una copia di riserva'],
    ['salva', 'impostazioni salvataggio'],
);

export const ACCESSO = [
    [/\bsessione (e )?attiva\b/, () => di('L’archivio è aperto su questo dispositivo.', ['Non ci sono sessioni né accessi: si chiude con esci'], ['salva'])],
    [/\butente\b.*\bcollegat/, (c) => { const u = c.db.utente || {}; const n = [u.nome, u.cognome].filter(Boolean).join(' '); return di(n ? `Profilo dell’archivio: ${n}${u.professione ? `, ${u.professione}` : ''}.` : 'Nel profilo non c’è ancora un nome.', ['URBIOS non ha login: il profilo è quello di chi usa l’archivio'], ['impostazioni profilo']); }],
    [/\b(ruoli|permessi|amministratore)\b/, () => di(`URBIOS ${DA_SOLO}.`)],
    [/\b(registro|log)\b.*\baccess|\baccessi\b.*\b(giorni|anomal)|\breport\b.*\baccess/, () => non('tiene un registro degli accessi', ['Non ci sono account: chi apre il file con la password entra'])],
    [/\bpassword\b.*\bscad/, () => di('La password dell’archivio non scade.', ['Si mette e si cambia in Sicurezza e archivio'], ['impostazioni sicurezza'])],
    [/\b(due fattori|2fa|autenticazione)\b/, () => non('ha l’autenticazione a due fattori', ['L’archivio si può cifrare con password e codice di recupero'], ['impostazioni sicurezza'])],
    [/\bsessioni\b/, () => non('ha sessioni su altri dispositivi', ['Il collegamento con l’app del paziente sta in Connettività'], ['impostazioni connettivita'])],
    [/\btrattament/, () => non('tiene un registro dei trattamenti', ['I testi di informativa e incarico stanno in Documenti e privacy'], ['impostazioni documenti'])],
    [/\b(marketing)\b/, () => non('ha un consenso marketing', ['Ci sono due documenti per paziente: lettera di incarico e informativa privacy'])],
    [/\brevoc\w*\b.*\bconsens|\bconsens\w*\b.*\brevoc/, () => non('ha un campo per la revoca di un consenso', ['Si può scrivere come nota: apri <nome>, poi nota consenso revocato il …'])],
    [/\b(documenti|consens\w*)\b.*\b(scadenza|scadut\w*|in scadenza)\b.*\bprivacy\b|\bprivacy\b.*\bscad|\bconsens\w*\b.*\bscadut/, (c) => chi(daFirmare(c, [PRIVACY]), 'I consensi in URBIOS non scadono. Informativa privacy non ancora firmata', 'I consensi in URBIOS non scadono, e l’informativa privacy risulta firmata da tutti.', 'informativa', (p) => statoDoc(p, PRIVACY))],
    [/\b(log|registro|storico)\b.*\bmodifiche\b|\bchi ha modificato\b|\bchi ha scaricato\b/, () => non('registra chi modifica o scarica', ['Lavora una persona sola. Lo storico è quello delle visite; annulla toglie le ultime scritture di adesso'])],
    [/\bbackup\b.*\b(notturn|riuscit|ultimo|esito)|\b(esito|ultimo)\b.*\bbackup\b/, salvataggio],
    [/\bbackup\b/, () => di('Il backup è il file dell’archivio: salva lo scrive adesso.', ['Con Chrome o Edge c’è anche la copia di riserva automatica'], ['salva', 'impostazioni salvataggio'])],
    [/\bripristin\w*\b.*\b(data|ultimo)|\b(data|ultimo)\b.*\bripristin/, () => non('segna la data dei ripristini', ['Per tornare a una copia si riapre quel file dall’inizio'])],
    [/\bconservazione\b/, () => non('ha una durata di conservazione da impostare', ['I dati restano nel file finché non si tolgono'])],
    [/\bcartell\w*\b.*\b(condivis\w*|team|fatture|proprietario)\b|\b(revoca\w*)\b.*\baccesso\b|\bcollaboratore\b|\baccesso alla cartella\b/, () => di(`URBIOS ${DA_SOLO}.`, ['Non ci sono cartelle condivise'])],
    [/\bpolicy\b|\binformativa\b.*\bstudio\b/, () => di('Il testo dell’informativa privacy dello studio si scrive in Documenti e privacy.', [], ['impostazioni documenti'])],
    [/^(?!.*\bstamp).*(\bprivacy\b|\bconsens\w*\b.*\b(cliente|paziente)\b)/, privacy],
];
