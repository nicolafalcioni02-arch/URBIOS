# Rotta: progetto

## Finalità d'uso
Rotta calcola, mostra, confronta e ricorda i dati di una persona seguita da un nutrizionista, da un personal trainer o da chi fa entrambe le cose. Non consiglia, non giudica, non prevede, non blocca. Le scelte professionali restano del professionista. Il quadro completo è in `docs/regolamentazione-dispositivo-medico.md`.

## L'idea
**Il tempo del paziente è il posto in cui si lavora.** A sinistra di oggi c'è ciò che è successo: misure, piani, schede, visite. A destra c'è ciò che scrive il professionista: un valore, una data, e l'aritmetica che ne segue. Si tocca una data e tutto dice allora, oggi e la differenza. Si trascina un valore e si legge il piano ricalcolato.

**Firma: la soglia di oggi.** Una riga petrolio attraversa tutti i pazienti in elenco e resta al suo posto quando se ne apre uno: la linea della sua riga si allarga e diventa il grafico. Il colore vuol dire una cosa sola, il futuro e ciò che stai scrivendo.

## Il grafico è una tabella con le linee
La prima realizzazione di questa idea era un grafico alto quanto lo schermo. Era inutilizzabile: si sceglieva una data e la risposta era fuori vista, un terzo della larghezza era futuro vuoto, e più il monitor era grande più il problema cresceva. Le regole ora sono queste.

1. **Ogni riga è una misura**: nome, unità, allora, oggi, differenza e poi la linea. Il numero e la forma stanno alla stessa altezza dell'occhio.
2. **L'altezza la decide il contenuto**: 208 px la riga in primo piano, 40 le altre, 30 le corsie di piani, schede e visite. Mai lo schermo.
3. **Il tempo finisce dove finiscono i dati.** Niente mesi vuoti prima del primo dato; dopo oggi, solo fino all'ultimo obiettivo, scenario o appuntamento.
4. **Una scala per riga.** Mai due assi sovrapposti. «Insieme» confronta fino a quattro linee in percentuale da un punto comune.
5. **I dettagli stanno accanto e scorrono da soli**: cartella, piano, allenamento, cose accadute. Il grafico non se ne va.
6. **Negli altri fogli resta solo una fascia sottile del tempo** (circa 90 px): serve a scegliere la versione, non a decorare.

## Varianti provate
| # | Idea | Dove si rompe |
|---|---|---|
| 1 | **Corsie tutte uguali** | nessuna gerarchia: in cinque secondi non si sa dove guardare |
| 2 | **Doppio asse**, peso e kcal sovrapposti | gli incroci sembrano cause; fuori dal perimetro e statisticamente sbagliato |
| 3 | **Ventaglio in percentuale** | ottimo per «che cosa è cambiato di più», ma i chili spariscono e con sette linee le etichette si coprono. Resta come «Insieme» |
| 4 | **Fuoco e corsie** | scelta, poi maturata nella tabella con le linee |
| 5 | **Nastro**: il tempo scorre come una strada e oggi sta fermo al centro | metà schermo è futuro; con tre visite è quasi tutto vuoto |
| 6 | **Pellicola**: un fotogramma per visita | bella con cinque visite, illeggibile con venti; piani e schede non hanno un fotogramma |
| 7 | **Lente**: il periodo scelto si allarga, il resto si comprime | la pendenza cambia mentre si guarda: una linea che inganna |
| 8 | **Spirale o calendario** | mostra bene le abitudini, male una misura ogni due mesi |

| Prova | 4, fuoco e corsie | 3, insieme |
|---|---|---|
| Cinque secondi: che cosa vedo | peso, quanto, di quanto è cambiato | un ventaglio di linee |
| Due o tre gesti per i lavori frequenti | sì | sì |
| Dati parziali, un ambito solo | meno righe, stessa forma | con una linea sola non dice niente |
| Regola: non insinuare una causa | ogni linea ha la sua riga | le linee intrecciate la suggeriscono |
| 3 e 300 pazienti, telefono e monitor | la riga dell'elenco è la stessa del grafico | non sta in una riga d'elenco |

La 4 e la 3 sono state costruite e confrontate a schermo con gli stessi dati. Vince la 4; la 3 resta a un tocco.

## Lavorare sul grafico
| Gesto | Che cosa fa | Senza gesto |
|---|---|---|
| tocco sulla linea | sceglie «allora» | tasti ← e → |
| trascinare, con il mouse | un intervallo: allora e fine | non c'è |
| maniglia dopo oggi | uno scenario: valore in verticale, data in orizzontale | «Nuovo», «Scenario», poi Valore ed Entro |
| maniglia sulle kcal | il conto al contrario | cambiare il valore |
| nome di una riga | la porta in primo piano | uguale |
| barra di un piano o di una scheda | apre quella versione | foglio Piano o Scheda |

**Scenario.** Differenza di peso × 7.700 kcal ÷ giorni, sommata all'energia del piano in uso; la fonte è scritta. È un conto dichiarato, con la frase «Non è una previsione». Fino a tre insieme. Confermarne uno scrive l'obiettivo e apre una bozza: il piano in uso non cambia mai, e tutto si annulla.

## Sistema grafico
**Carattere** Inter: 14, 16, 20, 28; pesi 400 e 600; cifre tabulari. Niente sotto i 14 px, niente maiuscolo.

**Colore** fondo `#FFFFFF`, velo `#F3F6F8`, inchiostro `#0E1A24`, testo secondario `#54636F`, filo `#D9E0E6`, grigio dei segni `#AEBAC4`. Un accento, petrolio `#00717F`, con il suo velo `#EEF6F7`: solo futuro e ciò che si scrive. Mai bene o male.

**Segni** pieno = misurato o calcolato da misure; vuoto = riportato dal paziente; quadrato o tratteggio = altro professionista; gradini = valori di un piano; barre = quantità della settimana. In grigio con la data ciò che non è stato rifatto nell'ultima visita.

**Spazio** multipli di 4. Fili solo dove separano righe. Ombre solo su ciò che galleggia davvero (menu, avviso, pannello).

**Movimento** uno solo, 360 ms: la riga che diventa grafico. Con «riduci movimento» non c'è.

## Misure dello schermo
| Larghezza | Che cosa cambia |
|---|---|
| fino a 767 px | tre misure, nomi sopra le linee, dettagli sotto, pannelli dal basso, bersagli da 44 px |
| 768–1079 | tabella con le linee intera, dettagli sotto, pannelli di lato |
| da 1080 | dettagli in una colonna di 348 px con il suo scorrimento |
| da 1700 | colonna di 440 px, e più righe se c'è altezza |

## Trecento pazienti
Una tabella: nome, linea, valore, differenza, ultima visita, appuntamento, piano, scheda. Si disegnano solo le righe visibili. Si digita e Invio apre la prima. Ordine e filtri usano solo date e presenza di dati, scelti da chi guarda: nessuna graduatoria, nessuna segnalazione clinica.

## Critica
Le domande con cui la schermata è stata messa alla prova, le risposte e ciò che resta aperto sono in `DOMANDE.md`.

## Indicatori, calcoli, diario
Gli indicatori vengono da `logic/quadro.js`: ognuno esiste se ha almeno un punto. I calcoli da `logic/calcoli.js`, con formula e fonte sotto il risultato. Il diario entra da testo incollato, .txt, .csv o PDF dell'app paziente; si conferma riga per riga e si annulla in blocco. Le voci senza grammi o senza abbinamento restano testo e sono «non calcolate».
