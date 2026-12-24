// Servizio di scambio: URBIOS non ne propone più nessuno (D-22). I due servizi pubblici proposti prima sono di prova e non
// si possono usare per pazienti veri (le condizioni di HiveMQ lo vietano): chi li aveva scelti li trova spenti. Resta
// l'indirizzo scritto dal professionista; di norma il piano va col QR stampato o col messaggio (connect/offline).
const DI_PROVA = /(^|[/@.])(broker\.hivemq\.com|public\.cloud\.shiftr\.io)(?=$|[:/?\s])/;
export const diProva = (indirizzi) => String(indirizzi || '').split(/\s+/).some((u) => DI_PROVA.test(u));
// shiftr.io chiude la connessione oltre circa 64 KB per messaggio (misurato); gli altri reggono i 96 KB di mqttRelay.
export const maxMessageOf = (url) => (/@?public\.cloud\.shiftr\.io/.test(url) ? 62 * 1024 : 96 * 1024);
// Quanto può pesare un documento: la busta aggiunge firme e chiavi (fino a circa 12 KB con l'arrotondamento).
// Con più servizi basta che UNO lo accetti (i piani grandi viaggiano allora su quello solo).
export const maxDocumentOf = (urls) => Math.min(80 * 1024, Math.max(...urls.map(maxMessageOf)) - 12 * 1024);
