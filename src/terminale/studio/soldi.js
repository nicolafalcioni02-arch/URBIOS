// Hacker mode — fatture, pagamenti, abbonamenti.
import { di, non, con, chi, persona, diChi, fatture, tabellaFatture, computeTotals, euro, nomePaziente, label, giornoBreve, tabella, r } from './comune';

const CONTI = ['vai fatture'];
const inConti = (frase, note) => () => di(frase, note || [], CONTI);
const somma = (l) => l.reduce((s, x) => s + computeTotals(x.inv).totale, 0);

const diUno = (c, titolo) => {
    const p = persona(c);
    const l = fatture(c).filter((x) => !p || x.patient.id === p.id);
    return l.length ? con([r(`${titolo}${p ? ` · ${nomePaziente(p)}` : ''}: ${euro(somma(l))}`), ...tabellaFatture(l.slice(0, 20))], [], CONTI) : di(`Nessuna fattura${p ? ` per ${nomePaziente(p)}` : ''}.`, [], CONTI);
};
const saldo = (c) => {
    const p = persona(c);
    if (!p) return diChi('Il saldo', 'saldo di');
    const l = fatture(c).filter((x) => x.patient.id === p.id && x.inv.stato !== 'pagata');
    return l.length ? con([r(`${nomePaziente(p)} · da incassare: ${euro(somma(l))}`), ...tabellaFatture(l)], [], CONTI) : di(`${nomePaziente(p)}: niente da incassare.`);
};
const aperti = (c) => {
    const l = fatture(c).filter((x) => x.inv.stato !== 'pagata');
    const chiDeve = [...new Map(l.map((x) => [x.patient.id, x.patient])).values()];
    return chi(chiDeve, 'Con un saldo aperto', 'Nessuno ha fatture da incassare.', 'da incassare', (p) => euro(somma(l.filter((x) => x.patient.id === p.id))));
};
// incassi per mese: solo fatture segnate pagate, per data della fattura
const mensile = (c) => {
    const tutte = fatture(c), mesi = [...new Set(tutte.map((x) => String(x.inv.data).slice(0, 7)))].sort().reverse().slice(0, 12);
    if (!mesi.length) return di('Nessuna fattura in archivio.', [], CONTI);
    const del = (m, f) => euro(somma(tutte.filter((x) => String(x.inv.data).startsWith(m) && f(x))));
    return con([r('Fatture per mese'), ...tabella([['mese', 'fatturato', 'incassato'], ...mesi.map((m) => [new Date(`${m}-15T12:00`).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }), del(m, () => true), del(m, (x) => x.inv.stato === 'pagata')])])], ['incassato = fatture segnate «pagata», al mese della loro data'], CONTI);
};
const doppie = (c) => {
    const l = fatture(c);
    const chiave = (x) => `${x.patient.id}|${x.inv.data}|${computeTotals(x.inv).totale}`;
    const d = l.filter((x) => l.some((y) => y !== x && chiave(y) === chiave(x)));
    return d.length ? con([r('Fatture con stesso paziente, data e importo'), ...tabellaFatture(d)], ['URBIOS registra le fatture pagate, non i singoli pagamenti'], CONTI) : di('Non ci sono fatture con stesso paziente, data e importo.');
};
const perPeriodo = (c) => {
    if (!c.per) return mensile(c);
    const l = fatture(c).filter((x) => { const t = new Date(`${x.inv.data}T12:00`); return t >= c.per.da && t < c.per.a; });
    return l.length ? con([r(`Fatture ${c.per.detto}: ${euro(somma(l))}`), ...tabellaFatture(l.slice(0, 30))], [], CONTI) : di(`Nessuna fattura ${c.per.detto}.`);
};
const stampa = (c) => { const p = persona(c); return di('La fattura si salva in PDF dalla stampa; «PDF e invio» apre l’email.', p ? [] : ['stampa la fattura di <nome>'], p ? [`stampa la fattura di ${nomePaziente(p)}`] : []); };

export const SOLDI = [
    [/\bnota di credito\b|\bnote di credito\b/, () => non('emette note di credito', ['Una fattura si può segnare «Annullata»'], CONTI)],
    [/\babbonament/, () => non('gestisce abbonamenti', ['Ci sono le fatture, da incassare o pagate'], CONTI)],
    [/\bcreo una fattura\b|\bcrea\w* una fattura\b(?!.*template)/, () => di('Da qui: apri <nome>, poi fattura prima visita 80 (o controllo, dieta, allenamento).', [], ['comandi fatture'])],
    [/\bfattura da template\b/, () => di('I valori di partenza delle nuove fatture (tariffa, prefisso, IVA) si impostano in Fatturazione.', [], ['impostazioni fatturazione', 'vai fatture'])],
    [/\bduplica\w* una fattura\b/, inConti('Non c’è «duplica fattura»: se ne crea una nuova, con i valori di Fatturazione.')],
    [/\bfatture per (cliente|paziente)\b|\bfiltra\w*\b.*\bfatture\b.*\b(cliente|paziente)\b|\bstorico pagamenti\b/, (c) => diUno(c, 'Fatture')],
    [/\bfiltra\w*\b.*\bfatture\b.*\bperiodo\b/, perPeriodo],
    [/\bpagamento parziale\b/, () => non('registra pagamenti parziali', ['Una fattura è «da incassare» o «pagata»'], CONTI)],
    [/\bregistra\w* un pagamento\b|\bpagamento a una fattura\b/, () => di('Da qui: fattura 3 pagata (con il suo numero).', [], ['fatture da incassare'])],
    [/\bsaldo di un\b|\bsaldo del (cliente|paziente)\b/, saldo],
    [/\bsaldo aperto\b/, aperti],
    [/\binvio di una fattura\b/, () => non('registra gli invii')],
    [/\b(inviare|invia) una fattura\b|\bfattura in pdf\b|\bscaricare una fattura\b/, stampa],
    [/\besporta\w* le fatture\b/, () => di('Da qui: esporta fatture (un file CSV).', [], ['comandi schermo'])],
    [/\bricevuta\b/, inConti('URBIOS emette la fattura (parcella): non ha ricevute separate.')],
    [/\bpagamenti duplicati\b/, doppie],
    [/\breport incassi\b|\bincassi mensil\w*\b/, mensile],
];
