// Il piano dentro un messaggio da incollare (WhatsApp Business, email): seconda strada, per chi non inquadra il QR.
import { preparaPiani } from '../offline/prepara';
import { inTesto } from '../offline/formato';
import { assicuraChiave } from '../scambio/chiavi';

const COME = 'Copia tutto questo messaggio, apri l’app URBIOS e tocca «Incolla il messaggio» (se hai già un piano: Profilo, poi Aggiungi).';

const messaggio = async ({ db, patient, piani, conDati, onRipristino }) => {
    if (!piani.length && !conDati) throw new Error('Non c’è ancora un piano da mandare.');
    const piano = inTesto(await preparaPiani({ db, patient, piani, conDati, onRipristino }));
    const cosa = conDati ? `Ecco ${piani.length ? 'il tuo piano e i tuoi dati' : 'i tuoi dati'} per l’app URBIOS.\n${COME}\nPer riavere il diario ti chiederà la passphrase che usavi.`
        : `Ecco il tuo piano per l’app URBIOS.\n${COME}`;
    return `Ciao${patient.nome ? ' ' + patient.nome : ''}! ${cosa}\n\n${piano}`;
};

// `ripristino` = quanto diario ci è stato ({ giorni, giorniPasti, parziale }), solo con `conDati`.
// → { copiato: true } oppure { copiato: false, testo } quando il browser non lascia copiare da solo.
// Con `onUpdateDb` si crea (la prima volta) la chiave con cui il paziente potrà rispondere. `conDati` ridà anche il diario.
export const copiaPiano = async ({ onUpdateDb, ...dati }) => {
    let ripristino;
    const testo = messaggio({ ...dati, db: assicuraChiave(dati.db, onUpdateDb), onRipristino: (r) => { ripristino = r; } });
    try {
        // Safari accetta la copia solo se parte subito dal tocco: il testo gli arriva come promessa
        await navigator.clipboard.write([new ClipboardItem({ 'text/plain': testo.then((t) => new Blob([t], { type: 'text/plain' })) })]);
        await testo;
        return { copiato: true, ripristino };
    } catch {
        const t = await testo;   // se il piano non si è potuto preparare, l'errore esce qui
        try { await navigator.clipboard.writeText(t); return { copiato: true, ripristino }; } catch { return { copiato: false, testo: t, ripristino }; }
    }
};
