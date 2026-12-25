// Ciò che accompagna un piano verso il telefono: come rispondere e, se richiesto, il diario da ridare al paziente.
import { chiaviDi, pidDi, pskDi } from './chiavi.js';
import { vociStudio } from './studio.js';
import { impronta } from './pubblica.js';
import { sigillaRipristino } from './ripristino.js';
import { diarioPerRipristino } from './unisci.js';

const MAX_BOX = 44000;   // il messaggio intero deve stare in uno di WhatsApp
const PERIODI = [[365, 60], [365, 30], [180, 30], [180, 14], [90, 14], [90, 7], [45, 7], [21, 3]];

export const vociScambio = async ({ db, patient, conDati, onRipristino, now = Date.now() }) => {
    const chiave = chiaviDi(db)[0];
    if (!chiave) return [];
    const pid = pidDi(patient.id), psk = pskDi(chiave, patient.id), rp = patient.dallApp?.rp;
    const nomeStudio = [db.utente?.nome, db.utente?.cognome].filter(Boolean).join(' ');
    const studio = { ...vociStudio({ db, chiave, pid, psk, nomeStudio }), visto: { rp: rp ? impronta(rp.pub) : '' } };
    if (!conDati) return [studio];
    if (!rp && patient.dallApp) throw new Error('L’app di questo paziente non ha più la frase segreta: il diario non si può ridare al telefono. Resta qui, da leggere.');
    if (!rp) throw new Error('Non ho ancora ricevuto aggiornamenti da questo paziente: non c’è un diario da ridargli.');
    // gli allenamenti contano più dei pasti (lì ci sono i carichi): si stringono prima i pasti
    for (const [giorni, giorniPasti] of PERIODI) {
        const diario = diarioPerRipristino(patient.dallApp, { giorni, giorniPasti, now });
        const box = await sigillaRipristino({ rp, psk, pid: studio.pid, diario });
        if (box.length > MAX_BOX) continue;
        const tutto = diarioPerRipristino(patient.dallApp, { giorni: 36500, giorniPasti: 36500, now });
        onRipristino?.({ giorni, giorniPasti, parziale: ['allenamenti', 'pasti', 'extra'].some((c) => diario[c].length < tutto[c].length) });
        return [studio, { t: 'ripristino', v: 1, box }];
    }
    throw new Error('Il diario è troppo grande per un messaggio.');
};
