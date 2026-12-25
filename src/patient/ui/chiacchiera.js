// Cosa dice URBIOS quando entri. PURO: un albero di battute cortissime, parlate come tra amici; si risponde solo
// toccando una scelta, mai più di tre. Ciò che si risponde resta sul telefono (tools.urbios, nel diario cifrato): non entra in diario.js `raccogli`.
import { ymd } from './logic.js';
import { germoglio, giornoDi, ospiteDi } from './momenti.js';

const GIORNO = 86400000;
const passati = (da, a) => Math.round((Date.parse(a) - Date.parse(da)) / GIORNO);
export const nodo = (dice, risposte = [], altro) => ({ dice, risposte, ...altro });
// un nodo può avere `mostra: [i, figura]` (prima della battuta i diventa quella figura) e `accade` (cosa segnare quando comincia, vedi legame.js)
// risposta: testo, cosa dice dopo, cosa segnare (umore 'bene'|'meh'|'male'; `cosa` = di che si trattava, per richiederlo domani), `accade` come sopra
export const r = (t, poi, dati = {}, accade) => ({ t, poi, dati, ...(accade && { accade }) });
export const fine = (...dice) => nodo(dice);

const EVVAI = fine('Evvaiii!!');
export const QUI = fine('Ok!', 'Sono qui, eh.');

const BENE = nodo(['Evvaiii!!'], [], { mostra: [0, 'fuochi'] });
// `respiro`: prima di parlare si gonfia e si sgonfia per un minuto
const RESPIRA = { ...nodo(['Meglio?'], [r('Sì!', EVVAI, { umore: 'bene' }), r('Un po’', fine('Piano piano!'))]), respiro: true };
const CHE = nodo(['Ohi…', 'Che succede?'], [
    r('Lavoro', nodo(['Nooo, il lavoro…', 'Ti distraggo io!'], [], { mostra: [1, 'tromba'] }), { cosa: 'il lavoro' }),
    r('Casa', fine('Capito…', 'Ti tengo compagnia!'), { cosa: 'casa' }),
    r('Testa piena', nodo(['Troppi pensieri?', 'Respira con me!'], [r('Ok!', RESPIRA), r('Non ora', QUI)]), { cosa: 'la testa piena' }),
]);

// Le battute: una al giorno, senza domande. `ospiteDi` fa passare almeno 16 giorni prima di risentirne una
const con = (figura, ...dice) => nodo(dice, [], { mostra: [dice.length - 1, figura] });
export const BATTUTE = [
    con('tromba', 'Oggi rotolo!', 'Wiiii!!'), fine('Volevo fare il cubo.', 'Mi è venuto tondo!'), con('cuore', 'Questo è per te!'), fine('Un pallino è scappato!', 'Eccolo, preso!!'), con('luna', 'Oggi faccio la luna.'),
    fine('Ho contato i pallini.', 'Poi ho perso il conto!'), con('farfalla', 'Ho imparato una magia.', 'Ta-daaa!!'), fine('Stavo ballando!', 'Mi hai beccata!!'), con('tre', 'Una sola non bastava.', 'Eccoci!!!'), fine('Sono tonda.', 'Mi sta benissimo!'),
    con('aereo', 'Ho sognato di volare.', 'Era così!'), fine('Shhh… sto pensando.', 'Fatto! A niente!'), con('mela', 'Oggi mi sento mela.'), fine('Provo a stare ferma.', 'Niente da fare!!'), con('fuochi', 'Oggi è festa!', 'L’ho deciso io!'),
    fine('Ho una canzone in testa', 'Fa: pa pa paaa!'), con('farfalla', 'Leggera leggera…'), fine('Imparo l’inglese.', 'Hello!! Finito.'), con('tromba', 'Mi sono pettinata.', 'Quasi!'), fine('Nessuna novità.', 'Volevo solo salutarti!'),
];
// Scegli tu: quello che si tocca succede davvero, subito
const SCELTE = [['Cuore', 'cuore', 'Farfalla', 'farfalla'], ['Luna', 'luna', 'Fuochi', 'fuochi'], ['Vento', 'tromba', 'Volo', 'aereo'], ['Mela', 'mela', 'Tre me', 'tre']]
    .map(([a, x, b, y]) => nodo([`${a} o ${b.toLowerCase()}?`], [r(a, con(x, 'Ta-daaa!!')), r(b, con(y, 'Ta-daaa!!'))]));

const DOPO = ['Che forza!!', 'Adesso si sta comodi!', 'Fatto. E fatto bene!', 'Ho visto tutto, eh!', 'Il divano ti aspetta!', 'Doccia e gloria!', 'Che spettacolo!', 'Io ho sudato per te!'];
export const dopoAllenamento = (n) => fine('Grandeee!!!', DOPO[n % DOPO.length]);

