// Hacker mode, azioni — il terminale come un terminale: storico, copia, grandezza, preferiti, alias, ricerche, esportazioni.
import { agendaSettings, buildIcs, patientName, tipoOf } from '../../components/agenda/agendaLogic';
import { buildPatientTable, buildVisitTable } from '../../dataExchange/export/tables';
import { toCsv } from '../../dataExchange/csv';
import { allInvoices, computeTotals, label, stateOf } from '../../invoices/invoiceLogic';
import { memoria, togliAppunto, togliPausa, salvaPausa, salvaEsterno, nuovoEsterno } from '../../rotta/logic/memoria';
import { corpi } from '../../rotta/logic/visita';
import { pianiDieta } from '../../rotta/logic/dieta';
import { tuttaLaCartella } from '../domande/cartella';
import { elencoPazienti } from '../anagrafica';
import { preferenze, CARATTERI, CORPO } from '../stile';
import { az, azP, data, dire, errore, fa, giornoBreve, it, leggo, nomePaziente, normalize, num, r, scriviP, sotto, tabella } from './comune';

const tutti = (db) => db.pazienti || [];
const perNome = (db) => [...tutti(db)].sort((a, b) => `${a.cognome} ${a.nome}`.localeCompare(`${b.cognome} ${b.nome}`, 'it'));
const apri = (p, frase) => ({ righe: [r(frase || nomePaziente(p), 'ok')], apri: p.id, dice: `apre ${nomePaziente(p)}` });
const elenco = (c, l, titolo) => ({ righe: [r(`${titolo}: ${l.length}`, 'acc'), ...elencoPazienti(l.slice(0, 30), c.db)], scelte: l.slice(0, 30).map((p) => p.id) });

// pazienti: scorrerli, tornare indietro, tenerli a portata
const preferiti = (c) => (c.db.terminale?.preferiti || []).map((id) => tutti(c.db).find((p) => p.id === id)).filter(Boolean);
const giro = (verso) => (m, c) => {
    const l = perNome(c.db);
    if (!l.length) return errore('Nessun paziente in archivio');
    const i = l.findIndex((p) => p.id === c.p?.id);
    return apri(l[i < 0 ? (verso > 0 ? 0 : l.length - 1) : (i + verso + l.length) % l.length]);
};
const pazienti = [
    az(/^(?:paziente )?(?:successivo|prossimo paziente|prossimo)$|^paziente successivo$/i, 'prossimo paziente', 'passare al paziente dopo (in ordine di cognome)', giro(1)),
    az(/^(?:paziente precedente|precedente in elenco)$/i, 'paziente precedente', 'passare al paziente prima', giro(-1)),
    az(/^(?:torna al paziente di prima|paziente di prima|cd -)$/i, 'cd -', 'tornare al paziente di prima', (m, c) => {
        const p = (c.recenti || []).map((id) => tutti(c.db).find((x) => x.id === id)).find((x) => x && x.id !== c.p?.id);
        return p ? apri(p) : errore('In questo terminale non ne hai ancora aperto un altro');
    }),
    leggo(/^(?:recenti|pazienti recenti)$/i, 'recenti', 'i pazienti aperti in questo terminale', (m, c) => {
        const l = (c.recenti || []).map((id) => tutti(c.db).find((x) => x.id === id)).filter(Boolean);
        return l.length ? elenco(c, l, 'Aperti di recente') : dire(sotto('Nessuno, per ora'));
    }),
    az(/^(?:ultimo paziente|ultimo inserito|ultimo paziente inserito)$/i, 'ultimo paziente inserito', 'aprire l’ultimo inserito in archivio', (m, c) => (tutti(c.db).length ? apri(tutti(c.db)[tutti(c.db).length - 1]) : errore('Nessun paziente in archivio'))),
    azP(/^(?:preferito|aggiungi ai preferiti|fissa)$/i, 'preferito', 'mettere il paziente tra i preferiti', (m, c) => fa('stile', `aggiunge ${nomePaziente(c.p)} ai preferiti`, { stile: { preferiti: [...new Set([...(c.db.terminale?.preferiti || []), c.p.id])] }, righe: [r(`${nomePaziente(c.p)} è tra i preferiti`, 'ok')] })),
    azP(/^(?:togli dai preferiti|non preferito)$/i, 'togli dai preferiti', 'toglierlo dai preferiti', (m, c) => fa('stile', `toglie ${nomePaziente(c.p)} dai preferiti`, { stile: { preferiti: (c.db.terminale?.preferiti || []).filter((id) => id !== c.p.id) }, righe: [r(`${nomePaziente(c.p)} non è più tra i preferiti`, 'ok')] })),
    leggo(/^preferiti$/i, 'preferiti', 'vedere i preferiti', (m, c) => (preferiti(c).length ? elenco(c, preferiti(c), 'Preferiti') : dire(sotto('Nessun preferito: apri un paziente e scrivi  preferito')))),
    leggo(/^(?:ordina )?pazienti per (cognome|nome|et[aà]|ultima visita)$/i, 'pazienti per età', 'l’elenco ordinato', (m, c) => {
        const k = normalize(m[1]);
        const ultima = (p) => corpi(p).slice(-1)[0]?.t || 0;
        const l = [...tutti(c.db)].sort((a, b) => (k === 'eta' ? String(b.dataNascita).localeCompare(String(a.dataNascita)) : k === 'ultima visita' ? ultima(b) - ultima(a) : String(a[k]).localeCompare(String(b[k]), 'it')));
        return elenco(c, l, `Pazienti per ${m[1].toLowerCase()}`);
    }),
];

