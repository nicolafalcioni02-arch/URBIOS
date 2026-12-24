# Archivio e sicurezza (src/storage/)

Obiettivo: **tutto resta in locale** (nessun server, nessun account) ma i dati non devono sparire se si aggiorna il browser,
e non devono restare su un computer che non è più il proprio.

## Come funziona
```
 file archivio (.json)  ──apri──▶  memoria dell'app (db)  ──▶  copia di lavoro nel browser (IndexedDB)
        ▲                                   │                         (cifrata se l'archivio è cifrato)
        └────────────── salva ──────────────┘
                         "Esci" ──▶ salva il file + CANCELLA la copia nel browser
```
- Il **file** è la fonte di verità. Va salvato a ogni sessione (Chrome/Edge da PC: sovrascrive lo stesso file; altrove scarica una copia).
- La **copia nel browser** serve solo a non perdere il lavoro se si aggiorna la pagina; si cancella con "Esci".
- **Cifratura (opzionale)**: AES-256-GCM, chiave master casuale chiusa due volte (password + codice di recupero), PBKDF2-SHA256 600k.
  Senza password *e* senza codice i dati non sono recuperabili (scelta voluta: niente server).
- **Blocco alla chiusura**: con modifiche non salvate il browser mostra il suo avviso standard (`beforeunload`).
  Un sito web non può forzare un download in quel momento: per questo c'è anche la pastiglia rossa "Non salvato · Salva ora".

## Lavorare su più dispositivi Apple (`sync/`)

La cartella «Archivio URBIOS» sta in **iCloud Drive**. Il Mac (Chrome o Edge) è il punto di unione e legge la cartella
da solo. L'iPhone non può leggerla né scriverla da sé (limite di Safari): manda il suo file con «Salva su File» e
prende l'archivio scegliendolo. **L'unione non fa mai domande.** Attivo su Mac/iPhone/iPad (`SYNC_ON`, `PHONE_SYNC`).

