// Hacker mode, azioni — le fatture: si emettono dal listino, si segnano incassate, si correggono.
import { allInvoices, computeTotals, draftInvoice, euro, label, nextNumber, snapshotParties, stateOf } from '../../invoices/invoiceLogic';
import { az, azP, conferma, data, dire, errore, giornoBreve, leggo, nomePaziente, num, r, scriviP, sotto, tabella } from './comune';

const fatturaDi = (c, numero) => {
    const l = allInvoices(c.db).filter((x) => x.inv.numero === +numero.split('/')[0] && (!numero.includes('/') || x.inv.anno === +numero.split('/')[1]));
    return l.find((x) => x.patient.id === c.p?.id) || l[0] || null;
};
const suFattura = (re, uso, fa, n, fai, altro) => az(re, uso, fa, (m, c) => {
    const x = fatturaDi(c, m[n]);
    return x ? fai(m, c, x) : errore(`Nessuna fattura ${m[n]}`, 'fatture  per l’elenco');
}, altro);
const cambia = ({ inv, patient }, patch, frase) => scriviP(patient, { ...patient, fatture: patient.fatture.map((f) => (f.id === inv.id ? { ...f, ...patch } : f)) }, `fattura ${label(inv)}`, `Fattura ${label(inv)} · ${frase}`);

const emetti = (c, servizio, prezzo, descrizione) => {
    const prof = c.db.utente || {};
    let inv = draftInvoice(c.p, prof, null, null, servizio);
    if (prezzo) inv = { ...inv, righe: [{ ...inv.righe[0], prezzo: String(num(prezzo)) }] };
    if (descrizione) inv = { ...inv, righe: [{ ...inv.righe[0], desc: descrizione }] };
    if (!(num(inv.righe[0].prezzo) > 0)) return errore('Nel listino non c’è il prezzo', 'scrivilo tu: fattura prima visita 80 (il listino è in impostazioni fatturazione)');
    inv = { ...inv, numero: nextNumber(c.db, inv.anno), prefisso: prof.fatt_prefisso || '', ...snapshotParties(c.p, prof) };
    const t = computeTotals(inv);
    return scriviP(c.p, { ...c.p, fatture: [...(c.p.fatture || []), inv] }, `fattura ${label(inv)}`, `Emessa la fattura ${label(inv)} a ${nomePaziente(c.p)}: ${inv.righe[0].desc}, ${euro(t.totale)}`,
        [`prestazione ${euro(t.imponibile)}${t.rivalsa ? ` · rivalsa ${euro(t.rivalsa)}` : ''}${t.iva ? ` · IVA ${euro(t.iva)}` : ''}${t.bollo ? ` · bollo ${euro(t.bollo)}` : ''}`, 'da incassare · vai fatture  per stamparla']);
};

const SERVIZI = [['prima', 'prima visita', 'fattura prima visita 80'], ['controllo', '(?:visita di )?controllo', 'fattura controllo 60'], ['dieta', '(?:dieta|piano alimentare)', 'fattura dieta 50'], ['training', '(?:allenamento|piano di allenamento)', 'fattura allenamento 50']];
const emissione = [
    ...SERVIZI.map(([id, come, uso]) => azP(new RegExp(`^(?:(?:nuova|emetti|fai) )?fattura ${come}(?: (\\d+(?:[.,]\\d{1,2})?)(?: ?(?:€|euro))?)?$`, 'i'), uso, `emettere la fattura: ${uso.replace(/^fattura | \d+$/g, '')}`, (m, c) => emetti(c, id, m[1]))),
    azP(/^(?:(?:nuova|emetti|fai) )?fattura (?:di )?(\d+(?:[.,]\d{1,2})?)(?: ?(?:€|euro))? (?:per )?(.*[a-zà-ù].*)$/i, 'fattura 40 euro consulenza', 'emettere una fattura con la tua descrizione', (m, c) => emetti(c, null, m[1], m[2]), { libero: true }),
];

const elencoFatture = (c, filtro, titolo) => {
    const l = allInvoices(c.db).filter((x) => (!c.p || x.patient.id === c.p.id) && filtro(x.inv));
    return l.length
        ? { righe: [r(`${titolo}${c.p ? ` di ${nomePaziente(c.p)}` : ''}: ${l.length}`, 'acc'), ...tabella([['numero', 'data', 'paziente', 'totale', 'stato'], ...l.slice(0, 40).map((x) => [label(x.inv), giornoBreve(x.inv.data), nomePaziente(x.patient), euro(computeTotals(x.inv).totale), stateOf(x.inv).label])]), sotto('fattura <numero>  per il dettaglio')] }
        : dire(sotto(`${titolo}: nessuna`));
};

