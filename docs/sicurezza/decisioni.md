# Decisioni e rischi

## Chiuse
- **D-01 (2026-11-06) App paziente = app separata, altro HTML/build.** Il professionista resta URBIOS offline-first; l'app paziente è online (PWA ospitata, con header CSP reali). In URBIOS, **Impostazioni → Connettività** ha un interruttore: *Offline* (default, nessuna rete, nessun modulo `connect/` attivo) / *Online* (app paziente + multidispositivo). Spento = nessuna connessione aperta, nessun dato esce; le chiavi restano nell'archivio.
  - 2026-11-11: il proprietario ha stabilito che l'app paziente deve funzionare senza rete salvo la ricezione dei piani; resta valido «cache solo di shell, mai dati clinici in chiaro» (SEC-110, SEC-122).
  Conseguenze: due build (`src/connect/` condiviso via import, niente duplicazione di crypto); il codice di rete non deve nemmeno essere eseguito a interruttore spento; ogni attivazione/disattivazione va in `audit/`; la disattivazione chiude sessioni e svuota le code in uscita; l'app paziente non è offline-first (cache solo di shell, mai dati clinici in chiaro, SEC-110).

- **D-06 (2026-11-06) Canale medico→paziente = consegna di documenti** (diete, schede). Ipotesi di lavoro: unidirezionale, il paziente legge. Resta **dato sanitario (art. 9 GDPR)** perché riferito a persona identificabile: E2EE e consenso restano, ma si semplifica: niente CRDT né conflitti su questo canale, documento versionato firmato + cifrato per il paziente, revisioni sostitutive. Il ratchet può essere rimandato (basta KEM ibrido per messaggio + firma). Se in futuro il paziente scrive (misure, diari) si riapre.
- **Il vero problema è il multidispositivo del medico (SEC-76)**: stesso archivio completo su più dispositivi, modifiche concorrenti offline, dati clinici. Qui servono CRDT, enrollment, conflitti. Va progettato per primo, a parte.

- **D-08 (2026-11-06) Strumento gratuito su GitHub: costo zero per tutti.** Nessun server a pagamento né gestito da noi. L'app paziente è statica su **GitHub Pages** (HTTPS gratis; niente header personalizzati ⇒ CSP solo via `<meta>`, niente `frame-ancestors`: rischio accettato e annotato). Il trasporto usa servizi pubblici/gratuiti trattati come ostili (vedi D-04).
- **D-09 (2026-11-06) Canale medico→paziente anonimo.** Si trasmettono solo piani di allenamento (e dieta) **cifrati, senza nome, solo id opaco**. Il collegamento id↔persona esiste solo nell'archivio del medico. Resta la cifratura E2EE (D-06): riduce molto il rischio, non lo azzera (chi ha il telefono del paziente vede comunque il piano).
- **D-10 (2026-11-06) Configurazione via QR in studio.** Alla visita il **medico mostra** il QR, il paziente lo inquadra e l'app si configura da sola (id opaco, chiave pubblica del medico, seme dei topic). Il QR non contiene nome né dati clinici. La presenza fisica è il canale fuori banda: SAS ridotta a un breve codice di verifica su entrambi gli schermi (SEC-32 resta, ma non serve il carico del confronto a distanza). Aggiorna SEC-30: il QR lo genera il medico, non il paziente.

- **D-11 (2026-11-06) Nell'app paziente il nome non esiste.** Nessun campo, schermata o file contiene nome/cognome/data di nascita: l'app conosce solo l'id opaco e i piani. Il legame id↔persona vive solo nell'archivio del medico. È pseudonimizzazione, non anonimizzazione (il medico può risalire): per il paziente resta un dato personale, ma chi sottrae il telefono o intercetta il canale non ha un'identità da collegare. Attenzione ai dati indiretti: titoli dei piani, note libere e nomi file non devono contenere nomi (il medico li compila: aggiungere un avviso/controllo in fase di invio).

- **D-12 (2026-11-06) Si punta alla specifica completa** (ibrido PQ, ratchet, CRDT, topic opachi, padding), purché a costo zero. Nessun taglio di requisiti, ma si costruisce **a strati con ordine fisso** (README di `docs/sicurezza`): ogni strato deve avere test e passare l'audit prima di quello sopra. Condizione sul ratchet PQ sparso e su ML-KEM Braid: solo se esiste un'implementazione JS auditata (D-02), altrimenti resta l'handshake ibrido + Double Ratchet e il resto è tracciato come rischio, non reinventato.

