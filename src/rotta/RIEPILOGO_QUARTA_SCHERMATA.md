# Riepilogo: quarta schermata, "Rotta"

## Come aprirla
1. `npm run dev` (branch `quarta-schermata`)
2. Sport & Nutrizione → Impostazioni → Aspetto → **Rotta**

Per tornare indietro: menu "…" → Impostazioni → Aspetto. Con "Guardo la demo" si prova su pazienti finti.

## Il problema scelto
Al controllo il professionista deve collegare ciò che aveva prescritto con ciò che è successo, decidere una modifica e capirne l'effetto. Oggi passa da storico, visita, obiettivi, menù e allenamento, e la previsione la fa a mente. Ho scelto questo perché si ripete a ogni controllo ed è la decisione che conta di più.

## Il concetto
Una sola linea nel tempo. A sinistra pesate e piani in vigore, a destra il futuro. Si tira la linea dove si vuole arrivare: kcal, macro e grammi del menù si riscrivono da soli. Con Spazio la stessa linea diventa quella dei carichi e si riscrive la scheda.

Idee scartate:
- **Palinsesto**: versioni del piano sovrapposte. Bella, ma guarda solo indietro.
- **Giro visite**: pazienti in sequenza. È rimasta come barra in basso.
- **Frase viva**: piano come frase modificabile. È entrata in Rotta come riga di numeri trascinabili.
- **Bilancia dei conti**: energia in entrata e in uscita. Spiega, ma non fa decidere.

## Cosa permette che le altre tre non fanno
- Partire dal risultato e ottenere il piano, non il contrario.
- Tarare il fabbisogno sulla bilancia della persona. Nella demo: 1.915 kcal reali contro 2.749 da formula.
- Vedere menù e scheda riscritti mentre si trascina, con i valori vecchi barrati.
- Sfogliare il passato, vedere il piano di allora e ripartire da lì.
- Tenere due alternative sulla stessa linea.
- Scrivere `82,1`, `80 kg in 12 settimane`, `-200`, `prot 1,8` o un nome, senza cercare un campo.
- Al controllo dopo una conferma, leggere se il peso è dove era previsto.

Conferma crea sempre una versione nuova, "pronta da inviare". Quella di prima non si tocca. ⌘Z annulla.

## Dove interviene l'AI
"URBIOS propone" è un **motore di regole locale, non un modello linguistico**: `src/ai` oggi non ne contiene uno e i dati non possono uscire. Propone una cosa alla volta, con il motivo in una riga, tratteggiata sulla linea. Prova, poi conferma o scarta. Casi coperti: peso fermo o troppo veloce, tutela di chi non deve dimagrire, proteine basse, menù lontano dall'obiettivo, ripresa dopo una pausa, ciclo successivo, salita troppo ripida.

## Il ponte con un'altra AI
Menu "…" → Consulta un'altra AI. Spento finché non lo accendi lì, e si spegne lì. Si sceglie una domanda, si vede il testo esatto, si copia. La risposta si incolla, anche disordinata: diventa proposte da provare sulla linea, con l'elenco di ciò che non è stato usato. Il giro dopo ricorda cosa hai accettato o scartato.

- **Esce solo**: fascia d'età di 20 anni, obiettivo, kcal, proteine e grassi in fasce, andamento generico. Per lo sport: livello, sedute, serie in fasce, durata del ciclo, pausa.
- **Non esce mai**: nomi, contatti, codici, date, peso, altezza, IMC, sesso, patologie, farmaci, note, alimenti, esercizi.
- **Il pacchetto non nasce** per minorenni, over 80, gravidanza, allattamento, IMC molto rari. La domanda libera è rifiutata se contiene numeri, nomi dell'archivio, nomi propri o termini di salute.
- Nessuna rete: copi e incolli tu.

## File
- Creati: tutto `src/rotta/` (mappa in `README.md`).
- Ingresso: `src/looks/looks.js` +6 righe, `src/App.jsx` +3 righe. Nessuna riga esistente cambiata.
- `docs/sicurezza/audit.md`: una voce nel registro.

## Scelte fatte da solo
- Le "tre schermate" sono i tre Aspetti, quindi l'ingresso è lì.
- 7.700 kcal per kg; mai oltre l'1% del peso a settimana; minimo 1.200 kcal (donne) e 1.500 (uomini) trascinando. Scrivendo il numero si può andare oltre, con avviso.
- Senza taratura non stimo il peso di oggi: resta l'ultima pesata.
- Tirando la linea le proteine restano in grammi, si muovono carboidrati e grassi.
- Agenda, Chef, contabilità, stampa e consegna restano quelli esistenti, aperti da "…".

## Cosa ho verificato
Prove della logica: 12 su 12. In anteprima, desktop e telefono: trascinamento, passato, proposte, conferma e annulla, confronto, comando, pesata, ponte, paziente nuovo, nessun paziente, 64 pazienti, apertura dei moduli, cambio fra Vetro, Il solito gestionale e Rotta.

## Da sapere
- La **copia automatica** del ponte non ha funzionato nel browser di prova (permesso negato): è comparso il ripiego "seleziona e copia". Da provare in Chrome.
- L'incolla è stato provato simulando l'evento, non con un'AI vera. Le bozze del ponte entrano una leva alla volta.
- Non provati: tocco su un telefono vero, salvataggio in un archivio reale, `prefers-reduced-motion` attivo (è gestito nel codice), aspetto Classico dopo la modifica.
- Il filtro della domanda libera può non riconoscere un nome sconosciuto scritto minuscolo: per questo c'è l'anteprima.
- La previsione è una stima: la barretta sul punto d'arrivo dice quanto può sbagliare. Limiti e soglie vanno riletti da te prima dell'uso con pazienti veri.
