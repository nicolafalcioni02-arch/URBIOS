# Rotta: domande e risposte

Problemi veri di uno studio, messi contro la schermata uno alla volta. Ogni voce dice che cosa succede e a che punto è:

- **Corretto**: era un difetto, è stato sistemato in questo giro.
- **C'è**: funzionava già, o fa parte del nuovo impianto.
- **Aperto**: non è risolto. Si dice perché e che cosa servirebbe.

Le prove sono state fatte sui sette pazienti di `test/pazienti.js` e su 301 copie, a 375, 789, 1024, 1182, 1440 e 1920 px, con mouse e tastiera simulati nel browser. Non su un telefono vero e non con un lettore di schermo.

## Che cosa non andava, e com'è adesso
| Che cosa non andava | Perché contava | Ora |
|---|---|---|
| «Insieme» schiacciava tutte le linee appena una aveva un salto | chili, kcal e carichi in percentuale sulla stessa scala: grafico illeggibile | tolto. Una misura alla volta; la seconda si mette sotto, con la sua scala (6, 7) |
| Circa sessanta cose per pagina e sette grafici | non si capiva da dove cominciare | un grafico, una colonna di misure, una di azioni (3, 114) |
| Le azioni erano sparse: gesti, icone, barre, menu | per fare qualcosa bisognava ricordarsi dov'era | tutte nel verde, scritte con un verbo (114) |
| Numeri da cercare in colonna, lontani dalla linea | l'occhio andava avanti e indietro | valori e date scritti sui punti (4) |
| Trascinare l'obiettivo spostava anche la scala | la maniglia scappava da sotto il dito | la scala resta ferma mentre si trascina e anche dopo (78) |
| Dal primo tasto freccia la maniglia perdeva il fuoco | la freccia dopo cambiava la data del confronto invece dell'obiettivo | il fuoco la segue (119) |
| Le cose erano sparse: nome a sinistra, numero lontano, filtri e date distesi in larghezza | non si capiva che cosa andasse con che cosa | tre zone fisse, e nome, numero e differenza sulla stessa riga corta (7, 112) |
| Sul telefono la scheda usciva dallo schermo | serie e carichi tagliati | nome sopra, serie sotto, a tutta larghezza (96) |

## Il grafico
**1. A tutto schermo serve a qualcosa?** No. Una linea alta 700 px non dice più di una alta 200, e spinge via il confronto. L'altezza è fissa: 232 px, 190 sul telefono. *Corretto*

**2. Su un monitor grande lo spazio in più a che serve, allora?** A niente, e infatti non si usa: oltre i 1560 px il contenuto resta al centro, con le tre zone vicine. Allargare vorrebbe dire righe più lunghe da seguire. *Corretto*

**3. Da dove comincio?** Dal pulsante nero, uno solo per pagina: è l'azione più probabile. Sotto ci sono le altre, scritte con un verbo. *Corretto*

**4. Devo ricordarmi a che scala corrisponde la linea?** No. I valori sono scritti sui punti e le date sotto: non c'è un asse da interpretare né una legenda. *Corretto*

**5. Perché vedevo mesi vuoti a destra?** A destra di oggi c'è solo la colonna verde, che contiene anche le azioni. Prima del primo dato non si dà spazio, salvo sugli schermi molto larghi. *Corretto*

**6. Peso e chilocalorie sullo stesso asse?** Mai. «Metti sotto un'altra linea» dà alla seconda misura il suo riquadro e la sua scala, sullo stesso tempo. *C'è*

**7. E se voglio vedere quale misura è cambiata di più?** La colonna a sinistra ha prima, adesso e differenza di ciascuna, nella sua unità; toccando la riga se ne vede la linea. «Insieme», che le sovrapponeva in percentuale, non c'è più: un salto grande appiattiva tutte le altre. *Corretto*

**8. Scorro la pagina e perdo le azioni?** No: da 1140 px in su scorre solo il centro; le azioni del Percorso stanno accanto al grafico e scorrono con lui, negli altri fogli la colonna verde resta ferma. *C'è*

