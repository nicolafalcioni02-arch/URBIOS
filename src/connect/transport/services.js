// Servizi di scambio PROPOSTI in Connettività (D-20). Nessuno viene usato se il professionista non lo sceglie: la scelta, e la
// responsabilità, sono sue. Sono pubblici, gratuiti e senza garanzie (vedono solo byte cifrati). Provati dal vivo a dicembre 2026:
// conservano i messaggi. L'elenco sta solo nel programma del professionista: l'app paziente riceve l'indirizzo dal QR.
const HIVEMQ = 'wss://broker.hivemq.com:8884/mqtt';
const SHIFTR = 'wss://public:public@public.cloud.shiftr.io';

export const CHOICES = Object.freeze([
    { id: 'due', url: `${HIVEMQ} ${SHIFTR}`, label: 'Due servizi insieme: HiveMQ e shiftr.io (consigliato)', hint: 'Ogni messaggio passa da entrambi: se uno si ferma, l\'altro basta. In cambio due aziende, invece di una, vedono indirizzi di rete e orari.' },
    { id: 'hivemq', url: HIVEMQ, label: 'Solo HiveMQ', hint: 'Il servizio pubblico di prova di HiveMQ. Se si ferma, si ferma anche l\'invio.' },
    { id: 'shiftr', url: SHIFTR, label: 'Solo shiftr.io', hint: 'Il servizio pubblico di shiftr.io. Accetta piani più piccoli (circa 50 KB). Se si ferma, si ferma anche l\'invio.' },
    { id: 'mio', url: null, label: 'Un indirizzo mio', hint: 'Per chi ha un servizio proprio o a pagamento (per esempio con assistenza e contratto sul trattamento dei dati).' },
]);
// shiftr.io chiude la connessione oltre circa 64 KB per messaggio (misurato); gli altri reggono i 96 KB di mqttRelay.
export const maxMessageOf = (url) => (/@?public\.cloud\.shiftr\.io/.test(url) ? 62 * 1024 : 96 * 1024);
// Quanto può pesare un documento: la busta aggiunge firme e chiavi (fino a circa 12 KB con l'arrotondamento).
// Con più servizi basta che UNO lo accetti (i piani grandi viaggiano allora su quello solo).
export const maxDocumentOf = (urls) => Math.min(80 * 1024, Math.max(...urls.map(maxMessageOf)) - 12 * 1024);

export const choiceOf = (url) => (!url ? null : (CHOICES.find((c) => c.url === url) || CHOICES[CHOICES.length - 1]).id);
