# URBIOS e dispositivi medici: perimetro d'uso

Documento interno, scritto il 2026-12-22 insieme alla schermata Rotta (`src/rotta/`). Riguarda per ora **solo quella schermata**: le altre aree
non sono state riviste con questi criteri. **La valutazione definitiva spetta a un consulente regolatorio**: qui ci sono scelte prudenti di progetto,
non un parere.

Gli stessi criteri valgono per Hacker mode (`src/terminale/`, prova in `test/domande.test.js`). Lì restano usabili, senza essere nominati, `ai <domanda>` e
`ai paziente`: **conta anche ciò che il software fa**, quindi `ai paziente` (dati del paziente verso un’AI esterna) è da far vedere al consulente.

## Perché conta
Un software può essere un dispositivo medico se il fabbricante lo destina a diagnosi, prevenzione, monitoraggio, previsione, prognosi, trattamento o
attenuazione di malattie (Reg. UE 2017/745, art. 2). La regola 11 dell'allegato VIII classifica in modo severo il software che fornisce informazioni
usate per decisioni diagnostiche o terapeutiche. Le linee guida MDCG 2019-11 distinguono il software che compie un'azione sui dati a beneficio del singolo
paziente da quello che si limita ad archiviare, comunicare e cercare. Contano sia ciò che il software fa sia **ciò che dichiara di fare**.

## Finalità d'uso dichiarata
> Strumento di calcolo e organizzazione dei dati per professionisti della nutrizione e dell'allenamento. Esegue i calcoli scelti dal professionista
> con formule pubblicate e dichiarate, mostra e confronta dati inseriti o riportati. Non è destinato a diagnosi, prevenzione, monitoraggio,
> previsione o trattamento di malattie. Le scelte professionali restano del professionista.

## Cosa fa
- calcola con formula, fonte e dati di partenza visibili, scelti e modificabili dal professionista
- mostra riferimenti pubblicati come **tacche neutre** con la fonte, senza dire se un valore è buono o cattivo
- riporta fatti: «peso invariato dal 3 marzo», «vita −3 cm in 8 settimane»
- fa l'aritmetica di uno scenario con valori scritti dal professionista, etichettata come calcolo
- affianca nel tempo dati di origine diversa, dichiarando origine, metodo e data
- segnala dati mancanti o fuori dall'intervallo di battitura
- conserva le versioni e ne mostra le differenze

## Cosa non fa
- non indica azioni sul paziente, non sceglie obiettivi, kcal o carichi
- non dà esiti, punteggi, semafori o classi sul paziente
- non stima l'esito futuro sul singolo paziente
- non attribuisce cause («X dopo Y» è un accostamento di date, mai una spiegazione)
- non limita né blocca il professionista in base a soglie cliniche (gli unici controlli sono sulla battitura)
- non modifica mai da sola un piano a partire dal diario o da una risposta incollata

## Parole
**Da non usare** nei testi dell'interfaccia: consiglia, suggerisce, propone, raccomanda, dovrebbe, deve, ottimale, ideale per te, rischio, tutela, sicuro,
pericoloso, diagnosi, terapia, cura, «aiuta a dimagrire», aderenza buona/scarsa, «non rispetta», «ha seguito bene/male», progressi ottimi,
«ha causato», «grazie a», «per effetto di», previsione, verdetto.

**Da usare**: calcola, mostra, confronta, riferimento, risultato, secondo la formula X (fonte, anno), dato inserito da te, riportato dal paziente,
non riportato, non calcolato, variazione.

«Peso ideale» è il nome della formula di Lorentz: nella schermata compare come «peso secondo Lorentz».

Il test `src/rotta/test/linguaggio.test.js` cerca queste parole nel codice della schermata e fallisce se le trova.

## Punti da portare al consulente
1. La finalità d'uso qui sopra vale per tutta URBIOS o serve un testo per modulo?
2. Analisi EFSA, avvisi di programmazione e classi IMC/WHR **degli altri moduli** (non toccati qui) usano parole di giudizio.
3. Le formule per la massa grassa e il fabbisogno nel contesto di un paziente con patologia.
4. Documenti stampati: contengono testi scritti dal professionista, ma anche classi e colori calcolati.
5. Materiale promozionale e sito: contano quanto l'interfaccia.

## Checklist a ogni modifica
- [ ] Il testo descrive un fatto o un calcolo? Se dice cosa fare, si riscrive.
- [ ] Formula e fonte sono visibili accanto al risultato?
- [ ] Il valore di partenza è modificabile dal professionista?
- [ ] I riferimenti sono tacche con la fonte, senza colore di giudizio?
- [ ] Il colore dice solo stato dell'app o elemento attivo, mai «bene/male»?
- [ ] L'origine del dato (misurato, esterno, riportato) è visibile?
- [ ] Qualcosa cambia un piano senza un gesto esplicito? Se sì, si toglie.
- [ ] Due serie affiancate lasciano intendere una causa? Si riformula.
- [ ] `linguaggio.test.js` passa?
- [ ] Questo documento è ancora vero?