## Verifica librerie (npm, 2026-11-06) — tutte gratuite
| Libreria | Versione | Licenza | Peso (unpacked) | Note |
|---|---|---|---|---|
| `@noble/post-quantum` | 0.7.1 | MIT | 0.7 MB | ML-KEM/ML-DSA, JS puro. **Versione 0.x**: da verificare stato audit e vettori FIPS prima di fidarsi |
| `@noble/curves` | 2.4.0 | MIT | 1.6 MB | X25519, Ed25519 |
| `@noble/hashes` | 2.4.0 | MIT | 0.7 MB | SHA-2/3, HKDF, Argon2id (JS, lento ma senza WASM) |
| `@noble/ciphers` | 2.4.0 | MIT | 0.5 MB | AEAD (in alternativa AES-GCM di WebCrypto) |
| `yjs` | 13.6.33 | MIT | 2.3 MB | CRDT JS puro, leggero |
| `@automerge/automerge` | 3.5.0 | MIT | **47 MB** (WASM) | cronologia nativa, ma pesante per un singolo HTML |
| `mlkem` | 2.7.0 | MIT | 0.4 MB | alternativa/controprova indipendente per ML-KEM |
| `@signalapp/libsignal-client` | 0.106 | **AGPL-3.0**, nativa | 135 MB | **scartata**: licenza e binari nativi non adatti a un HTML |
Esito provvisorio D-03: famiglia `noble` per le primitive (pure JS, un solo mantenitore ⇒ una sola superficie di supply chain, da fissare a versione esatta + hash), `mlkem` come controprova nei test (stessi vettori ⇒ stesso risultato). CRDT: **Yjs di default** per peso; Automerge solo se serve la sua cronologia e si accetta il peso. Argon2id da `@noble/hashes` senza WASM (D-05 risolvibile, da misurare il tempo su mobile).
Da verificare ancora: report di audit pubblici delle librerie noble, esistenza di un'implementazione auditata di SCKA/ML-KEM Braid (probabile: no ⇒ D-02 resta con Double Ratchet + handshake ibrido).

- **D-13 (2026-11-06) Ratchet = KEM-ratchet ibrido nostro, NON Triple Ratchet/SPQR.** Nessuna implementazione JS auditata di SCKA/ML-KEM Braid trovata (libsignal è AGPL+nativa). Implementato in `ratchet/`: struttura Double Ratchet in cui ogni giro fa un'encapsulazione X-Wing (X25519+ML-KEM-768): FS e PCS classiche *e* post-quantum, al costo di ~2,3 KB ogni cambio di giro (non per messaggio). **Rischio:** è schema noto ma codice nostro ⇒ in tensione con SEC-19/27 («niente protocolli di ratcheting proprietari»): serve revisione crittografica esterna prima dell'uso con pazienti veri; non va presentato come «Signal Triple Ratchet». Se esce una libreria auditata, si sostituisce dietro la stessa interfaccia (`createInitiator/Responder`, `encrypt/decrypt`).

- **D-14 (2026-11-06) App paziente realizzata** (`src/patient/`, build separata `dist-patient/`, file multipli per poter avere CSP senza inline). Il relay arriva dal QR del medico (nessun endpoint nel codice); cassaforte con passphrase ≥12 caratteri; consenso versionato. **Rischi accettati:** CSP solo da `<meta>` (niente `frame-ancestors`), nessun service worker/offline, informativa da revisionare legalmente.

- **D-15 (2026-11-06) Cosa parte verso il paziente:** solo alimenti/grammi/kcal/obiettivo giornaliero (dieta) ed esercizi/serie/carichi/recuperi/note (scheda). Mai anagrafica, misure, diagnosi, nome. Titolo della scheda = quello scritto dal medico, controllato contro nome/cognome del paziente prima dell'invio.

