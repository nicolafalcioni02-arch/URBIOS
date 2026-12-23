Rifai l'interfaccia di URBIOS. Lavora in autonomia tutta la notte, senza farmi domande.

Cosa voglio: un gestionale medico, pulito, su cui lavorare.
- Sfondo bianco, testo scuro, un solo colore di accento usato poco.
- Tabelle al centro: si legge e si modifica direttamente nella riga.
- Meno cose possibili: ogni elemento che non serve al lavoro va tolto o nascosto
  in un menu (le funzioni restano tutte raggiungibili).
- Niente trasparenze, vetro, sfumature, ombre marcate, animazioni decorative,
  riquadri dentro riquadri, emoji o colori diversi per pasto.
- Righe sottili, spaziatura regolare, numeri allineati a destra, totali sempre visibili.
- Questa descrizione prevale sullo stile attuale (compreso "Vetro") e su
  docs/design dove sono in contrasto. Aggiorna poi docs/design.

Disposizione: menu a sinistra, lavoro in tabella al centro, totali a destra,
giorni a schede. Nella dieta NIENTE colonna o elenco alimenti a lato: l'alimento
si scrive nella riga vuota in fondo al pasto, con suggerimenti mentre si digita,
poi il cursore passa ai grammi. Stessa logica per gli esercizi in Allenamento.

