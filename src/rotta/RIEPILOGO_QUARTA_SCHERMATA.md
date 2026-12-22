# Rotta — riepilogo
Branch `quarta-schermata`, 22 dicembre 2026. Niente push, niente build.

## Come aprirla
`npm run dev`, apri un archivio o la demo, poi **Dove vuoi lavorare? → Rotta** (il pulsante «Cambia area» porta lì). Resta anche in Impostazioni → Aspetto.

## Il concept
**La partitura**: una riga per indicatore, tutte sulla stessa scala del tempo, con piani e schede come barre sotto. In alto una frase di soli fatti
(«Dal 10 feb al 14 dic: peso −9,9 kg al 6 ott, vita −11 cm»): le date nella frase sono i comandi. Una riga esiste solo se ha dati, e questo risolve
insieme ambito singolo, dati esterni e diario.
Scartate: linea del futuro da tirare (mostrava un esito sul paziente), tavolo con fogli, due colonne prima/adesso, foglio unico, sola riga di comando.

## Dispositivo medico
- **Tolti**: proposte, verdetti, fiducia, limiti automatici, taratura sulla bilancia, bozze scritte dall'AI.
- **Restano**: calcoli con formula e fonte, tacche neutre, fatti, versioni, scenari aritmetici etichettati «Non è una previsione».
- **Testi**: riga fissa in fondo a ogni vista; perimetro, parole e punti per il consulente in `docs/regolamentazione-dispositivo-medico.md`. Un test fallisce se una parola vietata torna nel codice.
- Il perimetro vale per Rotta: gli altri moduli e i documenti stampati non sono stati rivisti.

## Cosa si fa interamente qui
Ricerca paziente e azioni (⌘K, anche «peso 82,4» o «panca 80x6»), nuovo paziente, visita e misure, piano alimentare, scheda e progressioni, versioni a
confronto, obiettivi, appunti, dati esterni, diario, calcoli, stampa di ciò che è aperto. Agenda, Chef e Fatture sono i moduli di prima, aperti interi da «Altro».

## Un solo ambito e dati esterni
Nessun ruolo e nessuna domanda. Le sezioni compaiono quando esiste qualcosa; il resto sta in «Aggiungi». Dato esterno: **E** o Aggiungi → Dato di un
professionista esterno. Resta tratteggiato, con origine e data; «Costruisci» ne fa un piano o una scheda senza cancellarlo.

## Diario
- **Formati**: testo incollato o .txt, .csv, PDF creato dall'app paziente (provato con un PDF generato dal suo codice). Altri PDF: si copia il testo.
- **Conferma** riga per riga: correggere, spostare, unire, scartare. Ogni importazione si annulla in blocco.
- **Voci non capite**: restano come scritte, segnate «non calcolate», fuori dai totali; il giorno è dichiarato «somma parziale».
- **Nuovo lettore**: un modulo e una riga in `lettori/index.js`, istruzioni nel `README.md`.

## Uso dei dati
Tutto locale, dentro l'archivio. Piani, schede e visite negli stessi campi di sempre; il resto in `paziente.rotta`. Dal ponte AI non esce nulla del paziente.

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
- `src/rotta/test/rotta.test.jsx` (21 prove) e `linguaggio.test.js` (5): passano. Restano verdi le 102 prove di connettività.
- **Centro stampa**: piano e scheda creati qui passano nel generatore di documenti esistente; con diario e dati esterni le stampe di dieta, scheda, visita e andamento restano identiche. Per rifarlo a mano: apri un piano o una scheda e premi **P**.
- In anteprima: sette pazienti di prova, computer, tablet e telefono; con 70 pazienti il cambio richiede circa 65 ms.

## File
- Nuovi: tutto `src/rotta/` (mappa in `README.md`), `docs/regolamentazione-dispositivo-medico.md`. Aggiornato `docs/sicurezza/audit.md`.
- Ingressi: `src/views/ModeSelect.jsx` una riga; `src/looks/looks.js` descrizione e colori della voce Rotta; `src/App.jsx` una condizione.

## Scelte autonome
- Un piano consegnato si legge: per cambiarlo si crea una versione. «Correggi» resta possibile.
- Un peso riportato dal paziente non si sottrae a uno misurato in visita.
- Un giorno di diario incompleto non si confronta in percentuale con il piano.
- Il ponte rifiuta i numeri e le parole di salute, anche a costo di essere severo.

## Da sapere
1. **Esportazione anonima**: `src/dataExchange/anonymize.js` non conosce `paziente.rotta`, quindi diario, appunti e date resterebbero nel file «anonimo». Era fuori dai file modificabili. Basta `delete p.rotta`. Fino ad allora non usarla per pazienti con dati in Rotta.
2. **Schofield con peso e altezza** (`clinicalFormulas.js`): i coefficienti dell'altezza per gli uomini, e per le donne 30–59, sembrano sbagliati. Da verificare sull'articolo; in Rotta quella variante non c'è.
3. Le immagini, i PDF scansionati e i formati propri di altre app non si leggono.
4. Provata solo nel browser integrato: non su un telefono vero, né con lettori di schermo.
5. Le fonti sono citate a memoria e controllate sui valori: conviene una rilettura prima di mostrarle a terzi.
