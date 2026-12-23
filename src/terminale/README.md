# Hacker mode — mappa
Aspetto `terminale` (Impostazioni → Aspetto): tutto il lavoro da tastiera. Vale per Sport & Nutrizione; Laboratorio e Rotta, se scelti da "aree", restano com'erano.
Ingressi: la voce in `src/looks/looks.js`, una condizione in `src/App.jsx`, l'anteprima in `LookTab.jsx`.

| File | Cosa contiene |
|---|---|
| `comandi.js` | tutti i comandi, puri: da una riga a righe da mostrare e cosa scrivere; completamento con Tab |
| `domande/` | domande a parole: `capire.js` (refusi, sinonimi, periodi, nomi), `misure.js`, regole in `persona.js`, `insieme.js`, `agenda.js`, `varie.js`, `stampa.js`; `limiti.js` ciò a cui non si risponde; `nomi.js` chi non è in archivio; `index.js` sceglie e ricorda la domanda di prima; `esempi.js` l’elenco |
| `test/domande.test.js` | ogni esempio arriva alla sua regola, i seguiti, scrivere resta scrivere (comando in testa al file) |
| `testo.js` | righe di risposta, date e ore scritte a mano |
| `Terminale.jsx` | i terminali aperti (linguette) e ciò che è di tutti: impostazioni, colori, agenda e contabilità |
| `Sessione.jsx` | un terminale: schermo, riga dei comandi, assistente (anteprima, domande una alla volta), paziente, annulla, Centro stampa |
| `visite.js` | l’elenco `visite`, «apri visita del 1 ottobre» (una visita per intero, con la differenza dalla precedente) e la sua stampa |
| `cambio.js` | «esci da Pino», «passa a Giulia»: le frasi per cambiare paziente |
| `domande/cartella.js` | tutte le misure, gli esami, le note (`misure`, `esami`, `note`, `tutto`): solo i valori, senza intervalli né commenti |
| `anagrafica.js` | la tabella di `pazienti` e degli omonimi: solo i dati scritti in cartella |
| `studio/` | le domande di gestione («puoi…», «dove…»): una voce per domanda in un file per tema (`accesso`, `anagrafiche`, `calendario`, `documenti`, `alimentazione`, `allenamento`, `misurazioni`, `soldi`, `varie`); `ricerca.js` pazienti, alimenti, esercizi, ricette; `comandi.js` `vai`, `cerca`, `alimento`, `esercizio`, `ricetta` |
| `Vista.jsx` | agenda, contabilità e Chef aperte sopra il terminale |
| `scelte.js` | frecce, Tab e Invio su ciò che si può scegliere nell’ultima risposta (`data-scelta`) |
| `Avvio.jsx` | prompt e schermata di avvio |
| `Testata.jsx` | riga in alto: logo, linguette dei terminali, salvataggio, tasti |
| `Conferma.jsx` | la domanda s/n prima di chiudere un terminale o di togliere qualcosa |
| `modifiche.js` | scrivere nell’archivio, annullare, rifare |
| `dispositivo.js` | appunti, file scaricati, schermo intero |
| `azioni/` | i comandi che fanno qualcosa: una voce `{ re, uso, fa, fai }` per comando (`anagrafica`, `agenda`, `clinica` visite-esami-documenti, `fatture`, `dieta`, `allenamento`, `calcoli`, `schermo`); `index.js` sceglie, elenca (`comandi`) e propone col Tab; `comune.js` come si scrive e si chiede conferma |
| `azioni/piano.js` | il piano più recente e «dove» (dieta, giorni, pasto): lo usano `dieta`, `pasti`, `sostituti`, `nutrienti` |
| `azioni/nutrienti.js` | vitamine, minerali, acidi grassi, aminoacidi: solo quantità. Nel database gli aminoacidi sono per 100 g di proteine e gli acidi grassi in % dei grassi |
| `azioni/{pasti,sostituti,alimenti,librerie,programma,studio}.js` | copie e quantità del piano · sostituti · archivio alimenti · pasti, ricette, libri, esercizi · progressioni e conti della scheda · dati dello studio |
| `Aspetto.jsx`, `stile.js` | colore del fosforo, carattere e grandezza, salvati in `db.terminale` |
| `Uscita.jsx` | disegno delle risposte: blocchi domanda/risposta, tabelle |
| `icone.jsx` | icone a tratto |
| `terminale.css` | terminale puro (nero, un fosforo, spigoli vivi), tutto sotto `.tm` |

## Aggiungere un comando
Se è una frase che scrive o fa qualcosa: una voce nel suo file di `azioni/` (l’`uso` è un esempio che deve funzionare: la prova li esegue tutti).
Una voce in `COMANDI` (`comandi.js`): `{ id, alias, gruppo, uso, fa, esegui }`. Compare da sola in `aiuto` (riga che si tocca) e nel completamento.
Con `campi` + `componi`, scritto a metà l'assistente chiede il resto. Per scrivere si ritorna `scrivi: { lista, id, prima, dopo, testo }`: così si annulla.

## Aggiungere una domanda
Un modo di dire nuovo: una riga in `SINONIMI` (`capire.js`). Una domanda nuova: una regola `{ id, se, fai }` nel suo file (vince la prima che riconosce, vedi l’ordine in `index.js`) e l’esempio in `esempi.js`, poi la prova.

## Regole
- Le domande leggono soltanto; una domanda non scrive mai.
- Niente valutazioni, diagnosi o indicazioni (`domande/limiti.js`, vince su tutto). Ogni calcolo dice la formula. La prova controlla anche le parole scritte.
- `comandi.js` non tocca il database e non ha effetti: serve anche per l'anteprima a ogni tasto.
- Si scrive negli stessi campi di sempre (le funzioni di `src/rotta/logic/`).
- Lo storico resta in memoria: mai `localStorage`.
- Nessuna rete. `ai <domanda>` (`rotta/logic/ponte.js`, nessun dato del paziente) e `ai paziente` (URBIOS AI) funzionano dopo `AiWarning`, ma **non vanno nominati**: né in aiuto, benvenuto, suggerimenti, esempi o risposte.
