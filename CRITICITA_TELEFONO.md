# URBIOS su iPhone: criticità dell'app del professionista

Prova del 23/12/2026, fatta usando l'app come farebbe un nutrizionista: iPhone 18 Pro nel simulatore, Safari, server di sviluppo, **modalità demo**. Nessun codice dell'app è stato modificato durante la prova.

**Aggiornamento:** 59 voci corrette (✅), 39 corrette in parte (◐, con scritto cosa manca), 72 ancora aperte (senza segno).

Ogni voce ha un numero, per potertela citare. «(codice)» vuol dire che ho controllato anche il sorgente.

**Legenda:** 🔴 non userei l'app con pazienti veri · 🟠 rallenta o confonde · ⚪ rifinitura

---

## 1. Da sistemare per primi

### Dati e calcoli sbagliati

1. 🔴 **Somatotipo: diametri letti nell'unità sbagliata.** Il campo diceva mm, ma dati demo, scheda di dettaglio e modello 3D usano i cm: il calcolo divideva per 10 e sbagliava la mesomorfia di Pino Citosi. *(Rettifica: lo screenshot con «Meso 0,1» è di Giulia Conti, a cui omero e femore mancano del tutto: è la voce 2.)* ![somatotipo](docs/criticita-telefono/somatotipo.png)
   - ✅ **Corretto:** unità unica in cm; i valori già scritti in mm (da 20 in su) sono riconosciuti.
2. 🔴 **Senza diametri il somatotipo esce lo stesso.** La mesomorfia si calcola con zeri al posto dei dati mancanti e si ferma al minimo 0,1. Serve «dati insufficienti» e l'elenco di cosa manca. (codice)
   - ✅ **Corretto:** compare «Dati insufficienti per la somatocarta» con l'elenco di cosa manca, e il referto non si genera.
3. 🔴 **Peso 519 kg accettato** senza avviso né riepilogo. Compaiono «+467,5 kg» e un grafico stravolto, e il valore passa ai calcolatori dell'allenamento.
   - ✅ **Corretto:** avviso sotto il campo e conferma «Salva comunque» al salvataggio.
