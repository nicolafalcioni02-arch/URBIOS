# Rotta — mappa dei file
Quarta schermata di Sport & Nutrizione: tutto il lavoro sul paziente in un posto solo. Calcola, mostra, confronta, ricorda; non dice cosa fare.
Concept e scelte: `PROGETTO.md`. Perimetro e parole ammesse: `docs/regolamentazione-dispositivo-medico.md`.
Ingressi: una voce in `src/views/ModeSelect.jsx`, la voce `rotta` in `src/looks/looks.js`, una condizione in `src/App.jsx`.

| Cartella / file | Cosa contiene |
|---|---|
| `Rotta.jsx` | contenitore: paziente, linguette, modifiche con annulla (`modifica`), tastiera, pannelli, stampa, agenda/Chef/fatture |
| `rotta.css` | palette fredda e stile, tutto sotto `.rt` (più i token di `html[data-look='rotta']`) |
| `viste/` | `Quadro` (frase, partitura, storico), `Alimentazione`, `Allenamento`, `Diario`, `Importa` (lettura e conferma) |
| `pannelli/` | `Visita`, `Esterno`, `Calcoli`, `Paziente`, `Brevi` (obiettivo, appunto, AI esterna, scorciatoie) |
| `ui/` | `Partitura` (grafico), `Cerca` (⌘K), `parti` (campi, menu, pannello), `icone`, `moto` |
| `logic/quadro.js`, `fatti.js` | indicatori, barre, variazioni; frasi di soli fatti |
| `logic/corpo.js`, `calcoli.js` | composizione corporea; fabbisogno, macro, scenari, massimale, zone. Formula e fonte stanno accanto al calcolo |
| `logic/dieta.js`, `scheda.js`, `confronto.js` | piani e schede **negli stessi campi di sempre**, versioni, differenze |
| `logic/diario.js`, `memoria.js` | diario accanto a ciò che era in vigore; lettura e scrittura di `paziente.rotta` |
| `logic/ponte.js`, `comando.js`, `base.js` | AI esterna a mano; ricerca e comandi scritti; numeri e date |
| `lettori/` | formati del diario (sotto) |
| `esempi/` | modello per il paziente e due diari di prova, scritti male apposta |
| `test/` | `rotta.test.jsx` (il comando è in testa al file), `linguaggio.test.js` (`node --test`), `anteprima.jsx` + `pazienti.js` (sette pazienti di prova, solo in sviluppo) |

## Dove stanno i dati
- Diete: `visite[].dettagli.diet_*`. Schede e massimali: `paziente.allenamento`. Visite: `paziente.visite`. Nulla di nuovo: archivio, centro stampa, agenda e app paziente leggono come prima.
- Solo di Rotta: `paziente.rotta = { esterni, diario: { importazioni, voci }, obiettivi, appunti }`; `db.rotta.ponte` (acceso o no). Mai `localStorage`.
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
- Colore: un solo accento, blu, per ciò su cui si agisce. Nessun colore sui valori del paziente.
- Pieno = misurato o costruito qui; tratteggiato = professionista esterno; vuoto = riportato dal paziente.
- Nessuna rete in questa cartella. Se cambi `ponte.js` o `lettori/`, aggiorna il registro in `docs/sicurezza/audit.md`.
- Prima di chiudere: i due test, che cercano anche parole vietate, colori caldi e vecchi moduli.