- **D-16 (2026-11-06) Scollegamento:** il medico avvisa il paziente con un messaggio firmato (`peer.unlink`); il paziente tiene i piani già ricevuti (sono suoi) ma non riceve più aggiornamenti. Se l'avviso non parte il medico chiude comunque e viene informato. Nessuna revoca crittografica forte: le chiavi di sessione restano valide ma il medico non le usa più (revoca firmata del dispositivo = lavoro futuro).

- **D-17 (2026-11-06) Trasporto su broker MQTT pubblico, scelto dall'utente:** «va bene un broker, se non vengono conservati si rimandano i dati». Implementato `transport/mqtt/` (client minimo, nessuna dipendenza). Messaggi *retained* su topic opachi, cancellati dal ricevente dopo la lettura. Si sceglie con l'indirizzo (`wss://` ⇒ broker, `https://` ⇒ cassetta HTTP). Rischi accettati: perdita/ritardo dei messaggi, tetto di dimensione del broker, topic scrivibile da chiunque lo conosca, metadati (IP, orari) visibili al broker.

## Aperte (da decidere prima di scrivere codice)
- **D-02 Triple Ratchet / ML-KEM Braid**: la spec stessa dice di verificarne la maturità. Proposta: partire con **Double Ratchet X25519 + KEM ibrido per l'handshake**, ratchet PQ sparso solo se esiste un'implementazione JS auditata. Interfaccia `ratchet/` astratta per poterlo aggiungere.
- **D-03 Librerie**: WebCrypto non ha ML-KEM/ML-DSA. Candidate: `@noble/post-quantum`, `@noble/curves`, `@noble/hashes` (pure JS, minimali, auditate in parte); CRDT: `@automerge/automerge`. Da fissare a versione esatta + hash.
- **D-04 Trasporto gratuito** (vincolo D-08): il paziente *riceve soltanto* ⇒ WebRTC e TURN non servono. Basta una cassetta postale cifrata a TTL. Opzioni a costo zero: (a) broker MQTT pubblico (HiveMQ/EMQX public): zero affidabilità e nessuna garanzia di conservazione, ma regge con E2EE + topic opachi; (b) piccolo servizio gratuito (es. Cloudflare Workers + KV, free tier): più affidabile, account da tenere; (c) file cifrati in un repo GitHub: **sconsigliato**, la cronologia git non si cancella (GDPR, TTL impossibile). Consiglio (b), con (a) come ripiego. Il medico multidispositivo (D-07) può scambiare via lo stesso canale o direttamente.
- **D-07 Come si fa il multidispositivo del medico** (da decidere, scelta di fondo):
  A) *Archivio a eventi + CRDT* (spec attuale): massima flessibilità, massima complessità.
  B) *Un dispositivo "principale" + secondari*: il principale è fonte di verità, i secondari propongono modifiche che il principale accetta/rifiuta. Molto più semplice, niente merge automatico di dati clinici.
  C) *Un solo scrittore alla volta* (lock/passaggio di testimone): i secondari sono in sola lettura finché non si prende il controllo.
  Consiglio B o C per la prima versione, con il log eventi già pronto per passare ad A.
- **D-05 Argon2id** richiede WASM: valutare vs PBKDF2 600k già in uso (SEC-11).

## Rischi/incoerenze nella spec (da non ignorare)
1. **CSP via header HTTP** è impossibile con un file locale/singlefile: restano `<meta http-equiv>` (senza `frame-ancestors`). Serve hosting con header per la PWA.
2. **"Impenetrabile" non esiste**: la sicurezza reale dipende dal dispositivo (JS nella stessa origine vede tutto). Va dichiarato nei documenti.
3. **Compressione + cifratura** (CRIME/BREACH): comprimere solo dati non influenzabili da un attaccante, o non comprimere.
4. **SAS a 6 cifre** insufficiente se non incluso in un commit-reveal: usare SAS lunga o confronto con commitment.
5. **Spec enorme**: costruire a strati e testare ogni strato; consegnare "prima la versione sicura minima" (pairing + busta + sync unidirezionale).
6. **Revoca/cancellazione** E2EE: impossibile cancellare ciò che un dispositivo ha già decifrato; dirlo nell'informativa.

## D-18 — Aiuto guidato da AI esterna
Tasto «Ho bisogno di aiuto»: genera un prompt + diario anonimo delle azioni, che l'utente incolla a un'AI di sua scelta. Nessuna chiamata di rete da URBIOS; nessun nome, password, chiave o QR nel testo; l'utente lo vede prima di condividerlo. Vedi `src/connect/help/README.md`.

