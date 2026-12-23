// Hacker mode, azioni — i dati della persona: si scrivono, si leggono, si cancellano; lo stato del percorso, i contatti.
import { leggiNascita } from '../testo';
import { az, azP, conferma, dire, errore, fa, giornoBreve, leggo, nomePaziente, r, scriviP, sotto, trovaPaziente } from './comune';

const libero = (v) => v.trim();
const cifre = (v) => (v.replace(/\D/g, '').length >= 5 && /^[+\d\s./-]+$/.test(v) ? v.trim() : null);
// [chiave, come si scrive, nome per esteso, esempio, controllo, errore]
const CAMPI = [
    ['cellulare', 'telefono|cellulare|cell|numero di telefono', 'telefono', 'telefono 333 1234567', cifre, 'Il telefono è fatto di numeri'],
    ['email', 'email|e-mail|mail|posta', 'email', 'email giulia@esempio.it', (v) => (/^\S+@\S+\.\S+$/.test(v) ? v.toLowerCase() : null), 'Non è un indirizzo email'],
    ['indirizzo', 'indirizzo', 'indirizzo', 'indirizzo via Roma 1', libero],
    ['citta', 'città|citta|comune', 'città', 'città Milano', libero],
    ['cap', 'cap', 'CAP', 'cap 20100', (v) => (/^\d{5}$/.test(v) ? v : null), 'Il CAP ha 5 cifre'],
    ['cf', 'codice fiscale|cf', 'codice fiscale', 'codice fiscale CNTGLI97C49F205X', (v) => (/^[a-z0-9]{11}([a-z0-9]{5})?$/i.test(v.replace(/\s/g, '')) ? v.replace(/\s/g, '').toUpperCase() : null), 'Il codice fiscale ha 16 caratteri'],
    ['professione', 'professione|lavoro|mestiere', 'professione', 'professione insegnante', libero],
    ['dataNascita', 'data di nascita|compleanno|nato il|nata il', 'data di nascita', 'data di nascita 9/3/1997', leggiNascita, 'Scrivi la data così: 9/3/1997'],
    ['luogoNascita', 'luogo di nascita|nato a|nata a', 'luogo di nascita', 'luogo di nascita Bergamo', libero],
    ['provinciaNascita', 'provincia di nascita|provincia', 'provincia di nascita', 'provincia BG', (v) => (/^[a-z]{2}$/i.test(v) ? v.toUpperCase() : null), 'La provincia è di due lettere'],
    ['sesso', 'sesso', 'sesso', 'sesso F', (v) => (/^[mf]$/i.test(v) ? v.toUpperCase() : /^maschi/i.test(v) ? 'M' : /^femmin/i.test(v) ? 'F' : null), 'Scrivi M o F'],
    ['statoCivile', 'stato civile', 'stato civile', 'stato civile coniugata', libero],
    ['obiettivo', 'obiettivo', 'obiettivo', 'obiettivo correre 10 km', libero],
    ['patologie', 'patologie|patologia', 'patologie', 'patologie celiachia', libero],
    ['farmaci', 'farmaci|farmaco', 'farmaci', 'farmaci ferro', libero],
    ['allergie', 'allergie|allergia|intolleranze|intolleranza', 'allergie', 'allergie nichel', libero],
    ['anamnesi_familiare', 'anamnesi familiare|familiarità|familiarita', 'anamnesi familiare', 'anamnesi familiare madre ipotiroidea', libero],
    ['note', 'note paziente|note anagrafiche|annotazione paziente', 'note in anagrafica', 'note paziente preferisce il mattino', libero],
    ['professionista', 'professionista|seguito da', 'professionista che lo segue', 'professionista dott.ssa Bianchi', libero],
];
const ART = "(?:(?:il |la |le |i |l'|l’)(?:sua |suo )?)?";
const mostraValore = (k, v) => (k === 'dataNascita' && v ? giornoBreve(v) : String(v || '').trim() || 'non scritto');
const leggoCampo = (p, k, nome) => dire(r(`${nomePaziente(p)} · ${nome}: ${mostraValore(k, p[k])}`));

