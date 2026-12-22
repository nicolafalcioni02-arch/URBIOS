# Rotta: progetto

## Finalità d'uso
Rotta calcola, mostra, confronta e ricorda i dati di una persona seguita da un nutrizionista, da un personal trainer o da chi fa entrambe le cose. Non consiglia, non giudica, non prevede, non blocca. Le scelte professionali restano del professionista. Il quadro completo è in `docs/regolamentazione-dispositivo-medico.md`.

## Perché si è rifatta
La versione precedente chiedeva di essere studiata: circa sessanta cose per pagina, sette grafici insieme, quattro colonne di numeri, gesti senza spiegazione. «Insieme» sovrapponeva chili, kcal e carichi in percentuale: un solo picco rovinava la scala e le etichette cadevano sulle linee. Non si capiva da dove cominciare.

## L'idea: prima, oggi, dopo
Chi segue un paziente pensa in tre tempi: com'era, com'è, dove si va. La schermata è fatta così, e solo così.

- **A sinistra, su bianco: ciò che è stato.** Si legge, si confronta.
- **A destra, su verde acqua: ciò che viene dopo.** Si scrive, si decide, si agisce.
- **Oggi è il bordo tra i due.** La linea del paziente arriva fin lì, e continua tratteggiata nel verde se si fissa un obiettivo.

**Una regola sola da imparare: se vuoi fare qualcosa, è nel verde.** Vale in ogni foglio e nell'elenco. La firma è questa colonna, sempre allo stesso posto, attraversata dalla linea.

## Chi ha detto cosa
Il progetto è stato discusso da cinque punti di vista, ognuno con il diritto di fermare gli altri.

| Punto di vista | Che cosa ha chiesto | Che cosa ne è uscito |
|---|---|---|
| Nutrizionista | «Ho il paziente davanti: dimmi com'era, com'è, e fammi scrivere» | tre tempi, casella di scrittura sempre in alto a destra |
| Interazione | un gesto non spiegato non esiste | ogni gesto ha un comando scritto con un verbo; le date sono dentro una frase |
| Disegno dell'informazione | una scala per volta, numeri accanto ai punti | un solo grafico, valori e date scritti sui punti; il secondo si mette sotto, mai sopra |
| Tipografia | gerarchia con la misura, non con le righe | cinque misure, molto spazio, quasi nessun filo |
| Scettico | «togli» | via schede di stato, percentuali sovrapposte, finestre laterali, legende |

## Idee messe a confronto
| Idea | Perché no, o che cosa ne resta |
|---|---|
| **Quaderno**: una pagina per visita | per confrontare bisogna sfogliare. Resta la riga delle tappe |
| **Tre stanze**: linea in alto, sotto corpo, cibo, allenamento | disegnata a schermo. Pulita, ma il confronto sparisce e il futuro è un rettangolo vuoto |
| **Racconto**: la cartella come testo | va letto. Resta la frase con le date e quella dell'obiettivo |
| **Cruscotto a riquadri** | sembra ogni altro programma, e riporta alla densità |
| **Mappa del corpo** | esclude chi ha solo piano o scheda |
| **Prima, oggi, dopo** | **scelta**. Disegnata a schermo accanto alle tre stanze: si capisce cosa è stato e cosa si può fare senza spiegazioni |

## Sistema grafico
**Colore** bianco; velo `#EDF2F6`; inchiostro `#0B1B2B`; secondario `#526373`; filo `#DFE6EC`. Un accento, verde acqua `#C6F3E9`: vuol dire solo «dopo», mai «bene». Il testo sopra è inchiostro.

**Carattere** Inter: 14, 16, 20, 28, 44; pesi 400 e 600; cifre allineate. Niente sotto i 14 px, niente maiuscolo.

**Forma** pulsanti a pillola alti 44 px, campi pieni senza bordo con raggio 12. Un solo pulsante nero per volta: l'azione più probabile. Fili solo tra le righe da leggere in orizzontale.

**Segni** pieno = misurato o calcolato; vuoto = riportato dal paziente; quadrato = altro professionista; tratteggio = non ancora accaduto.

**Movimento** uno: la riga dell'elenco che si allarga e diventa il grafico. Con «riduci movimento» non c'è.

## La griglia
Due colonne: il foglio e la colonna verde (344 px; 400 oltre i 1600). La testata e il contenuto rispettano lo stesso confine, che nel grafico è oggi. I pannelli (calcoli, obiettivo, dato esterno) prendono il posto della colonna verde: niente si sposta. Sotto i 1000 px la colonna diventa un blocco nel flusso, con l'azione e il totale prima del foglio; sul telefono i fogli si scelgono in basso.

## I fogli
| Foglio | Sul bianco | Nel verde |
|---|---|---|
| Elenco | una riga a persona: nome, linea, valore, ultima visita | chi viene, giorno per giorno; nuovo paziente |
| Percorso | una misura sola, poi «Prima e adesso»: due date a scelta, riga per riga | cosa fare adesso; l'obiettivo e il suo conto |
| Visite | le misure di prima | quelle che stai scrivendo, sulla stessa riga |
| Piano | i pasti | energia, macro, allergie, modifica, stampa |
| Scheda | le sedute | la settimana in numeri, modifica, stampa |
| Diario | il giorno riportato accanto al piano | riepilogo, nuovo diario |

In Visite, Piano, Scheda e Diario la stessa **riga delle tappe** fa scegliere la data; l'ultima tappa, nel verde, è sempre quella nuova.

## Il grafico
1. Una misura alla volta. Per vederne due, la seconda va **sotto**, sullo stesso tempo e con la sua scala.
2. I valori stanno sui punti e le date sotto: niente griglia, niente asse da interpretare. Se non c'è posto restano il primo, l'ultimo e quello scelto; gli altri al passaggio.
3. Una sola scala del tempo, passato e futuro compresi. Oggi cade sempre sul bordo verde.
4. Altezza fissa, 250 px. Lo schermo grande dà aria, non linee più alte.
5. Sotto le date, una striscia dice quale piano o scheda era in uso.
6. Un tocco sulla linea porta quella data nella prima colonna. La maniglia nel verde fissa l'obiettivo; mentre la si sposta la scala resta ferma.

## L'obiettivo
Una frase con due campi: «Da 84,6 a [78] kg entro il [1 aprile]». Sotto, grande, il risultato: differenza di peso × 7.700 kcal ÷ giorni, sommata al piano in uso. È un conto dichiarato, con la frase «Non è una previsione». Anche le kcal si possono scrivere, e il conto va al contrario. Creare il piano apre una bozza: quello in uso non cambia, e tutto si annulla. Fino a tre strade.

## Indicatori, calcoli, diario
Gli indicatori vengono da `logic/quadro.js`: ognuno esiste se ha almeno un punto. I calcoli da `logic/calcoli.js`, con formula e fonte sotto il risultato. Il diario entra da testo incollato, .txt, .csv o PDF dell'app paziente; si conferma riga per riga e si annulla in blocco. Le voci senza grammi o senza abbinamento restano testo e sono «non calcolate».