## D-19 — Telefono spento per giorni: finestre di 7 giorni e servizio che conserva (2026-12-22)
- **Problema:** con argomenti che cambiavano ogni ora e chi riceve in ascolto di ±1 ora, una dieta inviata a telefono spento da più di due ore non arrivava mai.
- **Scelta:** argomenti che cambiano ogni **7 giorni** (in ascolto quello di prima, quello corrente e il successivo); scadenza del messaggio, finestra di freschezza e memoria anti-replay di 7 giorni; l'outbox riprova per 7 giorni (per età, non per numero di tentativi). **Scostamento da SEC-83** (rotazione oraria) **e SEC-84** (72 h). Costo: chi gestisce il servizio può collegare fra loro i messaggi di una coppia nella stessa settimana.
- **Ratchet:** il materiale di giro (ciphertext KEM e nuova chiave pubblica, ~2,3 KB) si ripete in **ogni** messaggio del giro: se si perdeva il primo, il collegamento restava rotto per sempre. **Non compatibile all'indietro:** programma del medico e app paziente vanno aggiornati insieme.
- **Identità:** validità 10 anni, rinnovo automatico, tolleranza di un giorno sull'orologio; il record fissato al pairing non scade da solo (prima dopo un anno non arrivava più nulla). Senza revoca firmata, un dispositivo rubato resta valido finché non lo si scollega.
- **Servizio di scambio:** il 22/12/2026 `broker.emqx.io` (wss 8084 e ws 8083) conferma i messaggi *retained* ma **non li riconsegna**, nemmeno di 20 byte: con quello nessun collegamento riesce. `broker.hivemq.com:8884` li riconsegna fino a 90 KB ed è ora l'indirizzo consigliato. Prima di mostrare il QR `runtime` chiama `check()`: un messaggio a perdere scritto e riletto. **Rischio residuo:** un servizio può smettere di conservare *dopo* il collegamento: i documenti restano «in attesa» e scadono dopo 7 giorni; va cambiato indirizzo e ricollegato il paziente.

