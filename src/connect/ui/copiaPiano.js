// Il piano dentro un messaggio da incollare (WhatsApp Business, email): seconda strada, per chi non inquadra il QR.
import { preparaPiani } from '../offline/prepara';
import { inTesto } from '../offline/formato';

const messaggio = async ({ db, patient, piani }) => {
    if (!piani.length) throw new Error('Non c’è ancora un piano da mandare.');
    const piano = inTesto(await preparaPiani({ db, patient, piani }));
    return `Ciao${patient.nome ? ' ' + patient.nome : ''}! Ecco il tuo piano per l’app URBIOS.\nCopia tutto questo messaggio, apri l’app e tocca «Incolla il messaggio».\n\n${piano}`;
};

// → { copiato: true } oppure { copiato: false, testo } quando il browser non lascia copiare da solo.
export const copiaPiano = async (dati) => {
    const testo = messaggio(dati);
    try {
        // Safari accetta la copia solo se parte subito dal tocco: il testo gli arriva come promessa
        await navigator.clipboard.write([new ClipboardItem({ 'text/plain': testo.then((t) => new Blob([t], { type: 'text/plain' })) })]);
        return { copiato: true };
    } catch {
        const t = await testo;   // se il piano non si è potuto preparare, l'errore esce qui
        try { await navigator.clipboard.writeText(t); return { copiato: true }; } catch { return { copiato: false, testo: t }; }
    }
};
