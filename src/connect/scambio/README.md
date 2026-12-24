# scambio/ — il ritorno dal paziente (D-24)

**Fa:** il paziente manda al professionista un messaggio cifrato (allenamenti, carichi, note, diario alimentare, pesi); il professionista
lo incolla e URBIOS lo assegna al paziente giusto. Se il telefono perde i dati, il professionista li ridà insieme al piano.
**Non fa:** non usa la rete, non firma, non cifra i piani.

```
piano (QR/messaggio)  programma ──▶ telefono    + voce `studio`: chiave pubblica, id paziente, segreto in più, numero WhatsApp
«URBIOSR:…#»          telefono  ──▶ programma   cifrato: X-Wing verso il programma + segreto in più (HKDF) → AES-256-GCM
`ripristino`          programma ──▶ telefono    diario cifrato con la chiave che il telefono ha ricavato dalla passphrase
```
| File | Ruolo |
|---|---|
| `chiavi.js` | seme dell'archivio (`db.scambio.chiavi`); da lì coppia di chiavi, id e segreto per paziente |
| `busta.js` | cifra/apre: compressione, padding, KEM ibrido, AEAD |
| `testo.js` | il codice dentro un messaggio |
| `rapporto.js` | aggiornamento del paziente: sigilla (telefono), apri (programma) |
| `validare.js` | ricostruisce i dati ricevuti tenendo solo campi noti e limitati |
| `unisci.js` | accumula in `patient.dallApp` senza cancellare; dice se manca un invio |
| `ripristino.js` | chiave dalla passphrase (PBKDF2 600k) e diario di ritorno |
| `studio.js`, `pubblica.js`, `perPiano.js` | impostazioni «App paziente» e ciò che viaggia col piano |
| `letture.js` | riepiloghi per le schermate del professionista |
| `smista.js` | testo incollato → aggiornamenti sui pazienti (puro, dentro `onUpdateDb`); non letti e ultimi arrivi |

**Nel programma:** `views/aggiornamenti/` (incolla e smista), `components/patient/dallApp/` (sezione «Dall'app» del paziente),
`views/settings/tabs/appPaziente/` (numero WhatsApp e richiesta). Ogni punto che prepara un piano chiama `assicuraChiave`
(`connect/ui/copiaPiano.js`, Centro stampa). La sincronizzazione tra dispositivi accumula `dallApp` (`storage/sync/dallApp.js`);
l'esportazione anonima toglie `dallApp`, `scambio`, `appPaziente`.

**Garanzie:** un aggiornamento lo apre solo l'archivio che ha preparato il piano; un byte cambiato o il paziente sbagliato ⇒ rifiuto.
**Contro dati rotti o messaggi ostili:** date future scartate e orologio avanti riportato all'ora di arrivo; ad archivio
pieno escono solo voci più vecchie di un anno; un invio accorciato porta `tagliato` e il programma lo dice; un piano con la
forma sbagliata viene rifiutato. Il diario porta i nomi (esercizio, pasto) fissati quando si registra.
**Limiti (D-24):** nessuna firma: chi ha il foglio o il messaggio del piano può fabbricare un aggiornamento credibile per quel paziente.
Perso l'archivio del professionista, i messaggi vecchi non si aprono più. Passphrase dimenticata ⇒ il diario non torna.
Sul telefono un piano di un professionista diverso non cambia il destinatario senza conferma.
**Test:** `test/scambio.test.js`, `test/smista.test.js`, `src/patient/test/patient.test.js`.
