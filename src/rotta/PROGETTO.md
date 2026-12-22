# Rotta: progetto

## Finalità d'uso
Rotta calcola, mostra, confronta e ricorda i dati di una persona seguita da un nutrizionista, da un personal trainer o da chi fa entrambe le cose. Non consiglia, non giudica, non prevede, non blocca. Le scelte professionali restano del professionista. Il quadro completo è in `docs/regolamentazione-dispositivo-medico.md`.

## Il lavoro vero
| Momento | Testa e mani | Cosa fa perdere tempo |
|---|---|---|
| Prima | chi è, com'era l'ultima volta, cosa sta seguendo | riaprire tre schede per ricostruire una frase |
| Durante | metro in una mano, gli occhi sulla persona | cercare il campo giusto in un modulo lungo |
| Dopo | cambiare il piano, stampare, passare al prossimo | uscire dal paziente per entrare in un altro modulo |

Quattro gesti contano: **riconoscere** la persona, **scrivere** una misura, **cambiare** un piano, **confrontare** con prima. Tutto il resto è di contorno.

## L'idea: la figura e la riga
**La persona è disegnata dalle sue misure.** Ogni dato è un tratto orizzontale centrato su un asse, lungo quanto vale. I tratti delle circonferenze, ciascuno all'altezza in cui si prende e in scala con la statura, formano un corpo. I pasti, uno sotto l'altro, formano la giornata. Le serie, lunghe quanto il carico, formano la seduta. Il peso è il suolo su cui la persona sta in piedi.

- **Un oggetto**: la figura. **Una metafora**: il metro da sarta steso, il tratto. **Un gesto**: si tocca un tratto e lì si legge e si scrive.
- **Una riga sola per scrivere tutto.** Si comincia a digitare da qualsiasi punto: `peso 81,2 vita 88`, un nome, una nota, un comando, un diario incollato. La figura cambia mentre si scrive.
- **Firma**: la sagoma fatta di righe. Si riconosce in un secondo e l'elenco dei pazienti non è un elenco: è la gente, in piedi, in scala fra loro.

### Perché regge un ambito solo
Le figure sono tre (corpo, giornata, seduta) e ognuna esiste se ci sono i dati. Una sola sta al centro e la schermata è completa; con due o tre si affiancano. Nessun ruolo, nessuna scelta, nessun riquadro vuoto.

## Concept scartati
| # | Idea | Come si lavora | Perché no |
|---|---|---|---|
| 1 | **Frase viva**: la cartella è un testo, i numeri si toccano | si legge e si corregge in riga | Provata a schermo. Bella, ma va letta: con 300 persone sono 300 testi uguali. Ne resta la voce dei calcoli |
| 2 | **Anelli**: ogni visita un anello, come un tronco | si aggiunge un anello | Il peso che scende incrocia gli anelli; aree e raggi si leggono male |
| 3 | **Orologio**: pasti e sedute su 24 ore | si gira la giornata | Le misure del corpo restano fuori: due ambiti, due oggetti |
| 4 | **Bilancia**: ciò che entra contro ciò che esce | si spostano pesi | Mette in scena una causa e un giudizio. Fuori dal perimetro |
| 5 | **Costellazione**: ogni dato una stella vicina ai suoi simili | si vola tra i dati | Spettacolare il primo giorno, inutile dal secondo |
| 6 | **Foglio infinito**: tutto su un tavolo, si ingrandisce | si trascina e si zooma | Ci si perde; ogni cosa costa due gesti in più |
| 7 | **Conversazione**: si scrive e la cartella risponde | domanda e risposta | Somiglia a una chat; fa credere che la schermata dia pareri. Ne resta la riga |
| 8 | **Telaio**: trama i giorni, ordito gli indicatori | si tesse una riga al giorno | Con dati radi è una rete di buchi |
| 9 | **Linea del tempo da tirare** (versione precedente) | si trascina una data | Densa, e simile a molti strumenti di montaggio |
| ✓ | **Figura e riga** | si tocca un tratto, si scrive in fondo | Capita in un secondo, unica, vera nelle proporzioni, funziona con un dato solo |

I due migliori (1 e la figura) sono stati disegnati con dati veri e confrontati a schermo. La figura vince su riconoscibilità, distanza di lettura e tenuta con molte persone.

## Sistema grafico
**Carattere** Inter, quello dell'app. Quattro misure: 14, 17, 28, 56. Due pesi: 400 e 600. Cifre tabulari ovunque ci siano numeri. Niente sotto i 14 px, niente maiuscolo.

**Colore** (variabili locali sotto `.rt`): fondo `#FFFFFF`; velo `#F4F6F9`; inchiostro `#0B1220`; testo secondario `#566376`; tratto medio `#7C8BA1`; tratto chiaro `#CBD4DF`; filo `#A9B4C2`. Accento `#2F54EB`: **vuol dire una cosa sola, la differenza** rispetto alla data scelta. Non segna se è bene o male. Il fuoco della tastiera è inchiostro.

