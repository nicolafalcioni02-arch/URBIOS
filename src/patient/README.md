# App paziente (src/patient/)

App **separata** dal programma del medico: `patient.html` + `vite.patient.config.js` → `dist-patient/` (file multipli, da pubblicare su GitHub Pages).
Il professionista consegna diete e schede col QR stampato sul piano o con un messaggio da incollare (D-22, `connect/offline/`); il paziente risponde con un messaggio cifrato su WhatsApp. Negli aggiornamenti il paziente è indicato solo da un codice: il nome che scrive resta sul telefono (vedi «Nome»).

## Comandi (li lancia l'utente; non eseguiti in sessione)
```bash
npm run dev:patient     # prova in locale (CSP tolta in sviluppo)
npm run build:patient   # produce dist-patient/
npm run test:connect    # include i test di src/patient/test
```

## File
| File | Ruolo |
|---|---|
| `runtime.js` | logica senza UI: cassaforte (passphrase), consenso, collegamento da QR, sync, documenti. Testata in Node |
| `App.jsx` | macchina a stati: benvenuto → consenso → passphrase → (collega) → home; blocco per inattività 5 min |
| `ui/Benvenuto.jsx` `bits.jsx` (AuthShell) | pagina del nome al primo avvio; cornice comune di Informativa / Passphrase («Accedi») / Collegamento, con i 3 passi |
| `ui/Disegni.jsx` `ui/nome.js` | icone dei pasti, miniature degli esercizi, muscoli del giorno; nome e saluto |
| `app.css` | schermate a tutta altezza di Home, Dieta, Scheda e benvenuto (`dz*`, `pb*`, `pa*`); si carica dopo `retro.css` |
| `ui/Shell.jsx` | dopo il collegamento: 4 tab (Home, Dieta, Schede, Profilo) con dock a capsula; in «Schede» (`Schede.jsx`) si vede subito la scheda, analisi e archivio delle vecchie schede sono schermate a parte; `Home.jsx` (saluto, allenamento con i muscoli, pasto successivo, quattro tasti), `TrainDetail.jsx` (esercizi), `Live.jsx` (allenamento guidato: tempi calcolati dall'orologio, schermo acceso con wake lock, bip/vibrazione; un solo cronometro sul foglio, tempo come `TempoBar` con cursore, «Fatta»/riposo con livello viola che scende e ±15 s, RPE scelto prima di «Fatta» (si corregge modificando la serie, o a fine seduta per l'ultima; niente selettore in riposo), «ultima volta» apre il foglio «Storico», note in un foglio, «Suggerito» solo se diverso dal carico, «Corpo libero» se il carico è 0, pausa con «Esci»), `Nutrition.jsx` + `MealSheet.jsx` (dieta e registro pasto; il foglio peso usa `Ruler.jsx`, righello a passo 0,1), `Tools.jsx` (fogli controllo, spesa con riordino ritardato, appunti), `logic.js` (lettura «4x10», «90s», chiavi del diario) |
| `ui/Consent.jsx` `Passphrase.jsx` `Home.jsx` `DocView.jsx` `Settings.jsx` `bits.jsx` | schermate (classi `pt-*` in `patient.css`) |
| `scan.js` | lettura QR con fotocamera (jsQR, tutto sul dispositivo) |
| `barcode.js` `foodlookup.js` | codice a barre dei prodotti (BarcodeDetector o ZXing) e ricerca su Open Food Facts: **l'unica chiamata di rete verso un servizio esterno**, solo il codice a barre, usata nella Spesa; prezzo e negozio li scrive il cliente (`tools.buys` nel diario, con il registro degli acquisti) e la Spesa ne ricava la stima Prodotti salvati in `tools.prods` (per 100 g, con macro) e collegati a una voce della dieta in `tools.links`: entrano nella ricerca alimenti (`ui/foods.js` `prodFoods`), i pasti partono dal prodotto collegato (`MealSheet`), le voci portano `mm` (macro per 100 g) e `dayMacros` li somma (`Nutrition`). |