**9. Una variazione di 200 grammi può sembrare un crollo?** No, l'intervallo verticale non scende sotto il 4% del valore: una differenza minuscola resta minuscola. *C'è*

**10. Come riconosco ciò che ho misurato da ciò che mi hanno riferito?** Pieno misurato, vuoto riportato dal paziente, quadrato di un altro professionista. Forma, non colore. *C'è*

**11. Il peso di casa si mescola con quello della mia bilancia?** No. Prima, oggi e differenza usano le tue misure; quello riportato si legge sotto, con la sua data. *C'è, con una prova automatica*

**12. Le linee sono interpolate?** Un segmento unisce due misure, senza curve: una curva inventerebbe valori tra una visita e l'altra. *C'è*

**13. Se il piano è partito due giorni dopo la prima visita?** Alla data della visita la riga Energia mostra «–»: quel giorno un piano non c'era. *C'è*

**14. Oggi ho preso solo il peso. Massa grassa e vita di quando sono?** Accanto all'unità c'è la data in cui sono state prese. *C'è*

**15. Voglio guardare solo l'estate.** Si scelgono le due date in cima alle colonne: «16 giu» e «6 ott». Vale anche con il dito. *Corretto*

**16. Come torno a «dall'inizio a oggi»?** Scegliendo la prima data e «Oggi» negli stessi due campi. *C'è*

## La visita
**17. Scrivo «peso 28,4» invece di 82,4.** Il valore entra, perché la schermata non blocca chi lavora, ma il messaggio dice «la misura precedente era 84,6» accanto ad Annulla. *Corretto*

**18. Ho il metro in una mano. Quanti campi devo cercare?** Nessuno: `peso 82,4 vita 91` e Invio, da qualsiasi punto. *C'è*

**19. Mentre misuro mi dice che dorme poco.** Si scrive di seguito: `peso 82,4 vita 91, dorme poco, salta la colazione`. Le parole diventano la nota della visita. Prima perdeva la virgola fra le due frasi. *Corretto*

**20. Se la riga non viene capita?** Resta sempre la voce «scrivi come nota». Ciò che è scritto non si perde. *C'è*

**21. Scrivo prima il peso e dopo dieci minuti le pliche: due visite?** Una sola. Le misure dello stesso giorno entrano nella stessa visita. *C'è, con una prova*

**22. Ho sbagliato la data della visita.** Misure, menu della visita, «Cambia la data». *C'è*

**23. Misuro braccio destro e sinistro.** `braccio dx 33`, oppure «Destro e sinistro separati» nel menu. *C'è*

**24. Devo rifare tutto il giro delle circonferenze: vedo quelle di prima mentre scrivo?** Sì, sulla stessa riga: il valore di prima, accanto il campo, poi la differenza appena il numero c'è. Gli indici si calcolano intanto nel verde. *C'è*

**25. Mi mancano due pliche. Che formula posso usare?** «Calcolato» dice quali mancano per il metodo più vicino a essere completo. *C'è*

**26. Con sette pliche il risultato cambia rispetto a tre. Quale vale?** Si vedono tutti, ciascuno con il suo nome e la fonte. Si tocca quello da usare; la scelta è tua e resta scritta nella visita. *C'è*

**27. Serve il range di riferimento della vita/altezza?** Compaiono le soglie con la fonte, come numeri. Nessun colore e nessun giudizio. *C'è, per scelta*

**28. Cancello una visita per sbaglio.** Annulla per 8 secondi, o ⌘Z anche dopo. Se la visita contiene un piano, lo si dice e non si elimina. *C'è*

**29. Il paziente non vuole farsi pesare.** Si scrivono solo le circonferenze. Il peso non è obbligatorio e la riga non compare se non c'è. *C'è*

**30. È la prima visita, non c'è nessun dato.** Niente grafico vuoto: nel verde ci sono visita, piano, scheda e diario da iniziare. *C'è*

## La cartella
**31. Scrivo un menù e dimentico l'intolleranza al lattosio.** Era il difetto più serio: da Rotta non si vedeva. Ora allergie e patologie sono accanto al menù, come le hai scritte. *Corretto*

