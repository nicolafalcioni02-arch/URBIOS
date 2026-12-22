// Rotta — ponte con un'AI esterna, a mano (copia e incolla). Nessuna rete, spento finché non lo si accende.
// Serve a due cose sole: una domanda generale di studio, oppure riscrivere un testo generico. Del paziente non esce NIENTE:
// il pacchetto non riceve nemmeno i suoi dati, e il paziente entra qui solo per controllare che nel testo non ci sia qualcosa che gli appartiene.
// La risposta rientra come appunto di testo (logic/memoria.js, salvaAppunto): non tocca piani, schede o calcoli.
import { redactText } from '../../ai/promptBuilder';
import { normalize } from '../../ai/foodMatcher';

export const USI = [
    { id: 'studio', nome: 'Domanda generale di studio', esempio: 'Quali sono le differenze tra le equazioni per la massa grassa da pliche e su quali popolazioni sono state ricavate?', intro: 'Rispondi a una domanda generale di studio. Non riguarda una persona: non chiedere dati personali e non dare indicazioni su un singolo caso. Cita le fonti (autori e anno) e scrivi dove le fonti non concordano.' },
    { id: 'testo', nome: 'Riscrivere un testo', esempio: 'Come si pesano gli alimenti: a crudo, al netto degli scarti, senza condimento.', intro: 'Riscrivi il testo qui sotto in italiano semplice e breve. Non aggiungere informazioni, numeri o indicazioni che non ci sono già.' },
];

// Si accetta solo un testo generico. Restituisce il motivo del rifiuto, o ''.
export const controllaTesto = (testo, { paziente, db }, max = 1500) => {
    const t = String(testo || '').trim();
    if (!t) return '';
    if (t.length > max) return `Troppo lungo: al massimo ${max} caratteri.`;
    if (/\d/.test(t)) return 'Togli i numeri: misure, date ed età possono far riconoscere la persona.';
    if (redactText(t, paziente) !== t) return 'Contiene un nome o un recapito.';
    const parole = new Set(normalize(t).split(' '));
    const nomi = [db?.utente, ...(db?.pazienti || [])].flatMap((p) => [p?.nome, p?.cognome]).concat([paziente?.citta, paziente?.luogoNascita, paziente?.indirizzo]).flatMap((x) => normalize(x).split(' ')).filter((w) => w.length > 2 && !['via', 'viale', 'piazza', 'corso', 'della', 'del', 'dei', 'delle', 'dottore'].includes(w));
    const n = nomi.find((w) => parole.has(w));
    if (n) return `«${n}» è un nome o un luogo dell’archivio.`;
    const maiuscola = t.match(/(?<![.!?]\s)(?<!^)(?<=\s)[A-ZÀ-Ú][a-zà-ú]{2,}/);
    if (maiuscola) return `«${maiuscola[0]}» sembra un nome proprio.`;
    const salute = t.match(/\b(diabet|tiroid|gravid|incint|allatt|celiac|cardiopat|infart|ipertes|colester|dislipid|tumor|cancr|oncolog|depress|ansi(?:a|os)|anoress|bulimi|binge|epiless|asma|insulin|farmac|terapi|operat|chirurg|bariatr|malatt|patolog|sindrom|intolleran|allergi|disabil|nefro|epat|menopaus|ovai)\p{L}*/iu);
    if (salute) return `«${salute[0]}» parla della salute della persona: non può uscire.`;
    const clinica = ['patologie', 'farmaci', 'allergie', 'professione', 'anamnesi_familiare'].flatMap((k) => normalize(paziente?.[k]).split(' ')).filter((w) => w.length > 5);
    const c = clinica.find((w) => parole.has(w));
    if (c) return `«${c}» compare nella scheda clinica: non può uscire.`;
    return '';
};

export const creaPacchetto = ({ uso, testo, paziente, db }) => {
    const u = USI.find((x) => x.id === uso) || USI[0], t = String(testo || '').trim();
    if (!t) return { errore: 'Scrivi il testo.' };
    const no = controllaTesto(t, { paziente, db });
    if (no) return { errore: no };
    const pacchetto = `${u.intro}\n\n${u.id === 'testo' ? 'TESTO' : 'DOMANDA'}:\n${t}`;
    // ultima rete: se nel testo finito compare comunque qualcosa del paziente, non esce niente
    return redactText(pacchetto, paziente) === pacchetto ? { testo: pacchetto } : { errore: 'Il testo contiene qualcosa che identifica una persona: non si crea.' };
};
