# Rotta — mappa dei file
Quarta schermata di Sport & Nutrizione: tutto il lavoro sul paziente in un posto solo. Calcola, mostra, confronta, ricorda; non dice cosa fare.
Concept e scelte: `PROGETTO.md`. Perimetro e parole ammesse: `docs/regolamentazione-dispositivo-medico.md`.
Ingressi: una voce in `src/views/ModeSelect.jsx`, la voce `rotta` in `src/looks/looks.js`, una condizione in `src/App.jsx`.

| Cartella / file | Cosa contiene |
|---|---|
| `Rotta.jsx` | contenitore: persona, viste, riga in fondo, modifiche con annulla (`modifica`), tastiera, incolla, pannelli, stampa, agenda/Chef/fatture |
| `rotta.css` | palette fredda e stile, tutto sotto `.rt` (più i token di `html[data-look='rotta']`) |
| `viste/` | `Gente` (elenco), `Persona` (figura, quadro, misure), `Cibo` (piano), `Lavoro` (scheda), `Tempo` (storico e confronto), `Diario`, `Importa` (lettura e conferma) |
| `pannelli/` | `Calcoli`, `Esterno`, `Paziente`, `Brevi` (obiettivo, AI esterna, «Come si scrive») |
| `ui/` | `Figura` (la persona disegnata, intera e in piccolo), `tratti` (il tratto: unico modo di mostrare un dato), `Riga` (dove si scrive), `parti` (campi, menu, pannello, dicitura fissa), `icone`, `moto` |
| `logic/figura.js` | geometria della figura: sagoma comune, punti di misura, interpolazione |
| `logic/riga.js`, `comando.js` | da testo scritto ad azione: misure, nomi, note, dati esterni, comandi |
| `logic/visita.js`, `corpo.js` | visite e misure; composizione corporea |
| `logic/quadro.js`, `fatti.js` | indicatori, variazioni; frasi di soli fatti |
| `logic/calcoli.js` | fabbisogno, macro, scenari, massimale, zone. Formula e fonte stanno accanto al calcolo |
| `logic/dieta.js`, `scheda.js`, `confronto.js` | piani e schede **negli stessi campi di sempre**, versioni, differenze |
| `logic/diario.js`, `memoria.js` | diario accanto a ciò che era in vigore; lettura e scrittura di `paziente.rotta` |
| `logic/ponte.js`, `base.js` | AI esterna a mano; numeri e date |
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
- Colore: un solo accento, blu, e vuol dire solo «differenza dalla data di confronto». Mai bene o male.
- Un dato nuovo si mostra con `Tratto` (`ui/tratti.jsx`): lunghezza da zero, centrato. Niente altri tipi di grafico.
- Prima di aggiungere qualcosa a una vista, guarda il conteggio in `PROGETTO.md`: al massimo sette elementi.
- Pieno = misurato o costruito qui; tratteggiato = professionista esterno; vuoto = riportato dal paziente.
- Nessuna rete in questa cartella. Se cambi `ponte.js` o `lettori/`, aggiorna il registro in `docs/sicurezza/audit.md`.
- Prima di chiudere: i due test, che cercano anche parole vietate, colori caldi e vecchi moduli.