**32. Rotta controlla che nel menù non ci sia l'alimento a cui è allergico?** No. Le due cose sono affiancate, il confronto è tuo. Un controllo automatico che ne manca uno sarebbe più dannoso che utile, e cambierebbe la natura dello strumento. *Aperto, per scelta*

**33. Prende un farmaco nuovo. Dove lo scrivo?** «Modifica» in cartella: farmaci e integratori. Il testo resta com'è. *Corretto*

**34. Che cosa mi aveva chiesto la prima volta?** «Cosa chiede», nella stessa cartella. *Corretto*

**35. Devo richiamarlo.** Il telefono è in cartella e si tocca per chiamare. *Corretto*

**36. Dove sono gli esami del sangue?** In Rotta non ci sono. Oggi si annotano a parole. Per metterli sulla linea servirebbe un campo comune a tutta l'app, non solo qui. *Aperto*

**37. È rimasto fermo tre settimane per un infortunio.** «Interruzione»: due date e una parola, visibili sul grafico dietro alle linee. *C'è*

**38. Trovo le cose dette sei mesi fa?** «Cosa è successo» le elenca tra le due date scelte, e «Tutto» le mostra dall'inizio. Non c'è una ricerca dentro le note. *Aperto in parte*

## Il piano alimentare
**39. È cambiato il peso: devo rifare il piano da capo?** «Cambia il piano»: si apre una copia in bozza e quella in uso resta com'era. *C'è*

**40. Che cosa avevo cambiato l'ultima volta?** Nel Percorso, «cosa cambia» accanto a Piano alimentare apre l'elenco delle differenze fra le due versioni. *C'è*

**41. I grammi scritti non arrivano alle kcal del piano.** Sotto l'energia si legge «Nel menù ci sono 1.670 kcal, −130». Dal menu si portano i grammi alla cifra, in proporzione e a passi di 5 g. *C'è*

**42. Aggiungo riso e olio: due ricerche?** Una riga: `riso 80, olio 10`. *C'è*

**43. Non trova le zucchine. Come le sostituisco?** L'alternativa si scrive sotto l'alimento («oppure spinaci 200 g»). In Calcoli, «Equivalenze» dà i grammi con la stessa energia o lo stesso macro. *C'è*

**44. Due giorni di allenamento e cinque no.** Più giornate nello stesso piano, ciascuna con la sua energia; si copia quella che c'è. *C'è*

**45. Metto 2.200 kcal: da dove viene quel numero?** Accanto ci sono metabolismo, livello di attività e variazione usati. Nel calcolo si vedono formula e fonte. *C'è*

**46. Un'altra formula dà un altro numero. Quale prende Rotta?** Quella che hai scelto. Le cinque sono affiancate; in nero c'è quella in uso, che all'inizio è Mifflin–St Jeor. *C'è*

**47. Ho il piano davanti e voglio il calcolo del fabbisogno.** «Calcoli» si apre a destra, sopra la colonna verde: i pasti non si spostano. *Corretto*

**48. Micronutrienti e indicazioni scritte?** Nel menu del piano, perché non servono ogni volta. *C'è*

## Il diario del paziente
**49. «Lun colazione yogurt, pranzo pasta al sugo».** «Pranzo pasta al sugo» veniva cercato come alimento della colazione. Ora i due pasti si separano. *Corretto*

**50. «Pollo 200g insalata olio», senza virgole.** Non si divide da solo, perché potrebbe essere un piatto unico. C'è «Dividi in 3», un tocco. Vale anche aggiungere le virgole nel testo. *Corretto*

**51. «Martedì 23/12», ma il 23 è mercoledì.** Si tiene la data scritta e lo si dice, con il campo per cambiarla. Prima passava senza avviso. *Corretto*

**52. Il diario parla di domani.** Lo si segnala: «è dopo oggi». *Corretto*

**53. «Un piatto abbondante»: quanti grammi?** Nessuno. La voce resta senza grammi e fuori dai totali, invece di inventare una porzione. *C'è, per scelta*

**54. La media delle calorie riportate è affidabile?** Se una voce non ha grammi, il giorno è dichiarato parziale e la media non si calcola. Meglio niente di una cifra falsamente bassa. *C'è*