Il menu a sinistra ha il fondo azzurro (#8ECDF2), testo nero e la voce attiva
su fondo bianco. Il celeste resta l'accento nel resto dello schermo.

In cima al menu va il logo vero di URBIOS (UrbiosWordmark in
src/brand/UrbiosLogo.jsx), nero, senza ridisegnarlo.

Dentro il paziente la prima visita si fa per fasi, in quest'ordine, con Indietro e
Avanti in basso e la possibilità di saltare a una fase:
1. Accoglienza: motivo, aspettative, percorsi precedenti, contatti, medico, consensi.
2. Anamnesi: vita quotidiana, salute, familiarità, farmaci, allergie, alimentazione,
   movimento, sonno.
3. Misure: peso, altezza, circonferenze, BIA, pliche, motivo se non eseguita;
   BMI, vita/fianchi e metabolismo calcolati da soli.
4. Obiettivi: motivazione, ostacoli, risorse, obiettivo SMART, energia e macro.
5. Piano: alimentazione e allenamento; gli alimenti a cui è allergico si segnalano.
6. Follow-up: data, contatto, parametri, diario, promemoria.
7. Chiusura: nota SOAP composta dai dati inseriti, documenti consegnati, da integrare.
Le domande diventano campi, non testi a schermo. Usa i campi e i calcoli che il
programma ha già. Se un campo manca puoi aggiungerlo, senza cambiare o perdere
i dati esistenti, ed elencalo in RIEPILOGO.md.
Dentro un paziente il menu a sinistra diventa il suo: logo, "Pazienti" per tornare
indietro, nome, le sette fasi in verticale (spunta su quelle fatte), Storico in basso.
Niente barra di schede in alto. Il menu generale si vede solo fuori dal paziente.
Anagrafica e Storico restano raggiungibili fuori dal percorso. Nessuna fascia
fissa di dati in alto. Niente vista a due finestre.

Le alternative non si vedono sempre: compaiono a destra solo cliccando
sull'alimento e si chiudono con un altro clic.

Deve essere ordinato, logico e intuitivo: ogni cosa sta dove la si usa, l'ordine
segue il lavoro (dall'alto in basso), la stessa azione si fa sempre allo stesso
modo, si lavora anche solo da tastiera. Se un elemento non serve, toglilo.
Aprendo un paziente si arriva al suo Riepilogo, non a una visita: obiettivo, ultima
visita, prossimo incontro, piani in corso, storico e le azioni "Visita di controllo",
"Nuova dieta", "Nuovo allenamento", "Prima visita completa" (usa i tipi di visita che
il programma ha già). Il menu mostra le fasi solo dentro un'azione; "‹ Scheda
paziente" riporta al Riepilogo. Controllo: senza Accoglienza. Dieta o allenamento
da soli: solo quella schermata.

Menu del paziente (prevale su quanto scritto sotto sul menu): sempre le stesse voci
principali, "‹ Pazienti", Riepilogo, Anagrafica, Visita, Dieta, Allenamento. Sotto la
voce aperta compaiono le sue parti, con quella attuale evidenziata e cliccabile:
Visita le sue fasi; Dieta: Pasti, Impostazioni piano, Anteprima paziente;
Allenamento: i giorni. Niente schede doppie dentro la pagina.
Cliccando "Visita" non parte nessuna fase: prima si sceglie il tipo (prima visita o
visita di controllo). Scelto il tipo, il suo nome sostituisce "Visita" nel menu e
sotto compaiono le fasi; cliccando il nome si può cambiare tipo.
Le sottovoci sono collegate alla voce principale da linee sottili ad albero. La voce
principale aperta ha il fondo azzurro chiaro (come al passaggio del mouse), la
sottovoce attuale fondo bianco. Nessun bordo nero a lato.

Nessuna scritta "Salvato": si avvisa solo se il salvataggio fallisce (prevale su
quanto detto altrove).

Finestre di scelta e conferma: riquadro bianco, contenuto dietro leggermente sfocato, bordo nero,
senza ombre.

Copia del giorno: un unico strumento sotto i giorni ("Copia lunedì in altri giorni")
che apre la scelta dei giorni di destinazione. Niente "Copia giorno" e "Applica a
tutti i giorni" separati.

Nessun fondo colorato, ombra o sfumatura dietro alle scritte nel contenuto: pasti e
intestazioni di tabella su bianco, distinti solo da grassetto e righe. Prevale sulle
"fasce celesti" citate altrove.

Altri comportamenti, vedi anteprima: conferme in finestra fissa (chiusura, copia
sopra valori esistenti, applica a tutti i giorni); alimento personalizzato se non in
elenco; allergeni e cibi evitati segnalati su tutta la banca dati; piano del paziente
in vista Giorno e Settimana; riepilogo di cosa è stato fatto e cosa manca alla
chiusura; nome, età e valori precedenti letti dai dati veri, mai scritti a mano.

Comportamenti (prevalgono su quanto sotto): una visita in corso non si perde mai
uscendo in Anagrafica o Riepilogo, c'è "Torna a..."; Anagrafica ha i dati anagrafici
veri; dentro la visita Dieta e Allenamento del menu restano nella visita; ogni azione
dà un riscontro e le rimozioni si possono annullare; la chiusura chiede conferma e si
può riaprire; il salvataggio mostra l'ora; alimento non trovato: si dice; anteprima
del giorno che si sta modificando; misure precedenti accanto a quelle di oggi; le
risposte di anamnesi finiscono nella nota SOAP; la stampa non include menu e barre.

Stile scelto: "Blocchi" (anteprima/paziente.html): fondo grigio azzurro (#EEF3F7),
ogni sezione in un riquadro bianco uguale agli altri, pasti su fascia celeste.
Prevale sulle indicazioni di colore e riquadri che seguono.
Da ogni schermata si torna alla scheda paziente con un pulsante in alto a sinistra.
Il lavoro si salva da solo, con la scritta "Salvato". Nella dieta c'è la scheda
"Impostazioni piano" (nome, inizio, durata, numero pasti, acqua, note, obiettivi,
allergie), da collegare alle impostazioni che il programma ha già.

Pulizia (prevale sui dettagli sotto): fondo bianco ovunque, niente riquadri, bordi
spessi, icone di sezione, fondi grigi o numeri in caselle nel menu. Si separa con lo
spazio e con righe sottili. Schede e giorni senza cornice.
Le tabelle però hanno la griglia completa (bordi sottili grigi, righe e colonne) e
intestazione su grigio chiarissimo.

Dettagli grafici: vale quello che si vede in anteprima/paziente.html e prevale
sulle righe precedenti quando sono diverse. In particolare: un solo pulsante nero
per schermata, giorno attivo nero, campi lunghi su più righe, unità accanto ai
valori, obbligatori con asterisco rosso, campi mancanti contati nel menu, pulsanti
"+ Aggiungi" visibili, "×" sempre visibile, esempi dentro i campi vuoti (unica
eccezione al divieto di scritte di aiuto), valori fuori soglia in rosso.

Parti da Dieta e Allenamento, poi le altre schermate.

Modello: anteprima/paziente.html (lavoro dentro al paziente).
Segui quello stile in tutte le schermate
(è solo un disegno: dati e logica restano quelli veri del programma).
Nei testi dell'interfaccia non usare mai il punto a metà riga (·) né i trattini
lunghi (– —): riscrivi la frase, usa virgole, due punti o parentesi. Vale anche
per i testi già presenti nelle schermate e nelle stampe.

Testi: niente scritte di aiuto o suggerimento (tipo "aggiungi qui", "clicca per",
sottotitoli esplicativi). Lo stato si capisce dalla grafica. Togli anche quelle già presenti,
ma lascia avvisi di errore, privacy, sicurezza e conferme di cancellazione.

Forme: tutto squadrato. Nessun angolo arrotondato (border-radius 0) su pulsanti,
campi, schede, menu, finestre, etichette, avatar, interruttori e grafici a barre,
anche nella versione telefono. Niente forme a pillola.

Colori: niente viola, lilla, indaco, blu elettrico, ciano, fucsia, neon o
sfumature, cioè la tavolozza tipica delle interfacce "fatte da un'AI".
Solo bianco, nero, grigi e un accento celeste (#BDE3F8), al posto di quello
attuale (#2F54EB). I valori buoni restano neri. Ocra e rosso, spenti, solo per indicare un valore
da controllare o fuori soglia. Il celeste si usa solo come fondo o sottolineatura, con testo nero sopra:
mai per scritte o icone sottili sul bianco, perché non si leggono.
Controlla anche accesso, onde lilla,
grafici e stampe.

Regole:
- Leggi CLAUDE.md, docs/design/README.md e i README delle aree prima di toccarle.
- Crea un branch "nuova-interfaccia". Niente push.
- Puoi cambiare aspetto e disposizione, non il comportamento: non toccare calcoli, dati, sicurezza e sincronizzazione.
  I bug che trovi annotali in BUGS.md.
- Non eseguire npm run build. Usa npm run dev e controlla nel browser integrato,
  con i dati demo (archivio_demo), anche in formato telefono.
- Ambito: app professionista. Non toccare il sito (site/) e l'app paziente.

Metodo: fai l'elenco delle schermate con uno screenshot di ognuna, scegli uno stile
unico e applicalo ai token comuni, poi procedi schermata per schermata.
Dopo ognuna controlla errori in console, fai uno screenshot e un commit.
Se qualcosa ti blocca, saltalo e continua.

Finito quando tutte le schermate sono rifatte e funzionano. Lasciami RIEPILOGO.md
con prima e dopo, le scelte fatte e ciò che resta.