Riusa `src/connect/` (stessi moduli del medico, `role: 'patient'`) e `storage/cryptoVault.js` (PBKDF2 600k + AES-GCM).

## Scambio col professionista (ritorno su WhatsApp)
La logica sta in `scambio.js` + `diario.js` (+ `src/connect/scambio/`), senza UI. L'interfaccia:

| File | Ruolo |
|---|---|
| `ui/Messaggi.jsx` | «Messaggi», l’unico posto dello scambio col professionista (dalla Home, dal Profilo e dai richiami): interruttore Ricevi / Manda, tutto avviene lì senza cambiare schermata; da «Manda» si aprono anche gli appunti |
| `ui/scambio/Ricevi.jsx` | incolla il messaggio del piano, fotocamera sui QR, professionista diverso, diario da recuperare con la passphrase |
| `ui/scambio/Manda.jsx` | il diario al professionista: aeroplanino (`mondo/aeroplano.js`), cosa parte, «Scrivi due righe», un tasto «Manda su WhatsApp». Il testo si prepara PRIMA del tocco (copia e `wa.me` devono stare nello stesso gesto) |
| `ui/Riparo.jsx` | se una schermata va in errore: riprova, o togli i piani tenendo il diario |
| `ui/Richiamo.jsx` | nuvoletta su «Oggi»: «come va?» (rimandabile a domani, `tools.promemoria`) e diario da recuperare |
| `ui/NotaPiano.jsx` | note accanto a pasti ed esercizi (`tools.notePiano`), partono con l'aggiornamento |

`ui/scambio.css` tiene gli stili; `App.jsx` ricava la chiave di recupero a creazione/sblocco e fa aspettare `importa`.
In modalità prova: `?recupero`, `?cambio` (poi incolla `URBIOS1:AAAA#`), `?nostudio`; `?lungo` mostra il caso del messaggio lungo.

## Come funziona
1. **Primo avvio:** informativa + 3 consensi distinti (dati salute, condizioni, scambio) → passphrase ≥ 12 caratteri → cassaforte. Il consenso (versione, data) si salva cifrato.
2. **Il piano:** «Inquadra il piano» (uno o più QR, in qualsiasi ordine) o «Incolla il messaggio» (`rt.importa`). Lo stesso tasto legge anche il QR di collegamento, per chi usa un servizio proprio. **Collegamento:** il medico mostra il QR; il paziente lo inquadra (o incolla il testo). Da Profilo → «Collega di nuovo» si rifà con un QR nuovo (stesso o altro professionista: il nuovo sostituisce il vecchio; i piani ricevuti restano). L'indirizzo del servizio di scambio (o i due, D-20) è **nel QR** (nessun endpoint nel codice). Il telefono mostra 12 cifre, il paziente conferma e il professionista le scrive sul computer → collegato.
3. **Uso:** ogni 30 s (e col tasto Aggiorna, o tornando sull'app) controlla la casella, riceve documenti, manda la conferma di ricezione. Tutto resta cifrato sul telefono (IndexedDB, chiave dalla passphrase).
4. **Blocco:** 5 minuti senza azioni dell'utente (o al ritorno da sfondo) ⇒ chiave dalla memoria, serve la passphrase. «Elimina tutto» = cancellazione locale: il professionista non viene avvisato.

## Sicurezza: cosa c'è e cosa NO
- CSP via `<meta>` (`script-src 'self'`, niente inline); `connect-src https: wss:` perché l'indirizzo del relay (https o broker MQTT, D-17) arriva dal QR; in `dev` la CSP è tolta, quindi va provata sulla build. **`frame-ancestors` non è applicabile da `<meta>`** (GitHub Pages non permette header): clickjacking non mitigato dalla CSP.
- Nessun `innerHTML` nel codice dell'app (solo nodi React). Nessun font/script esterno (i caratteri dell'aspetto retrò stanno in `fonts/`).
- **Service worker (`sw.js`, scritto dalla build con versione ed elenco file):** in cache solo i file statici della build (HTML, `assets/`, manifest, icone), messi all'installazione. Senza rete l'app si apre e funziona; la rete serve solo a ricevere i piani.
  Il service worker nuovo subentra solo alla chiusura e riapertura dell'app (niente `skipWaiting`/`claim`); pagine prima dalla rete, il resto prima dalla cache.
  L'app tenuta in memoria da iOS non si ricarica da sé: su benvenuto e schermata di blocco `App.jsx` (`useVersioneNuova`) confronta lo script della pagina pubblicata col proprio e, se è cambiato, ricarica.
  La cache si legge con `ignoreVary` (un server con «Vary: Origin» lasciava la pagina bianca senza rete). Mai in cache: risposte del relay, altre origini, dati clinici (restano in IndexedDB cifrato). Non esiste in sviluppo (solo `import.meta.env.PROD`).
