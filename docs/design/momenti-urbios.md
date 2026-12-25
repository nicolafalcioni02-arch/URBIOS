# I momenti di URBIOS: progetto (25/12/2026)

Tirando su la sfera in Home, URBIOS diventa un'altra cosa con cui giocare. Tre momenti, l'aggiunta al motore e la regola dei giorni sono già stati provati a parte, in `/private/tmp/claude-501/s/152483986792/scratchpad/giro/prova-momenti/` (da qui: **PROVA**). La cartella è temporanea: chi costruisce copi per prima cosa ciò che gli serve.

## 0. Cosa si prende dagli altri e cosa no

| Da chi | Cosa funziona | Come lo usiamo | Cosa lasciamo |
|---|---|---|---|
| TikTok, Instagram | si passa oltre con un dito, senza scegliere; non si sa cosa arriva | un gesto solo, sempre lo stesso; ordine ogni giorno diverso | avanzamento automatico, scorrimento senza fine |
| Giochi tattili (pluriball, gelatine) | il dito sposta la materia subito; si vuole vedere «che succede se…» | risposta nel fotogramma dopo il tocco; ogni momento ha un finale nascosto | punteggi, livelli |
| Duolingo | un personaggio con carattere | URBIOS buffa: si scrolla, scappa sgonfiandosi | serie da non rompere, personaggio triste, rimproveri |
| Tamagotchi | domani è cambiato | un germoglio che cresce da solo | muore o si ammala se non torni |

