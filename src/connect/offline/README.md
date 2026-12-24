# offline/ — il piano senza server
**Fa:** porta dieta e scheda sul telefono senza nessun servizio di scambio: QR stampati col piano (prima scelta) o un messaggio da copiare e incollare (WhatsApp Business, email).
| File | Ruolo |
|---|---|
| `formato.js` | `doc.put` compressi (deflate) → pezzi per i QR (`URB1`, 900 byte l'uno) o testo `URBIOS1:…`; raccolta e lettura sul telefono, con limiti di dimensione |
| `prepara.js` | dal programma: piani di un paziente → byte. `docId` ricavato da paziente+visita/scheda (ristampa = aggiornamento). Le vitamine degli alimenti di serie non viaggiano (`patient/data/micro.js`) |

**Chi lo usa:** `ui/QrPiano.jsx` (pagina del Centro stampa), `ui/SendToPatient.jsx` (copia del messaggio), `patient/runtime.js` (`importa`).

**Sicurezza (D-22):** NON cifrato e NON firmato. Sul foglio il piano è già in chiaro; il messaggio passa dal canale che il professionista usa già con il cliente. Chi ha il foglio o il messaggio può leggerlo; chi fabbrica un QR può far comparire un piano finto a chi lo inquadra. Dall'esterno si può solo aggiungere un piano: ritiri e scollegamenti vengono rifiutati.
**Test:** `test/offline.test.js`.
