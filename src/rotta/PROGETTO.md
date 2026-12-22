# Rotta — nota di progetto

## Finalità d'uso
Strumento di **calcolo e organizzazione dei dati** per il professionista della nutrizione e/o dell'allenamento. Calcola con formule scelte
da chi lavora, mostra, confronta e ricorda. Le scelte professionali restano del professionista. Perimetro completo:
`docs/regolamentazione-dispositivo-medico.md`.

## Alternative considerate
| Idea | Perché no / perché sì |
|---|---|
| **La linea da tirare** (versione precedente) | Tirare il futuro significa mostrare un esito sul singolo paziente: rischio regolatorio alto. Capibile solo dopo una spiegazione. Scartata. |
| **Il tavolo**: indicatori e piani come fogli da spostare | Bello in demo, lento in studio: ogni paziente diventa un disordine diverso, da telefono non funziona. |
| **Prima / adesso**: due colonne fisse, tutto è differenza | Ottimo al controllo, vuoto alla prima visita, e perde l'andamento. Sopravvive come *confronto tra due date*. |
| **Il foglio unico**: la cartella come documento che si scrive | Semplice, ma il tempo sparisce e i grafici diventano figure in mezzo al testo. Sopravvive nel modo in cui si scrivono piano e scheda. |
| **La riga di comando**: si scrive e succede | Velocissima per chi la conosce, muta per chi non la conosce. Sopravvive come scorciatoia, mai come unico modo. |
| **La partitura** (scelta) | Una riga per indicatore, tutte sulla stessa scala del tempo; i piani sono barre sotto. Una riga esiste solo se ha dati. |

**Perché la partitura regge.** Lo stesso principio risolve quattro problemi: un solo ambito (le altre righe non ci sono, e non manca niente), i dati
esterni (sono righe e barre come le altre, tratteggiate), il diario (stesso tempo, segni vuoti), il confronto (due date, tutte le righe rispondono).
Non deduce niente: affianca. Rischio principale: può sembrare un grafico tra tanti. Risposta: il punto focale non è il grafico ma **la frase**
in alto («Dal 10 febbraio al 6 ottobre: peso −9,9 kg, vita −11 cm»), che è fatta di soli fatti e le cui date sono i comandi.

## Linguaggio dei segni (non serve il colore per capirlo)
- **pieno** = misurato o costruito qui · **tratteggiato** = inserito da te, da un professionista esterno · **vuoto** = riportato dal paziente
- blu = l'unica cosa su cui si sta agendo (data scelta, serie sovrapposta, azione principale)

## Mappa
```
paziente (nome in alto = ricerca)      Aggiungi · Calcoli · Stampa · Altro
 ├─ Quadro         frase + partitura (indicatori, piani, note del paziente) oppure storico in elenco
 ├─ Alimentazione  versioni a sinistra, piano che si scrive («riso 80, olio 10»), confronto tra versioni, consegna
 ├─ Allenamento    versioni a sinistra, scheda che si scrive («panca 4x8 60 rec 90»), progressione, massimali, confronto
 └─ Diario         giorni riportati accanto a ciò che era in vigore, note tali e quali, importazioni annullabili
pannelli a destra: visita e misure · dato esterno · importa diario · obiettivo · calcoli · AI esterna
```
Da «Altro»: Agenda, Chef e Fatture, montati da soli e interi (sono dello studio, non del paziente): un paziente aperto da lì torna in Rotta.

Le voci Alimentazione, Allenamento e Diario compaiono **quando esiste qualcosa** (o quando si sceglie da «Aggiungi»).

## Un ambito, l'altro, entrambi, dati parziali
Nessun ruolo, nessuna modalità, nessuna domanda iniziale. Decidono i dati: righe, barre, voci del menù e ordine dei calcoli.
- solo nutrizione → peso, composizione, circonferenze, barre dei piani alimentari; i calcoli partono da energia e macro
- solo allenamento → volume, carichi, sedute, barre delle schede; i calcoli partono da massimale e zone
- con dati esterni → una barra tratteggiata in più; da lì «Costruisci un piano da questi valori» senza perdere il dato
- nessun dato → tre inizi possibili, uno per riga

## Indicatori
Peso, massa grassa (% e kg), massa magra, FFMI, FMI, IMC, vita, fianchi, WHR, WHtR, collo, torace, braccio, coscia, polpaccio; volume della scheda,
carichi e volume riportati, massimali, sedute; kcal riportate. Ogni punto porta data, origine e metodo. Punti con metodi diversi non si uniscono.

## Dati
Visite, diete e schede: gli stessi campi di sempre. Ciò che non aveva un posto vive in `paziente.rotta = { esterni, diario, obiettivi, appunti }`.

## Palette
Fondo `#FFFFFF`, campiture `#F3F6F9`, righe `#DDE3EA`, inchiostro `#0F151D`, testo secondario `#566270`, accento `#2F54EB`.
Verde, giallo e rosso dell'app solo per lo stato dell'archivio e gli errori di inserimento: mai sui valori del paziente.