Tre studi hanno deciso la forma (letti nel riassunto, non per intero):
- **Saltare in continuazione annoia di più**, non di meno: sette esperimenti, Università di Toronto, 2024 ([sintesi](https://bps.org.uk/research-digest/scrolling-through-online-videos-increases-boredom)). Quindi pochi momenti, ognuno con un finale che vale la pena aspettare, e dopo otto si torna da lei.
- **La curiosità è ciò che più fa divertire e continuare**: 1.699 persone, 2024 ([Kao](https://spiral.imperial.ac.uk/entities/publication/253c32f5-d124-4a23-88b5-9aaaf114608d)). Quindi il finale non si annuncia mai.
- **Si tende a riprendere ciò che è rimasto a metà** ([Ghibellini e Meier 2025](https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html)). Quindi il germoglio.

Che tutto questo faccia davvero tornare i pazienti di URBIOS è un'ipotesi da provare, non un fatto.

## 1. Il gesto

### Come si scopre
1. In Home, quando URBIOS è in pace da 2 s, dalla sua pancia lime **cade una goccia**: scende, rimbalza e resta sospesa sotto di lei (pallina lime lucida, 20 px, colore e riflesso delle sferette). È l'unica cosa nuova sullo schermo.
2. La goccia fa due saltini verso l'alto, si allunga e ricade. Mostra da sola la direzione. Poi un saltino ogni 7 s, massimo tre volte.
3. **Toccarla o tirarla su fa la stessa cosa**: rientra in lei e lei si trasforma. Chi non sa fare il gesto non resta fuori.
4. Tirando su la sfera, lei segue il dito dal primo pixel (sale di un terzo del percorso) e, se si lascia presto, torna giù con una molla.
5. Dopo la prima volta la goccia non salta più: resta lì, ferma.

Nessuna scritta e nessuna freccia. Etichetta per il lettore di schermo: «Gioca con URBIOS»; dentro un momento «Cambia gioco».

### I gesti, con le soglie

| Dove | Gesto | Effetto |
|---|---|---|
| Home, sulla scena | su di più di 60 px, entro 700 ms, di lato meno di due terzi (c'è già in `Chiacchiera.jsx`, `muoviDito`); da tastiera, freccia su | entra il momento |
| Momento, ovunque | **scatto** in su: almeno 96 px in meno di 320 ms, di lato meno della metà, un dito solo, e in quel momento non si tiene niente in mano (`presa()` falso) | il prossimo |
| Momento, ovunque | scatto in giù, stesse misure | quello di prima; dal primo si torna a lei |
| Goccia (zona 88 × 72 px) | toccare, o tirare su di 24 px | il prossimo |
| Barra, «Oggi» | toccare | torna lei |

Dentro un momento si decide **quando il dito si alza**, mai a metà. Se scatta per sbaglio, uno scatto in giù riporta indietro.

### Come si esce
- «Oggi» nella barra, sempre visibile. «Pasti» e «Palestra» sono lì accanto: il piano resta a un tocco.
- Da sola: dopo 20 s senza tocchi, o se l'app va in secondo piano, torna lei.
- Dopo otto momenti il nono è lei, in Home: il giro si chiude da sé. Tirando ancora ne parte un altro, rimescolato.

### Con la chiacchiera
- **Saluto e domande:** finché URBIOS saluta o aspetta una risposta non c'è la goccia e il gesto non fa niente (è già così: `libera`). Il gioco non deve diventare la scappatoia dalle domande utili.
- **Mentre dice una cosa** («Palestra?»): la goccia si nasconde, al suo posto c'è la frase da toccare. Lo scatto in su funziona lo stesso.
- **Durante un momento** non parla e non fa spettacolini.
- **Quando torna lei**, dopo 2,5 s dice la prossima cosa da fare. Il gioco finisce sempre portando a una cosa utile, senza interrompere mai.
- **Cose urgenti:** «Rispondi a …» e «Ricevi il tuo piano» restano leggibili sotto anche durante i momenti (sono nel `piede`); in quel caso «Domani sboccia» non si scrive. Con un avviso di due piani diversi, o il diario da recuperare, la goccia non esce finché non è risolto.
- Titolo «Ciao, …» e firma sfumano durante il momento e tengono il loro posto, così niente si sposta.

### Regole delle parole
1. Un momento è senza parole. Unica eccezione: il sabato, sotto il boccio, «Domani sboccia».
2. **Mai scrivere, in nessun punto dell'app, che una risposta non si registra, non serve, è solo un gioco o «tanto per».** Toglie importanza anche alle domande utili.
3. **Mai far credere il contrario:** niente «me lo segno», «lo dico al tuo professionista», «me ne ricorderò», «ora ti conosco meglio». Se il paziente vuole sapere dove vanno le sue risposte, lo dice l'Informativa, con parole vere.
4. A una risposta URBIOS reagisce con qualcosa di vero e bello, entro 300 ms, e basta. Nessun commento.
5. Mai «torna domani», «ti sei perso», «è tanto che…», conti di giorni, «ultima occasione».
6. Mai cibo, peso, corpo o allenamento dentro un momento, nemmeno tra gli ospiti.

I momenti non salvano risposte, quindi all'Informativa non aggiungono niente. Le risposte al **saluto** invece restano sul telefono, cifrate (`tools.urbios`): lì va detto.

## 2. I dodici momenti

Misure: raggio 1 = mezza figura; dentro il palco si va da −1,45 a 1,45 di lato e da −1,95 a 1,95 in alto; pavimento a −1,32. Tempi in secondi. «Ospite» = la figura del giorno (cap. 3). Tutti partono dalla sfera e ci tornano con le stesse sferette.

### Gli otto da costruire subito, in quest'ordine

**1. `pluriball` · scoppia** (provato) · gesto *tocca* · vivo · va bene col movimento ridotto
- **Si vede:** 20 bolle lucide, 4 per 5, larghe circa 76 px.
- **Dito:** ne schiaccia una, o ci passa sopra e ne scoppia una fila.
- **Fisica:** ogni bolla è una cupola con una molla (forza 420, freno 17). Schiacciata scende al 14% dell'altezza, si raggrinza e diventa lime.
- **Finale:** scoppiata l'ultima, tutte saltano via e per 2,6 s formano l'ospite (se è la sua tana) o un'onda che corre da un angolo all'altro. Poi le bolle rinascono.
- **Sensazione:** Android 8 ms a bolla, 25 alla fine. iPhone «poc», ogni bolla un po' più acuto.
- **Varianti:** griglia; nido d'ape; fiore di 19. **Rara:** una bolla sola, enorme, che resiste a tre tocchi. **Costo:** piccolo.
- **Da correggere rispetto alla prova:** oggi forma sempre il gatto; deve farlo solo con `g.tana`.

**2. `rimbalza` · fa rimbalzare** (provato) · gesto *lancia* · vivo
- **Si vede:** lei più piccola (0,62), palla di gomma con l'ombra a terra. Non sta mai ferma.
- **Dito:** la prende e la lancia; toccando altrove le dà una spinta verso l'alto.
- **Fisica:** gravità 11, rimbalzo 0,8 a terra e 0,82 sui lati, velocità massima 9. A ogni urto si schiaccia (molla 190, freno 9, massimo 34%). Le pareti sono i lati dello schermo (`vista.destra`, al massimo 1,75).
- **Finale:** al settimo urto forte si divide in sei palline che schizzano; dopo 3,4 s si ritrovano al centro e torna una. Da migliorare rispetto alla prova: le sei si respingono tra loro.
- **Sensazione:** Android 5-18 ms secondo la forza. iPhone «tum» morbido, più grave se forte.
- **Varianti:** gomma; piuma (gravità 4); biglia (gravità 16, rimbalzo 0,6). **Rara:** gravità al contrario, cade verso l'alto (soffitto a 1,6). **Costo:** piccolo.

**3. `spettina` · spettina** (provato) · gesto *liscia* · buffo
- **Si vede:** un batuffolo di 800 ciuffi da 9 sferette, con le punte lime.
- **Dito:** accarezza; il pelo si piega dove passa e resta spettinato.
- **Fisica:** ogni ciuffo ha una piega con molla debole (9) e freno 7; il dito aggiunge la sua velocità × 16, con un raggio di circa 0,4. Il ciuffo non entra mai nel corpo.
- **Finale:** dopo circa 14 di strada, appena si alza il dito si scrolla come un cane bagnato (1,1 s) e resta con un ciuffo ribelle in testa. Nella sua tana, dallo scrollone salta fuori l'ospite.
- **Da migliorare rispetto alla prova:** 1.800 sferette per una pelle chiara sotto, così al centro non si vede bianco (600 ciuffi bastano); dito più forte (× 24).
- **Sensazione:** Android 3 ms ogni 0,35 di strada, poi 12-8-12-8 nello scrollone. iPhone un fruscio.
- **Varianti:** liscio; riccio; corto a spazzola. **Rara:** starnutisce e per un attimo resta senza pelo. **Costo:** piccolo.

**4. `palloncino` · soffia** · gesto *tieni* · buffo
- **Si vede:** un palloncino sgonfio, col nodo, appoggiato a terra.
- **Dito:** tenendo premuto, ovunque, si gonfia; lasciando, scappa.
- **Fisica:** aria `a` da 0,28 verso 1,35: `a += (1.35 − a) · 0.55 · dt`. Oltre 1,1 trema (0,012). Lasciato: velocità `3.2 · a` in una direzione che gira di `3.5·sin(5c) + 2.2·sin(8.3c)` al secondo, si allunga del 18% nel verso della corsa, perde `0.5 · a` al secondo, rimbalza sui bordi, scia dell'8% delle sferette. Sotto 0,3 plana ondeggiando.
- **Finale:** oltre 1,28 scoppia in coriandoli, oppure nell'ospite se è la sua tana. Dopo 2,6 s eccone un altro.
- **Sensazione:** Android 4 ms a scatti sempre più vicini, 40 allo scoppio. iPhone un soffio che sale, un «prrr» quando scappa.
- **Varianti:** tondo; lungo; a cuore. **Rara:** due palloncini che si rincorrono. **Costo:** medio.

**5. `gelatina` · impasta** · gesto *tira* · buffo
- **Si vede:** lei com'è, solo più molle.
- **Dito:** un tocco la fa tremare, trascinando se ne tira un pezzo come una pasta.
- **Fisica:** il punto preso si sposta di `H`; le sferette vicine lo seguono con peso `exp(−2.2·d²)`, il resto si assottiglia di `1/√(1 + 0.35·|H|)`. Al rilascio molla 170, freno 7. Un tocco fa una conca e un'onda `sin(14d − 16t)·exp(−3t)`.
- **Finale:** tirata oltre 1,5 si stacca in due sfere (raggio 0,79). Si guardano, saltellano una verso l'altra e dopo 2,6 s si fondono con un sobbalzo. Nella tana, il pezzo staccato diventa l'ospite.
- **Sensazione:** Android 3 ms ogni 0,2 di allungo, 20 allo stacco. iPhone un «bluup».
- **Varianti:** molla; soda; appiccicosa (fa i fili). **Rara:** tirandola diventa una ciambella e ci si passa attraverso. **Costo:** medio.

**6. `germoglio` · la cosa che cresce** · gesto *bagna* · calmo · va bene col movimento ridotto
- **Si vede:** un monticello di sferette e quello che c'è oggi: seme, punta, due foglie, stelo, boccio, boccio gonfio, fiore. Dietro, piccoli e già fioriti, i fiori delle ultime tre settimane.
- **Dito:** dove tocca cadono gocce lime. Tenendo, piove. La pianta si inclina piano verso il dito.
- **Fisica:** le gocce cadono con gravità 6; dove toccano la terra parte un'onda lungo lo stelo e la pianta si allunga di 0,02, fino a 0,12 in tutto. Stelo come una curva con molla 30, freno 5.
- **Finale:** dopo circa 12 gocce si scrolla e apre una fogliolina. Il sabato il boccio trema e lascia vedere il colore, con «Domani sboccia». La domenica, al primo tocco, si apre in 1,8 s e volano via i pollini.
- **Sensazione:** Android 3 ms a goccia, 20 allo sboccio. iPhone gocce, una nota ciascuna.
- **Varianti:** sei specie, una a settimana: girasole, tulipano, papavero, campanula, margherita, ninfea. **Rara:** nessuna. **Costo:** grande.

**7. `disegna` · disegna** · gesto *disegna* · calmo · va bene col movimento ridotto
- **Si vede:** una pallina d'inchiostro lime e viola.
- **Dito:** la trascina e lei si srotola lasciando la linea.
- **Fisica:** il percorso si segna ogni 0,02, massimo 900 punti; 6 sferette a punto, spessore 0,09; quello che resta è la pallina, che rimpicciolisce col cubo.
- **Finale:** alzando il dito, se il disegno è chiuso (estremi a meno di 0,5, lungo almeno 1,6) si gonfia come un cuscino, sale e galleggia per 2,5 s; se è aperto corre via come un nastro. Poi torna pallina. Nella tana, il primo disegno chiuso si gonfia e diventa l'ospite.
- **Mai** un giudizio o un «cos'è?»: qualunque segno prende vita. Col movimento ridotto si gonfia sul posto e sfuma.
- **Sensazione:** Android 2 ms ogni 0,15; 15 quando prende vita. iPhone un filo di voce che segue l'altezza del dito.
- **Varianti:** inchiostro; perle distanziate; nastro largo. **Rara:** il disegno si moltiplica in sei attorno al centro, come un caleidoscopio. **Costo:** medio.

**8. `pesci` · insegui** · gesto *segui* · calmo
- **Si vede:** 48 pesciolini da 150 sferette che nuotano insieme. Uno è lime e fa di testa sua.
- **Dito:** fermo, si avvicinano curiosi e gli girano intorno; un colpetto e scappano.
- **Fisica:** regole dello stormo sui soli 48 (vicini entro 0,45: distanza, stessa direzione, stare insieme), velocità 0,5-1,6; attrazione al dito 1,8, fuga 6 per 0,5 s; la coda ondeggia con la velocità.
- **Finale:** preso quello lime (dito a meno di 0,3 per 0,25 s) fa un salto, il lime passa di pesce in pesce e tutti insieme formano un pesce solo per 2,5 s. Dopo ogni fuga il lime è un po' più lento: prima o poi lo prendono tutti.
- **Sensazione:** Android 4 ms alla fuga, 20 quando si prende. iPhone bollicine.
- **Varianti:** pesci; rondini; meduse lente. **Rara:** passa una balena grande quanto lo schermo, fatta di tutte. **Costo:** grande.

### I quattro dopo

| | Si vede e si fa | Fisica | Finale | Sensazione | Costo |
|---|---|---|---|---|---|
| **9. `stagno`** · *sfiora* · calmo | acqua vista di tre quarti; il dito fa cerchi | superficie 90 × 80, equazione dell'onda, freno 0,985 (inclinazione .55, dito sul piano dell'acqua) | tre cerchi che si incontrano: salta fuori un pesce lime | 3 ms; una goccia | piccolo |
| **10. `soffione`** · *soffia di lato* · calmo | 90 semi su uno stelo; passando il dito volano via | ogni seme prende la velocità del dito, poi galleggia | l'ultimo cade e ricresce tutto, di un altro colore | 2 ms a seme; fruscio | medio |
| **11. `fuochi`** · *tocca* · vivo | un fuoco dove si tocca, più grande se si tiene | 12 scoppi da 600 sferette, gravità 0,7 (da `figure/fuochi.js`) | il settimo scrive l'iniziale del nome (`ui/nome.js`), se c'è; altrimenti un cuore | 20 ms; botto lontano | piccolo |
| **12. `mare-monte`** · *scegli* · vivo | «Mare o montagna?»: due parole da toccare, e lei lo diventa | onde dello stagno, oppure pendio con neve e sole che gira col dito | mare: passa una vela. Montagna: una slavina di sferette | 15 ms | grande |

`mare-monte` è l'unica domanda. Al massimo una ogni sette giorni, mai come prima carta, si salta con lo scatto in su. Altre coppie possibili: giorno o notte, sole o pioggia, gatto o cane. La regola «una ogni sette giorni» va aggiunta a `giro()` quando si costruisce: esce solo se `g % 7 === seme(Math.floor(g / 7), 61) % 7`, dal quarto posto in poi. La risposta non si salva.

Quando si aggiunge un momento basta una riga in `MOMENTI` (gesto e umore) e, se sa far uscire l'ospite, il nome in `TANE`: le prove dicono subito se le regole tengono ancora.

**Scartati:** arpa da pizzicare (vive di suono, su iPhone col silenzioso resta muta), sabbia che cade inclinando il telefono (chiede un permesso), soffiare nel microfono (chiede un permesso ed è imbarazzante in sala d'attesa), sfide a tempo, collezione con «ne hai 7 su 31».

## 3. La ragione per tornare domani

Ogni giorno, a mezzanotte del telefono, cambiano cinque cose. Tutte si calcolano dalla data, quindi sono pronte anche senza rete.

| Cosa | Regola |
|---|---|
| **L'ospite** | una figura nuova al giorno, da un mazzo di 31 tutte diverse. Prima di rivederne una passano almeno tre settimane |
| **La tana** | dove si nasconde: uno tra pluriball, palloncino, disegna, spettina, gelatina; mai lo stesso di ieri. Non si dice: lo si scopre |
| **L'apertura** | il primo momento della giornata: mai quello di ieri, sempre tra i quattro che si capiscono al primo tocco |
| **La veste** | ogni momento ha tre varianti; domani è sempre un'altra |
| **Il germoglio** | nasce il lunedì, sboccia la domenica, ogni settimana una specie. È sempre il terzo |

Più **la cosa rara**: due giorni su sette, in giorni che cambiano e mai attaccati, uno dei primi quattro momenti (mai il germoglio) esce nella sua versione rara.

**Perché non è un ricatto.** Il germoglio cresce lo stesso anche se non si apre l'app; chi salta la domenica trova il fiore già aperto, sullo sfondo, per tre settimane. L'ospite mancato torna. Niente si perde, niente si conta.

**Cosa si salva:** una riga sola in `localStorage`, `urbios_pt_momento = "20820:4"` (giorno e punto del giro), sempre sovrascritta. È l'ultima carta vista: riaprendo si parte dalla seguente (se è lei, da quella dopo), così la sera non si rivede il momento del mattino. Se la riga esiste, la goccia non deve più farsi notare. Niente storia, niente risposte, niente verso il professionista. «Elimina tutto» la toglie in `App.jsx`, dove c'è già `setNome('')`.

**I 31 ospiti** (nell'ordine del mazzo): gatto, barca a vela, stella, ombrello, balena, chiave, lumaca, aquilone, fungo, cane, casa, conchiglia, mongolfiera, uccellino, chitarra, tartaruga, lampadina, coniglio, bicicletta, polpo, razzo, elefante, foglia, cappello, riccio, campana, pinguino, farfalla, àncora, gufo, trenino. Sono sagome disegnate e gonfiate con `gonfia` di `figure/base.js`: il gatto della prova, in 6 righe, viene bene.

**Gennaio 2027, calcolato con la regola vera** (con gli otto momenti; aggiungendone altri cambia):

| Giorno | I primi quattro | Ospite | Germoglio | Raro |
|---|---|---|---|---|
| ven 1 | spettina, palloncino, germoglio, pluriball | elefante (in gelatina) | margherita: boccio | pluriball |
| sab 2 | gelatina, rimbalza, germoglio, pluriball | coniglio (in palloncino) | margherita: boccio gonfio | · |
| dom 3 | pluriball, rimbalza, germoglio, gelatina | razzo (in gelatina) | margherita: fiorito | · |
| lun 4 | spettina, pluriball, germoglio, rimbalza | cappello (in spettina) | ninfea: seme | pluriball |
| mar 5 | palloncino, gelatina, germoglio, spettina | bicicletta (in disegna) | ninfea: punta | · |
| mer 6 | spettina, palloncino, germoglio, rimbalza | foglia (in pluriball) | ninfea: due foglie | · |
| gio 7 | pluriball, palloncino, germoglio, spettina | riccio (in gelatina) | ninfea: stelo | spettina |
| ven 8 | gelatina, rimbalza, germoglio, palloncino | trenino (in pluriball) | ninfea: boccio | · |
| sab 9 | palloncino, spettina, germoglio, rimbalza | àncora (in disegna) | ninfea: boccio gonfio | rimbalza |
| dom 10 | pluriball, gelatina, germoglio, palloncino | pinguino (in palloncino) | ninfea: fiorito | · |
| lun 11 | palloncino, rimbalza, germoglio, spettina | campana (in spettina) | girasole: seme | · |
| mar 12 | spettina, gelatina, germoglio, pluriball | gufo (in palloncino) | girasole: punta | · |
| mer 13 | gelatina, rimbalza, germoglio, palloncino | farfalla (in pluriball) | girasole: due foglie | · |
| gio 14 | pluriball, spettina, germoglio, palloncino | ombrello (in gelatina) | girasole: stelo | · |
| ven 15 | gelatina, spettina, germoglio, rimbalza | stella (in spettina) | girasole: boccio | · |
| sab 16 | spettina, rimbalza, germoglio, pluriball | chiave (in disegna) | girasole: boccio gonfio | rimbalza |
| dom 17 | palloncino, rimbalza, germoglio, spettina | barca a vela (in spettina) | girasole: fiorito | · |
| lun 18 | pluriball, gelatina, germoglio, rimbalza | gatto (in pluriball) | tulipano: seme | rimbalza |
| mar 19 | spettina, gelatina, germoglio, palloncino | aquilone (in gelatina) | tulipano: punta | · |
| mer 20 | gelatina, spettina, germoglio, rimbalza | lumaca (in palloncino) | tulipano: due foglie | · |
| gio 21 | palloncino, rimbalza, germoglio, pluriball | balena (in disegna) | tulipano: stelo | · |
| ven 22 | pluriball, palloncino, germoglio, rimbalza | conchiglia (in gelatina) | tulipano: boccio | · |
| sab 23 | gelatina, palloncino, germoglio, pluriball | tartaruga (in disegna) | tulipano: boccio gonfio | pluriball |
| dom 24 | spettina, gelatina, germoglio, pluriball | chitarra (in pluriball) | tulipano: fiorito | · |
| lun 25 | palloncino, gelatina, germoglio, spettina | cane (in spettina) | papavero: seme | spettina |
| mar 26 | gelatina, palloncino, germoglio, rimbalza | fungo (in palloncino) | papavero: punta | · |
| mer 27 | spettina, palloncino, germoglio, pluriball | mongolfiera (in gelatina) | papavero: due foglie | · |
| gio 28 | pluriball, palloncino, germoglio, rimbalza | uccellino (in palloncino) | papavero: stelo | · |
| ven 29 | palloncino, rimbalza, germoglio, pluriball | casa (in spettina) | papavero: boccio | · |
| sab 30 | gelatina, palloncino, germoglio, spettina | lampadina (in disegna) | papavero: boccio gonfio | spettina |
| dom 31 | palloncino, rimbalza, germoglio, spettina | cappello (in pluriball) | papavero: fiorito | · |

## 4. L'ordine

Tutto in `momenti.js`, già scritto e con 14 prove superate su 1.500 giorni:
1. Un giro = tutti e otto, una volta sola. Il nono posto è lei.
2. Mai due di fila con lo stesso gesto. Mai due calmi attaccati. Mai tre dello stesso umore.
3. Il primo è facile e non è quello di ieri. Il germoglio è terzo (solo nel primo giro del giorno).
4. Il giro dopo si rimescola e non comincia con l'ultimo visto.
5. Nessuno, tolto il germoglio, sta nello stesso posto più del 45% dei giorni.
6. Movimento ridotto: solo pluriball, disegna e germoglio, poi lei.
7. Il numero di gesti che porta al finale cambia ogni giorno del ±20% (in `parti`: `S.soglia = base * (.8 + .4 * sorte(g.giorno + g.giro * 7))`), così non si conta. Con gesti piccoli o lenti la soglia scende da sola: il finale arriva comunque entro 15 s di gioco.

## 5. Come si costruisce

### File

| File | Cosa | Chi |
|---|---|---|
| `ui/momenti.js` + `test/momenti.test.js` | le regole. **Copiare** da PROVA `momenti.js` e `momenti.test.js` (cambia solo il percorso dell'import) | A |
| `ui/Momenti.jsx` + `ui/momenti.css` | gesti, goccia, uscita | A |
| `ui/sensi.js` | vibrazione e suoni | A |
| `ui/mondo/motore.js`, `Mondo.jsx` | l'aggiunta qui sotto | A |
| `ui/Chiacchiera.jsx`, `ui/Shell.jsx`, `App.jsx` (prova) | gli agganci | A |
| `ui/mondo/momenti/base.js` | la cornice di un momento. Copiare da PROVA `momenti/base.js` con le aggiunte sotto; gli import da `http://localhost:5301/…/figure/base.js` diventano `'../figure/base.js'` | B |
| `ui/mondo/momenti/index.js` | `export const TUTTI = { pluriball, rimbalza, … }` (comincia con i tre provati) | B |
| `ui/mondo/momenti/<nome>.js` | uno per momento | B |
| `ui/mondo/momenti/ospiti.js` | `export const OSPITI = [{ nome, disegna(g) }]`, 31, su tela 200 × 200 | B |

### Aggiunta al motore (provata; non cambia niente per le figure di oggi)
Una forma con `mani: true` riceve il dito nelle sue misure e decide lei la spinta. `patch.py` in PROVA contiene le righe esatte (il 25/12 alle 10:50 si applicava ancora senza ritocchi; l'ultima sostituzione, quella dei `TEMPI`, è solo per misurare e **non** va nel progetto):

```js
// stato: in più
colpi: [], mano: { giu: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, tiene: 0, inizio: false, fine: false }
// ogni tocco, anche col secondo dito o più corto di un fotogramma, non si perde
const schizzo = (x, y) => { if (stato.forma?.mani) stato.colpi.push([x, y]); else if (!calmo) stato.urto = { x, y }; };
const t = calmo && !forma.mani ? 0 : (ora - t0) / 1000;
forma.eta = calmo && !forma.mani ? undefined : t - stato.nata;
const urto = forma.mani ? null : stato.urto;          // niente schizzo del motore
if (stato.dito && !forma.mani) { … }                  // né la sua spinta
// dopo `const vista = …`
if (forma.mani) {
    const verso = (sx, sy) => { const x = (sx - cx) / R; return [x * ca, (cy - sy) / R, x * sa]; }, m = stato.mano, d = stato.dito, era = m.giu, sec = Math.max(.001, dt / 60);
    m.giu = !!d; m.inizio = m.giu && !era; m.fine = !m.giu && era;
    if (d) { const [x, y, z] = verso(d.x, d.y); if (era) { m.vx += ((x - m.x) / sec - m.vx) * .5; m.vy += ((y - m.y) / sec - m.vy) * .5; } else m.vx = m.vy = 0; m.x = x; m.y = y; m.z = z; m.tiene = era ? m.tiene + sec : 0; }
    vista.dito = m; vista.colpi = stato.colpi.splice(0).map(([x, y]) => verso(x, y)); vista.calmo = calmo;
}
```
In più: `vai()` svuota `colpi` e azzera `mano`; in `Mondo.jsx` l'API espone `presa: () => !!m?.stato.forma?.presa?.()`. Gravità, urti e molle stanno nel momento, non nel motore.

### Un momento

```js
export const nome = momento({
    nome, etichetta, gesto, umore, calmo?, liscio?, incl?,
    punti: (n, g) => [...],               // le n sferette; g = la carta di oggi + g.ospite = { nome, disegna }
    parti: (S, g) => {},                  // da capo, ogni volta che entra in scena
    prima: (S, c, dt, v, g) => {},        // la fisica, una volta a fotogramma. c = secondi da quando è in scena, dt ≤ 0,04. S.presa = true mentre si tiene qualcosa
    muovi: (o, q, S, c, t, v) => {},      // dove sta la sferetta: come nelle figure
});
// g = carta(...) di momenti.js: { nome, giorno, giro, variante 0..2, rara, tana, germoglio: { specie 0..5, eta 0..6 }, chiave }, con `ospite` già cambiato da numero a OSPITI[numero]
nome.figura(g) → { chiave, etichetta, crea, vortice, dura }   // si passa a <Palco dentro {...} />
// v = { destra, cx, cy, R, ca, sa, calmo, colpi: [[x, y, z]], dito: { giu, inizio, fine, x, y, z, vx, vy, tiene } }
```
È costruito sopra `figura()` di `figure/base.js`: passaggio, pelle, ombre e colori sono quelli di sempre. Da aggiungere alla `base.js` della prova:
- `chiave` = `g.chiave`; `forma.presa = () => !!S.presa` (tenere un riferimento a `S` da `prima`);
- movimento ridotto: `entra: .01`, `o.s` che cresce da 0 a 1 in 0,3 s, `o.subito` nel primo fotogramma: si compare sul posto, senza volare;
- quando compare l'ospite il momento chiama `senti('ospite')` di `sensi.js`; `Momenti.jsx` lo ascolta e lo dice al lettore di schermo;
- `ospite(g, n)`: le sferette dell'ospite, **tutte dalla faccia davanti** (nella prova, mescolando le due facce, il gatto ha delle righe).

### `ui/Momenti.jsx`

```js
// puo: si può giocare adesso · onEntra: si entra (chiude la frase o la figura in scena) · onEsce: è tornata lei
export const useMomenti = ({ puo, onEntra, onEsce }) => ({
    carta,       // null = c'è lei
    palco,       // props per <Palco> quando carta non è null
    gesti,       // { onPointerDown, onPointerMove, onPointerUp, onPointerCancel } per .ch-scena, attivi solo con una carta
    avanti, indietro, esci, pronta,   // pronta = le figure sono scaricate, WebGL c'è, la goccia può uscire
});
export const Goccia = ({ visibile, nuova, gioca, onSu }) => …   // un <button> dentro .ch-piede. nuova = mai giocato: fa i saltini
```
- **Goccia:** nel `.ch-piede` (84 px, `position: relative`), centrata, pallina a −6 px dal bordo alto, zona di tocco da −50 a +22 px: così non copre la frase, che comincia a 26 px. Con `is-gioco` sta uguale. Solo `transform` e `opacity`.
- **«Domani sboccia»:** lo scrive `Momenti.jsx` nel `piede` come `<p className="ch-scrivi">`, quando la carta è il germoglio con `eta === 5` e lì non c'è altro.
- Carica `mondo/momenti/index.js` con `import()` 4 s dopo l'apertura, come le isole. Finché non c'è, la goccia non esce.
- Se una carta non è in `TUTTI`, passa alla successiva: così A e B lavorano senza aspettarsi.
- Mostrata una carta, `mondo.prepara([la prossima])`: cambiare non fa scattare niente.
- Mentre si tira in Home: `translateY(−dy · 0.35)` sul contenitore del palco. Il motore insegue già il palco, quindi la sfera segue il dito senza codice nuovo.
- Riga salvata a ogni carta, in `try`. Giorno diverso da quello salvato: si riparte da 0.
- Con movimento ridotto: `carta(g, n, { calmo: true })`.
- Esce con: evento `urbios:casa`, 20 s senza tocchi, `visibilitychange`, tasto Esc.

### Agganci in `Chiacchiera.jsx`, `Home.jsx`, `Shell.jsx`
Letti i file com'erano il 25/12 alle 10:50. **Il gesto in su c'è già:** `Chiacchiera` ha `onSu`, con `giuDito`, `muoviDito`, `libera` e la freccia su; `Home` lo passa, `Shell` non lo usa ancora. Si tiene quello.
1. `const giochi = useMomenti({ puo, onEntra, onEsce })` dentro `Chiacchiera`, solo se `cose`. `puo = !!cose && !saluta && !entra && vista && !avvisi && !blocca`; `blocca` è una prop nuova di `Home.jsx`: `!!scambio?.ripristinoInAttesa`.
2. `onSu` smette di essere una prop e diventa `giochi.avanti`; `libera` = `puo && giochi.pronta && !giochi.carta && !cosa?.nodo`. Togliere la prop da `Home.jsx`.
3. Con una carta, su `.ch-scena` valgono `giochi.gesti` al posto di `giuDito`/`muoviDito`; `onClickCapture` resta.
4. `inPace` diventa `… && !giochi.carta`: durante i momenti niente frasi né spettacolini.
5. `<Palco>`: con una carta `{...giochi.palco} dentro`; altrimenti com'è oggi.
6. `onEntra`: `setGiro(null)`, `setFigura(null)`.
7. `onEsce`: la prossima cosa da dire parte dopo 2,5 s: un `useRef` `rientro` che nell'effetto dell'`attesa` prende il posto di `poi(...)` con `{ fa: 'dice', tra: 2500 }`, una volta sola.
8. `tocco` esce subito se c'è una carta. Classe `is-gioco` su `.mo.ch`: firma e titolo a opacità 0 in 0,3 s.
9. `Shell.jsx`, `go`: se la voce toccata è già quella attiva, `window.dispatchEvent(new Event('urbios:casa'))`.
10. Solo prova: `demo.html?momenti`, galleria come `?figure`, con `&giorno=20820&rara&tana&variante=2&eta=5`.

### `ui/sensi.js`
Tre funzioni più una: `sveglia()` (al dito che si alza, serve a iPhone), `senti(nome, forza = .5, nota = 0)`, `zitti()` (uscendo), `ascolta(f)` (riceve ogni nome, per il lettore di schermo). Nomi: `pop, urto, pelo, soffio, scoppio, tira, stacca, goccia, tratto, vita, fuga, preso, ospite`. Un nome sconosciuto non fa niente. Mai più di un segnale ogni 40 ms.
- **Android:** solo vibrazione. Nessun suono: non c'è un tasto silenzioso che valga per il web e in sala d'attesa darebbe fastidio.
- **iPhone:** `navigator.vibrate` non esiste. Il trucco dell'interruttore nascosto, secondo [chi mantiene la libreria](https://unpkg.com/ios-haptics@3.1.1/README.md), è chiuso da iOS 26.5: non usarlo. Quindi suoni brevi e bassissimi (volume 0,05) calcolati al momento, nessun file.
- `navigator.audioSession.type = 'ambient'` mentre si gioca, poi `'auto'`: così rispetta il silenzioso e non ferma la musica ([WebKit](https://bugs.webkit.org/show_bug.cgi?id=237322)). Nelle app salvate in Home ci sono segnalazioni discordi: **da provare sul telefono vero.** Ogni momento deve essere bello anche muto.

### Limiti di prestazioni
Misurato in Node, stesso Mac, un fotogramma intero senza la scheda grafica: URBIOS in Home **3,2 ms**; cuore 2,6; pluriball 2,4; rimbalza 2,6; spettina 2,7. **I momenti provati costano meno della Home di oggi.** Sul telefono vero non è misurato.
- Nessun momento oltre i 3,2 ms con `PROVA/nodo/bench.mjs`. `crea` sotto i 30 ms.
- In `muovi`: niente oggetti o array nuovi, niente `Math.random` (c'è `sorte`). Stato in `Float32Array` in `parti`.
- Conti tra elementi solo su gruppi (48 pesci, 6 palline), mai tra le 7.200 sferette.
- Le particelle che volano via si spengono (`o.s` a 0) prima dei bordi in alto e in basso.
- Fermi 20 s si torna a lei; app nascosta, tela ferma.

### Divisione tra due costruttori
- **A, la regia:** motore, `Mondo.jsx`, `momenti.js` e prove, `Momenti.jsx`, `momenti.css`, `sensi.js`, agganci, galleria di prova, README di `src/patient`. Consegna per primi il motore e un `sensi.js` con le quattro funzioni anche vuote: a B servono solo quelle.
- **B, le figure:** solo la cartella `ui/mondo/momenti/`. Comincia copiando i tre momenti provati e `index.js`, poi palloncino, gelatina, germoglio, disegna, pesci, infine i 31 ospiti (finché mancano: quelli pronti, passando `ospiti: OSPITI.length`).
- **Non si aspettano:** B guarda i suoi file veri dentro la PROVA, che ha già il motore con l'aggiunta. Con il server 5301 acceso, da PROVA `python3 s.py` accende la porta 5417; `http://localhost:5417/sheet.html?progetto&m=rimbalza&t=1,1.4,1.8` stampa i fotogrammi chiesti con un dito finto (senza `progetto` usa le copie della prova). Si aggiungono `variante=1`, `rara`, `tana`, `specie=2`, `eta=5`, `calmo`. Per un momento nuovo si scrive il suo copione in `K`, dentro `sheet.html`; in `index.html?progetto&m=…` si gioca col mouse.
- `Chiacchiera.jsx` e `Home.jsx` sono cambiati anche stamattina, da altri: A li rilegge prima di toccarli.

## 6. Controlli

**Gesto**
- [ ] Mai provata: la goccia cade, saltella, si capisce. Farla vedere a una persona sopra i 65 anni senza spiegare: arriva a un momento entro 20 s, toccando o tirando.
- [ ] Lancio della palla verso l'alto, disegno veloce in su, gelatina tirata in su: non cambiano momento.
- [ ] 20 scatti di fila in su e in giù: nessun salto, nessuna sferetta persa, nessuna carta doppia.
- [ ] Goccia mai sopra «Rispondi a …»; 360 × 640, 390 × 844 e iPhone grande.
- [ ] Tirando su dalla goccia non parte il gesto di sistema dell'iPhone.

**Uscita e cose utili**
- [ ] Da ogni momento, «Pasti» e «Palestra» con un tocco; «Oggi» riporta a lei.
- [ ] 20 s fermi: torna lei e dopo 2,5 s dice la cosa da fare.
- [ ] Diario da recuperare o due piani diversi: niente goccia.
- [ ] Saluto o domanda in corso, anche «Quando ti alleni?»: niente goccia, il gesto non fa niente, le risposte si toccano come oggi.

**Ogni momento**
- [ ] Fotogrammi ogni 0,1 s per entrata, primo tocco, finale, uscita: nessun lampo, taglio in alto o in basso, scatto.
- [ ] La materia si muove nel fotogramma dopo il tocco.
- [ ] Il finale arriva entro 15 s anche con gesti piccoli e lenti.
- [ ] Le tre varianti e la rara; con ospite e senza.
- [ ] Bello anche muto e senza vibrazione.

**Giorni**
- [ ] `npm run test:connect` tutto verde, con `momenti.test.js`.
- [ ] Cambiando data: ospite, tana, apertura, veste e germoglio cambiano. Riaprendo la sera non si riparte dal primo.
- [ ] Domenica saltata: il fiore è aperto sullo sfondo, nessuna frase.

**Persone e telefono**
- [ ] Movimento ridotto: solo i tre calmi, compaiono sul posto, niente voli.
- [ ] Lettore di schermo: goccia con nome, ospite annunciato («Un gatto»), uscita raggiungibile.
- [ ] Senza WebGL: nessuna goccia, Home come oggi.
- [ ] iPhone vero, 5 minuti di gioco: non scotta, resta fluido. Android economico: almeno 45 fotogrammi al secondo.
- [ ] iPhone col silenzioso: zitto. Con la musica accesa: non la ferma. Dopo, i bip dell'allenamento funzionano ancora.

**Parole e dati**
- [ ] Cercare nel codice: nessuna scritta dice che le risposte non si registrano o non servono, e nessuna promette di ricordarle o riferirle.
- [ ] In `localStorage` solo `urbios_pt_momento`; niente dei momenti nel diario né nel messaggio al professionista (`raccogli`).
- [ ] «Elimina tutto» toglie anche quella riga.