4. 🔴 **Grammi:** toccando il campo il cursore va all'inizio. Scrivendo 8 si ottiene 870 g e 3193 kcal, senza avviso. Il campo deve selezionare tutto.
   - ✅ **Corretto:** toccando un campo numerico si seleziona tutto il contenuto (provato sull'altezza, non sul campo grammi); avviso oltre 1500 g nella scheda grammi del telefono.
5. 🔴 **Dieta lontana dall'obiettivo ma «a posto».** Obiettivo 316 C / 104 P / 69 G, piano consegnato 258 / 111 / 90. L'app dice «Tutto in ordine: puoi consegnare il piano» e «In linea» in verde con grassi +30%.
   - ✅ **Corretto:** «In linea» solo se calorie e macro stanno entro ±8%; altrimenti compare il macro peggiore (qui «Grassi +30%») e la consegna mostra i grammi ottenuti / obiettivo. Senza obiettivo non dice più «Tutto in ordine».
6. 🔴 **Scheda vuota «a posto».** Esercizio senza nome e nessun obiettivo, eppure «Tutto in ordine: puoi consegnare la scheda» e «Nessun avviso… nelle fasce indicate».
   - ✅ **Corretto:** consegna e analisi elencano sedute vuote, esercizi senza nome o senza ripetizioni e obiettivo/livello mancanti. La consegna ora conta e mostra anche gli avvisi gravi (picco di carico), che prima restavano nascosti.
7. 🔴 **Ricettario:** portando il volume da 1000 a 100 mL i componenti si riscalano, ma il procedimento dice ancora «Sciogliere il Tris in 700 mL di acqua». In laboratorio è un errore di preparazione.
   - ✅ **Corretto:** anche masse e volumi scritti nel testo seguono il volume scelto, con quello della ricetta tra parentesi («70 mL (ricetta: 700)»), a schermo e in stampa. Non si toccano concentrazioni e capacità dei contenitori.
8. 🔴 **Menù Chef:** «P 0 · C 0 · G 0 g» con 2951 kcal.
   - ✅ **Corretto:** la causa erano le «tr» (tracce) delle tabelle alimentari sommate come numeri; ora valgono zero (P 138 · C 255 · G 121). Corretto anche l'editor classico della dieta.
9. 🔴 **Perdita di peso sempre verde, aumento sempre rosso**, anche per una paziente sottopeso il cui obiettivo è recuperare.
   - ✅ **Corretto:** il colore segue il paziente: sottopeso → il calo è rosso; poi il deficit o surplus dell'ultima dieta; poi l'obiettivo scritto in anagrafica. Senza indicazioni il peso resta senza colore.

### Perdita di lavoro

10. 🔴 **Disegno del quaderno perso.** Uno swipe verso destra sul foglio «Scrivi o disegna» vale come «indietro»: pagina chiusa e disegno cancellato senza domanda. Verificato due volte. In [Mobile.jsx](src/lab/parts/Mobile.jsx) il foglio (`.sk`) non è tra le zone escluse. (codice)
   - ✅ **Corretto:** lo swipe non vale più come «indietro» sul disegno, sul gel e sulle schede aperte. Il foglio stava anche sotto intestazione e dock, con «Salva» nascosto: sul telefono ora è in primo piano (provati disegno, swipe e salvataggio).
11. 🔴 **Timer del protocollo azzerato** uscendo dalla pagina: avviato, uscito, rientrato → «Avvia timer 10:00».
   - ✅ **Corretto:** l'istante di fine resta salvato; uscendo e rientrando il timer continua.
12. 🔴 **«Elimina» appuntamento** cancella al primo tocco, senza conferma né annulla.
   - ✅ **Corretto:** chiede conferma.
13. 🔴 **Cestino sulle visite:** lo schermo si sfoca e la conferma finisce in fondo alla pagina. Sembra tutto bloccato.
   - ✅ **Corretto:** la conferma compare al centro, in primo piano.

### Documenti, fatture, privacy

14. 🔴 **Informativa/incarico in PDF inutilizzabile:** nessuna intestazione del professionista («Titolare del Trattamento: Vedi intestazione», che non c'è), «letta l'informativa che precede» senza informativa, «Compenso Pattuito: Come concordato verbalmente», «Polizza n. ___», data ISO.
   - ✅ **Corretto:** la lettera porta i dati del professionista, la data in italiano e il genere giusto; senza informativa stampa «INFORMATIVA NON COMPILATA».
15. 🔴 **Fattura da 0,00 €** senza metodo di pagamento salvata come ufficiale n. 1/2026.
   - ✅ **Corretto:** salvando una fattura senza P.IVA, codice fiscale, importo o metodo di pagamento, lo dice e chiede conferma.
16. 🔴 **IVA 22% di default su una visita** per chi non è forfettario, e la nota di esenzione non si mette da sola. Le prestazioni sanitarie del biologo nutrizionista di norma sono esenti (art. 10 n. 18): da confermare col commercialista. (codice)
   - ◐ **In parte:** con IVA 0 si aggiunge la nota di esenzione sanitaria e sotto le imposte c'è il promemoria. L'aliquota predefinita la decidi tu col commercialista.
17. 🔴 Fattura **senza P.IVA, codice fiscale e indirizzo** di chi la emette, e l'app non li pretende. Nessuna riga ENPAB se non la si imposta (default 0). Compare il logo URBIOS e non quello del professionista.
   - ✅ **Corretto:** in testa alla fattura ci sono logo e nome del professionista, non il marchio URBIOS.
18. 🔴 **«Salva come PDF» su iPhone:** 54 pagine invece di 27, una sì e una no bianca, con data e «localhost» aggiunti da Safari in testa e piè di pagina.
   - ✅ **Corretto:** su iPhone il foglio si rimpicciolisce: provato nel simulatore, 27 pagine invece di 54, nessuna bianca.
19. 🟠 **«Scrivi al paziente»** apre una mail senza il PDF allegato.
   - ◐ **In parte:** il pulsante avvisa che il PDF va allegato a mano.

### Impaginazione rotta

20. 🔴 **Campi data e ora di iOS sfondano dappertutto.** Agenda (Data e Ora sovrapposti, Ora fuori dal riquadro), fattura (Data/Scadenza), Spese (data sopra «Descrizione»), Scadenze, menù Chef, Campioni. È un solo difetto ripetuto: conviene una regola unica sugli `input[type=date|time]`.
   - ✅ **Corretto** con una regola unica in `index.css` (ricontrollata solo l'Agenda).
21. 🔴 **Tema scuro di iOS:** la barra in basso e i tasti di vetro diventano grigio scuro con testo nero, illeggibili, mentre il resto resta chiaro. La causa è `glisse`, che passa al vetro scuro con `prefers-color-scheme`; l'app non dichiara `data-theme="light"`. (codice; rimedio non provato) ![tema scuro](docs/criticita-telefono/tema-scuro.png)
   - ✅ **Corretto:** l'app dichiara `data-theme="light"` (ricontrollato col sistema in scuro).
22. 🔴 **Agenda in orizzontale:** colonna stretta, rettangolo bianco a bordi netti in testa, pulsante «+» tagliato a metà. ![agenda](docs/criticita-telefono/agenda-orizzontale.png)
   - ✅ **Corretto:** il margine della barra laterale (e quello di sicurezza a destra) era contato due volte; ora l'Agenda è a tutta larghezza, col «+» intero.
23. 🔴 **Ricerca alimenti:** scelto un alimento, la finestra sfonda in larghezza: la X, «Grassi» e «Aggiungi» sono tagliati.
   - ✅ **Corretto:** riprovata: la finestra sta nello schermo.
24. 🔴 **Tabella DRV** illeggibile (tagliata), con «Infants» in inglese e una colonna «AI» ambigua.
   - ◐ **In parte:** la tabella scorre di lato e «AI» è «Adeguata (AI)». Le popolazioni restano in inglese: sono i dati di partenza.
25. 🔴 **Dock del Laboratorio sopra i fogli:** copre colori e spessori del disegno, il pulsante di «Mise en place», le unità di «Registra una misura», risultati di ricerca e moduli.
   - Il foglio da disegno è sistemato (voce 10); gli altri fogli no.
   - ◐ **In parte:** il dock si nasconde con un foglio aperto o la tastiera su (da riprovare sul telefono).
26. 🔴 **Magazzino:** «Scaduto» e «Sotto scorta» sono identici a «Disponibile», senza `--bad`/`--warn`, e la data di scadenza è troncata in ogni riga («scad. 27…»).
   - ✅ **Corretto:** «Sotto scorta» e «In scadenza» in giallo, «Scaduto» in rosso, etichette piatte; nome e data vanno a capo (visto nel browser).

---

## 2. Ostacoli trasversali

### Navigazione

27. 🟠 **Cinque o sei modi di tornare indietro:** «‹ Pazienti» in pillola, «←» in cerchio, «‹ Fine», «‹» quadrato accanto a «Fine», «Indietro» sottolineato, «X»; a volte «←» e «X» insieme.
   - ◐ **In parte:** ovunque la stessa freccia «‹», tonda allo stesso modo sul telefono; nelle sezioni principali «indietro» è la prima voce della barra in basso, nelle pagine di dettaglio è il tondo in alto. Restano la «X» per chiudere le finestre (voluta), «Fine» in dieta e allenamento e il link «Indietro» della schermata di avvio.
28. 🟠 **«Pazienti» due volte** nella scheda paziente (in alto e nella barra in basso); in orizzontale sono a un dito di distanza.
   - ✅ **Corretto:** «Pazienti» è solo nella barra in basso.
29. 🟠 **Ogni sezione ha la sua barra in basso:** vetro a pillola (principale), piatta di solo testo (Contabilità), segmentata nera (Chef), dock (Laboratorio), colonna laterale (orizzontale). Lo stato attivo è viola in verticale e nero pieno in orizzontale.
   - ✅ **Corretto:** stessa barra di vetro in Pazienti, scheda paziente, Chef, Contabilità e Laboratorio; coricato, la stessa colonna laterale con la stessa voce attiva. In Contabilità «Panoramica» si chiama «Sintesi». Dentro visita e piani in basso restano i comandi dei passi.
30. 🟠 **Lo scorrimento resta** dalla schermata precedente: Impostazioni, Allenamento, Consegna e Nuova visita si aprono a metà.
   - ✅ **Corretto:** cambiando sezione del paziente la schermata riparte dall'alto.
31. 🟠 Dalla dieta, «←» porta a «Nuova visita» invece che allo Storico.
   - ✅ **Corretto:** se entri nel piano dallo Storico, «indietro» torna allo Storico.
32. 🟠 In «Nuova visita» il ritorno si chiama «Scheda», che si confonde con «Scheda di allenamento».
   - ✅ **Corretto:** il ritorno si chiama «Indietro».

### Salvataggi e conferme

33. 🟠 Nessun segno di «salvato»: dopo la visita si torna alla scelta iniziale, «Fine» nell'allenamento esce in silenzio.
   - ◐ **In parte:** dopo la visita compare «Visita salvata». «Fine» nell'allenamento esce ancora in silenzio.
34. 🟠 Nessun «Annulla» dopo aver aggiunto o tolto un alimento, un piatto, un appuntamento.
35. 🟠 **Finestre di conferma di tre tipi:** quelle del sistema («Eliminare?», «Reset Default?», «Eliminare questo protocollo?», senza nome dell'oggetto), quelle dell'app e quelle grigie piatte.
   - ✅ **Corretto:** tutte le conferme usano la finestra dell'app.
36. 🔴 **Importa JSON degli esercizi** sostituisce tutto il database senza conferma né controllo del file. (codice)
   - ✅ **Corretto:** importare un database chiede conferma e controlla il file.

### Tastiera

37. 🟠 La tastiera si apre da sola e nasconde ciò che serve (URBIOS AI, misure 3D, tema Hacker).
   - ◐ **In parte:** URBIOS AI non apre più la tastiera da sola.
38. 🟠 La tastiera spinge il campo fuori schermo (nome dell'esercizio) o copre la finestra (ricerca alimenti, ricerca pazienti, dove i risultati restano sotto per colpa del banner). Vista anche nel Ricettario: scrivendo il volume, la barra del Laboratorio sale sopra la tastiera e copre i componenti.
   - ◐ **In parte:** cercando un paziente il riquadro delle novità si toglie e i risultati restano sopra la tastiera.

### Coerenza

39. 🟠 **Decimali** con punto e con virgola mescolati («51.5 kg» accanto a «−1,3 kg», «9.5», «14.5»). **Date** ISO in alcuni punti, italiane in altri.
   - ◐ **In parte:** pesi con la virgola in analisi, grafici, scelta visita e fabbisogno. Le date in formato ISO restano.
40. 🟠 **Pulsante principale** di colore diverso: nero (quasi ovunque), viola (Chef, «Avanti», «Stampa»), verde acceso (editor alimenti).
   - ◐ **In parte:** il «Salva» verde dell'editor alimenti è nero come gli altri. Il viola di Chef e «Avanti» resta.
41. 🟠 **Azioni in alto**, fuori dalla portata del pollice: «Salva» ricetta, ricerca e calcolatrice del Laboratorio, azioni del tema Rotta, «Fine».
42. 🟠 **Troncamenti** ovunque: titoli di protocolli e articoli, chip («Conto…», «In scaden…», «Circonferenze/Pliche»), linguette dei calcolatori, segnaposto.
43. ⚪ Menu «···» in certi punti e «⋮» in altri; due «···» uguali in Agenda con funzioni diverse.
   - ◐ **In parte:** in Chef il menu è «···».

---

## 3. Grafica trasversale

### Colori (contro «un solo accento, niente colori misti»)

44. 🟠 **Banner «Novità»:** sfumatura blu → viola → rosa → arancio, scritta gigante «NOVITÀ» tagliata, pulsante bianco squadrato dentro una card tonda. È la cosa più «da AI» dell'app, occupa un terzo di Pazienti (40% in orizzontale) e spinge via l'elenco.
   - Resta com'era per tua scelta: colorato e grande attira di più.
45. 🟠 **Troppi accenti insieme:** lime (sfondo), giallo (avatar, fuoco dei campi, pallini), viola (barra, «Avanti», «+» di Chef), lavanda («Esempio»), blu/verde/giallo dei macro, rosso, verde.
   - Il giallo (avatar e fuoco dei campi) resta per tua scelta, come gli altri colori.
46. 🟠 **Sfumature lucide:** card del peso blu-petrolio con doppio bordo, avatar gialli a bolla con alone, badge «VR» azzurro lucido, pulsante «Cucina» con doppio bordo.
   - Restano com'erano per tua scelta: avatar gialli in rilievo e le tre card blu in 3D (anagrafica, peso nello Storico, visita consigliata).
47. ⚪ Almeno tre neri diversi (#000 puro, `--ink`, blu notte di «Fronte/Lato/Retro»).
   - ◐ **In parte:** il nero pieno ora è quello dei testi.
48. 🟠 **Contrasto basso:** sottotitolo del benvenuto, campo «Cerca», «Dom»/«Sab», orari e durata selezionati bianco su bianco, «Controllo» giallo, icone dei risultati di ricerca del Laboratorio (bianche su bianco), macro delle ricette, pulsanti disattivati lilla con testo bianco.
   - ✅ **Corretto in parte:** sottotitolo del benvenuto, «Cerca», «Dom»/«Sab», durata scelta, pulsanti spenti (grigi con testo leggibile), icone della ricerca del Laboratorio. Non ricontrollati: «Controllo» giallo e macro delle ricette.

### Sfondo

49. 🟠 **Fasce bianche dure** sopra (barra di stato) e sotto (barra di Safari) la sfumatura, quasi in ogni schermata. Probabile causa: `theme-color` è `#FFFFFF` in [index.html:7](index.html:7).
   - **Da cambiare (segnalata da te):** sopra la Dynamic Island sembra un secondo sfondo appoggiato su quello vero. La fascia è bianca piena, lo sfondo sfumato comincia di netto sotto, e con una finestra aperta anche il velo scuro si ferma lì.
   - ✅ **Corretto:** nel browser il fondo sfuma nel bianco in cima e in basso, dove Safari non lascia disegnare; dentro l'app c'è un fondo solo (niente stacco ai lati dell'isola, anche in Laboratorio e sulla barra in basso, né dietro i passi della visita); ombre lunghe accorciate. Poi, su tua segnalazione: sopra la barra in basso il contenuto sfuma invece di tagliarsi, e sul telefono il velo delle finestre è di vetro chiaro, perché quello scuro si fermava sotto la barra di stato e dietro la tastiera (da ricontrollare sul telefono).
50. 🟠 Testate semi-trasparenti o non opache: il contenuto si legge sotto il titolo (scheda paziente, Anagrafica, Centro stampa).
51. ⚪ Finestre con fondi diversi: vetro, grigio piatto, beige, crema/lavanda, bianco pieno, scuro (calcolatrice). La traccia del selettore «Con password / Senza» è beige piatta.
52. ⚪ Dialoghi di vetro troppo trasparenti (avviso AI, privacy, appuntamento): il testo dietro traspare.
   - ✅ **Corretto:** i fogli sono quasi pieni, il testo dietro non traspare.

### Forme, tipografia, icone

53. 🟠 **Raggi incoerenti:** card molto tonde con campi quasi quadrati, −/+ enormi e squadrati nel magazzino, fogli ad angoli vivi («Le novità», scheda dati, Nessun avviso).
54. ⚪ Titoli sottili in certe schermate («Pazienti», «Laboratorio»), grassi in altre («Chef», «Dove vuoi lavorare?»). Il «Ciao» del benvenuto è in un carattere con grazie usato solo lì.
55. ⚪ Margini sinistri diversi tra titolo, sottotitolo ed elenco.
56. ⚪ **Icone senza etichetta** e poco chiare: uscita, tre tondi nello Storico, foglia/file sulle visite, stampa/condividi, matita/bilancia/X nel menù, «BIVA» coi fulmini, biscotto e farfalla.
57. ⚪ Icone «da AI»: bacchetta magica e scintille (URBIOS AI, Aiuto AI), carota, teschio.
   - ✅ **Corretto:** via bacchetta, scintille, carota e teschio.

### Testi

58. ⚪ **Inglese sparso:** «Work in progress», «Smart Plot», «Reset», «Location», «Special», «Reps», «footer», chiavi grezze nell'editor alimenti («food code», «available carbohydrates»).
   - ◐ **In parte:** Grafico libero, Ripristina, Luogo, Rip.; nomi italiani nell'editor alimenti. «Work in progress» e «Special» restano.
59. ⚪ **Testi pensati per il computer:** «Giri il computer», «Menù di lato», «Clicca», «⌘/Ctrl + Invio», «Chiunque usi questo computer», «Esce dal tuo computer».
   - ✅ **Corretto:** testi adattati al tocco (niente «Clicca», «computer», tasti ⌘ sul telefono).
60. ⚪ **Tono non professionale:** «Fermo lì! Hai due lauree… Usa quel cervello!!!», «ehi ehi ehiiiii… TVB», «computerino».
61. ⚪ Forme burocratiche («nato/a», «Il/La sottoscritto/a») anche se il sesso è noto; «cliente» e «paziente» mescolati; «carbo», «rip./RPE», «LAF», «1 esercizi», «1 compilati», «vitamina c» minuscolo, «pomo d'Adamo» per una donna.
   - ◐ **In parte:** lettera col genere giusto, plurali, «vitamina C», niente «pomo d'Adamo».

---

## 4. Schermata per schermata

### Installazione, benvenuto, accesso

62. 🟠 Schermo bianco per alcuni secondi al primo avvio (da ricontrollare sulla build).
63. 🟠 Il popup «Installa» arriva prima di tutto; le istruzioni sono ripetute dietro; il titolo va a capo su «a un / tocco».
64. ⚪ Icona con alone lime; card scura su fondo pastello.
65. ⚪ La sfera «Ciao» è una macchia bianca che a tratti taglia la «o», con frange colorate.
66. ⚪ Link in basso minuscoli; «Aggiungi alla Home» non è allineato agli altri due.
67. ⚪ Nello splash l'anello scuro sfocato passa sopra il nome; la demo saluta con un nome e cognome veri.
68. 🟠 «Dove vuoi lavorare?»: metà alta vuota, icona di uscita minuscola, fiaschetta gialla con alone, cerchi delle icone in stili diversi; l'icona Laboratorio resta «premuta» e si sposta al ritorno.
69. 🟠 Nuovo archivio: «Senza password» ha lo stesso peso di «Con password» (dati sanitari in chiaro), non c'è «mostra password», c'è un passo «1» senza un passo 2, il codice di recupero è citato ma non spiegato.
   - ◐ **In parte:** «Mostra password», password indicata come scelta consigliata, niente «1» senza «2». Il codice di recupero è spiegato solo a parole.
70. ⚪ «Esci»: dialogo grigio piatto diverso dagli altri, «Annulla» quasi senza bordo.
   - ◐ **In parte:** «Annulla» ha il bordo visibile.

### Elenco pazienti e nuovo paziente

71. 🟠 La ricerca resta compilata tornando alla schermata: l'elenco appare ridotto mentre il sottotitolo dice «2 pazienti».
   - ✅ **Corretto:** aprendo un paziente la ricerca si svuota.
72. ⚪ Date senza etichetta (ultima visita?); iniziali uguali = avatar identici.
73. ⚪ Il «+» copre la riga dell'ultimo paziente (e il campo di ricerca in orizzontale).
   - ✅ **Corretto:** in fondo all'elenco c'è lo spazio per il «+».
74. 🔴 Sesso preselezionato «Maschio»: un errore qui falsa tutti i calcoli.
   - ✅ **Corretto:** nel nuovo paziente e in anagrafica nessun sesso è preselezionato e «Crea» aspetta la scelta. Per chi è già in archivio senza sesso, visita e analisi avvisano che le formule usano quelle maschili (nella visita si sceglie lì).
75. ⚪ Campo data vuoto senza indicazione, «F/M», pallino giallo inspiegato, nessun campo segnato come obbligatorio.
76. 🟠 Storico vuoto: offre solo «Importa vecchie misure», manca «Nuova visita».
   - ✅ **Corretto:** c'è «Nuova visita».
77. ⚪ «Le novità»: stile a sé, angoli vivi, finti pulsanti, «Chiudi» che scorre via, orologio sovrapposto a un titolo.
   - La finestra resta com'era, a colori, per tua scelta.

### Storico, Smart Plot, Mostra al paziente, Confronta

78. ⚪ Numero di visite ripetuto due volte; riquadri sbilanciati; «prima visita» doppio.
   - ◐ **In parte:** sul telefono il numero delle visite non è più ripetuto.
79. 🟠 L'icona «condividi» in realtà **importa** misure con l'AI.
   - ✅ **Corretto:** icona di importazione, non più «condividi».
80. 🟠 Avviso AI: «Annulla» sotto il bordo, pulsante grigio disattivato, «Chiedi a Gemini» isolato.
81. ⚪ Cestino sempre in vista accanto alle azioni di uso comune.
82. 🟠 Smart Plot: la curva smussata inventa andamenti, l'ultima data manca, la X è in alto a destra, lontana dal pollice e giallastra, unità diverse sullo stesso asse, serie grigia che sembra disattivata.
   - ◐ **In parte:** linee dritte (niente andamenti inventati) e ultima data sempre presente.
83. 🔴 Mostra al paziente: etichette sovrapposte («52,8» e «51,5»).
   - ✅ **Corretto:** i numeri intermedi vicino agli estremi non si scrivono più.
84. ⚪ Etichette a valori alterni, «14,3 %» dopo «Massa grassa %», chip tagliati, grigio di fondo diverso.
85. 🟠 Confronta: nomi troncati, trattino al posto del meno, ogni mini-grafico con la sua scala, perdita di massa magra senza commento.
   - ◐ **In parte:** segno meno vero.

### Anagrafica e documenti

86. ⚪ Nome e stato ripetuti tre volte; bolla «GC» con riflesso; campi grigi incassati diversi dal resto; data centrata; codice fiscale in corpo più piccolo.
87. 🟠 Stato e «2/2» ripetuti; le scelte non sembrano pulsanti.
88. 🔴 **Nessun pulsante per cancellare un paziente** (diritto alla cancellazione): si fa solo col comando «elimina paziente» del tema Terminale. L'esportazione di un singolo paziente c'è, ma sta in Impostazioni → Importa/esporta e non nella sua cartella. (codice)
   - ✅ **Corretto:** «Elimina paziente» in fondo all'Anagrafica, con conferma.

### Analisi clinica e modello 3D

89. ⚪ La finestra ha un riquadro squadrato dentro uno schermo tondo; box di referto che scorre dentro una pagina che scorre.
90. ⚪ Riga di trattini del referto che va a capo; punti decimali; «Modifica i valori numerici per rigenerare il testo» ma non si capisce quali.
   - ◐ **In parte:** via la riga di trattini e i punti decimali nel referto somatotipo.
91. 🟠 Somatocarta: quattro colori propri (giallo, viola, verde, rosso) e numeri romani in carattere con grazie.
92. ⚪ Modello femminile nudo, piedi tagliati, etichette che coprono le braccia: davanti a un paziente va valutato.
93. ⚪ «Vita/altezza 0,4» con una sola cifra è troppo grossolano.
   - ✅ **Corretto:** due decimali, anche in stampa.

### Nuova visita

94. 🟠 Le misure **non mostrano il valore precedente**, la cosa più utile al controllo.
   - ✅ **Corretto:** accanto a ogni misura c'è «prima …» dell'ultima visita.
95. ⚪ «Consigliata» tagliato a mezzaluna; passi tagliati ai lati; «+» attivo come quadrato viola pieno.
   - «Consigliata» ✅ corretto. I passi tagliati ai lati e il «+» viola restano.
96. ⚪ «0.0», «(Min)/(Max)», «&»; «Mai confermata» in giallo; «Allenamento a settimana» vuoto anche se è nell'anamnesi.
   - ◐ **In parte:** «Vita» e «Fianchi», segnaposto «0,0».
97. ⚪ Modello 3D: etichette sovrapposte, riquadro blu-viola, «Fatto» nero puro.

### Dieta, obiettivi, alimenti

98. 🟠 La testata fissa mangia un quarto dello schermo (metà in orizzontale); il riepilogo copre i chip; chip su due righe 3+2.
99. ⚪ Tre trattini senza significato accanto a «Consegnato»; «Dieta» con la prima lettera sbiadita; «Spuntino Pomeriggio».
   - ◐ **In parte:** la «D» di Dieta non sfuma più.
100. ⚪ «Alternative/Rimuovi» tratteggiati come segnaposto; grammi non centrati.
   - ◐ **In parte:** «Alternative» ed «Elimina» hanno il bordo pieno.
101. 🟠 Ricerca: ordine scarso («Yog» → prima «Soia, yogurt»), valori non riferiti a 100 g.
   - ✅ **Corretto:** prima i nomi che iniziano come hai scritto; scritto «Per 100 g».
102. 🟠 Pasti salvati: ricette da 1600–1800 kcal proposte a colazione, senza porzioni, ricerca o filtri.
103. 🟠 Database alimenti: vecchio stile, «Importa/Esporta JSON», cestino su ogni alimento, editor senza unità di misura, linguette su tre righe.
   - ◐ **In parte:** linguette su una riga, nomi dei campi in italiano, «Importa/Esporta».
104. 🟠 Analisi nutrienti: segnala 947/950 di calcio e 90/95 di vitamina C; separatori doppi; non considera che è un'atleta.
   - ◐ **In parte:** entro il 5% dall'obiettivo non è più «da migliorare».
105. 🟠 Obiettivi: tripla navigazione con due numerazioni; si apre sulla sezione 2; «Mettere massa» sfora; «Mantenere» per una sottopeso con amenorrea senza avviso RED-S.
106. 🟠 Aiuto AI: «Genera il prompt», «agente AI», «▶»; la scritta «Indietro» esce dal suo cerchio: sul telefono `.vw-back` è largo 46 px e nasconde solo il testo dentro uno `<span>`, che qui manca ([index.css:338](src/index.css:338)). (codice)
   - ◐ **In parte:** «Indietro» sta nel suo pulsante; «Copia il prompt», «assistente AI».
107. ⚪ Consegna dice «Nessun integratore» con ferro e vitamina D in piano; il report grafico ha un disegno diverso, etichette ruotate e pulsanti quadrati; «Libro diete» con segnaposto troncato.
   - ◐ **In parte:** il messaggio dice che gli integratori in anagrafica non sono ripresi nel piano.

### Allenamento

108. ⚪ Manca il nome del paziente; barra in basso piatta; livelli che vanno a capo, «Avanzato» orfano.
109. 🟠 Scheda seduta rotta: il selettore sfora, righe senza margine sul bordo, pulsante tratteggiato a tutta larghezza.
   - ✅ **Corretto:** la seduta ha il suo margine interno.
110. 🟠 «10» e «8» sono segnaposto ma sembrano valori: in stampa resta solo «3 serie».
   - ✅ **Corretto:** i segnaposto dicono «rip.», «RPE», «tempo», «rec.».
111. ⚪ Editor su card beige, ✕ rossa, miniature minuscole, «1 esercizio» con due in elenco, «Senza nome».
112. ⚪ Grafico vuoto enorme, tabella tagliata («medio»), «✓» tipografico.
113. 🟠 Calcolatori: linguette fuori schermo, voce troncata «cons».
114. 🟠 La stampa firma la scheda come «Biologo Nutrizionista»: da valutare per le competenze professionali.
115. ⚪ Database esercizi: fondo bianco, modifica in linea, icone di importa/esporta poco chiare.

### Centro stampa

116. 🟠 27 pagine di default (ricettario compatto: 15).
117. 🟠 Anteprima minuscola; toccandola entra in modifica testo, apre la tastiera e lascia contorni blu.
   - ✅ **Corretto:** col dito l'anteprima non entra in modifica.
118. ⚪ Spunte come capsule nere alte; stessa icona per Ricettario e Piano di lavoro; «?» che non fa nulla; «Aggiungi un documento» si apre fuori schermo.
119. ⚪ Aspetto: decimo modello orfano, due neri quasi uguali, pallini degli interruttori decentrati, scelta selezionata bianco su bianco.
120. 🟠 Dopo la stampa il primo «←» non torna indietro.

### URBIOS AI

121. ⚪ Passi senza etichetta, carota, scintille, alone giallo sulla X, bordo netto in fondo.
   - ◐ **In parte:** via carota e scintille.
122. 🟠 Cursore all'inizio; comandi Seleziona/Copia/Incolla/Svuota ridondanti; icona di avviso disallineata.

### Agenda

123. 🟠 La settimana parte di domenica, il mese di lunedì.
   - ◐ **In parte:** riguardata: sul telefono non è una settimana ma una ruota di giorni centrata su quello scelto; settimana e mese partono da lunedì.
124. ⚪ Orari passati nascosti; caselle libere tratteggiate come segnaposto; il «+» copre le 16:00.
125. 🔴 Si salva un appuntamento **senza paziente né titolo**.
   - ✅ **Corretto:** serve un paziente oppure un titolo. L'appuntamento libero resta per gli impegni personali («Nessuno (impegno personale)»).
126. ⚪ «Controllo» vagante sotto «Salva», casella «40» ridondante, «60' 1ª» criptico, scorrimento orizzontale nel dialogo.
127. 🟠 «Orari, durate e sedi» apre la radice delle Impostazioni, e le sedi non ci sono.
   - ✅ **Corretto:** apre «Orari e visite»; la voce non promette più le sedi.

### Impostazioni

128. 🔴 Salvataggio: su iPhone consiglia «Installa Chrome», consiglio falso (su iOS il motore è lo stesso); copia automatica su «Mai» di default. (codice)
   - ◐ **In parte:** su iPhone non consiglia più Chrome. La copia automatica resta su «Mai»: scelta tua.
129. 🔴 Formule: **JavaScript grezzo** modificabile dal nutrizionista, con cestino.
   - ◐ **In parte:** c'è un avviso ben visibile. Il codice resta modificabile.
130. 🟠 Sicurezza: in demo dice «Modifiche non ancora salvate nel file»; archivio in chiaro di default; niente «mostra password».
   - ◐ **In parte:** «Mostra password» anche nelle impostazioni.
131. 🟠 «Salvataggio automatico» e «Sicurezza e archivio» si sovrappongono; la sezione riaperta è l'ultima usata.
132. ⚪ Orari a testo libero, titolo ripetuto, «cancellazione» e «disdetta».
   - ◐ **In parte:** si dice «disdetta» ovunque.
133. ⚪ Profilo: logo solo da URL, fascia di testata con bordo netto. Informativa vuota di default.
134. ⚪ Aspetti: sei stili molto diversi con anteprime quasi uguali; «Classico» beige.
135. 🟠 Retrò: gli adesivi coprono il testo, spariscono titolo e «···», barra allineata a sinistra con fascia rosa.
136. 🟠 Terminale (Hacker): tastiera automatica, suggerimenti da computer, icone senza nome, tabella di aiuto disallineata.
137. ⚪ Rotta: pulita ma senza barra in basso; dice «Fatture» invece di «Contabilità».
138. 🟠 Cambiando tema, barra di stato e zona bassa restano lavanda.
139. ⚪ Importa/esporta: selettore disallineato, «Tutti i pazienti (2)» con 3 in elenco, «paziente_id», «Esporta» piccolo.
140. ⚪ Connettività: bordo giallo spezzato, introduzione schiacciata, «Fattelo spiegare da un'AI».
141. ⚪ Info: «Tutti i diritti riservati» contro «patrimonio di tutti»; «© Software 2026». Citazioni senza URL né DOI.
   - ◐ **In parte:** «© 2026 URBIOS».

### Menu «Altro»

142. ⚪ Icona di Contabilità più piccola e disallineata; tre voci «presto» occupano un terzo del menu; «Esci» rosso qui e nero nel dialogo.

### Contabilità

143. 🟠 14 visite passate della demo tutte «da fatturare»; quantità e prezzo senza etichetta.
144. 🟠 Il «+» crea una fattura anche nelle schede Spese e Scadenze.
   - ✅ **Corretto:** in Spese e Scadenze il «+» delle fatture non c'è.
145. ⚪ Scadenze: due «+» in concorrenza, anno «2026» in un riquadro a sé.
   - ◐ **In parte:** resta un solo «+».
146. ⚪ Spese: categoria preselezionata «Contributi previdenziali», «Aggiungi» lilla pallido.
   - ✅ **Corretto:** nessuna categoria preselezionata; il pulsante spento è grigio.
147. ⚪ Nuova fattura: avatar quasi invisibili, ordine nome/cognome che confonde.

### Chef

148. ⚪ La prima ricetta resta con il bordo nero «selezionato» al ritorno; chip tagliati.
149. ⚪ 2951 kcal per un evento (somma di tutti i piatti) non significa nulla: serve il valore a persona.
   - ◐ **In parte:** è scritto «kcal, tutti i piatti»; il valore a persona con le scelte resta da fare.
150. 🟠 Ricetta: grande vuoto in testa; «Cucina» galleggia sopra gli ingredienti; l'unico indizio che i grammi si toccano è il tratteggio.
151. ⚪ Modalità cucina: centro vuoto, «1» viola enorme, «Indietro» quasi invisibile, X gialla.
152. ⚪ Elenco menù: «PAOLA E FAUSTO» ripetuto sopra lo stesso titolo.
   - ✅ **Corretto:** il nome dell'evento non si ripete se è uguale al titolo.
153. 🟠 Editor menù: nomi dei piatti troncati, icone senza nome, «⋮» in basso a sinistra.
154. ⚪ «6 portate / 8 piatti» accanto a linguette «Menù 8» e «Special 6» si legge male; la «Lettera agli chef» è un riquadro fisso che scorre dentro, senza titolo.
155. 🟠 Special: nelle sostituzioni i due campi affiancati troncano il nome («Pasta di riso o m…»).
   - ✅ **Corretto:** sul telefono i due campi stanno uno sotto l'altro (da riprovare a schermo).

### Laboratorio

156. ⚪ Home con due terzi di schermo vuoti.
157. 🟠 Quaderno: le voci nate da un protocollo non ricevono il codice QL; texture a quadretti dentro le card.
   - ◐ **In parte:** le voci nuove ricevono il codice QL successivo.
158. 🟠 Voce «Al lavoro»: titolo generico, nessun «indietro» in alto, cerchio bianco che sembra una scelta, «Salva» a metà pagina, «Modifica» che non cambia nulla di visibile.
   - ◐ **In parte:** il cerchio ha la matita; «indietro» è già in basso.
159. ⚪ Disegno: fondo grigio piatto, «Gomma» tagliata.
160. 🔴 Nuovo esperimento: i protocolli in «Bozza» o «Revisione» si scelgono come quelli «In vigore», senza avviso, e la voce si crea subito.
   - ✅ **Corretto:** un protocollo non «In vigore» chiede conferma.
161. 🟠 Riga della Proteinasi K gialla piena con teschio: il teschio indica tossicità acuta, fuorviante.
   - ✅ **Corretto:** triangolo di avviso al posto del teschio.
162. 🟠 Protocolli: stati che sembrano pulsanti; «Usiamo questo» solo in fondo a una pagina lunga; «Dove» unisce stanza e posizione con una virgola.
163. ⚪ Modifica protocollo: manca il titolo, cestino in alto a destra, scintille.
164. 🟠 «Compila con l'AI»: il piede con «Annulla/Applica» galleggia a metà, con testo che scorre sotto.
165. ⚪ Dettaglio articolo di magazzino scaduto: nessun avviso, solo una pillola bianca.
   - ✅ **Corretto:** avviso rosso «Scaduto il …» nella scheda dell'articolo.
166. 🟠 Campioni: il codice nuovo non viene proposto (la lista è a CMP-0146).
   - ✅ **Corretto:** propone il codice successivo.
167. 🟠 Calcolatrice: schermo scuro dentro un'app chiara, linguette tagliate che spariscono cambiando scheda, riquadro del risultato bianco abbagliante.
168. 🟠 Cerca ovunque: senza lente né tasto per cancellare o chiudere, risultati non raggruppati, con la tastiera se ne vedono due.
   - La lente ora si vede. Restano il tasto per cancellare o chiudere e il raggruppamento.
   - ◐ **In parte:** lente e tasto per cancellare o chiudere. Resta il raggruppamento.
169. ⚪ Le impostazioni del Laboratorio mostrano solo quattro voci.

---

### Segnalate da te dopo la prova

170. 🔴 **Barra viola di avanzamento della visita:** brutta, va assolutamente cambiata: il filo colorato sopra le sottoschede che si allungava passo dopo passo.
   - ✅ **Corretto:** tolta. L'avanzamento lo dicono già i passi numerati in alto.

## 5. Cosa farei, in ordine

1. **Calcoli e controlli** (1–9, 74, 125): valori plausibili, «dati insufficienti» e niente «tutto in ordine» senza verifiche vere sono fatti (✅), come le voci 7–9, 74 e 125.
2. **Niente lavoro perso:** 10–13 sono fatti (✅); anche l'importazione che sostituisce tutto (36) ora chiede conferma (✅).
3. **Segnalate da te:** barra viola della visita (170) e sfondo a fasce (49) sono fatte (✅).
4. Campi data (20) e tema scuro (21) sono fatti (✅).
5. **Documenti e fatture** (14–18): fatti, tranne l'aliquota predefinita (16), da decidere col commercialista; testo dell'informativa col consulente privacy.
6. **Un solo sistema:** un tasto indietro, una barra in basso, un pulsante principale, un accento, un dialogo di conferma (27–29, 35, 40, 45). Barra in basso (29) e dialogo di conferma (35) sono fatti; il tasto indietro (27) quasi; restano pulsante principale e accento (40, 45).
7. Testi e rifiniture.

## Cosa non ho provato

- Archivio vero, password, cifratura, salvataggio su file: solo demo (ho guardato le schermate senza compilarle).
- Collegamento online e sincronizzazione con l'app paziente.
- «Vai al sito» e «Serve una mano?»: in sviluppo il server del sito era spento, quindi l'errore di Safari non conta.
- Invio reale di email e stampa su carta.
- Funzioni AI fino in fondo (niente è stato mandato a servizi esterni), importazione di file veri, «Percorso guidato» del menù Chef.
- Telefono vero, altri iPhone, app aggiunta alla schermata Home (lì le barre di Safari non ci sono: 49 e 18 vanno ricontrollate).
- In orizzontale ho guardato solo Storico, Pazienti, Agenda, Altro e il riepilogo della dieta.
- Il Laboratorio porta la scritta «Work in progress»: l'ho provato comunque.
