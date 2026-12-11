// Titolo del professionista nei documenti (db.utente.titolo). Chi ha salvato solo il sesso (vecchi archivi) tiene «Dott.» / «Dott.ssa».
export const TITOLI = ['Dott.ssa', 'Dott.', 'Prof.', 'Prof.ssa'];
export const titoloProf = (prof) => prof?.titolo || (prof?.sesso === 'F' ? 'Dott.ssa' : 'Dott.');

// «Dott. Nicola Falcioni». Il titolo compare solo se scelto (o ricavabile dal vecchio sesso); '' se manca il nome.
export const nomeProf = (prof) => {
    const nome = [prof?.nome, prof?.cognome].filter(Boolean).join(' ');
    if (!nome || nome === 'Dottore') return '';
    return prof.titolo || prof.sesso ? `${titoloProf(prof)} ${nome}` : nome;
};