**55. Ho 47 righe da controllare. Una per una?** «Da guardare» mostra solo quelle incerte e un pulsante accetta tutti i primi abbinamenti. *C'è*

**56. Ho importato il diario nella persona sbagliata.** «Annulla in blocco» toglie quell'importazione e lascia le altre. *C'è*

**57. Mi manda lo stesso diario con due giorni in più.** Si avvisa che quei giorni hanno già voci e che queste si aggiungono. I doppioni si tolgono a mano. *Aperto in parte*

**58. Mi manda una foto o un PDF scansionato.** Non si legge. Il PDF dell'app paziente sì, gli altri vengono rifiutati con una spiegazione. *Aperto*

**59. Scrive «ho saltato la cena, avevo mal di testa».** Il pasto è segnato come saltato e il motivo resta come nota, con le sue parole. *C'è*

**60. Il diario va da qualche parte su internet?** No. Si legge sul dispositivo, senza rete. *C'è, con una prova*

## Trecento pazienti
**61. Ho due Carla Sala.** Prima erano identiche. Ora, se il nome si ripete, c'è l'anno di nascita, nella lista e nella casella. *Corretto*

**62. Quanto ci metto ad aprire una persona?** Si digita l'inizio del nome, Invio. Non serve cliccare nella casella. *C'è*

**63. Scrivo il nome sbagliato.** Una lettera sbagliata è tollerata; «cognome nome» vale come «nome cognome». *C'è*

**64. Chi viene oggi?** La lista si apre già in ordine di appuntamento, con l'ora. *C'è*

**65. Apro il paziente e la linea riparte da zero?** No: la linea della sua riga si allarga e diventa il grafico. Chi ha «riduci movimento» lo vede subito fermo. *C'è*

**66. Dopo Invio posso scrivere subito il peso?** Sì. Prima però un menu copriva il grafico appena aperto; ora si apre solo se lo chiedi. *Corretto*

**67. Chi non vedo da due mesi?** Vista «Non visti da 60 giorni»; il numero si cambia. *C'è*

**68. A chi finisce la scheda questo mese?** Vista «In scadenza», ordinata per data. *C'è*

**69. Mi serve spesso la stessa combinazione di filtri.** «Salva questa vista»: il nome viene dai criteri. *C'è*

**70. Rotta mi dice chi va peggio?** No. Ordina e filtra solo per date e dati presenti o assenti, scelti da te. Una graduatoria di gravità non le compete. *C'è, per scelta*

**71. Torno alla lista: ho perso il punto?** No, scorrimento, filtri e riga scelta restano. *C'è*

**72. Voglio passare al prossimo senza tornare alla lista.** Alt → e Alt ←, nell'ordine in cui la lista era filtrata. *C'è*

**73. Con 300 righe rallenta?** Si disegnano solo quelle visibili. Ordini, filtri e ricerca su 301 persone stanno insieme sotto gli 0,8 secondi, con una prova che lo controlla. *C'è*

**74. Le linee in lista hanno tutte la stessa scala?** Nel tempo sì, nel valore no: ciascuna mostra il suo andamento. Il numero accanto dà la misura. Chi le confronta fra loro in altezza sbaglia. *C'è, da sapere*

**75. E con tre pazienti?** Tre righe della stessa altezza in cima. Nessuna scheda gigante per riempire. *C'è*

## Obiettivi
**76. «Vorrei arrivare a 78 chili per aprile».** Si trascina la maniglia nel verde: valore in verticale, data in orizzontale. Sotto si legge la frase «da 84,6 a 78 kg entro il 1 aprile» e le kcal al giorno. *C'è*

**76 bis. Ho scritto le kcal e il conto è impazzito (-19.020).** Il campo si riscriveva a ogni cifra: battendo «1» ricalcolava un piano da 1 kcal, e le cifre seguenti si attaccavano a un numero negativo. Ora valore e kcal dell'obiettivo si calcolano con Invio o uscendo dal campo. Quando data e valore danno meno di zero, al posto del numero c'è scritto che il conto va sotto zero. Sopra lo zero nessun limite: decidi tu. *Corretto*