// tornare basta: nessuna domanda in più, e mai quanto tempo è passato
const RIPARTE = nodo(['Si riparte da oggi!', 'Vengo con te!'], [], { mostra: [1, 'farfalla'] });

// Il saluto di adesso, o null se oggi ci si è già salutati. `u` = tools.urbios del diario
export const salutoDi = (u, adesso = Date.now()) => {
    const g = u?.giorni || {}, oggi = ymd(adesso);
    if (g[oggi]?.visto) return null;
    const date = Object.keys(g).filter((d) => d < oggi).sort(), sentiti = date.filter((d) => g[d].umore || g[d].bella);
    if (!date.length) return nodo(['Ti faccio compagnia!', 'Da oggi, ogni giorno!'], [], { mostra: [1, 'fuochi'] });
    if (new Date(adesso).getHours() < 5) return null;   // di notte tace: il saluto resta per la mattina
    const t = u.legame?.ritorno?.data, spesso = t && t !== oggi && Math.abs(passati(t, oggi)) < 7;   // mai due volte in una settimana
    if (passati(date[date.length - 1], oggi) >= 4 && !spesso) return { ...RIPARTE, accade: { ritorno: true } };
    const n = giornoDi(adesso), mattina = new Date(adesso).getHours() < 14;   // il saluto è già nel titolo («Ciao, …»): lei parte dalla frase
    const giu = (d) => ['meh', 'male'].includes(g[d]?.umore), ultimo = sentiti[sentiti.length - 1], p = g[ultimo];
    if (giu(ultimo) && passati(ultimo, oggi) === 1) {
        if (giu(sentiti[sentiti.length - 2])) return nodo(['Oggi stai con me.', 'Ti tengo compagnia!'], [], { mostra: [1, 'farfalla'] });   // chiesto ieri: oggi non si richiede
        return nodo([...(p.cosa ? [`Ieri ${p.cosa}…`] : []), 'Meglio oggi?'], [r('Sì!', BENE, { umore: 'bene' }), r('Un po’', fine('Piano piano!'), { umore: 'meh' }), r('No…', CHE, { umore: 'male' })]);
    }
    const fiore = germoglio(n), pari = Math.floor(n / 7) % 2;
    if (fiore.eta === 5) return fine(pari ? 'Domani sboccia un fiore!' : 'Il fiore è quasi pronto!');
    if (fiore.eta === 6) return fine(pari ? 'È sbocciato!!' : 'Il fiore si è aperto!!', pari ? 'Sta tra i miei giochi!' : 'Lo trovi se giochi!');
    if (n % 8 === 0) return SCELTE[(n / 8) % 4];
    if (n % 24 === 4) return mattina ? nodo(['Dormito bene?'], [r('Da dio!', fine('Che invidia!', 'Oggi si spacca!'), { umore: 'bene' }), r('Mica tanto', fine('Ohi…', 'Vai di caffè!')), r('Per niente', fine('Nooo…', 'Oggi piano!'))])
        : nodo(['Com’è andata?'], [r('Bene!', BENE, { umore: 'bene' }), r('Mmh', CHE, { umore: 'meh' }), r('Uff', CHE, { umore: 'male' })]);
    return BATTUTE[ospiteDi(n, BATTUTE.length)];
};

// Senza piano: «Non ce l'ho ancora» → lo aspetta, e poi saluta come sempre (anche se oggi la Home si è già vista)
export const aspetta = (u, adesso = Date.now()) => {
    const { [ymd(adesso)]: _, ...prima } = u?.giorni || {}, s = salutoDi({ ...u, giorni: prima }, adesso);
    return s ? { ...s, dice: ['Nessuna fretta!', ...s.dice], ...(s.mostra && { mostra: [s.mostra[0] + 1, s.mostra[1]] }) } : fine('Nessuna fretta!');
};

// Il professionista aspetta notizie: il suo nome se si legge bene con le sferette. Mai «Come va?», che è il saluto
export const invito = (nome) => {
    const n = String(nome || '').trim();
    return n && n.length <= 14 && n.split(/\s+/).every((p) => p.length <= 8) ? `Scriviamo a ${n}?` : 'Mandiamo?';
};

// Segna nel diario (il chiamante passa l'oggetto `log` dentro log.update). Si tengono gli ultimi 90 giorni
export const segna = (tools, dati, adesso = Date.now()) => {
    const u = tools.urbios || (tools.urbios = { giorni: {} }), oggi = ymd(adesso);
    u.giorni[oggi] = { ...u.giorni[oggi], ...dati };
    Object.keys(u.giorni).sort().slice(0, -90).forEach((d) => delete u.giorni[d]);
};
