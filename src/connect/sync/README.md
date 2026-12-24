# sync/
**Fa:** `message.js` (formato e validazione stretta dei documenti `doc.put`: solo interi, limiti di profondità e dimensione),
`docStore.js` (revisioni sul telefono: idempotenza, versioni vecchie rifiutate, conflitti conservati),
`identifiers.js` (ferma un invio se nei testi compare il nome del paziente, SEC-132).
**Non fa:** non vede chiavi, non usa la rete. Il nome della cartella è storico.
