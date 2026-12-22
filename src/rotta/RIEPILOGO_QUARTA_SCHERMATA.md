# Rotta — riepilogo
Branch `quarta-schermata`, 22 dicembre 2026. Niente push, niente build.

## Come aprirla
`npm run dev`, apri un archivio o la demo, poi **Dove vuoi lavorare? → Rotta** («Cambia area» porta lì). Resta anche in Impostazioni → Aspetto.

## L'idea: la figura e la riga
**La persona è disegnata dalle sue misure**: ogni circonferenza è un tratto, all'altezza in cui si prende e in scala. Il peso è il suolo su cui sta in piedi. Pasti e serie sono fatti dello stesso tratto.
**Una riga sola in fondo** serve per tutto: `peso 81,2 vita 88`, un nome, una nota, un diario incollato. La figura cambia mentre si scrive.
La firma è la sagoma di righe: l'elenco dei pazienti è la gente, in piedi, in scala.

Scartate: frase viva (300 testi uguali), anelli (si incrociano), orologio (il corpo resta fuori), bilancia (suggerisce una causa), costellazione (bella un giorno), foglio infinito (ci si perde), conversazione (sembra dare pareri), telaio (buchi), linea da tirare (la versione precedente, densa). Motivi in `PROGETTO.md`.

## Sistema grafico
Inter in quattro misure (14, 17, 28, 56) e due pesi. Bianco, grigi freddi, inchiostro. Un accento blu che vuol dire una cosa sola: la **differenza** dalla data scelta. Pieno = misurato; vuoto = riportato dal paziente; tratteggiato = professionista esterno. Nessun riquadro, nessuna ombra tranne nei menu. A sinistra *quando*, al centro la figura, a destra *quale*.

## Gesti e taglio
Aprire e capire una persona 1; persona successiva 1; misura o nota 2 (scrivere, Invio); grammi di un alimento 2; confronto con una data 1; stampa 1.
Sullo stesso paziente, cinque viste: **59 comandi contro 143, 431 parole contro 2.037**. Al massimo sette elementi per vista. L'elenco di ciò che è stato tolto è in `PROGETTO.md`.

## Cosa è cambiato dalla versione precedente
Via partitura, frase, linguette, barra di ricerca, finestra della visita: nuovo impianto, nuovo disegno, nuovi componenti. Riusata la logica (piani, schede, calcoli, diario, dati esterni). Nuove: figura, riga, elenco di persone, confronto toccando una data.

## Dispositivo medico
- Calcola, mostra, confronta, ricorda. Nessuna proposta, verdetto, limite o previsione. Riferimenti solo come tacche con la fonte; scenari etichettati come calcolo.
- Dicitura fissa in ogni vista (più corta sul telefono). Un test fallisce se una parola vietata entra nel codice.
- Perimetro e punti per il consulente: `docs/regolamentazione-dispositivo-medico.md`. Vale per Rotta: gli altri moduli e i documenti stampati non sono stati rivisti.

## Cosa si fa interamente qui
Ricerca, nuova persona, visita e misure, composizione corporea, piano alimentare, scheda e progressioni, versioni a confronto, nutrienti, massimali, serie per gruppo muscolare, obiettivi, note, dati esterni, diario, calcoli, storico, stampa. Agenda, Chef, Fatture e Impostazioni sono i moduli di prima, aperti dal menu «…».

## Un solo ambito e dati esterni
Nessun ruolo e nessuna domanda: piano, scheda, tempo e diario compaiono quando esistono. Dato esterno: si scrive `2100 kcal` o `corsa 3 volte 45 min`. Resta tratteggiato, con origine e data. «Costruisci da qui» ne fa un piano o una scheda (con le stesse sedute) senza cancellarlo.

## Diario
- **Formati**: testo incollato o .txt, .csv, PDF creato dall'app paziente. Altri PDF: si copia il testo.
- **Conferma** riga per riga: correggere, spostare, unire, scartare. Ogni importazione si annulla in blocco.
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
- `rotta.test.jsx` (27 prove), `linguaggio.test.js` (5) e connettività (102): passano.
- **Centro stampa**: aperto da Rotta con tutti i documenti (22 fogli), visita appena scritta compresa. Le prove controllano che diario e dati esterni non cambino le stampe. A mano: apri un piano o una scheda e premi **Stampa** o ⌘P.
- A schermo: sette pazienti di prova; larghezze 375, 768, 1024, 1440, 1920; console senza errori di Rotta.
- 300 persone: scorrimento 0,3 ms a passo, al massimo 18 ms per tasto nella ricerca. I fotogrammi reali non si sono potuti contare, perché l'anteprima girava in secondo piano.

## File
- Nuovi o rifatti: tutto `src/rotta/` (mappa in `README.md`). Aggiornato `docs/sicurezza/audit.md`.
- Ingressi, invariati in questo giro: `ModeSelect.jsx` una riga, `looks.js` la voce Rotta, `App.jsx` un import e una condizione.

## Scelte autonome
- Dall'elenco si apre sempre la figura; passando alla persona accanto resta la vista in uso.
- Un piano consegnato si legge: per cambiarlo si crea una versione. «Correggi» resta possibile nel menu.
- Un nutriente che manca in archivio lo dichiara («valore noto per il …% del peso») invece di sembrare basso.
- Finite le settimane di una scheda si legge la data d'inizio, non «settimana 4 di 4».
- Dove manca una misura la figura segue una sagoma uguale per tutti, a fili sottili.
- La skill `impeccable` chiedeva di scaricare un programma: usate solo le sue guide. `design-taste-frontend` è per pagine promozionali: usati solo il controllo del codice e la griglia di critica.

## Da sapere
1. **Esportazione anonima**: i dati di Rotta non escono più, ma restano altri campi dell'app (professionista, date dei documenti, campi ginecologici). Non condividerla ancora come anonima. Vedi `docs/sicurezza/audit.md`.
2. Immagini, PDF scansionati e formati propri di altre app non si leggono.
3. Provata solo nel browser integrato: non su un telefono vero, né con lettori di schermo.
4. Le fonti sono citate a memoria e controllate sui valori: conviene una rilettura prima di mostrarle a terzi.
