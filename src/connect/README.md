# Piani e dati tra programma e app paziente (src/connect/)

**Nessun servizio di scambio e nessuna rete** (D-23): tutto viaggia in QR stampati o in messaggi che le persone copiano e mandano.
Specifica e requisiti: `docs/sicurezza/` (parti da `README.md`). Il collegamento online provato in passato è messo da parte in
`docs/archivio/prova-eventuale-collegamento-app-paziente.txt`.

| Cartella | Cosa fa |
|---|---|
| `crypto/` | primitive (AES-GCM, HKDF, X-Wing, PBKDF2, padding). Unico posto che tocca `crypto.subtle` e le librerie |
| `documents/` | dieta e scheda → documenti `doc.put` |
| `offline/` | documenti → QR o messaggio; lettura sul telefono |
| `scambio/` | il ritorno: aggiornamenti cifrati del paziente, impostazioni dello studio, recupero del diario |
| `sync/` | `message.js` (validazione dei documenti), `docStore.js` (revisioni sul telefono), `identifiers.js` (nomi nei testi) |
| `persist/` | stato dell'app paziente salvato solo cifrato |
| `ui/` | «Copia il piano per l'app» e pagina stampata con i QR (le sole parti con UI) |

## Regole
1. Un file = una responsabilità, < 150 righe; una funzione sensibile ha un test.
2. Nessuna crittografia scritta a mano: solo `crypto/`.
3. Ciò che arriva da fuori (QR, messaggio incollato) si valida per intero prima di usarlo, con limiti di dimensione.
4. Mai `innerHTML`/`eval`, mai chiavi o dati clinici in log, errori o URL (l'unico URL è `wa.me`, e porta solo testo cifrato).

Test: `npm run test:connect`.
