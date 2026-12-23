// Hacker mode — le domande di esempio, per argomento: [regola che risponde, frase]. {n} = un paziente.
// La prova (test/domande.test.js) controlla che ognuna arrivi alla sua regola.
const a = (id, nome, gruppi) => ({ id, nome, domande: gruppi.flatMap(([regola, ...frasi]) => frasi.map((f) => [regola, f])) });

export const ARGOMENTI = [
    a('pazienti', 'Pazienti', [
        ['conteggio', 'quanti pazienti ho?', 'quante donne ho?', 'quanti uomini ho?'],
        ['elenco', 'quali pazienti ho?', 'elenca le donne', 'mostrami tutti i pazienti'],
        ['per-nome', 'quali pazienti si chiamano {n}?', 'ho un paziente di nome {n}?', 'cerca {n}'],
        ['eta-pazienti', 'qual è l’età media?', 'chi è il più giovane?', 'chi è il più anziano?', 'pazienti sopra i 50 anni', 'chi ha meno di 30 anni?', 'pazienti tra 30 e 40 anni', 'ci sono minorenni?'],
        ['compleanni', 'chi compie gli anni oggi?', 'compleanni di questo mese', 'compleanni del mese prossimo'],
    ]),
    a('richiami', 'Richiami e cartelle', [
        ['non-visti', 'chi non vedo da 3 mesi?', 'chi non vedo da un anno?', 'chi devo richiamare?'],
        ['senza-appuntamento', 'chi non ha un appuntamento?', 'chi devo prenotare?'],
        ['senza', 'a chi mancano dei dati?', 'chi non ha il telefono?', 'chi è senza email?', 'chi non ha la data di nascita?', 'chi non ha una dieta?', 'chi è senza scheda?', 'chi non ha mai fatto una visita?'],
        ['visite-periodo', 'chi ho visto questa settimana?', 'quante visite ho fatto questo mese?', 'chi è venuto ieri?', 'quanti nuovi pazienti questo mese?', 'qual è l’ultimo paziente che ho visto?', 'ultimi pazienti visti'],
        ['con-piano', 'quali pazienti hanno una dieta?', 'chi ha una scheda di allenamento?', 'quali schede scadono?'],
    ]),
    a('confronti', 'Misure di tutti', [
        ['per-misura', 'chi pesa di più?', 'chi pesa di meno?', 'chi pesa più di 90 kg?', 'peso medio dei pazienti', 'chi ha la vita sopra 90?', 'chi è il più alto?', 'media del peso delle donne'],
        ['variazioni', 'chi ha perso peso?', 'chi ha preso peso?', 'quali pazienti hanno perso grasso?'],
        ['cartella', 'chi ha allergie scritte in cartella?', 'chi ha «lattosio» in cartella?', 'quali pazienti hanno farmaci scritti?', 'chi ha «diabete» in cartella?'],
    ]),
    a('agenda', 'Agenda', [
        ['agenda', 'chi ho oggi?', 'chi viene domani?', 'cosa ho domani mattina?', 'appuntamenti di oggi pomeriggio', 'chi ho giovedì?', 'agenda di questa settimana', 'appuntamenti della prossima settimana', 'appuntamenti del mese prossimo', 'chi ho avuto ieri in agenda?', 'quanti appuntamenti ho domani?', 'qual è il primo appuntamento di domani?', 'qual è il prossimo appuntamento?', 'quante prime visite ho questo mese?', 'controlli di questa settimana', 'ho qualcuno alle 15?', 'appuntamenti del 12 gennaio'],
        ['libero', 'quando sono libero domani?', 'sono libero giovedì pomeriggio?', 'domani alle 10 sono libero?', 'qual è il primo buco libero?', 'ho posto la prossima settimana?', 'quando posso fissare una visita venerdì?'],
        ['annullati', 'appuntamenti annullati', 'chi non si è presentato?', 'quante disdette questo mese?'],
        ['orari', 'quali sono i miei orari?', 'a che ora apro?', 'quanto dura una prima visita?'],
    ]),
    a('paziente', 'Un paziente: anagrafica e cartella', [
        ['riepilogo', 'chi è {n}?', 'situazione di {n}'],
        ['tutta-la-cartella', 'dimmi tutto di {n}', 'tutta la cartella di {n}'],
        ['eta', 'quanti anni ha {n}?', 'che età ha {n}?'],
        ['compleanno', 'quando è il compleanno di {n}?', 'quando è nato {n}?'],
        ['telefono', 'che numero ha {n}?', 'dammi il cellulare di {n}'],
        ['email', 'qual è la mail di {n}?'],
        ['indirizzo', 'dove abita {n}?'],
        ['codicefiscale', 'codice fiscale di {n}'],
        ['lavoro', 'che lavoro fa {n}?'],
        ['obiettivo', 'qual è l’obiettivo di {n}?', 'cosa vuole ottenere {n}?'],
        ['allergie', 'che allergie ha {n}?', '{n} ha intolleranze?'],
        ['patologie', 'che patologie sono scritte per {n}?', 'patologie di {n}'],
        ['farmaci', 'che farmaci prende {n}?', '{n} assume medicine?'],
        ['integratori-dieta', 'che integratori prende {n}?'],
        ['familiarita', 'anamnesi familiare di {n}'],
        ['attivita', 'che sport fa {n}?', 'che attività fisica fa {n}?'],
        ['note', 'che note ho su {n}?', 'cosa ho scritto di {n}?'],
        ['mancanti', 'cosa manca a {n}?'],
    ]),
    a('misure', 'Un paziente: misure ed esami', [
        ['misura', 'quanto pesa {n}?', 'quanto è alto {n}?', 'qual è il bmi di {n}?', 'quanto misura di vita {n}?', 'fianchi di {n}', 'quanto grasso ha {n}?', 'massa magra di {n}', 'rapporto vita fianchi di {n}', 'quanto pesava {n} a giugno?', 'quanto pesava {n} all’inizio?', 'peso minimo di {n}', 'quanti kg ha perso {n} negli ultimi 6 mesi?', 'quanto è cambiata la vita di {n}?', 'peso di {n} rispetto all’ultima visita', 'storico del peso di {n}', 'pliche di {n}', 'braccio di {n}', 'coscia di {n}', 'pressione di {n}', 'glicemia di {n}', 'colesterolo di {n}', 'hdl di {n}', 'trigliceridi di {n}', 'vitamina d di {n}', 'quanto dorme {n}?', 'che valore di stress ha {n}?'],
        ['esami', 'esami del sangue di {n}'],
        ['misure-ultime', 'ultime misure di {n}'],
        ['andamento', 'quanto ha perso {n}?', 'cosa è cambiato per {n}?', 'confronta le misure di {n}'],
        ['ultima-visita', 'quando ho visto {n} l’ultima volta?'],
        ['da-quanto', 'da quanto tempo seguo {n}?', 'quando è stata la prima visita di {n}?'],
        ['quante-visite', 'quante visite ha fatto {n}?'],
        ['appuntamenti-paziente', 'quando viene {n}?', 'quando ha il prossimo appuntamento {n}?', 'appuntamenti passati di {n}'],
    ]),
    a('piani', 'Un paziente: dieta e scheda', [
        ['dieta', 'che dieta ha {n}?', 'quante calorie ha la dieta di {n}?', 'cosa mangia {n} a colazione?', 'cosa mangia {n} a pranzo?', 'cena di {n}', 'quante proteine ha la dieta di {n}?', 'indicazioni della dieta di {n}'],
        ['scheda', 'che scheda ha {n}?', 'che esercizi fa {n}?', 'quante volte si allena {n}?', 'quando scade la scheda di {n}?', 'massimali di {n}', 'quanto fa di panca {n}?'],
        ['fatture-paziente', 'fatture di {n}', '{n} ha pagato?'],
        ['stampa', 'stampa la dieta di {n}', 'stampa la scheda di {n}', 'stampa la visita di {n}'],
    ]),
    a('altro', 'Fatture, calcoli e come si fa', [
        ['fatture', 'quanto ho fatturato questo mese?', 'quanto ho incassato quest’anno?', 'chi non ha pagato?', 'fatture da incassare'],
        ['calcolo', 'bmi 80 kg 180 cm', 'massimale 100 kg per 5'],
        ['come', 'come aggiungo un paziente?', 'come prenoto un appuntamento?', 'come annullo?', 'come inserisco le misure?', 'come scrivo una nota?', 'come faccio la dieta?', 'come stampo?', 'come salvo?', 'come faccio una fattura?', 'come cambio aspetto?', 'come sposto un appuntamento?', 'come elimino un paziente?'],
        ['data-ora', 'che giorno è?'],
        ['saluto', 'ciao', 'cosa sai fare?'],
    ]),
];