**77. È una previsione?** No, ed è scritto. È la divisione fra chili, giorni e 7.700 kcal per chilo, con la fonte. Il corpo non segue una retta. *C'è*

**78. Trascinare è impreciso: voglio 80,5 esatti.** Nella frase valore e data sono due campi. Con la tastiera le frecce muovono la maniglia. *Corretto*

**79. Preferisco partire dalle calorie.** Si scrive il numero grande delle kcal e il conto va al contrario. *C'è*

**80. Gli mostro due strade.** «Prova un'altra strada»: fino a tre, A, B e C, sullo stesso grafico. *C'è*

**81. L'etichetta copriva la linea.** Il numero sta sopra la maniglia, o sotto quando in alto non c'è posto. *Corretto*

**82. Confermo: il piano che sta seguendo cambia?** No. Si scrive l'obiettivo e nasce una bozza. Quello in uso resta identico. *C'è, con una prova*

**83. Tengo ferme le proteine e tolgo dal resto?** «Ripartizione: Proteine ferme». *C'è*

**84. Il conto dà 900 kcal. Rotta mi ferma?** No, il numero è scritto grande e la decisione è tua. Non ci sono soglie che bloccano. *C'è, per scelta*

**85. Non ha un piano: il conto funziona?** Dà la differenza al giorno, senza un totale inventato. Se c'è il piano di un altro professionista, parte da quello e lo dice. *C'è*

**86. Vale anche per i carichi?** Sì: dai 70 agli 80 kg in otto settimane diventa una versione della scheda con i carichi scritti settimana per settimana. *C'è*

**87. Ho cambiato idea.** «Togli», oppure ⌘Z dopo aver creato il piano. *C'è*

## Allenamento e altri professionisti
**88. Seguo solo l'alimentazione. Vedo riquadri vuoti di allenamento?** No. Le righe e i fogli esistono solo se ci sono dati. *C'è*

**89. L'allenatore mi dice «corsa 3 volte 45 minuti».** Si scrive così. Entra come dato esterno, con il segno quadrato e la dicitura. *C'è*

**90. Scrivere una scheda è lungo?** Una riga per esercizio: `panca 4x8 60 rec 90`. Le settimane dopo si scrivono da una progressione. *C'è*

**91. Il carico riportato è diverso da quello scritto.** Nel diario i due valori stanno affiancati, senza commento. *C'è*

**92. Posso dire che la panca sale perché mangia di più?** Rotta può mettere le due linee una sotto l'altra e non lo dice. Che una causi l'altra non si vede da un grafico. *C'è, per scelta*

## Telefono e tablet
**93. Dal telefono apro Calcoli e non succede niente.** Vero: il pannello si apriva largo 1 px, anche sui tablet. Ora sale dal basso sul telefono e si apre di lato sul tablet. *Corretto*

**94. Apro il piano e il titolo è nascosto.** Non c'è più niente che lo copra: in cima c'è solo la riga delle date. *Corretto*

**95. Nel telefono devo scorrere tutto il menù per arrivare a «Cambia il piano»?** No: prima vengono l'azione e il totale del giorno, poi i pasti, poi il resto. *Corretto*

**96. La scheda sul telefono si legge?** Sì: il nome dell'esercizio sopra, serie e carico sotto, a tutta larghezza. Le settimane scorrono di lato. *Corretto*

**97. «Accanto a un altro» su 375 px ha senso?** No, due menù affiancati non si leggono. Sul telefono il pulsante non c'è; le differenze restano nell'elenco. *Corretto*

**98. Le date si coprono a vicenda.** Restano la prima, l'ultima e quella scelta; le altre compaiono al passaggio o al tocco. *C'è*

**99. Con il pollice prendo la maniglia o scorro la pagina?** In verticale scorre la pagina, sulla maniglia si trascina. Prima il dito in verticale avrebbe fatto scorrere la pagina anche lì. Corretto nelle regole del tocco, ma provato solo con il mouse a misura di telefono. *Aperto finché non si prova con un dito vero*

**100. Quante misure vedo sul telefono?** Cinque in tabella, più piano e allenamento. Il resto da «Tutte le misure». *C'è*

