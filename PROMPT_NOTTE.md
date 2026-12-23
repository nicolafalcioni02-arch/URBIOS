Rifai l'interfaccia di URBIOS. Lavora in autonomia fino alla fine, senza farmi domande.

## Prima di tutto

Il nuovo stile **si aggiunge** come terza scelta, "Nuovo", in Impostazioni, Aspetto.
Classico e Vetro restano identici a oggi. Ogni modifica grafica o di disposizione vale
solo quando è scelto "Nuovo". Questo prevale su tutto il resto del file.

## Obiettivo

Struttura e funzioni del programma vero, aspetto e navigazione di
`anteprima/paziente.html`. Un gestionale medico: bianco, pulito, ordinato, intuitivo,
con tabelle su cui lavorare e meno elementi possibile.

L'anteprima è un disegno con dati inventati: copiane aspetto e disposizione, mai il
codice, i dati, i calcoli, l'elenco delle fasi o quello degli alimenti. Se anteprima e
programma differiscono su cosa c'è da fare, vale il programma. Se differiscono su come
appare, valgono le regole qui sotto e poi l'anteprima.

## Regola principale

Cambi solo aspetto e disposizione. Nessuna funzione, campo, calcolo, documento o
stampa deve sparire o cambiare comportamento. Non toccare dati, sicurezza, archivio e
sincronizzazione. I bug che trovi vanno in BUGS.md, le idee nuove in `DA_FARE_DOPO.md`
senza realizzarle. Le voci già elencate lì non vanno fatte stanotte.

## Dentro il paziente

Menu a sinistra, al posto delle tre schede in alto:

- logo URBIOS (`UrbiosWordmark`, nero), "‹ Pazienti", nome del paziente;
- Riepilogo, Anagrafica, Storico, Visita, Dieta, Allenamento;
- sotto la voce aperta le sue parti, collegate da linee sottili ad albero. La voce
  aperta ha fondo azzurro chiaro, la parte attuale fondo bianco, niente bordo nero a lato.

**Riepilogo** (schermata di ingresso): obiettivo, ultima visita, piani in corso, ultime
visite e le azioni per iniziare. Usa solo dati già presenti. Un paziente senza visite
entra da Anagrafica, come ora.

**Visita**: prima chiede "Che visita è?" tra prima visita completa e controllo; il nome
scelto compare nel menu e sotto le fasi vere del programma (`visitSections.js`):
Anamnesi, Ciclo (solo per le donne), Misure, Pliche, BIVA, Esami, Generale, Fine.

Sotto le fasi, "Cambia tipo di visita": staccata, senza linea ad albero.

**Dieta** e **Allenamento**: corrispondono a "solo piano alimentare" e "solo scheda di
allenamento", con le stesse condizioni di oggi (serve una visita salvata). Tutti i loro
strumenti (database, libreria, analisi, calcolatori, stampe) restano raggiungibili,
raccolti in un posto solo e ordinato.

Uscire in un'altra voce non fa perdere la visita in corso, come ora.

## Dieta e Allenamento

- Niente elenco alimenti o esercizi fisso a lato: si aggiunge dal fondo del pasto o del
  giorno, con suggerimenti mentre si digita, poi il cursore passa alla quantità.
- Totali sempre visibili a destra, giorni a schede in alto.
- Le alternative compaiono solo cliccando sull'alimento.
- Copia del giorno: un solo strumento sotto i giorni ("Copia lunedì in altri giorni"),
  con la scelta dei giorni. Usa la funzione di copia che il programma ha già.

- Ordine nel menu sotto Dieta: prima le impostazioni del piano, poi i pasti. La Dieta
  si apre sulle impostazioni.

## Stile