// cercare nel testo scritto: note, appunti, anamnesi, anagrafica
const testiDi = (p) => [['obiettivo', p.obiettivo], ['patologie', p.patologie], ['farmaci', p.farmaci], ['allergie', p.allergie], ['nota', p.note], ...(p.visite || []).flatMap((v) => [[`visita ${String(v.data).slice(0, 10)}`, v.note], ...['Anamnesi', 'valutazione_report', 'Attivita_Fisica', 'Note_Rilevanti'].map((k) => [`visita ${String(v.data).slice(0, 10)}`, v.dettagli?.[k]])]), ...memoria(p).appunti.map((a) => [`appunto ${a.quando}`, a.nota])].filter(([, t]) => String(t || '').trim());
const cercare = [
    leggo(/^(?:grep|cerca nelle note|cerca nel testo) (.+)$/i, 'grep metatarso', 'cercare una parola in tutto ciò che hai scritto', (m, c) => {
        const q = normalize(m[1]);
        const l = (c.p ? [c.p] : tutti(c.db)).flatMap((p) => testiDi(p).filter(([, t]) => normalize(String(t)).includes(q)).map(([dove, t]) => [nomePaziente(p), dove, String(t).replace(/\s+/g, ' ').slice(0, 70)]));
        return l.length ? { righe: [r(`«${m[1]}»: ${l.length}${c.p ? ` in ${nomePaziente(c.p)}` : ''}`, 'acc'), ...tabella([['chi', 'dove', 'testo'], ...l.slice(0, 40)])] } : dire(sotto(`«${m[1]}» non compare${c.p ? ` in ${nomePaziente(c.p)}` : ''}`));
    }, { libero: true }),
    leggo(/^(?:tail|ultime)(?: visite)?(?: (\d{1,2}))?(?: visite)?$/i, 'ultime 3 visite', 'le ultime visite in breve', (m, c) => {
        if (!c.p) return errore('Di chi? Apri prima un paziente');
        const l = corpi(c.p).slice(-(+m[1] || 3)).reverse();
        return { righe: [r(`Ultime ${l.length} di ${nomePaziente(c.p)}`, 'acc'), ...tabella([['data', 'peso', 'vita', 'fianchi'], ...l.map((x) => [giornoBreve(x.t), x.peso ? it(x.peso, 1) : '—', x.sue.cm_vita_min ? it(x.sue.cm_vita_min, 1) : '—', x.sue.cm_fianchi_max ? it(x.sue.cm_fianchi_max, 1) : '—'])])] };
    }),
    leggo(/^(?:wc|conta|numeri dell['’]archivio)$/i, 'wc', 'quante cose ci sono in archivio', (m, c) => {
        const l = tutti(c.db), tot = (f) => l.reduce((a, p) => a + f(p), 0);
        return { righe: [r('Archivio', 'acc'), ...tabella([['cosa', 'quanti'], ['pazienti', l.length], ['visite', tot((p) => corpi(p).length)], ['piani alimentari', tot((p) => pianiDieta(p).length)], ['schede di allenamento', tot((p) => p.allenamento?.schede?.length || 0)], ['appuntamenti', (c.db.agenda || []).length], ['fatture', allInvoices(c.db).length]])] };
    }),
    leggo(/^(?:oggi|riepilogo di oggi|giornata)$/i, 'oggi', 'la giornata: appuntamenti e cose in sospeso', (m, c) => {
        const g = new Date().toLocaleDateString('en-CA');
        const app = (c.db.agenda || []).filter((a) => a.stato !== 'annullato' && a.start.startsWith(g)).sort((a, b) => a.start.localeCompare(b.start));
        const aperte = allInvoices(c.db).filter((x) => x.inv.stato === 'da_incassare').length;
        return dire(r(new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }), 'acc'),
            ...(app.length ? app.map((a) => `${a.start.slice(11, 16)}  ${patientName(c.db, a.pid) || a.titolo || '—'} · ${tipoOf(a.tipo).label}`) : [sotto('Nessun appuntamento')]),
            sotto(`fatture da incassare: ${aperte}`));
    }),
];