- **Testo dell'informativa e consensi da far revisionare** a un consulente privacy/DPO (SEC-97: DPIA, titolare/responsabile, conservazione).
- Passphrase persa = dati persi (il medico può rinviare). Nessun recupero per scelta.
- Documenti: dieta (giorni → pasti → voci) e scheda (settimane → giorni → esercizi) hanno una vista dedicata con schede a tab; qualunque altra forma ricade nella vista generica.
- **Provata il 22/12/2026** nel browser (flussi completi con medico e broker finti) e nel Simulatore iOS 27 (installazione, schermo intero). **Non provata** su telefono reale: fotocamera/QR, vibrazione, audio, schermo acceso; Android.
- iPhone, app installata: `html { min-height: 100lvh }` in `display-mode: standalone` (senza, resta una fascia vuota in basso).
- Ereditati: ratchet scritto da noi (D-13), Worker del relay mai distribuito, nessuna revisione crittografica esterna.

## Interfaccia (tema chiaro, stesso aspetto del primo accesso del professionista)
- Sfondo bianco con macchie lime e lilla e bollicine (`bits.jsx: Backdrop`, usa `Sfondo` di `src/views/ProfileSetupPhone.jsx`), **senza fasce né onde in testa**; riquadri di vetro bianco, nero `#17181B` per selezioni e tasto principale (capsula), **lime `#D8FD38`** per la tab attiva, i grafici e ciò che si evidenzia; lilla `#BAB2F0` solo come sfumatura. Niente viola né corallo. Le regole stanno in fondo a `patient.css` («Stesso aspetto del primo accesso»): le nuove si aggiungono in fondo. Restano scuri solo l'allenamento guidato (nero + foglio bianco) e il saluto «Buon allenamento».
- Primo avvio (`ui/Benvenuto.jsx`): «Come ti chiami?» e saluto «Ciao, …». Riparte quando si chiude la guida all'installazione (evento `urbios:installa-chiusa`), così su iPhone prima si installa e poi si vede il benvenuto. Chi ha già la cassaforte non lo rivede. Su iPhone la guida all'installazione è la stessa del professionista (`src/views/InstallaIphone.jsx`, da `ui/Installa.jsx`); su Android resta il foglio `pt-inst`.
- **Nome** (`ui/nome.js`): facoltativo, in `localStorage` **non cifrato** (serve prima dello sblocco), mai inviato; compare nel saluto, in Profilo (dove si cambia) e nel riassunto PDF (testata, piè di pagina, nome del file). Si cancella con «Elimina tutto» / «Cancella e ricomincia».
- **Tutta altezza:** Home, Dieta e Scheda (`.pt-main.is-pa`, solo aspetto normale) riempiono lo schermo, scorre solo l'elenco; sotto gli 800 px di altezza si stringono.
- **Tastiera:** `useKeyboardInset` (`src/hooks/`) tiene fogli e benvenuto sopra la tastiera (`html[data-kb]`, `--vvh`); la ricerca alimento è un foglio a tutta altezza (`Sheet full`).
- **Mattoni condivisi (`ui/bits.jsx`, UX-06.1):** `Sheet` (foglio dal basso con maniglia, si chiude trascinando giù dall'intestazione), `Lst` (stesso per i fogli a lista), `Step` + `useHold` (stepper «±»: tenuto premuto ripete, il numero si tocca e si scrive), `Count`, icone nuove (`clock`, `trash`, `qr`, …). `ui/Tempo.jsx`: `parseTempo` e `TempoBar` (non ancora usata). Variabili `--u-*` (sistema colori UX-06) su `:root`; i fogli non hanno più «Annulla»/«Chiudi» in fondo.
- **Testi lunghi:** `ui/Clamp.jsx` taglia su N righe e mostra «Leggi tutto» solo se il testo è davvero tagliato; il riquadro si apre sul `body` con sfondo sfocato.
- **Installabile:** `public/` (manifest, icone) e tag per iPhone in `patient.html`; il service worker (`sw.js`) tiene in cache la shell.
- **Pubblicazione:** il sito sta nel ramo `gh-pages` (`paziente/` = build di `dist-patient`), il codice su `main`.
- **Diario locale** (`rt.log`: serie fatte, carichi, pasti, fuori piano): salvato cifrato sul telefono PRIMA di tutto, anche senza rete. Esce solo quando il paziente lo manda da «Messaggi».
- **Non presenti perché i dati non esistono** nei documenti inviati: foto/nome del paziente (anonimato), video e foto degli esercizi scattate dal professionista (le figure del catalogo invece ci sono: `ui/Figura.jsx`, abbinate per nome, tasto nel riepilogo della scheda e nell'allenamento), calorie bruciate, orari dei pasti, notifiche. Il tracker mostra serie fatte e tempo; lo sfondo è un gradiente.
- Non provata su telefono vero (vibrazione e audio dipendono dal dispositivo; iOS richiede un tocco per attivare l'audio).

- **Aspetto retrò** (ora spento: `RETRO_ATTIVO = false` in `aspetto.js`, codice e stili restano; da acceso si sceglie dal Profilo; `aspetto.js`: preferenza in `localStorage`, vale anche sulle schermate di accesso; `useRetro()` per ciò che cambia struttura): l'app come un piccolo computer d'epoca. `retro.css` (vale solo con `<html data-look="retro">`; finestre = attributo `data-win` con il nome nella barra) + `ui/retro/` (`RetroHome.jsx` scrivania, `RetroScheda.jsx` scheda come finestra unica al posto di `TrainDetail`, `icons.jsx`, `Cifre.jsx` cifre a quadretti dei cronometri, che stanno in finestre). Toccano anche Home, Shell (barra con i nomi), Nutrition (tacche delle calorie, elenco `pt-mls`), Settings, Live. Colori e immagini di `src/looks/`. Caratteri in `fonts/` (Pixelify Sans e Space Grotesk, serviti dall'app: `font-src 'self'` nella CSP). Una schermata nuova va controllata in entrambi gli aspetti.

## Senza aspetto retrò: il mondo a bollicine (`ui/mondo/`)
Vale per le 4 tab (Oggi, Pasti, Palestra, Peso) e le schermate interne; il paragrafo qui sotto su retrò e le voci sulle tab Home/Dieta/Schede descrivono la struttura di prima, ancora usata in retrò.

| File | Ruolo |
|---|---|
| `mondo/motore.js` `Mondo.jsx` `forme.js` | una sola tela WebGL di sferette che cambia forma; ogni schermata mette un `<Palco>` (toccando, le sferette schizzano) |
| `mondo/pezzi.jsx` `mondo.css` | titolo, tasto «tieni premuto», tastini, `Scena` (schermate interne: titolo, forma, contenuto che scorre) |
| `mondo/strada3d.js` | la strada della Palestra in three.js, caricata solo aprendo quella tab: un'isola per settimana, strada asfaltata (mezzeria lime sul tratto fatto), ponti, tappe, sfera che rotola, traguardo. L'ingresso è un volo di camera sul mondo già completo: niente pezzi che cadono o compaiono. Le scritte sono pulsanti HTML messi a ogni fotogramma, ritagliate dove la sfera passa davanti. A fine allenamento (`finito`, da Shell `sub.name === 'fine'`) il numero della tappa si appiattisce, il disco diventa lime e la sfera passa alla successiva. Senza WebGL resta un elenco |
| `mondo/aeroplano.js` | le forme dell'invio: aeroplanino di carta con la scia (vola via) e spunta di «Fatto!» |
| `mondo/Ghiera.jsx` | peso: ghiera a tacche da girare, − e + ai capi. Il peso si segna solo qui (Andamento è di sola lettura) |

- **Pasti:** un pasto per volta. Tenendo premuto si apre il pasto a tutto schermo (grammi, sostituisci, aggiungi, «Conferma»). «Dieta» apre il piano con ogni pasto scritto per intero.
- **Superserie e drop set** (`ui/logic.js`): nell'allenamento guidato gli esercizi con la stessa sigla si alternano una serie a testa, con riposo solo a fine giro. I drop arrivano nel campo `drop` dell'esercizio, si fanno subito dopo la loro serie e si salvano dentro di essa (non compaiono nel PDF del riassunto).
- **Palestra:** la strada; toccando una tappa si apre la scheda del giorno (`TrainDetail.jsx`): per ogni esercizio la foto in movimento (inizio/fine da `Figura.jsx`, altrimenti i muscoli lavorati), serie, ripetizioni e peso grandi; toccandolo si apre in grande con il resto a parole.
- **Accesso:** «Come ti chiami?» (`Benvenuto.jsx`), poi informativa e passphrase.

## Modalità prova (solo sviluppo)
`demo.html` (o `?prova`) apre l'app con dati finti (`demo.js`: 2 schede, 1 dieta con 2 giorni), senza cassaforte né collegamento; nulla viene salvato. Da computer il selettore accanto al telefono (`main.jsx`) passa dalla demo all'app vera.

- **Stato degli allenamenti** (`logic.js: dayStatus, currentWeek`): ogni giorno è *fatto* (tutte le serie, con data), *in corso* o *da fare*; si vede su Home (spunta, «Fatto il …», «X di Y fatti»), tessere settimana (pallini) e selettore giorni. Il riquadro in alto mostra il PROSSIMO allenamento da fare. La **home è minimale**: saluto, prossimo allenamento, pasto successivo e i tasti Peso, Controllo, Spesa, Appunti; un allenamento iniziato si può riprendere per 2 giorni (`logic.js: sessionDate`), la Home avvisa quando sta per scadere e «Riprendi» apre direttamente l'allenamento guidato; dopo il blocco per inattività si rientra in Live (puntatore solo in memoria, `App.jsx: resume`, max 30 min). Gli elenchi stanno nelle tab Schede e Dieta, «Controlla nuovi piani» nel Profilo.
- **Giorno di dieta di oggi** (`logic.js: dietDayToday`): i giorni non hanno il giorno della settimana, quindi vale la scelta del paziente (tocco nella tab Dieta, salvata in `log.tools.dietDay = {date, docId, d}` per quella data), poi il giorno con più pasti già registrati oggi, poi il nome del giorno nel titolo, poi (se i giorni sono 7) lunedì…domenica, altrimenti il primo. Lo usano `nextMeal`, `Rings` e la tab Dieta; il totale «Oggi» è la somma di tutti i pasti della data (`dayKcal`), non del solo giorno selezionato.
- **Tab Schede** (`Schede.jsx`): parte alta FISSA (logo lime + una voce per scheda/visita, che si rimpiccioliscono se sono tante) sullo sfondo d'acqua con gli angoli in basso arrotondati; parte bassa bianca che scorre: riepilogo (allenamenti, serie, muscoli), **omino** davanti/dietro con i muscoli colorati (`BodyMap.jsx`), serie per settimana, serie per muscolo, **forza** (variazione media del carico massimo e volume in kg rispetto al periodo precedente, per esercizio; le ripetizioni non si registrano), archivio delle schede finite. Toccando una voce si aprono settimane e giorni. Tutto calcolato dal diario locale (`log.hist`, `log.weights`); i muscoli vengono dal NOME dell'esercizio (`muscles.js`, regole per parole in italiano/inglese: un esercizio con nome insolito non colora nulla). Le schede ritirate dal professionista non compaiono.
