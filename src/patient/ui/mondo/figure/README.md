# Figure animate di URBIOS (`src/patient/ui/mondo/figure/`)

Le forme che URBIOS prende, una per file, pronte da riusare in qualunque schermata dell'app paziente. Hanno la sua pelle, il lime come liquido, un'ombra a terra e si muovono da sole, in ciclo continuo. Per vederle una per una: `demo.html?figure`.

```jsx
import { cuore } from './mondo/figure/index.js';
<Palco {...cuore} />                       // dentro <Mondo>, dove la vuoi; passando da una all'altra le sferette si trasformano
setTimeout(avanti, cuore.dura * 1000);     // `dura`: quanto resta in scena se fa parte di una sequenza
```

| Nome | Cosa fa | Nome | Cosa fa |
|---|---|---|---|
| `volo` | il logo va in pezzi, galassia, lo sciame entra e forma lei, che scrive «URBIOS»; poi scappa, giro della morte, si schianta sul vetro, rimbalza | `tazza` | fuma, dondola col caffè in piano, cade una goccia |
| `tre` | tre sfere si intrecciano e si scontrano | `ciotola` | l'insalata salta e ricade dentro |
| `cuore` | batte, gira, manda onde | `mela` | rimbalza, due morsi, il liquido scende |
| `farfalla` | sbatte le ali e vola | `luna` | si culla, stelle intorno, stella cadente |
| `tromba` | tromba d'aria con la spirale | `atleta` | accosciata e spinta col bilanciere, muscoli accesi |
| `fuochi` | razzo e scoppi a catena | `aereo` | giro della morte con la scia, vola via |
| `albero` | 24-26 dicembre: cadono i rami, sale il lime, palline, doni, stella, neve | `uovo` | Pasqua: dondola, si crepa, esce un pulcino col guscio in testa |
| `capodanno` | non ancora in calendario: quattro razzi scrivono l'anno, poi altri fuochi | `sole` | non ancora in calendario: esce dal mare, apre i raggi, gabbiani |

- Le figure delle feste escono solo nel loro giorno: date e frasi in `festa` di `ui/spettacolo.js`.
- `volo` è pensata per il primo avvio: parte dal logo (`partenza.logo` = dove sta sullo schermo, in pixel) e non ha ciclo.
- `anello`, `orbite`, `nastri` (`cornici.js`) girano attorno a delle parole e lasciano libero il mezzo.
- Superfici sottili (ali, foglie): `gonfia` in `base.js` dà spessore e luce, se no sembrano fogli lisci. Lettere: `riempi(…, true)` mette le sferette in fila sul contorno.
- `<Palco dentro>`: le sferette non toccano mai la cima dello schermo né il fondo del palco, escono solo dai lati; sopra al titolo possono passare.
- **Una figura nuova:** un file con `figura({nome, etichetta, dura, ciclo, punti, prima, muovi})` (commenti in `base.js`), una riga in `index.js`. `base.js` pensa al passaggio dalla forma di prima, ai colori (`PELLE`, `VERDE`, `ONDA`, `LATTE`, `GLICINE`: niente nero), alla luce e alle ombre. Misure: largo ±1,45, alto ±1,95.
- Le più pesanti da costruire (`atleta`, `farfalla`) conviene prepararle prima: `useMondo().prepara([atleta])`.
- Nelle schermate: `inApp.js` (misura della figura e stretta mentre si tiene premuto), `numeri.js` (peso e nome: palline grandi e tonde, distese alla stessa distanza dentro le lettere; quando il testo cambia si sciolgono nello sciame e si raccolgono sul nuovo), `posta.js` (aereo, fumetti, spunta di Messaggi), `lei.js` (URBIOS tranquilla di Informativa e Passphrase). In Home le sceglie `ui/spettacolo.js`.
- `tonda: true`: la figura finisce che è già lei; chi viene dopo la continua senza rimescolarla.
- Chi cambia posto di colpo (polvere, briciole, gocce) deve prima sparire: in `muovi` portare `o.s` a 0 e mettere `o.subito = true`, se no si vede un lampo.
- Colore delle scritte: nascono lime (`o.lime`), com'è lei lì sotto, e scendendo sfumano in azzurro e viola.
