// Hacker mode — le frasi per lasciare un paziente e passare a un altro: «esci da Pino», «passa a Giulia».
// Diventano il comando che già c'è (chiudi, apri <nome>, pazienti); null se la frase parla d'altro.
const LASCIA = /^(?:(?:esci|esco) (?:da |dal |dallo |dall[’'] ?)|lascia )/i;
const VAI = /^(?:vai|passa|torna|entra|andiamo|spostati) (?:(?:a|ad|da|dal|in|su) )?/i;
const POI = /\s*(?:,| e )\s*(?:vai|passa|entra|apri|torna) (?:(?:a|da|in|su) )?/i;
const PAZIENTE = /^(?:il |questo )?paziente$/i;

export const cambioPaziente = (testo, esiste) => {
    const frase = testo.replace(/[.!]+$/, '').trim();
    if (/^cambia paziente$/i.test(frase)) return 'pazienti';
    const lascia = frase.match(LASCIA);
    if (lascia) {
        const [chi, poi] = frase.slice(lascia[0].length).split(POI);
        if (!PAZIENTE.test(chi) && !esiste(chi)) return null;
        return poi ? `apri ${poi}` : 'chiudi';
    }
    const vai = frase.match(VAI);
    const nome = vai && frase.slice(vai[0].length);
    return nome && esiste(nome) ? `apri ${nome}` : null;
};