| File | Ruolo |
|---|---|
| `sync/merge.js` | unione a tre vie, pura: regole e riga di resoconto |
| `sync/dallApp.js` | ciò che il paziente ha mandato dall'app si accumula, non si sceglie |
| `sync/lineage.js` | da quali versioni discende un file (chiave `sync` nel file, mai nel db) |
| `sync/history.js` | cartella `Storico`: versioni, copia giornaliera, copie prima di unire, file importati |
| `sync/engine.js` | Mac: raccoglie ciò che è cambiato, unisce, scrive; salvataggio con lo Storico |
| `sync/useMacSync.js` | quando controllare (apertura, ritorno sull'app, ogni 20 s) |
| `sync/phone.js`, `sync/usePhoneSync.js` | iPhone: nome del file da mandare, ricezione, ultimo archivio ricevuto |
| `sync/busy.js` | c'è qualcosa a metà? Allora l'unione aspetta (le schermate si ricaricano) |
| `../components/archive/PhoneSync.jsx` | schermata dell'iPhone, da «Altro → Sincronizza con il Mac», dal tondo e da «Esci» |

Prove: `npm run test:sync` (cartella finta, Mac e iPhone simulati).

### Casi coperti
| Caso | Cosa succede |
|---|---|
| Primo uso dall'iPhone: cartella fatta a mano, con soli `URBIOS_iphone_*` | sul Mac «Apri il mio archivio» parte dal più recente e unisce gli altri |
| Modificato o aggiunto da una parte sola | si prende |
| Stesso dato cambiato su entrambi | testi lunghi ed elenchi semplici: tutti e due; altrimenti resta il dispositivo su cui si unisce (l'altro è nello Storico) |
| Cancellato di là, rimasto intatto qui | si cancella; il Mac ne tiene copia nello Storico e dice cosa ha tolto |
| Più di metà dei pazienti spariti in un colpo (almeno 3) | non si cancella nessuno |
| Cancellato da una parte, modificato dall'altra | resta |
| Unione con una visita, una finestra o un campo a metà | aspetta; sull'iPhone lo dice |
| L'iPhone sostituisce l'archivio e copre il lavoro del Mac | recuperato dalle versioni nello Storico |
| Copie in conflitto di iCloud, più file salvati nella cartella | uniti e spostati nello Storico |
| File vecchio senza storia lasciato nella cartella | si aggiunge soltanto (può riportare un paziente cancellato) |
| iPhone: scelta per sbaglio una copia vecchia dell'archivio | non cambia niente |
| File incompleto (iCloud sta scaricando) | non si tocca, si riprova |
| Altro archivio, altra chiave, versione più nuova di URBIOS | non si sovrascrive; il lavoro aperto si può mettere da parte |
| Modifiche scritte mentre si unisce o si controlla | restano e risultano da salvare |
| Due pazienti diversi nati con lo stesso codice | restano due |
| Stesso numero di fattura, stesso paziente due volte | lo dice la riga di resoconto |
| Impostazioni di connettività (app paziente) | restano del singolo dispositivo |

### Regole da non rompere
- Mai scrivere l'archivio se è cambiato e non è stato letto e unito.
- Mai `removeEntry` su un file del professionista senza averne verificata la copia nello Storico.
- Una revisione (`sync.chain`) = un solo contenuto: una versione nello Storico non si riscrive mai.
- Senza antenato comune non si cancella nulla.
- L'iPhone non ha uno Storico: in un conflitto vince sempre lui, così non perde niente di non ancora mandato.

### Limiti
- Nello Storico le copie automatiche si sfoltiscono da sole e dei file mandati dall'iPhone restano gli ultimi 30; gli
  altri file importati non si toccano. Un paziente cancellato può quindi restare lì a lungo: per una richiesta di
  cancellazione (GDPR) va svuotata anche quella cartella.
- L'iPhone non scrive da solo nella cartella: servono i tocchi di «Invia al Mac» e «Prendi dal Mac». Per averlo senza
  tocchi serve un'app nativa (iCloud) o il collegamento cifrato di `src/connect` (multidispositivo, da fare).
- Dopo un invio il telefono non può sapere se il file è finito nella cartella giusta: lo sa solo quando riprende
  l'archivio dal Mac (l'avviso in «Esci» lo ricorda).

## File
| File | Ruolo |
|---|---|
| `schema.js` | schema unico del db, `SCHEMA_VERSION`, `normalizeDb` (migrazioni; conserva le chiavi sconosciute) |
| `cryptoVault.js` | cifratura, chiavi, codice di recupero (solo WebCrypto) |
| `archiveFile.js` | formato del file (chiaro / cifrato / vecchio JSON) |
| `workingCopy.js` | copia di lavoro nel browser (IndexedDB) |
| `folder.js` | Chrome/Edge: cartella «Archivio URBIOS» nel posto scelto dall'utente, `URBIOS_archivio.json` + `URBIOS_riserva.json`, salvataggio automatico; si ferma se il file manca o è cambiato. Gli avvisi sono in `components/archive/FolderNotice.jsx` |
| `fileIO.js` | salvataggio su file / download, lettura file |
| `legacy.js` | recupero dei dati lasciati in `localStorage` dalle versioni precedenti |
| `ArchiveProvider.jsx` | stato dell'archivio: crea, apri, salva, blocca, esci, sicurezza (`useArchive()`) |

## Regole
- **Mai** usare `localStorage` / `sessionStorage` per dati dell'utente: tutto va dentro il `db` (finisce nel file).
- Nuova chiave nel db? Va bene, viene conservata. Cambio di struttura? Alza `SCHEMA_VERSION` e gestiscilo in `normalizeDb`.
- "Entra (Demo)" esiste solo in sviluppo (`npm run dev`) o con `npm run build:demo`; `npm run build` è la versione ufficiale.

## Paziente di esempio

`example/` contiene il paziente di esempio (Pino Citosi) e le ricette di esempio, generati da `node archivio_demo/genera.mjs`.
`ArchiveProvider` li aggiunge alla vista del database (`db` del contesto) in ogni archivio, ma il database salvato
(copia di lavoro e file) contiene solo i dati veri: ogni modifica passa da `splitExample`, che tiene in memoria la parte
di esempio. Così l'esempio non crea "modifiche non salvate", non si esporta e torna com'era a ogni apertura.

## Connettività (src/connect)
`ArchiveProvider` espone `verifyPassword(pwd)` e avvia/ferma `connectManager` in base a `db.connect.mode` (default offline). La chiave dei dati di `connect/` è una **sottochiave HKDF** della chiave master (`urbios/v1/connect/dek-v1`): con archivio non cifrato o bloccato `connect/` non parte. Blocca/Esci fermano tutto e azzerano la chiave. Vedi `docs/sicurezza/` e `src/connect/README.md`.