export const FATTURE_AZIONI = [
    suFattura(/^(?=.*(?:pagata|incassata))(?:segna )?(?:(?:pagata|incassata) )?(?:la )?fattura (\d+(?:\/\d{4})?)(?: (?:come )?(?:pagata|incassata))?$/i, 'fattura 1 pagata', 'segnare una fattura incassata', 1,
        (m, c, x) => cambia(x, { stato: 'pagata' }, 'pagata')),
    suFattura(/^fattura (\d+(?:\/\d{4})?) (?:da incassare|non pagata)$/i, 'fattura 1 da incassare', 'rimettere da incassare', 1, (m, c, x) => cambia(x, { stato: 'da_incassare' }, 'da incassare')),
    suFattura(/^annulla (?:la )?fattura (\d+(?:\/\d{4})?)$/i, 'annulla fattura 1', 'annullare una fattura (chiede conferma)', 1,
        (m, c, x) => conferma(cambia(x, { stato: 'annullata' }, 'annullata'), `Annullo la fattura ${label(x.inv)} di ${nomePaziente(x.patient)}?`, 'Resta in elenco come annullata, con il suo numero.')),
    suFattura(/^(?:elimina|cancella) (?:la )?fattura (\d+(?:\/\d{4})?)$/i, 'elimina fattura 1', 'togliere una fattura (chiede conferma)', 1,
        (m, c, x) => conferma(scriviP(x.patient, { ...x.patient, fatture: x.patient.fatture.filter((f) => f.id !== x.inv.id) }, `eliminazione fattura ${label(x.inv)}`, `Eliminata la fattura ${label(x.inv)}`), `Elimino la fattura ${label(x.inv)} di ${nomePaziente(x.patient)}?`, 'Se è già stata consegnata, meglio «annulla fattura»: il numero resta.')),
    suFattura(/^(?:metodo(?: di pagamento)? )?fattura (\d+(?:\/\d{4})?) (contanti|bonifico|carta|pos|assegno|satispay|paypal)$/i, 'fattura 1 bonifico', 'scrivere il metodo di pagamento', 1,
        (m, c, x) => { const v = m[2].toLowerCase() === 'pos' ? 'POS' : m[2][0].toUpperCase() + m[2].slice(1).toLowerCase(); return cambia(x, { metodo: v }, `metodo: ${v}`); }),
    suFattura(/^(scadenza|data) fattura (\d+(?:\/\d{4})?) (.+)$/i, 'scadenza fattura 1 31/1/2027', 'cambiare data o scadenza', 2, (m, c, x) => {
        const g = data(m[3], { passato: /data/i.test(m[1]) });
        return g ? cambia(x, { [m[1].toLowerCase()]: g }, `${m[1].toLowerCase()}: ${giornoBreve(g)}`) : errore(`Non capisco il giorno «${m[3]}»`);
    }),
    suFattura(/^nota fattura (\d+(?:\/\d{4})?) ?: ?(.+)$/i, 'nota fattura 1: pagamento a rate', 'aggiungere una nota alla fattura', 1, (m, c, x) => cambia(x, { note: [x.inv.note, m[2]].filter(Boolean).join(' ') }, `nota «${m[2]}»`), { libero: true }),
    suFattura(/^(?:(?:mostra|apri|vedi) (?:la )?)?fattura (\d+(?:\/\d{4})?)$/i, 'fattura 1', 'vedere una fattura', 1, (m, c, { inv, patient }) => {
        const t = computeTotals(inv);
        return dire(r(`Fattura ${label(inv)} · ${nomePaziente(patient)}`, 'acc'), `data ${giornoBreve(inv.data)} · scadenza ${inv.scadenza ? giornoBreve(inv.scadenza) : '—'} · ${stateOf(inv).label}`,
            ...(inv.righe || []).map((x) => `${x.qta || 1} × ${x.desc} · ${euro(num(x.prezzo))}`), `totale ${euro(t.totale)}${inv.metodo ? ` · ${inv.metodo}` : ''}`);
    }, { leggi: true }),
    leggo(/^fatture(?: (?:di )?questo paziente)?$/i, 'fatture', 'elenco delle fatture', (m, c) => elencoFatture(c, () => true, 'Fatture')),
    leggo(/^fatture (?:da incassare|non pagate|aperte|da pagare)$/i, 'fatture da incassare', 'fatture ancora da incassare', (m, c) => elencoFatture(c, (i) => i.stato === 'da_incassare', 'Da incassare')),
    leggo(/^fatture (?:pagate|incassate)$/i, 'fatture pagate', 'fatture incassate', (m, c) => elencoFatture(c, (i) => i.stato === 'pagata', 'Pagate')),
    leggo(/^fatture annullate$/i, 'fatture annullate', 'fatture annullate', (m, c) => elencoFatture(c, (i) => i.stato === 'annullata', 'Annullate')),
    ...emissione, // per ultime: «fattura 1 pagata» non è una fattura nuova
];