**Spazio** multipli di 4: 8, 16, 28, 48, 80. Nessuna ombra, nessun riquadro. L'unico filo è quello su cui si scrive.

**Il tratto**
| Aspetto | Significato |
|---|---|
| pieno, inchiostro | misurato o scritto da te |
| diviso in tre toni | proteine, carboidrati, grassi; oppure massa magra e massa grassa |
| vuoto (solo contorno) | riportato dal paziente |
| tratteggiato | inserito da te, da professionista esterno |
| estremità in accento | quanto è cambiato dalla data di confronto |
| fili sottili della figura | raccordano le misure; dove manca una misura seguono una sagoma uguale per tutti |

La lunghezza parte sempre da zero: una differenza piccola appare piccola. Il numero la dice con precisione.

**Impianto** uguale in ogni vista: a sinistra **quando** (visite, versioni, giorni), al centro la **figura**, a destra **quale** (sito di misura, giornata, settimana). Su telefono le due liste diventano righe che scorrono.

**Movimento** una durata (360 ms) e una curva. I tratti si allungano dall'asse; la figura di una persona diventa quella della successiva. Con «riduci movimento» tutto è immediato.

**Icone** cinque: più, chiudi, altro, indietro, unisci. Dove basta una parola, c'è la parola.

## Viste
| Vista | Punto focale | Cosa si vede (elementi) | Si arriva |
|---|---|---|---|
| Gente | le figure in piedi; più sono poche, più sono grandi | giorno, figure, riga (3) | tocco sul nome |
| Persona | la figura e il peso | nome, figura, vita, peso, giornata, seduta, riga (7) | tocco su una figura, o il nome nella riga |
| Misure | la figura con i valori accanto ai tratti | visite, figura, peso, tipo di misura, nota, riga (6) | tocco sulla figura |
| Piano | l'energia, poi i pasti | versioni, energia, macro, pasti, azione, riga (6) | tocco sulla giornata |
| Scheda | il volume della settimana, poi le sedute | versioni, volume, sedute, settimane, azione, riga (6) | tocco sulla seduta |
| Tempo | le colonne di tratti sulla stessa scala | date, da 3 a 5 colonne secondo lo spazio, riga (5–7) | parola in basso |
| Diario | il giorno riportato sopra quello scritto | giorni, giorno, pasti o esercizi, azioni, riga (5) | parola in basso |
| Importa | le righe da confermare | riassunto, filtro, righe, conferma (4) | testo incollato nella riga |

Pannello a destra, uno alla volta: calcoli, dato esterno, obiettivo, dati della persona, AI esterna.

## Gesti
| Cosa | Gesti |
|---|---|
| Aprire una persona e vedere il quadro | 1 (dall'elenco si arriva sempre alla figura) |
| Passare alla prossima di oggi | 1 (la vista in uso resta, se anche lei ha quei dati) |
| Scrivere una misura, o una visita intera | 2: digitare, Invio |
| Scrivere una nota | 2: digitare, Invio |
| Confrontare tutto con una data | 1 (tocco sulla data) |
| Aprire piano o scheda | 1 |
| Cambiare i grammi di un alimento | 2 (pasto, numero) |
| Importare un diario | 2: incollare, confermare |
| Stampare ciò che si guarda | 1 |

## Critica e taglio
Tre giri, ognuno con le viste guardate a schermo su telefono, tablet e computer.

1. **È denso? Quante cose si vedono?** Tolti: elenco dei calcoli sotto il titolo (il titolo è la scelta), note di spiegazione nella conferma del diario, percentuali modificabili dei macro, stato e data del piano (ora a richiesta), oltre le cinque colonne in Tempo.
2. **Potrebbe stare in un'app qualsiasi? Dov'è la firma?** Con poche persone l'elenco era una fila di icone piccole: ora le figure sono grandi e in piedi a metà pagina. Etichette ancorate alla figura a qualsiasi altezza.
3. **Togli e semplifica.** Tolti: paragrafo dei fatti nel diario (a richiesta), dicitura ripetuta nei pannelli, terza riga di testo sotto giornata e seduta, ritorno doppio dopo l'importazione.

Conteggio sullo stesso paziente, cinque viste (quadro, storico, piano, scheda, diario), versione precedente → questa:

| | Prima | Ora |
|---|---|---|
| Comandi in pagina | 143 | 59 (−59%) |
| Parole in pagina | 2.037 | 431 (−79%) |

Il codice dell'interfaccia non è invece diminuito in peso: circa 220 KB, come prima.

Dello stile proposto dalle guide di design non è stato seguito ciò che vale solo per pagine promozionali (fotografie, animazioni d'ingresso). I fili sottili sotto i campi restano: dicono dove si scrive.

## Indicatori, calcoli, diario
Gli indicatori vengono da `logic/quadro.js`: ognuno esiste se ha almeno un punto. I calcoli da `logic/calcoli.js`, con formula e fonte sotto il risultato. Il diario entra da testo incollato, .txt, .csv o PDF dell'app paziente; si conferma riga per riga e si annulla in blocco. Le voci senza grammi o senza abbinamento restano testo e sono «non calcolate».
