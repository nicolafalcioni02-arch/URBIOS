# Rotta — riepilogo
Branch `quarta-schermata`, 22 dicembre 2026. Niente push, niente build.

## Come aprirla
`npm run dev`, apri un archivio o la demo, poi **Dove vuoi lavorare? → Rotta** («Cambia area» porta lì). Resta anche in Impostazioni → Aspetto.

## L'idea
**Il tempo del paziente è il posto in cui si lavora.** A sinistra di oggi le misure, i piani e le schede; a destra un valore e una data scritti da te, con il piano ricalcolato. La firma è la riga di oggi, che attraversa tutti i pazienti e resta ferma quando ne apri uno.

Il grafico non è più alto quanto lo schermo: è **una tabella con le linee**. Ogni riga dice allora, oggi, differenza e mostra la linea. I dettagli stanno accanto e scorrono da soli.

Otto varianti, le due migliori costruite e confrontate a schermo: elenco e motivi in `PROGETTO.md`. **122 domande di lavoro vero**, con risposta e stato, in `DOMANDE.md`.

## Gesti
Aprire una persona 1; confronto con una data 1; una visita intera 2 (scrivere, Invio); scenario 1; confermarlo 1; persona successiva 1; stampa 1.

## Dispositivo medico
- Calcola, mostra, confronta, ricorda. Nessuna proposta, verdetto, limite o previsione. Riferimenti solo come tacche con la fonte; scenari etichettati come calcolo.
- Dicitura fissa in ogni vista (più corta sul telefono). Un test fallisce se una parola vietata entra nel codice.
- Perimetro e punti per il consulente: `docs/regolamentazione-dispositivo-medico.md`. Vale per Rotta: gli altri moduli e i documenti stampati non sono stati rivisti.

## Cosa si fa interamente qui
Ricerca, nuova persona, visita e misure, composizione corporea, piano alimentare, scheda e progressioni, versioni a confronto, nutrienti, massimali, serie per gruppo muscolare, obiettivi, note, dati esterni, diario, calcoli, storico, stampa. Agenda, Chef, Fatture e Impostazioni sono i moduli di prima, aperti dal menu «…».

## Un solo ambito e dati esterni
Nessun ruolo e nessuna domanda: piano, scheda, tempo e diario compaiono quando esistono. Dato esterno: si scrive `2100 kcal` o `corsa 3 volte 45 min`. Ha il segno quadrato, con origine e data. «Costruisci da qui» ne fa un piano o una scheda (con le stesse sedute) senza cancellarlo.

## Diario
- **Formati**: testo incollato o .txt, .csv, PDF creato dall'app paziente. Altri PDF: si copia il testo.
- **Conferma** riga per riga: correggere, spostare, unire, dividere, scartare. Ogni importazione si annulla in blocco.
- **Voci non capite**: restano come scritte, «non calcolate», fuori dai totali; il giorno è «parziale».
- **Nuovo lettore**: un file e una riga in `lettori/index.js`; istruzioni nel `README.md`.

## Strumenti e fonti
| Strumento | Fonte |
|---|---|
| Metabolismo a riposo | Mifflin 1990; Harris–Benedict rivista da Roza e Shizgal 1984; Katch–McArdle 1996; FAO/OMS/UNU 1985; Schofield 1985 |
| Livello di attività, idratazione | EFSA 2013; EFSA 2010 |
| Macro in %, g o g/kg; scenari kcal ↔ kg | aritmetica; 7.700 kcal/kg, Wishnofsky 1958 |
| Massa grassa | Jackson–Pollock 3 e 7 pliche, Durnin–Womersley, con Siri 1961; BIA scritta a mano |
| IMC, vita, WHR; WHtR | OMS 2000 e 2008; NICE 2022 |
| Massimale, percentuali, zone FC, volume, dispendio | formule già nell'app, con il nome accanto; MET |

## Verifiche
- `rotta.test.jsx` (31 prove), `linguaggio.test.js` (5) e connettività (102): passano.
- **Centro stampa**: aperto da Rotta con tutti i documenti (22 fogli), visita appena scritta compresa. Le prove controllano che diario e dati esterni non cambino le stampe. A mano: apri un piano o una scheda e premi **Stampa** o ⌘P.
- A schermo: sette pazienti di prova; larghezze 375, 768, 1024, 1280, 1440, 1920; console senza errori di Rotta.
- 301 persone: tutti gli ordini, i filtri e la ricerca insieme sotto 0,8 secondi, con una prova che lo controlla.

## File
- Nuovi o rifatti: tutto `src/rotta/` (mappa in `README.md`). `docs/sicurezza/audit.md` non cambia: ponte e formati letti sono gli stessi.
- Ingressi: `looks.js`, solo colori e descrizione di Rotta. `ModeSelect.jsx` e `App.jsx` invariati.

## Scelte autonome
- Dall'elenco si riapre il foglio che avevi lasciato su quella persona; passando alla persona accanto resta il foglio in uso.
- Un piano consegnato si legge: per cambiarlo si crea una versione. «Correggi» resta possibile nel menu.
- Un nutriente che manca in archivio lo dichiara («valore noto per il …% del peso») invece di sembrare basso.
- Finite le settimane di una scheda si legge la data d'inizio, non «settimana 4 di 4».
- Rotta mostra allergie e patologie accanto al menù ma non controlla da sola gli alimenti.
- Un valore battuto male entra, con il ricordo della misura precedente e Annulla: la schermata non blocca.
- La skill `impeccable` chiedeva di scaricare un programma: usate solo le sue guide. `design-taste-frontend` è per pagine promozionali: usati solo il controllo del codice e la griglia di critica.

## Da sapere
1. **Esportazione anonima**: i dati di Rotta non escono più, ma restano altri campi dell'app (professionista, date dei documenti, campi ginecologici). Non condividerla ancora come anonima. Vedi `docs/sicurezza/audit.md`.
2. Immagini, PDF scansionati e formati propri di altre app non si leggono.
3. Provata solo nel browser integrato: non su un telefono vero, né con lettori di schermo.
4. Le fonti sono citate a memoria e controllate sui valori: conviene una rilettura prima di mostrarle a terzi.
