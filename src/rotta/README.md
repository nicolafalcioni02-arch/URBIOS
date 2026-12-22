# Rotta — mappa dei file
Quarta schermata di Sport & Nutrizione. Una linea nel tempo: a sinistra il vissuto, a destra il futuro che si tira; il piano si riscrive.
Ingresso: `src/looks/looks.js` (voce `rotta`) e una riga in `src/App.jsx`. Tutto il resto dell'app viene letto o chiamato, mai modificato.

| File | Cosa contiene |
|---|---|
| `Rotta.jsx` | contenitore: paziente, bozze, annulla, tastiera, comando, ponte, apertura dei moduli esistenti |
| `Peso.jsx` / `Carico.jsx` | le due facce della linea: menù / scheda |
| `logic/peso.js` | pesate, versioni del piano, taratura sulla bilancia, simulazione, limiti di sicurezza, gesto inverso |
| `logic/piatto.js` | riscrittura dei grammi, proteine tenute in grammi, salvataggio come nuova versione |
| `logic/carico.js` | settimane fatte e prossime (usa `generateWeeks`, `analyzeScheda`), fascia 0,8-1,3, salvataggio |
| `logic/proposte.js` | proposte di URBIOS, giudizio in una riga, ordine dei pazienti, formati |
| `logic/comando.js` | comando rapido scritto |
| `logic/ponte.js` | pacchetto per l'AI esterna (per esclusione) e lettura della risposta |
| `ui/Linea.jsx` | lo strumento SVG: disegno e gesti |
| `ui/Leva.jsx`, `Barra.jsx`, `Dettaglio.jsx`, `Comando.jsx`, `Ponte.jsx`, `Pannelli.jsx`, `icone.jsx`, `moto.js` | pezzi dell'interfaccia |
| `rotta.css` | stile, tutto sotto `.rt` |
| `test/rotta.test.js` | prove della logica; il comando è in testa al file |

Regole
- Colore: inchiostro = confermato, accento pieno = bozza, accento tratteggiato = proposta.
- Stato in `db.rotta`: `ponte` (acceso o no), `tirato` (invito già visto), `scartate` (proposte rifiutate). Mai `localStorage`.
- Nessuna rete in questa cartella. Se cambi `ponte.js`: entrano solo voci di un elenco chiuso, in fasce. Vedi il registro in `docs/sicurezza/audit.md`.