// memoria di lavoro: appunti, interruzioni, dati di altri professionisti
const memorie = [
    azP(/^(?:cancella|togli|elimina)(?: l['’])? ?ultim[ao] (?:nota|appunto)$/i, 'cancella ultima nota', 'togliere l’ultimo appunto', (m, c) => {
        const a = memoria(c.p).appunti[0];
        return a ? scriviP(c.p, togliAppunto(c.p, a.id), 'appunto tolto', `Tolto l’appunto «${a.nota.slice(0, 60)}»`) : errore(`${nomePaziente(c.p)}: nessun appunto`);
    }),
    azP(/^(?:pausa|interruzione) dal (.+?) al (\S+(?: (?:gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic)[a-z]*(?: \d{4})?)?)(?: (.+))?$/i, 'pausa dal 1/8 al 20/8 ferie', 'segnare un’interruzione del percorso', (m, c) => {
        const da = data(m[1], { passato: true }), a = da && data(m[2], { oggi: new Date(`${da}T12:00`) });
        return da && a ? scriviP(c.p, salvaPausa(c.p, { da, a, nota: m[3] || '' }), 'interruzione', `Interruzione dal ${giornoBreve(da)} al ${giornoBreve(a)}${m[3] ? ` · ${m[3]}` : ''}`) : errore('Scrivi: pausa dal 1/8 al 20/8 ferie');
    }, { libero: true }),
    azP(/^(?:interruzioni|pause)$/i, 'interruzioni', 'leggere le interruzioni', (m, c) => dire(r(`Interruzioni di ${nomePaziente(c.p)}`, 'acc'), ...(memoria(c.p).pause.length ? memoria(c.p).pause.map((x) => `dal ${giornoBreve(x.da)}${x.a ? ` al ${giornoBreve(x.a)}` : ''}${x.nota ? ` · ${x.nota}` : ''}`) : [sotto('nessuna')])), { leggi: true }),
    azP(/^(?:togli|cancella|elimina) ultima (?:pausa|interruzione)$/i, 'togli ultima interruzione', 'togliere l’ultima interruzione', (m, c) => {
        const x = memoria(c.p).pause.slice(-1)[0];
        return x ? scriviP(c.p, togliPausa(c.p, x.id), 'interruzione tolta', `Tolta l’interruzione dal ${giornoBreve(x.da)}`) : errore('Nessuna interruzione');
    }),
    azP(/^dieta esterna (\d{3,4})(?: kcal)?(?: (.+))?$/i, 'dieta esterna 2100 kcal', 'annotare la dieta di un altro professionista', (m, c) => scriviP(c.p, salvaEsterno(c.p, { ...nuovoEsterno('dieta'), kcal: +m[1], nota: m[2] || '' }), 'dieta esterna', `Dieta di un altro professionista: ${it(+m[1])} kcal${m[2] ? ` · ${m[2]}` : ''}`), { libero: true }),
    azP(/^allenamento esterno (\d) (?:volte|sedute)(?: (.+))?$/i, 'allenamento esterno 3 volte corsa', 'annotare l’allenamento seguito altrove', (m, c) => scriviP(c.p, salvaEsterno(c.p, { ...nuovoEsterno('allenamento'), sedute: +m[1], nota: m[2] || '' }), 'allenamento esterno', `Allenamento esterno: ${m[1]} sedute${m[2] ? ` · ${m[2]}` : ''}`), { libero: true }),
];

// lo schermo e la riga
const misura = (c, corpo, frase) => fa('stile', frase, { stile: { corpo: Math.min(CORPO.max, Math.max(CORPO.min, corpo)) }, righe: [r(frase, 'ok')] });
const schermo = [
    leggo(/^(?:ripeti|!!)(?: (\d{1,2}))?$/i, 'ripeti', 'rifare l’ultimo comando', (m) => fa('ripeti', 'ripete un comando di prima', { n: +(m[1] || 1) })),
    leggo(/^(?:storico|history|cronologia)(?: (\d{1,2}))?$/i, 'storico', 'i comandi scritti (solo in memoria)', (m) => fa('storico', 'mostra i comandi di prima', { n: +(m[1] || 20) })),
    az(/^(?:rifai|redo|ripristina)$/i, 'rifai', 'rimettere ciò che hai annullato', () => fa('rifai', 'rimette l’ultima modifica annullata')),
    leggo(/^modifiche$/i, 'modifiche', 'cosa hai cambiato e puoi annullare', () => fa('modifiche', 'mostra le modifiche')),
    leggo(/^(?:copia|copia (?:la )?risposta|copia l['’]ultima risposta)$/i, 'copia', 'copiare l’ultima risposta', () => fa('copia', 'copia l’ultima risposta', { copia: null })),
    leggo(/^copia (?:lo )?schermo$/i, 'copia schermo', 'copiare tutto lo schermo', () => fa('copia', 'copia tutto lo schermo', { copia: null, tutto: true })),
    leggo(/^(?:ora|che ore sono|time)$/i, 'ora', 'che ora è', () => dire(new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }))),
    leggo(/^(?:data|date|che giorno è|che giorno è oggi)$/i, 'date', 'la data di oggi', () => dire(new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))),
    leggo(/^(?:whoami|chi sono)$/i, 'whoami', 'il profilo con cui lavori', (m, c) => {
        const u = c.db.utente || {};
        return dire(r([u.nome, u.cognome].filter(Boolean).join(' ') || 'Profilo senza nome', 'acc'), ...[u.titolo_professionale, u.indirizzo_studio, u.orari_studio && `orari: ${u.orari_studio}`, `visite: ${agendaSettings(u).durFirst} e ${agendaSettings(u).durCheck} minuti`].filter(Boolean));
    }),
    leggo(/^(?:pwd|dove sono)$/i, 'pwd', 'in quale cartella sei', (m, c) => dire(c.p ? `~/${normalize(nomePaziente(c.p)).replace(/\s+/g, '-')}` : '~')),
    az(/^(?:ingrandisci|zoom ?\+|testo più grande|testo piu grande)$/i, 'ingrandisci', 'testo più grande', (m, c) => misura(c, preferenze(c.db).corpo + 1, 'Testo più grande')),
    az(/^(?:rimpicciolisci|zoom ?-|testo più piccolo|testo piu piccolo)$/i, 'rimpicciolisci', 'testo più piccolo', (m, c) => misura(c, preferenze(c.db).corpo - 1, 'Testo più piccolo')),
    az(/^(?:testo|grandezza) (\d{2})$/i, 'testo 16', 'grandezza del testo', (m, c) => misura(c, +m[1], `Testo ${m[1]}`)),
    az(/^(?:testo (?:base|norm\w*)|zoom 0)$/i, 'testo base', 'grandezza di partenza', (m, c) => misura(c, CORPO.base, 'Testo alla grandezza di partenza')),
    az(/^(?:carattere|font) ([a-z ]+)$/i, 'carattere menlo', 'cambiare carattere', (m) => {
        const k = Object.keys(CARATTERI).find((x) => x === normalize(m[1]) || normalize(CARATTERI[x].nome) === normalize(m[1]));
        return k ? fa('stile', `usa il carattere ${CARATTERI[k].nome}`, { stile: { carattere: k }, righe: [r(`Carattere: ${CARATTERI[k].nome}`, 'ok')] }) : errore(`Nessun carattere «${m[1]}»`, Object.values(CARATTERI).map((x) => x.nome).join(' · '));
    }),
    az(/^(?:schermo intero|fullscreen)$/i, 'schermo intero', 'a tutto schermo', () => fa('schermo', 'va a tutto schermo', { intero: true })),
    az(/^(?:esci da(?:llo)? schermo intero|chiudi schermo intero)$/i, 'chiudi schermo intero', 'tornare in finestra', () => fa('schermo', 'torna in finestra', { intero: false })),
    az(/^alias ([a-z0-9_]{1,12}) ?= ?(.+)$/i, 'alias g = apri Giulia', 'dare un nome corto a un comando', (m, c) => fa('stile', `alias ${m[1]}`, { stile: { alias: { ...(c.db.terminale?.alias || {}), [m[1].toLowerCase()]: m[2] } }, righe: [r(`Ora «${m[1]}» vuol dire «${m[2]}»`, 'ok')] }), { libero: true }),
    leggo(/^alias$/i, 'alias', 'vedere i tuoi alias', (m, c) => {
        const l = Object.entries(c.db.terminale?.alias || {});
        return l.length ? { righe: tabella([['scrivi', 'esegue'], ...l]) } : dire(sotto('Nessun alias: alias g = apri Giulia'));
    }),
    az(/^(?:unalias|togli alias|cancella alias) (\S+)$/i, 'togli alias g', 'cancellare un alias', (m, c) => {
        const { [m[1].toLowerCase()]: via, ...resto } = c.db.terminale?.alias || {};
        return via ? fa('stile', `toglie l’alias ${m[1]}`, { stile: { alias: resto }, righe: [r(`Tolto l’alias «${m[1]}»`, 'ok')] }) : errore(`Nessun alias «${m[1]}»`);
    }, { libero: true }),
    leggo(/^man (\S+)$/i, 'man apri', 'la spiegazione di un comando', (m) => ({ riscrivi: `aiuto ${m[1]}` })),
];

// esportare: si scarica un file sul tuo computer, niente rete
const scarica = (nome, tipo, fai, quanto) => fa('scarica', `scarica ${nome}`, { file: { nome, tipo, fai }, righe: [r(`Scaricato ${nome}${quanto ? ` · ${quanto}` : ''}`, 'ok'), sotto('contiene dati dei pazienti: è nella cartella Download')] });
const oggiIso = () => new Date().toLocaleDateString('en-CA');
const csv = (t) => toCsv(t.columns, t.rows);
const esporta = [
    az(/^esporta (?:i )?pazienti$/i, 'esporta pazienti', 'scaricare l’elenco dei pazienti (CSV)', (m, c) => scarica(`pazienti-${oggiIso()}.csv`, 'text/csv;charset=utf-8', () => csv(buildPatientTable(c.db)), `${tutti(c.db).length} righe`)),
    az(/^esporta (?:le )?visite$/i, 'esporta visite', 'scaricare tutte le visite (CSV)', (m, c) => scarica(`visite-${oggiIso()}.csv`, 'text/csv;charset=utf-8', () => csv(buildVisitTable(c.db)))),
    az(/^esporta (?:l['’])? ?agenda$/i, 'esporta agenda', 'scaricare il calendario (.ics)', (m, c) => scarica(`agenda-${oggiIso()}.ics`, 'text/calendar;charset=utf-8', () => buildIcs(c.db, c.db.agenda || [], true), `${(c.db.agenda || []).length} appuntamenti`)),
    az(/^esporta (?:le )?fatture$/i, 'esporta fatture', 'scaricare le fatture (CSV)', (m, c) => {
        const l = allInvoices(c.db);
        return scarica(`fatture-${oggiIso()}.csv`, 'text/csv;charset=utf-8', () => toCsv(['numero', 'data', 'paziente', 'totale', 'stato', 'metodo'], l.map((x) => ({ numero: label(x.inv), data: x.inv.data, paziente: nomePaziente(x.patient), totale: num(computeTotals(x.inv).totale), stato: stateOf(x.inv).label, metodo: x.inv.metodo || '' }))), `${l.length} ${l.length === 1 ? 'fattura' : 'fatture'}`);
    }),
    azP(/^esporta (?:la )?cartella$/i, 'esporta cartella', 'scaricare la cartella come testo', (m, c) => scarica(`cartella-${normalize(nomePaziente(c.p)).replace(/\s+/g, '-')}.txt`, 'text/plain;charset=utf-8', () => tuttaLaCartella(c.p, c.db).map((x) => x.t).join('\n'))),
];

export const SCHERMO = [...pazienti, ...cercare, ...memorie, ...schermo, ...esporta];
