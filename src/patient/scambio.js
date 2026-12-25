// Lo scambio visto dal telefono: chi è il professionista, cosa mandargli, quando ricordarlo, come riavere il diario.
// Stato cifrato come il resto. Nessuna rete: il testo esce solo quando il paziente lo copia o lo manda.
import { sigillaRapporto } from '../connect/scambio/rapporto.js';
import { chiaveRipristino, apriRipristino } from '../connect/scambio/ripristino.js';
import { impronta } from '../connect/scambio/pubblica.js';
import { raccogli, applica } from './diario.js';

const GIORNO = 86400000, MAX_TESTO = 60000;
const ymd = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const vuoto = () => ({ studio: null, dal: 0, seq: 0, ultimoInvio: 0, penultimo: 0, limite: 0, rp: null, box: null });
// il giorno di ogni voce raccolta
const giorni = (d) => [...d.allenamenti, ...d.pasti, ...d.extra, ...d.pesi].map((x) => x.data).concat(d.note.map((n) => ymd(n.il)));
const conta = (d) => ({ allenamenti: d.allenamenti.length, pasti: d.pasti.length + d.extra.length, pesi: d.pesi.length, note: d.note.length });

export const creaScambio = ({ log, documento, salva, iterazioni }) => {
    let s = vuoto();
    const parte = { sessionBound: false, snapshot: () => s, restore: (x) => { s = { ...vuoto(), ...x }; }, reset: () => { s = vuoto(); } };
    const api = {
        stato: () => ({ studio: s.studio, ultimoInvio: s.ultimoInvio, pronto: !!s.studio, ripristinoInAttesa: !!s.box }),
        // voce `studio` arrivata col piano. → 'professionista' (un altro studio), 'persona' (stesso studio, scheda di
        // un altro: per esempio un familiare) oppure null: in entrambi i casi il destinatario non cambia da solo.
        diverso: (nuovo) => (!s.studio || !nuovo ? null : s.studio.pk !== nuovo.pk || (s.studio.pid === nuovo.pid && s.studio.k !== nuovo.k) ? 'professionista' : s.studio.pid !== nuovo.pid ? 'persona' : null),
        imposta(studio, now = Date.now()) {
            const primo = !s.studio || s.studio.pk !== studio.pk || s.studio.pid !== studio.pid;
            // chi riceve è cambiato: quello scritto prima (note comprese) non va al nuovo
            s = { ...s, studio, ...(primo ? { dal: now, seq: 0, ultimoInvio: 0, penultimo: 0, limite: s.studio ? now : s.limite } : {}) };
        },
        // il limite viaggia nel backup: su un telefono nuovo le note scritte per un altro professionista restano fuori lo stesso
        limite: () => s.limite,
        riprendi(limite) { if (!s.studio) s = { ...s, limite }; },
        attendi(box, studio) { s = { ...s, box: { b: box, k: studio.k, pid: studio.pid } }; },
        // alla creazione o allo sblocco, con la passphrase sotto mano: la chiave per riavere il diario
        async impostaRipristino(passphrase) {
            if (s.rp) return;
            const rp = await chiaveRipristino(passphrase, undefined, iterazioni);   // prima si calcola: intanto lo stato può cambiare
            if (s.rp) return;
            s = { ...s, rp };
            await salva();
        },
        async ripristina(passphrase) {
            if (!s.box) throw new Error('NIENTE_DA_RIPRISTINARE');
            const diario = await apriRipristino({ box: s.box.b, passphrase, psk: s.box.k, pid: s.box.pid, iterazioni });
            const quante = applica(log(), diario);
            s = { ...s, box: null };
            await salva();
            return quante;
        },
        async scartaRipristino() { s = { ...s, box: null }; await salva(); },
        // Il messaggio pronto. Si può rifare quante volte si vuole: conta come inviato solo con `inviato()`.
        async rapporto({ messaggio = '', now = Date.now() } = {}) {
            if (!s.studio) throw new Error('NESSUN_PROFESSIONISTA');
            const manda = s.rp && s.studio.visto?.rp !== impronta(s.rp.pub);   // la chiave di ripristino, finché lui non ce l'ha
            // Un tasto solo: ogni invio ripassa anche sul precedente (se un messaggio non parte, lo recupera il dopo).
            // I primi due portano tutto il diario; se non sta in un messaggio si accorcia il periodo, e lo si dice.
            const da = !s.penultimo ? [null, 180, 90, 60, 45, 30, 10, 3] : [ymd(Math.min(s.penultimo, s.ultimoInvio - 14 * GIORNO)), 180, 90, 60, 45, 30, 10, 3];
            const limite = s.limite ? ymd(s.limite) : null;
            const prendi = (dal) => {
                const d = raccogli({ log: log(), documento, cosa: s.studio.cosa, dal });
                return s.limite ? { ...d, note: d.note.filter((n) => n.il >= s.limite) } : d;
            };
            const tutte = giorni(prendi(limite)), mandato = s.ultimoInvio ? ymd(s.ultimoInvio) : '';
            for (const x of da) {
                const periodo = typeof x === 'number' ? ymd(now - x * GIORNO) : x;
                const dal = limite && (!periodo || periodo < limite) ? limite : periodo;
                const tagliato = dal && tutte.some((g) => g < dal && g >= mandato) ? dal : null;   // voci mai mandate che restano fuori
                const dati = { v: 1, seq: s.seq + 1, il: now, dal, ...(tagliato ? { tagliato } : {}), messaggio: String(messaggio).slice(0, 600), ...(manda ? { rp: s.rp } : {}), ...prendi(dal) };
                const testo = await sigillaRapporto({ studio: s.studio, dati });
                if (testo.length <= MAX_TESTO) return { testo, conteggi: conta(dati), il: now, seq: dati.seq, tagliato };
            }
            throw new Error('TROPPO_GRANDE');
        },
        async inviato({ seq, il }) {
            if (seq !== s.seq + 1) return;   // già segnato
            s = { ...s, seq, ultimoInvio: il, penultimo: s.ultimoInvio };
            await salva();
        },
        // È ora di chiedere «come va?» → { testo, nome } oppure null
        daAggiornare(now = Date.now()) {
            const st = s.studio;
            if (!st?.ogni || now - Math.max(s.ultimoInvio, s.dal) < st.ogni * GIORNO) return null;
            const inizio = Math.max(s.ultimoInvio, s.limite);
            const d = raccogli({ log: log(), documento, cosa: st.cosa, dal: inizio ? ymd(inizio) : null });
            return Object.values(conta(d)).some(Boolean) ? { testo: st.testo, nome: st.nome } : null;
        },
    };
    return { parte, api };
};
