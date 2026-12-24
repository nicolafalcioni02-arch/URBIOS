// «Spiegamelo con un'AI»: un testo COMPLETO su come funziona il collegamento, da incollare in un'AI di fiducia per fare domande.
// PURO. Nessun dato di pazienti, nessuna password, nessuna chiave, nessun indirizzo con credenziali.
// Le parti tecniche sono l'informativa stessa (una sola fonte, sempre allineata) e i passi usati dall'aiuto guidato.
import { CONTEXT } from './prompt.js';
import { DISCLOSURE, DISCLOSURE_VERSION } from '../ui/disclosureText.js';

const CAREFUL = `A COSA FARE ATTENZIONE
- Il QR si mostra solo al paziente presente, mai per chat o email. Le 12 cifre si leggono dal SUO telefono.
- La password dell'archivio protegge anche le chiavi del collegamento: lunga, mai riusata, e il computer va bloccato quando ci si allontana.
- Nel titolo e nelle note dei piani non scrivere nomi o altri dettagli che identificano la persona.
- «Il paziente lo vede» = il telefono ha confermato. «In attesa di consegna» = non ancora: il paziente deve aprire l'app entro 7 giorni.
- La passphrase dell'app del paziente non si recupera: se la perde, si ricollega con un nuovo QR e si reinviano i piani.
- Telefono perso o rubato: premere «Scollega» per quel paziente.
- Programma e app del paziente vanno aggiornati insieme.
- Prima di usarlo con pazienti veri: parere di un esperto di sicurezza e protezione dei dati (informativa, consenso, valutazione d'impatto).`;

const RULES = `REGOLE PER TE (AI)
1. Rispondi in italiano, con parole semplici; spiega i termini tecnici quando li usi.
2. Usa SOLO quello che è scritto qui. Se una cosa non c'è, dillo: non inventare funzioni, garanzie o conformità di legge.
3. Non dire mai che è «completamente sicuro»: spiega cosa protegge e cosa no.
4. Non chiedere password, codici del QR, nomi o dati di pazienti; se l'utente li incolla, digli di cancellarli.
5. Se la domanda è una decisione legale o di sicurezza per pazienti veri, consiglia di chiedere a un esperto.
6. Se l'utente vuole essere guidato a collegare, vai UN passo alla volta e chiedi cosa vede.`;

const serviceLine = (url) => (url ? 'un indirizzo del professionista' : 'nessuno');

export const buildExplainPrompt = ({ relayUrl = '', online = false } = {}) => `Sei un consulente che spiega a un professionista (nutrizione o allenamento, non esperto di informatica) come funziona il collegamento tra URBIOS e l'app del paziente, come si fa e a cosa stare attenti. Comincia con un riassunto di poche righe, poi chiedi che cosa vuole sapere.

${RULES}

${CONTEXT}

COME SI DANNO I PIANI
- Di norma senza nessun servizio: nella stampa di dieta e scheda c'è la pagina con i QR da inquadrare dall'app del paziente.
- A distanza: «Copia il piano per l'app» e si incolla il messaggio (WhatsApp Business o email).
- L'invio diretto (modalità Online) serve solo a chi ha un servizio di scambio proprio. URBIOS non ne propone.

${CAREFUL}

COME FUNZIONA IN DETTAGLIO (informativa tecnica del programma, versione ${DISCLOSURE_VERSION})
${DISCLOSURE.map((s, i) => `${i + 1}. ${s.h}\n${s.p.join('\n')}`).join('\n\n')}

SITUAZIONE DI CHI TI SCRIVE
- Collegamento: ${online ? 'attivo' : 'spento'}
- Servizio scelto: ${serviceLine(relayUrl)}`;
