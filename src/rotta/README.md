# Rotta — mappa dei file
Quarta schermata di Sport & Nutrizione: tutto il lavoro sul paziente in un posto solo. Calcola, mostra, confronta, ricorda; non dice cosa fare.
Concept e scelte: `PROGETTO.md`. Problemi reali e limiti: `DOMANDE.md`. Perimetro e parole ammesse: `docs/regolamentazione-dispositivo-medico.md`.
È un aspetto, non un’area: si sceglie in Impostazioni → Aspetto e vale per Sport & Nutrizione. Ingressi: la voce `rotta` in `src/looks/looks.js` e una condizione in `src/App.jsx`.

| Cartella / file | Cosa contiene |
|---|---|
| `Rotta.jsx` | contenitore: testata, paziente, fogli, ciò che si può fare (`daFare`, `altre`), modifiche con annulla (`modifica`), tastiera, incolla, pannelli, stampa, agenda/Chef/fatture |
| `rotta.css` | colori e stile, tutto sotto `.rt` (più i token di `html[data-look='rotta']`) |
| `ui/` | `Grafico` (una misura nel tempo, con la maniglia dell'obiettivo), `Tappe` (le date di Visite, Piano, Scheda e Diario: in colonna a sinistra, in riga sotto i 1140 px), `linea` (come si disegna una serie), `Barra` (dove si cerca e si scrive), `parti` (campi, menu, pannello, dicitura fissa), `icone`, `moto` |
| `viste/` | `Pazienti` (elenco), `Percorso` (grafico, due date a confronto, cartella, storia, conto dell'obiettivo), `Visite`, `Piano`, `Scheda`, `Diario`, `Importa` (lettura e conferma) |
| `pannelli/` | `Calcoli`, `Esterno`, `Paziente`, `Brevi` (obiettivo, interruzione, AI esterna, gesti e tasti) |
| `logic/livelli.js` | le misure: serie, valore a una data, differenza, intervallo verticale, piani e schede in uso |
| `logic/tempo.js` | periodi, scala, giorni interi |
| `logic/scenario.js` | il conto dell'obiettivo nei due versi e la conferma |
| `logic/elenco.js` | ordine, filtri e viste della lista |
| `logic/riga.js`, `comando.js` | da testo scritto ad azione: misure, nomi, note, dati esterni, comandi |
| `logic/visita.js`, `corpo.js` | visite e misure; composizione corporea; controllo di battitura |
| `logic/quadro.js`, `fatti.js` | indicatori, variazioni; cronaca di soli fatti |
| `logic/calcoli.js` | fabbisogno, macro, massimale, zone. Formula e fonte stanno accanto al calcolo |
| `logic/dieta.js`, `scheda.js`, `confronto.js` | piani e schede **negli stessi campi di sempre**, versioni, differenze |
| `logic/diario.js`, `memoria.js` | diario accanto a ciò che era in vigore; lettura e scrittura di `paziente.rotta` |
| `logic/ponte.js`, `base.js` | AI esterna a mano; numeri e date |
| `lettori/` | formati del diario (sotto) |
| `esempi/` | modello per il paziente e due diari di prova, scritti male apposta |
| `test/` | `rotta.test.jsx` (il comando è in testa al file), `linguaggio.test.js` (`node --test`), `anteprima.jsx` + `pazienti.js` (sette pazienti di prova, solo in sviluppo) |

## Dove stanno i dati
- Diete: `visite[].dettagli.diet_*`. Schede e massimali: `paziente.allenamento`. Visite: `paziente.visite`. Nulla di nuovo: archivio, centro stampa, agenda e app paziente leggono come prima.
- Solo di Rotta: `paziente.rotta = { esterni, diario: { importazioni, voci }, obiettivi, appunti, scenari, pause }`; `db.rotta.ponte` (acceso o no) e `db.rotta.viste` (filtri salvati, senza testo libero). Allergie, patologie, farmaci e note sono i campi di sempre della cartella. Mai `localStorage`.
- I testi scritti dal paziente stanno in chiavi che iniziano per `nota`: è il nome che la redazione dell'app riconosce.

## Aggiungere un lettore del diario
1. Crea `lettori/nome.js` con questa forma:
   ```js
   export default { id: 'nome', nome: 'Nome leggibile', estensioni: ['ext'], riconosce: (testo) => 0.9, leggi: (testo, { oggi }) => ({ righe, avvisi }) };
   // file binari: { ..., binario: true, riconosceDati: (arrayBuffer) => true, leggiDati: (arrayBuffer) => ({ righe, avvisi }) }
   ```
2. Ogni riga nasce da `nuovaRiga({ data, tipo, testo, … })` in `testo.js`. Tipi: `alimento`, `esercizio`, `seduta`, `peso`, `saltato`, `nota`, `grezzo`. Per un alimento scritto a parole c'è `rigaAlimento`.
3. Ciò che non si capisce si restituisce comunque, come `grezzo` con il testo originale: non si scarta mai.
4. Aggiungilo a `LETTORI` in `lettori/index.js`. Abbinamento all'archivio, conferma, confronto e annullamento funzionano già.
5. Aggiungi un caso in `test/rotta.test.jsx`.

Altri strumenti (es. MyFitnessPal) hanno formati propri non documentati qui: se esportano un CSV con colonne riconoscibili si leggono già, altrimenti si copia il testo.

## Regole
- Un'azione nuova passa da `modifica(fn, testo)`: così si annulla.
- **Tre zone, sempre allo stesso posto**: a sinistra si sceglie (`.rt-misure`, `.rt-tappe`, `.rt-scelte`, larga `--S`), al centro si legge e si scrive (`.sx`), a destra si decide (`aside.dx`, larga `--D`). Un solo pulsante nero per volta.
- In Percorso centro e destra stanno in `.rt-destra`, perché il grafico li attraversa. Con tre colonne scorre `.rt-destra` o `.sx`, non la pagina (`scorre` in `Rotta.jsx`).
- Colore: un solo accento, verde acqua, e vuol dire solo «dopo». Mai bene o male.
- Una misura nuova si aggiunge in `logic/quadro.js` e compare da sola. Mai due misure nello stesso riquadro: la seconda va sotto.
- L'altezza del grafico è fissa: non cresce con lo schermo.
- Sotto i 1140 px le colonne sono due (la scelta passa sopra); sotto i 768 una, con le prime due sezioni di `aside.dx` prima del foglio e le altre dopo.
- Pieno = misurato; vuoto = riportato dal paziente; quadrato = professionista esterno. Prima, oggi e differenza usano le misure, non i valori riportati.
- Ogni gesto ha anche un comando visibile.
- Nessuna rete in questa cartella. Se cambi `ponte.js` o `lettori/`, aggiorna il registro in `docs/sicurezza/audit.md`.
- Prima di chiudere: i due test, che cercano anche parole vietate, colori caldi e vecchi moduli.