- Fondo grigio azzurro (#EEF3F7), ogni sezione in un riquadro bianco uguale agli altri.
- Menu azzurro (#8ECDF2). Accento celeste (#BDE3F8) al posto di #2F54EB, solo come
  fondo o sottolineatura con testo nero sopra.
- Colori: bianco, nero, grigi, celeste, azzurro del menu; ocra e rosso spenti solo per
  valori da controllare. Niente viola, indaco, blu elettrico, ciano, fucsia, neon.
- Tutto squadrato (border-radius 0), anche telefono, widget e componenti `glisse`.
- Niente vetro, trasparenze, sfumature, ombre, animazioni decorative, emoji.
- Nessun fondo colorato dietro alle scritte nel contenuto: pasti e intestazioni di
  tabella su bianco, distinti da grassetto e righe.
- Tabelle con righe sottili, numeri allineati a destra, unità accanto ai valori.
- Un solo pulsante nero per schermata. Giorno attivo nero. "×" sempre visibile.
- Finestre: riquadro bianco con bordo nero, contenuto dietro leggermente sfocato
  (unica sfocatura ammessa).

- **Colore a scelta dell'utente** (unica funzione nuova ammessa): in Impostazioni,
  sezione Aspetto (non nel menu del paziente, dove l'anteprima lo mostra solo per prova),
  alcuni colori pronti più uno libero, per menu e accento. Predefinito l'azzurro. Testo
  bianco se il colore è scuro; rosso e ocra di avviso non cambiano. Se il programma ha
  già un sistema di temi (`src/looks/`) usalo, e la scelta si salva come le altre
  impostazioni.

## Finestre, menu a tendina, database

Va ridisegnato tutto ciò che si apre, non solo le schermate. Fai l'elenco completo
(tutti i file *Modal, *Sheet, *Picker, *Select, *Dialog, *Library, *Database,
`components/ui/ask.js`, ogni `<select>`, tooltip, menu, avvisi, calendari) e spuntalo
in `RIEPILOGO.md`.

- **Finestre**: riquadro bianco, bordo nero pieno, squadrato, senza ombra, pagina dietro
  leggermente sfocata. Titolo in alto a sinistra, "×" a destra, pulsanti in basso a
  destra (Annulla chiaro, conferma nera; per eliminare, rosso spento). Esc chiude.
  Una sola finestra base riusata ovunque. Niente finestre sopra finestre se evitabile.
- **Menu a tendina**: campo squadrato con bordo sottile e freccia a tratto; elenco
  bianco con bordo nero, righe separate da linee, voce scelta in grassetto con spunta,
  senza ombre. Uno solo per tutta l'app, usabile da tastiera. Con molte voci, ricerca in alto.
- **Database** (alimenti, esercizi, pasti e ricette, schede salvate, formule): tutti con
  la stessa forma. Ricerca e filtri in alto, tabella a righe sottili con numeri a
  destra, azioni sulla riga, "+ Aggiungi" in alto a destra, modifica nella riga o in
  un pannello a destra. Niente schede colorate o a mosaico.
- **Pannelli laterali e fogli dal basso** (telefono): stesse regole delle finestre.
- Ogni funzione, filtro, importazione ed esportazione resta dov'è raggiungibile.

## Centro stampa

**Lascialo com'è**: `components/reports/printCenter/`, le sue finestre e i documenti
che produce. Controlla che le modifiche ai token e agli stili comuni non lo cambino
(se serve, fissa i suoi valori attuali nel suo ambito). Puoi ridisegnare solo il
pulsante che lo apre.

## Laboratorio

**Lascialo com'è** (`src/lab/`). Controlla che le modifiche a token, stili e componenti
comuni (finestre, menu, colori, angoli) non lo cambino: se serve, fissa i suoi valori
attuali nel suo ambito. Fai uno screenshot prima e dopo per confrontarlo.

## Testi

- Mai il punto a metà riga (·) né i trattini lunghi (– —), anche nei testi esistenti e
  nelle stampe (Centro stampa escluso).
- Niente scritte di aiuto, suggerimenti o sottotitoli esplicativi. Restano errori,
  privacy, sicurezza, consensi e conferme di cancellazione. Esempi solo dentro i campi vuoti.
- Niente scritta "Salvato". **Resta però ben visibile quando ci sono modifiche non
  salvate nel file dell'archivio**, con il modo per salvarle.

## Queste regole prevalgono

Sullo stile attuale (compreso "Vetro"), su `CLAUDE.md` per il solo colore di accento e
su `docs/design` dove sono in contrasto. Alla fine aggiorna `docs/design`.

## Ambito

App professionista, tutte le schermate: accesso, scelta area, home, scheda paziente,
agenda, contabilità, chef, ricerca, impostazioni e le stampe fuori dal Centro stampa,
anche in formato telefono. Il Centro stampa è escluso. Non toccare il sito (`site/`), l'app paziente e il laboratorio.

## Metodo

1. Leggi CLAUDE.md, docs/design/README.md e i README delle aree prima di toccarle.
2. Se è un repository git crea il branch `nuova-interfaccia`, niente push; altrimenti
   copia `src/` in `src_precedente/` prima di cominciare.
3. Non eseguire `npm run build`. Usa `npm run dev` e il browser integrato con i dati di
   `archivio_demo`, anche con una paziente di prova per la fase Ciclo.
4. Prima uno screenshot di ogni schermata e l'elenco delle funzioni di ciascuna.
5. Ordine: colori e forme comuni, menu del paziente, Dieta, Allenamento, visita, resto.
6. Dopo ogni schermata: errori in console, funzioni ancora tutte presenti, screenshot,
   commit. Se qualcosa ti blocca, saltalo e continua.

Finito quando tutte le schermate sono rifatte e funzionano. Lasciami `RIEPILOGO.md` con
prima e dopo, le scelte fatte e ciò che resta.
