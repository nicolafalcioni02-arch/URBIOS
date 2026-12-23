// Hacker mode, azioni — i dati dello studio (db.utente): orari, durate, sedi, listino, recapiti.
// Sono gli stessi campi delle Impostazioni.
import { az, errore, leggo, num, ok, r, sotto, tabella } from './comune';

const CAMPI = [
    // [chiave, parole, nome, esempio, forma, come si tiene]
    ['orari_studio', 'orari(?: dello| di)?(?: studio)?', 'Orari dello studio', 'orari studio: Lun-Ven 9-18'],
    ['durata_prima_visita', 'durata (?:standard (?:della )?prima visita|(?:delle )?prime visite)', 'Durata della prima visita (min)', 'durata prime visite 60', '\\d{2,3}'],
    ['durata_controllo', 'durata (?:standard (?:del )?controllo|(?:dei )?controlli)', 'Durata del controllo (min)', 'durata controlli 30', '\\d{2,3}'],
    ['indirizzo_studio', 'indirizzo(?: dello| di)? studio', 'Indirizzo dello studio', 'indirizzo studio: via Roma 1, Ancona'],
    ['sedi_multiple', 'altre sedi|altra sede', 'Altre sedi', 'altre sedi: Jesi, via Verdi 3'],
    ['fatt_prezzo_prima', 'prezzo(?: della)? prima visita|tariffa prima visita', 'Prezzo prima visita (€)', 'prezzo prima visita 80', '\\d{1,4}(?:[.,]\\d{1,2})?'],
    ['fatt_prezzo_controllo', 'prezzo(?: del| di)? controllo|prezzo visita di controllo', 'Prezzo controllo (€)', 'prezzo controllo 50', '\\d{1,4}(?:[.,]\\d{1,2})?'],
    ['fatt_prezzo_dieta', 'prezzo(?: della| del)? (?:dieta|piano alimentare)', 'Prezzo piano alimentare (€)', 'prezzo dieta 60', '\\d{1,4}(?:[.,]\\d{1,2})?'],
    ['fatt_prezzo_training', 'prezzo(?: della| del)? (?:scheda|allenamento|piano di allenamento)', 'Prezzo piano di allenamento (€)', 'prezzo scheda 40', '\\d{1,4}(?:[.,]\\d{1,2})?'],
    ['metodi_pagamento', 'metodi di pagamento', 'Metodi di pagamento', 'metodi di pagamento: contanti, carta, bonifico'],
    ['note_fattura', 'note (?:in )?fattura', 'Note in fattura', 'note fattura: grazie e a presto'],
    ['policy_cancellazione', 'disdette|regole di disdetta|policy cancellazione', 'Regole di disdetta', 'disdette: avvisare 24 ore prima'],
];

const scrivi = (c, patch, frase) => {
    const prima = c.db.utente, dopo = { ...prima, ...patch };
    return { righe: [ok(frase), sotto('annulla  per tornare indietro')], dice: frase, scrivi: { lista: 'utente', oggetto: true, id: 'utente', prima, dopo, testo: frase } };
};

export const STUDIO_AZIONI = [
    ...CAMPI.map(([k, parole, nome, esempio, forma]) => az(
        new RegExp(`^(?:(?:imposta|cambia|scrivi) (?:gli |i |il |la |le |l['’])?)?(?:${parole})(?: (?:a|di|è|sono))?${forma ? ` ?:? (${forma})(?: ?(?:€|euro|min|minuti))?` : ' ?: ?(.+)'}$`, 'i'),
        esempio, `scrivere: ${nome.toLowerCase()}`, (m, c) => (forma && !(num(m[1]) > 0) ? errore('Serve un numero maggiore di zero') : scrivi(c, { [k]: m[1].trim() }, `${nome}: ${m[1].trim()}`)), { libero: true })),
    leggo(/^(?:dati (?:dello )?studio|il mio studio|listino|orari studio|prezzi)$/i, 'dati studio', 'orari, durate, sedi e prezzi scritti nelle impostazioni', (m, c) => ({
        righe: [r('Il tuo studio', 'acc'), ...tabella([['voce', 'scritto'], ...CAMPI.map(([k, , nome]) => [nome, String(c.db.utente?.[k] || '—')])]), sotto('per cambiare: prezzo controllo 50 · durata controlli 30 · orari studio: Lun-Ven 9-18')],
    })),
];