const perCampo = CAMPI.flatMap(([k, come, nome, esempio, pulisci, sbaglio]) => [
    azP(new RegExp(`^(?:(?:imposta|modifica|cambia|aggiorna|scrivi|metti|salva) ${ART})?(?:${come})\\s*[:=]?\\s+(?!di )(.+)$`, 'i'), esempio, `scrivere: ${nome}`, (m, c) => {
        if (trovaPaziente(m[1], c.db)) return leggoCampo(trovaPaziente(m[1], c.db), k, nome);
        const v = pulisci(m[1].trim());
        if (v === null || v === '') return errore(sbaglio, `per esempio: ${esempio}`);
        const prima = String(c.p[k] || '').trim();
        return scriviP(c.p, { ...c.p, [k]: v }, nome, `${nomePaziente(c.p)} · ${nome}: ${mostraValore(k, v)}`, prima ? [`prima: ${mostraValore(k, c.p[k])}`] : []);
    }, { libero: k === 'note' }),
    azP(new RegExp(`^(?:(?:mostra|vedi|dimmi|leggi) ${ART})?(?:${come})$`, 'i'), come.split('|')[0], `leggere: ${nome}`, (m, c) => leggoCampo(c.p, k, nome), { leggi: true }),
    azP(new RegExp(`^(?:cancella|togli|rimuovi|elimina|svuota) ${ART}(?:${come})$`, 'i'), `cancella ${come.split('|')[0]}`, `cancellare: ${nome}`, (m, c) => (
        String(c.p[k] || '').trim() ? scriviP(c.p, { ...c.p, [k]: '' }, nome, `Cancellato: ${nome} di ${nomePaziente(c.p)}`, [`c’era: ${mostraValore(k, c.p[k])}`]) : dire(sotto(`${nomePaziente(c.p)}: ${nome} non scritto`))
    )),
]);

// si aggiunge a ciò che c'è, senza cancellarlo
const aggiunte = [['allergie', 'allergia|intolleranza', 'aggiungi allergia lattosio'], ['patologie', 'patologia', 'aggiungi patologia emicrania'], ['farmaci', 'farmaco', 'aggiungi farmaco vitamina D'], ['obiettivo', 'obiettivo', 'aggiungi obiettivo dormire di più'], ['note', 'nota paziente', 'aggiungi nota paziente porta il diario']]
    .map(([k, come, esempio]) => azP(new RegExp(`^aggiungi (?:(?:un |una |l’|l')?)(?:${come}) (.+)$`, 'i'), esempio, `aggiungere in coda: ${k === 'note' ? 'note in anagrafica' : k}`, (m, c) => {
        const prima = String(c.p[k] || '').trim().replace(/[.;,]+$/, '');
        const dopo = !prima || /^(nessun\w*|no|niente|nulla)$/i.test(prima) ? m[1] : `${prima}; ${m[1]}`;
        return scriviP(c.p, { ...c.p, [k]: dopo }, k, `${nomePaziente(c.p)} · ${k === 'note' ? 'note' : k}: ${dopo}`);
    }, { libero: true }));

const rinomina = [
    azP(/^rinomina(?: il)? paziente (?:in )?(\S+) (.+)$/i, 'rinomina paziente Giulia Conti Rossi', 'cambiare nome e cognome', (m, c) => scriviP(c.p, { ...c.p, nome: m[1], cognome: m[2] }, 'nome', `Ora è ${m[1]} ${m[2]}`, [`prima: ${nomePaziente(c.p)}`]), { libero: true }),
    azP(/^(nome|cognome) (?!di )(\S+(?: \S+)?)$/i, 'cognome Conti Rossi', 'correggere nome o cognome', (m, c) => {
        const k = m[1].toLowerCase();
        return scriviP(c.p, { ...c.p, [k]: m[2] }, k, `${k}: ${m[2]}`, [`prima: ${c.p[k]}`]);
    }, { libero: true }),
];

const STATI = [['Attivo', /^(?:riattiva|segna (?:come )?attivo)(?: il)?(?: paziente| percorso)?$/i, 'riattiva'], ['In pausa', /^(?:metti )?in pausa(?: il)?(?: paziente| percorso)?$|^sospendi(?: il)?(?: paziente| percorso)$/i, 'metti in pausa'],
    ['Concluso', /^(?:concludi|chiudi il percorso|termina)(?: il)?(?: percorso| paziente)?$/i, 'concludi percorso'], ['Archiviato', /^archivia(?: il)?(?: paziente)?$/i, 'archivia paziente']];
const cambiaStato = (p, stato) => ((p.status || 'Attivo') === stato ? dire(sotto(`${nomePaziente(p)} è già: ${stato}`)) : scriviP(p, { ...p, status: stato }, 'stato', `${nomePaziente(p)} · stato: ${stato}`, [`prima: ${p.status || 'Attivo'}`]));
const stati = STATI.map(([stato, re, uso]) => azP(re, uso, `stato del percorso: ${stato}`, (m, c) => cambiaStato(c.p, stato)));