## D-20 — Due servizi insieme, codice scritto a mano, pairing cifrato (2026-12-22)
- **Scelta del servizio: resta del professionista** (richiesta del proprietario: chi usa la funzione se ne assume la responsabilità). Niente è preselezionato; in Connettività si sceglie fra «HiveMQ + shiftr.io», uno solo dei due o un indirizzo proprio. L'elenco proposto è in `transport/services.js`, solo nel programma del professionista (**scostamento da SEC-03**: sono proposte pubbliche, non segreti; «public/public» di shiftr.io è la credenziale pubblica del servizio). L'app paziente continua a non avere indirizzi nel codice.
- **Due servizi:** si scrive su tutti e si legge da tutti (`multiRelay.js`), ne basta uno; fino a tre `wss://` nel QR. Costo: due gestori vedono IP e orari.
- **Misurato il 22/12/2026:** HiveMQ conserva fino a 86 KB; shiftr.io chiude la connessione su argomenti con `~` e oltre circa 64 KB (tetto 62 KB per messaggio, circa 50 KB di documento se è l'unico). EMQX non conserva. `test.mosquitto.org` e `mqtt.eclipseprojects.io` non rispondevano. Sono servizi di prova, senza garanzie né contratto: **per pazienti veri serve un servizio con accordo sul trattamento dei dati** (campo «Un indirizzo mio»).
- **Pairing cifrato** (`pairing/box.js`, AES-256-GCM, chiave HKDF dal segreto del QR): il servizio non vede i record dei dispositivi e chi non ha il QR non può far fallire il collegamento.
- **SAS scritta dal professionista** (`checkCode`, 12 cifre) invece del «È identico»: non si può confermare senza guardare il telefono. Tre errori annullano. Il paziente conferma e il codice resta sullo schermo. QR: validità 240 s (prima 120), per dare il tempo di scrivere.
- **Incompatibile con le versioni precedenti:** programma e app paziente vanno aggiornati insieme.

## D-21 — Alternative, indicazioni e integratori arrivano al paziente (2026-12-23)
- **Scelta del proprietario:** la dieta inviata porta anche ciò che il paziente già riceve su carta: alternative agli alimenti (nome, grammi, kcal), indicazioni e integratori (prodotto, dose, quando). **Estende D-15.** Restano fuori anagrafica, misure, diagnosi e il «perché» dell'integratore.
- **Rischio:** indicazioni e integratori sono testo libero e possono rivelare dati sanitari (per esempio una patologia). Restano cifrati end-to-end e passano dal controllo sul nome del paziente; l'informativa (v4) lo dice e va riaccettata.
- **Formato:** `body.indicazioni`, `body.integratori`, `pasti[].alternative[{i,n,g,kcal}]` (sul pasto: dentro la voce supererebbero la profondità 8 di `sync/message.js`). Un'app paziente non aggiornata ignora i campi nuovi. Nessun limite alzato: un piano molto grande con molte alternative può superare il tetto del servizio e viene rifiutato all'invio con un avviso.

## D-22 — Il piano senza server: QR stampato, messaggio da copiare; via i servizi pubblici (2026-12-24)
- **Perché:** le condizioni del broker pubblico HiveMQ ne vietano l'uso in produzione e sconsigliano dati personali; shiftr.io pubblico è un servizio di prova senza contratto sui dati. Il proprietario sceglie il QR stampato, con il messaggio come seconda strada.
- **Scelta:** `connect/offline/`. La stampa di dieta e scheda ha la pagina dei QR (gli stessi `doc.put`, compressi); «Copia il piano per l'app» per chi non può inquadrare. HiveMQ e shiftr.io non sono più proposti e le impostazioni che li avevano restano spente (programma e telefono). La modalità Online resta per chi ha un servizio proprio.
- **Rischio accettato:** QR e messaggio **non sono cifrati né firmati**. Sul foglio il piano è già in chiaro; il messaggio viaggia sul canale che il professionista usa già con il cliente. Chi lo ha può leggerlo; un QR fabbricato può far comparire un piano finto a chi lo inquadra. Dall'esterno si può solo aggiungere (ritiri e scollegamenti rifiutati), con limiti di dimensione prima di aprire i dati.
- **Si perde:** conferma di ricezione e ritiro di un piano dal telefono (si consegna la versione nuova, che sostituisce la vecchia).

## D-23 — Solo QR e messaggi: il resto è una prova messa da parte (2026-12-24)
- **Scelta del proprietario:** tolto del tutto il collegamento tra programma e app fatto con servizi di scambio (pairing, ratchet, buste, trasporto, audit, impostazioni). Il codice è conservato come «prova per un eventuale collegamento app paziente» in `docs/archivio/`. **Sostituisce** l'ultima riga di D-22 («la modalità Online resta»).
- Le decisioni D-01…D-22 su quel collegamento restano come storia; i requisiti corrispondenti sono sospesi.

## D-24 — Il ritorno: aggiornamenti cifrati dal paziente e recupero del diario (2026-12-24)
- **Richiesta del proprietario:** il paziente risponde con un messaggio (WhatsApp) che il professionista incolla e URBIOS smista; serve anche a non perdere il diario se il telefono si svuota.
- **Scelta** (`connect/scambio/`): col piano viaggiano chiave pubblica del programma (X-Wing, ricavata da un seme che sta solo in archivio), id opaco del paziente e un segreto in più per paziente. L'aggiornamento si cifra con X-Wing + segreto → HKDF → AES-256-GCM, con padding; l'intestazione (versione, id) è autenticata. Il diario di ritorno si cifra verso una chiave che il telefono ricava dalla passphrase (PBKDF2 600k): il professionista conserva solo la parte pubblica.
- **Rischi accettati:**
  1. **Nessuna firma.** Chi ha il foglio o il messaggio del piano ha id e segreto di quel paziente e può fabbricare un aggiornamento falso per lui (non può leggere quelli veri). L'unione non cancella mai: un falso aggiunge voci, non ne toglie.
  2. Il piano resta non cifrato e non firmato (D-22). Un piano finto potrebbe indicare un altro destinatario: il telefono lo blocca e chiede conferma se cambia professionista, ma **la prima volta si fida**.
  3. WhatsApp vede mittente, destinatario, orari e il testo cifrato (il link `wa.me` passa dai suoi server).
  4. Perso l'archivio (senza backup), i messaggi già mandati non si aprono più. Passphrase dimenticata ⇒ niente recupero.
  5. Chi ha l'archivio del professionista legge tutti gli aggiornamenti: vale la protezione dell'archivio (passphrase).
- **GDPR:** il professionista ora conserva dati di diario e allenamento del paziente in `paziente.dallApp`: informativa del paziente `2026-12-v4`; l'informativa dello studio e il registro dei trattamenti vanno aggiornati dal titolare (non è codice).

## D-25 — Il sesso viaggia con la scheda (2026-12-25)
- **Richiesta del proprietario:** in Analisi e Muscoli la figura (uomo o donna) si sceglie da sola.
- **Scelta:** `body.sesso` = 'M' o 'F' nella scheda, solo se scritto in anagrafica; ogni altro valore non parte e, in arrivo, fa rifiutare il piano. Il selettore a mano è stato tolto su richiesta del proprietario; senza il dato la figura è maschile. **Estende D-15.**
- **Rischio accettato:** QR e messaggio non sono cifrati (D-22), quindi chi li ha legge anche questo dato. Sul telefono resta nel documento cifrato e non si copia nelle preferenze in chiaro.

## D-26 — App paziente senza passphrase e senza blocco (2026-12-25)
- **Scelta del proprietario**, confermata dopo avergli detto cosa espone: si entra subito, niente passphrase, niente blocco a 5 minuti, niente tasto «Blocca». **Sostituisce** per l'app paziente la cassaforte con passphrase (D-14) e sospende SEC-100. L'archivio del professionista non cambia.
- **Come:** chiave casuale di 32 byte nella voce `vault` di IndexedDB (`{ v: 2, chiave }`), accanto ai dati. Lo stato resta cifrato AES-GCM, ma la cifratura non protegge da chi può leggere la memoria del telefono o del browser.
- **Rischio accettato:** chi ha in mano il telefono sbloccato legge peso, pasti, allenamenti e note (dati sulla salute). Li protegge solo il blocco del telefono. Le condizioni (`2026-12-v5`) lo dicono e vanno riaccettate prima di mandare. Il testo va rivisto dal consulente privacy.
- **Si perde:** il recupero del diario su un telefono nuovo per chi parte da ora (la chiave di ripristino nasceva dalla passphrase). Vedi D-27. Chi aveva la passphrase la scrive un'ultima volta e per il diario già mandato vale ancora quella.

## D-27 — Backup del paziente in un file, non cifrato (2026-12-25)
- **Richiesta del proprietario:** ogni tanto il paziente salva un file sul telefono, `N)URBIOS_nome_backup_data`, numerato; dopo ognuno l'app dice che il precedente si può cancellare, e avvisa se se ne carica uno più vecchio dell'ultimo fatto.
- **Scelta** (`src/patient/backup.js`, `ui/Backup.jsx`): JSON con diario, piani, nome, numero e data. Il numero è preso solo a salvataggio riuscito; l'elenco `{ n, at }` sta nel diario cifrato e nel file, e non torna mai indietro. Caricando, il diario del file **sostituisce** quello del telefono (sempre con conferma, se non è vuoto); i piani si aggiungono soltanto, vince la versione più recente.
- **Rischio accettato:** il file **non è cifrato**: chi lo apre legge dati sulla salute. Una password era già stata tolta dal proprietario (D-26) e una chiave messa nel file non proteggerebbe nulla. Lo dicono le condizioni (punto 5); dalla schermata la frase è stata tolta dal proprietario. **Deroga a SEC-101** per l'app paziente.
- **Cosa non c'è dentro:** nessuna chiave (né del telefono, né dello scambio col professionista). Su un telefono nuovo si scrive al professionista solo dopo che ha rimandato il piano. Viaggia `limite`, così le note scritte per un professionista di prima restano fuori anche lì.
- **In arrivo:** dimensione massima 40 MB, versione, ogni voce ricostruita e controllata (date, numeri, forma), chiavi pericolose scartate, piani passati dallo stesso controllo dei QR. Non c'è firma: un file scritto apposta può contenere dati falsi, ma entra solo se il paziente lo sceglie.