## Sbagliare e tornare indietro
**101. Ho fatto cinque modifiche e solo la prima era sbagliata.** ⌘Z torna indietro una alla volta, fino a 40. Non si può togliere solo la prima. *C'è, con questo limite*

**102. Chiudo la schermata: posso ancora annullare?** No, la storia vale finché Rotta è aperta. Restano le versioni di piani e schede e i salvataggi dell'archivio. *Aperto*

**103. Digito un numero cifra per cifra: dieci annullamenti?** Uno. Le battute nello stesso campo sono una sola modifica. *C'è*

**104. Nel frattempo la cartella è cambiata altrove.** L'annullamento si rifiuta e lo dice, invece di sovrascrivere. *C'è*

**105. Elimino un piano: mi chiede conferma?** Sì, ed è annullabile. *C'è*

## Consegnare
**106. Come stampo?** «Stampa» o ⌘P: si apre il centro stampa di sempre, già su ciò che stavi guardando. *C'è*

**107. Il piano fatto qui si stampa come gli altri?** Sì, usa gli stessi campi. Due prove lo controllano per piano e scheda. *C'è*

**108. Note, obiettivi e dati esterni finiscono sul foglio del paziente?** No. Le stampe sono identiche con o senza. *C'è, con una prova*

**109. Posso stampare questo grafico?** No, il centro stampa ha i suoi grafici corporei. Portarci la linea vorrebbe dire modificarlo, e non va toccato. *Aperto*

**110. Lo mostro al paziente girando lo schermo?** Regge: numeri grandi, nessun giudizio. Attenzione alla cartella e alle note, sotto la linea. *Aperto: servirebbe una vista che le nasconde*

## Con l'occhio di un designer Apple
**111. Qual è la prima cosa che vedo?** La linea, con i numeri sopra, che entra nel verde. Poi il pulsante nero. *Corretto*

**112. Gli elementi stanno fermi?** Sì. A sinistra si sceglie, al centro si legge, a destra si decide: in ogni foglio e nell'elenco. *Corretto*

**113. Il colore vuol dire una cosa sola?** Sì: verde acqua è «dopo», cioè ciò che puoi fare o scrivere. Non vuol dire mai «bene». *Corretto*

**114. Un comando nascosto è un comando che non esiste. La maniglia si capisce?** Ha un più e la scritta «trascina per un obiettivo». Chi non la usa trova «Fissa un obiettivo» tra le azioni. Ogni gesto ha il suo comando scritto. *C'è*

**115. Un tocco sulla linea che cosa fa?** Una cosa sola: porta quella data come «prima» nelle misure a sinistra. *Corretto*

**116. Ci sono dettagli tagliati?** Le barre strette sotto la linea abbreviano il nome del piano («Ricomposizi…»). Il nome intero è nella tabella e al passaggio del puntatore. *C'è, compromesso*

**117. Il testo si legge?** Mai sotto i 14 px, cinque misure in tutto, cifre allineate in colonna. Sul telefono i campi sono a 16 px e non fanno ingrandire la pagina. *C'è*

**118. I bersagli sono abbastanza grandi?** Sul telefono 44 px per pulsanti e campi. I punti delle visite sono piccoli, ma si può toccare la linea vicino. *C'è*

**119. Senza mouse si fa tutto?** Lista, date, fogli, obiettivo, stampa e annulla hanno un tasto. La maniglia ha un nome per i lettori di schermo, ma non è stata provata con uno. *Aperto*

**120. Tema scuro?** Non c'è: Rotta è solo chiara. I colori sono in poche variabili, ma le forme piene e vuote vanno ridisegnate, non invertite. *Aperto*

**121. Se tolgo il nome, si riconosce?** Tre zone sempre allo stesso posto, e la linea che attraversa il bordo tra il bianco e il verde: quel bordo è oggi. *C'è*

**122. È perfetto?** No. Restano aperte le voci qui sopra. Le tre che peserebbero di più in studio sono gli esami del sangue (36), una vista da mostrare al paziente senza le tue note (110) e una prova con un telefono vero (99).