const elencoStato = [['archiviati', 'Archiviato'], ['in pausa', 'In pausa'], ['conclusi', 'Concluso'], ['attivi', 'Attivo']].map(([come, stato]) =>
    leggo(new RegExp(`^(?:pazienti |elenco |mostra (?:i )?(?:pazienti )?)?${come === 'in pausa' ? 'sospesi|pazienti in pausa|elenco in pausa' : come}$`, 'i'), come === 'in pausa' ? 'pazienti in pausa' : `pazienti ${come}`, `elenco: ${come}`, (m, c) => {
        const l = (c.db.pazienti || []).filter((p) => (p.status || 'Attivo') === stato);
        return l.length ? { righe: [r(`Stato «${stato}»: ${l.length}`, 'acc'), { t: '', prova: l.slice(0, 40).map((p) => `apri ${nomePaziente(p)}`) }] } : dire(sotto(`Nessun paziente con stato «${stato}»`));
    }));

const stato = [
    azP(/^stato (attivo|attiva|concluso|conclusa|in pausa|archiviato|archiviata)$/i, 'stato attivo', 'scegliere lo stato del percorso', (m, c) => cambiaStato(c.p, /^att/i.test(m[1]) ? 'Attivo' : /^conc/i.test(m[1]) ? 'Concluso' : /^arch/i.test(m[1]) ? 'Archiviato' : 'In pausa')),
    azP(/^stato(?: del)?(?: paziente| percorso)?$/i, 'stato', 'vedere lo stato del percorso', (m, c) => dire(`${nomePaziente(c.p)} · stato: ${c.p.status || 'Attivo'}`), { leggi: true }),
    az(/^(?:elimina|cancella) (?:il )?paziente(?: (.+))?$/i, 'elimina paziente', 'togliere un paziente dall’archivio (chiede conferma)', (m, c) => {
        const p = m[1] ? trovaPaziente(m[1], c.db) : c.p;
        if (!p) return errore(m[1] ? `Non trovo «${m[1]}» (o sono più di uno)` : 'Quale paziente? apri <nome>, poi elimina paziente');
        const n = (p.visite || []).length;
        return conferma({ righe: [r(`Eliminato ${nomePaziente(p)}`, 'ok'), sotto('annulla  per riaverlo')], dice: `elimina ${nomePaziente(p)}: chiede conferma`, scrivi: { lista: 'pazienti', id: p.id, prima: p, dopo: undefined, testo: `eliminazione di ${nomePaziente(p)}` }, apri: null },
            `Elimino ${nomePaziente(p)} dall’archivio?`, `Se ne vanno anche ${n} visite, diete, schede e documenti. Si può annullare finché non esci.`);
    }),
];

// contatti: si apre il programma di posta o il telefono del computer, l'invio resta a te
const contatto = (re, uso, faCosa, schema, campo, nome) => az(re, uso, faCosa, (m, c) => {
    const p = m[1] ? trovaPaziente(m[1], c.db) : c.p;
    if (!p) return m[1] ? null : errore('Chi? Apri prima un paziente');
    const v = String(p[campo] || '').trim();
    if (!v) return errore(`${nomePaziente(p)}: ${nome} non scritto`, `scrivi: ${nome} …`);
    return { righe: [r(`${nomePaziente(p)} · ${v}`), { t: 'Tocca per aprire:', tono: 'muted', link: [[uso.split(' ')[0], `${schema}:${campo === 'email' ? v : v.replace(/[^+\d]/g, '')}`]] }] };
});
const contatti = [
    contatto(/^(?:chiama|telefona a)(?: (.+))?$/i, 'chiama', 'chiamare il paziente', 'tel', 'cellulare', 'telefono'),
    contatto(/^sms(?: a)?(?: (.+))?$/i, 'sms', 'scrivere un SMS', 'sms', 'cellulare', 'telefono'),
    contatto(/^(?:scrivi|manda|invia)(?: una)? (?:e-?mail|mail)(?: a (.+))?$/i, 'scrivi email', 'aprire un’email al paziente', 'mailto', 'email', 'email'),
];

const copie = [['telefono', 'cellulare'], ['email', 'email'], ['codice fiscale', 'cf'], ['indirizzo', 'indirizzo'], ['nome', null]].map(([nome, k]) =>
    azP(new RegExp(`^copia (?:(?:il |la |l['’])?)${nome}$`, 'i'), `copia ${nome}`, `copiare negli appunti: ${nome}`, (m, c) => {
        const v = k === null ? nomePaziente(c.p) : k === 'indirizzo' ? [c.p.indirizzo, c.p.cap, c.p.citta].filter(Boolean).join(' ') : String(c.p[k] || '').trim();
        return v ? fa('copia', `copia ${nome}`, { copia: v }) : errore(`${nomePaziente(c.p)}: ${nome} non scritto`);
    }, { leggi: true }));

export const ANAGRAFICA = [...perCampo, ...aggiunte, ...rinomina, ...stati, ...elencoStato, ...stato, ...contatti, ...copie];
