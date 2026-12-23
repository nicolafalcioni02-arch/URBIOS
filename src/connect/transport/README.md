# transport/
**Fa:** WebRTC DataChannel preferito, MQTT/WSS come relay, scelta canale, retry/backoff, dedup per id messaggio, topic HMAC che cambiano ogni 7 giorni (D-19).
**Non fa:** trasporta solo byte già cifrati; broker/STUN/TURN non sono fidati e non autorizzano nulla.
Req: SEC-80..86.

## Stato (6 test + e2e di rete in `channel/test`)
File: `topics.js` (HMAC-SHA256 da seme via HKDF, direzioni d2p/p2d, cambio ogni 7 giorni, si ascolta epoca −1/0/+1), `urls.js` (forma dell'indirizzo), `services.js` (servizi proposti al professionista e loro limiti di dimensione), `index.js` (sceglie il trasporto), `mqtt/` (broker), `multiRelay.js` (più broker insieme: ne basta uno), `relayClient.js` (cassetta HTTP), `memoryRelay.js` (riferimento per i test), `mailbox.js` (invio, poll, cursori, dedup).
**Decisione (D-17, D-20):** broker MQTT pubblici o cassetta HTTP, scelti dal professionista; due broker insieme per non dipendere da uno. WebRTC/TURN non implementati (D-06). Nel repository non c'è il codice di un relay HTTP proprio.
**Bug trovati dai test e corretti:**
- ordine degli id nello stesso millisecondo ⇒ messaggi saltati: il cursore riparte dal ms precedente e i duplicati si scartano.
- **metadati in chiaro:** l'intestazione della busta (id mittente/destinatario) era leggibile dal relay e collegava tutti i messaggi di una coppia, vanificando la rotazione dei topic. Ora l'intestazione è **cifrata** (formato `URB2`, costo: una decapsulazione prima di verificare la firma). Test di non collegabilità.
**Limiti noti (residui onesti):**
- Chi conosce un topic può riempirlo di spazzatura (opacità ≠ autorizzazione): il relay limita dimensione/quota, la busta firmata scarta tutto il resto, ma il DoS sulla casella resta possibile.
- Il relay vede: IP dei client (non protetti), orari, dimensioni (padded), quale topic. Nessuna protezione dall'analisi del traffico oltre al padding.
- La cassetta HTTP non ha un server nostro distribuito (SEC-130 aperto finché non c'è un deploy reale).
- Cassetta HTTP: cancellazione solo per TTL (7 giorni), nessun endpoint di cancellazione.
- Sui broker pubblici chiunque può ascoltare tutto e cancellare messaggi: il contenuto resta illeggibile, ma la consegna può ritardare (l'outbox rimanda; con due broker è più difficile).
