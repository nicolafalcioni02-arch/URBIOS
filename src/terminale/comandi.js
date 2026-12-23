// Hacker mode — i comandi. Tutto puro: da una riga scritta a { righe da mostrare, cosa scrivere, cosa aprire }.
// Non tocca il database: lo fa Terminale.jsx. Così la stessa funzione serve anche per l'anteprima sotto la riga.
import { normalize } from '../ai/foodMatcher';
import { agendaSettings, conflictsWith, dateKey, defaultDur, fromKey, addDays, newApptId, outsideHours, patientName, startOf, tipoOf } from '../components/agenda/agendaLogic';
import { etaAl, giornoBreve, it, num, sessoDi } from '../rotta/logic/base';
import { cerca, filtraPazienti, nomePaziente, punteggio } from '../rotta/logic/comando';
import { diciMisure, leggiMisure } from '../rotta/logic/riga';
import { corpi, scriviVisita } from '../rotta/logic/visita';
import { controlla } from '../rotta/logic/corpo';
import { massimale } from '../rotta/logic/calcoli';
import { memoria, salvaAppunto } from '../rotta/logic/memoria';
import { nomePiano, pianiDieta } from '../rotta/logic/dieta';
import { nomeScheda, schedeDi } from '../rotta/logic/scheda';
import { att, leggiData, leggiNascita, leggiOra, no, ok, r, sotto, tabella } from './testo';
import { elencoDomande, isDomanda, isRichiesta, riprendi, rispondiDomanda, suggerisciDomande } from './domande';
import { righe1RM } from './domande/varie';
import { gliEsami, tuttaLaCartella, tutteLeMisure, tutteLeNote } from './domande/cartella';
import { distanza } from '../rotta/logic/base';
import { TEMI } from './stile';
import { elencoPazienti } from './anagrafica';
import { COMANDI_STUDIO } from './studio/comandi';
import { chiedeVisita, proposteVisite, rispondiVisita } from './visite';
import { cambioPaziente } from './cambio';
import { azione, proposte } from './azioni';

export { leggiData, leggiNascita, leggiOra };

const serve = 'Prima apri un paziente: apri <nome>';

// ---- ricerca paziente: uno solo, oppure le scelte numerate ----
const trova = (testo, pazienti) => {
    const q = normalize(testo);
    const l = filtraPazienti(testo, pazienti);
    if (!l.length) return { lista: [] };
    const punti = (p) => Math.max(punteggio(q, nomePaziente(p)), punteggio(q, `${p.cognome} ${p.nome}`));
    const migliori = l.filter((p) => punti(p) === punti(l[0]));
    return migliori.length === 1 ? { uno: migliori[0] } : { lista: migliori.slice(0, 9) };
};
const anno = (p) => String(p.dataNascita || '').slice(0, 4) || '—';

// ---- scritture ----
const suPaziente = (prima, dopo, testo) => ({ lista: 'pazienti', id: prima.id, prima, dopo, testo });

const scriviMisure = (p, misure, resto) => {
    const prima = corpi(p).slice(-1)[0];
    const strani = controlla(Object.fromEntries(Object.entries(misure).filter(([k]) => k !== 'bia')), prima?.v?.dettagli);
    const patch = { ...misure };
    if (resto) patch.note = [prima && giornoBreve(prima.t) === giornoBreve(Date.now()) ? prima.v.note : '', resto].filter(Boolean).join(' · ');
    const [dopo] = scriviVisita(p, null, patch);
    return {
        righe: [ok(`Scritto nella visita di oggi di ${nomePaziente(p)}: ${diciMisure(misure)}${resto ? ` · nota «${resto}»` : ''}`), ...strani.map((s) => att(`Controlla: ${s.testo}`)), sotto('annulla  per tornare indietro')],
        dice: `scrive ${diciMisure(misure)}${resto ? ` e la nota «${resto}»` : ''} nella visita di oggi`,
        scrivi: suPaziente(p, dopo, 'misure'),
    };
};

// ---- elenco dei comandi ----
// campi: se il comando è scritto a metà, l'assistente li chiede uno alla volta
export const COMANDI = [
    {
        id: 'aiuto', alias: ['help', '?'], gruppo: 'Muoversi', uso: 'aiuto [comando]', fa: 'vedere cosa si può fare',
        esegui: ({ arg }) => {
            const c = arg && trovaComando(arg);
            if (arg && !c) return { righe: [no(`Nessun comando «${arg}»`)] };
            if (c) return { righe: [r(c.uso), sotto(c.fa), ...(c.alias.length ? [sotto(`Si scrive anche: ${c.alias.join(', ')}`)] : [])] };
            const TITOLI = { Muoversi: 'Trovare', Paziente: 'Pazienti', Agenda: 'Appuntamenti', Calcoli: 'Calcoli', Cercare: 'Alimenti, esercizi, ricette', Archivio: 'Archivio', Schermo: 'Schermo' };
            // ogni riga si può toccare: se manca qualcosa, lo chiede
            const gruppo = (g) => {
                const l = VISIBILI.filter((x) => x.gruppo === g);
                return [r(TITOLI[g].toUpperCase(), 'acc'), ...tabella([['cosa', 'scrivi'], ...l.map((x) => [x.fa, x.uso])]).slice(1).map((x, i) => ({ ...x, cmd: l[i].id }))];
            };
            return { righe: [...new Set(VISIBILI.map((x) => x.gruppo))].flatMap(gruppo).concat([sotto('Scegli una riga con ↑ ↓ e Invio, oppure scrivila · tasti  per le scorciatoie'), { t: 'Tutti gli altri, per argomento:', tono: 'muted', prova: ['comandi'] }]) };
        },
    },
    {
        id: 'domande', alias: ['faq'], gruppo: 'Muoversi', uso: 'domande [argomento]', fa: 'vedere cosa si può chiedere',
        esegui: (ctx) => ({ righe: elencoDomande(ctx) }),
    },
    {
        id: 'pazienti', alias: ['ls', 'lista', 'elenco'], gruppo: 'Muoversi', uso: 'pazienti [testo]', fa: 'vedere i pazienti',
        esegui: ({ arg, db }) => {
            const tutti = arg ? filtraPazienti(arg, db.pazienti || []) : [...(db.pazienti || [])].sort((a, b) => nomePaziente(a).localeCompare(nomePaziente(b), 'it'));
            if (!tutti.length) return { righe: [no(arg ? `Nessun paziente per «${arg}»` : 'Nessun paziente. Scrivi: nuovo')] };
            const l = tutti.slice(0, 30);
            return {
                righe: [...elencoPazienti(l, db),
                    sotto(`${tutti.length > l.length ? `Primi ${l.length} di ${tutti.length}: scrivi pazienti <testo>. ` : ''}apri <numero o nome> · poi tutto per la cartella intera`)],
                scelte: l.map((p) => p.id),
            };
        },
    },
    {
        id: 'apri', alias: ['cd'], gruppo: 'Muoversi', uso: 'apri <nome o numero>', fa: 'aprire un paziente',
        campi: [{ k: 'nome', domanda: 'Quale paziente? (nome, cognome o numero dell’elenco)' }],
        componi: (v) => `apri ${v.nome}`,
        // voluto: la scheda toccata, che fra due omonimi il nome da solo non dice
        esegui: ({ arg, db, scelte, voluto }) => {
            if (arg === '..') return { righe: [sotto('Chiuso')], apri: null };
            const daNumero = /^\d{1,2}$/.test(arg) && (db.pazienti || []).find((p) => p.id === scelte?.[+arg - 1]);
            const toccato = voluto && (db.pazienti || []).find((p) => p.id === voluto);
            const t = toccato || daNumero ? { uno: toccato || daNumero } : trova(arg, db.pazienti || []);
            if (t.uno) {
                const u = corpi(t.uno).slice(-1)[0];
                return { righe: [ok(`${nomePaziente(t.uno)} · ${u ? `ultima visita ${giornoBreve(u.t)}${u.peso ? `, ${it(u.peso, 1)} kg` : ''}` : 'nessuna visita'}`)], dice: `apre ${nomePaziente(t.uno)}`, apri: t.uno.id };
            }
            if (!t.lista.length) return { righe: [no(`Nessun paziente per «${arg}»`), sotto('nuovo  per crearlo')] };
            return { righe: [att('Più di uno: scegli quello giusto, o scrivi il numero'), ...elencoPazienti(t.lista, db)], scelte: t.lista.map((p) => p.id), dice: `${t.lista.length} pazienti con questo nome` };
        },
    },
    {
        id: 'chiudi', alias: [], gruppo: 'Muoversi', uso: 'chiudi', fa: 'chiudere il paziente',
        esegui: ({ p }) => ({ righe: [sotto(p ? `Chiuso ${nomePaziente(p)}` : 'Nessun paziente aperto')], apri: null }),
    },
    {
        id: 'nuovo', alias: ['crea'], gruppo: 'Paziente', uso: 'nuovo <nome> <cognome> [M|F] [gg/mm/aaaa]', fa: 'aggiungere un paziente',
        campi: [
            { k: 'nome', domanda: 'Nome?' },
            { k: 'cognome', domanda: 'Cognome?' },
            { k: 'sesso', domanda: 'Sesso? (M o F)', valida: (v) => /^[mf]$/i.test(v) || 'Scrivi M o F' },
            { k: 'nascita', domanda: 'Data di nascita? (gg/mm/aaaa, Invio per saltare)', vuoto: true, valida: (v) => !!leggiNascita(v) || 'Data non valida: gg/mm/aaaa' },
        ],
        componi: (v) => `nuovo ${v.nome}, ${v.cognome} ${v.sesso} ${v.nascita || ''}`.trim(),
        esegui: ({ arg, db }) => {
            const parole = arg.split(/\s+/);
            const nascitaScritta = /\d/.test(parole[parole.length - 1] || '') ? parole.pop() : '';
            const sesso = /^[mf]$/i.test(parole[parole.length - 1] || '') ? parole.pop().toUpperCase() : 'M';
            const resto = parole.join(' ');
            const [nome, cognome] = (resto.includes(',') ? resto.split(',') : [parole[0] || '', parole.slice(1).join(' ')]).map((x) => x.trim());
            if (!nome || !cognome) return { righe: [no('Servono nome e cognome: nuovo Mario Rossi M 3/4/1990')] };
            const dataNascita = nascitaScritta ? leggiNascita(nascitaScritta) : '';
            if (dataNascita === null) return { righe: [no(`«${nascitaScritta}» non è una data di nascita (gg/mm/aaaa)`)] };
            const nuovo = { id: Math.random().toString().slice(2, 8), nome, cognome, sesso, dataNascita, status: 'Attivo', visite: [] };
            const doppio = (db.pazienti || []).find((p) => normalize(nomePaziente(p)) === normalize(`${nome} ${cognome}`));
            return {
                righe: [ok(`Creato ${nome} ${cognome}, ${sesso}${dataNascita ? `, ${it(etaAl(nuovo))} anni` : ''}`), ...(doppio ? [att(`C’era già un ${nomePaziente(doppio)} (${anno(doppio)}): se è la stessa persona scrivi annulla`)] : [])],
                dice: `crea ${nome} ${cognome}, ${sesso}${dataNascita ? `, nato il ${giornoBreve(dataNascita)}` : ''}`,
                scrivi: { lista: 'pazienti', id: nuovo.id, prima: undefined, dopo: nuovo, testo: 'paziente nuovo' },
                apri: nuovo.id,
            };
        },
    },
    {
        id: 'mostra', alias: ['cat', 'info', 'chi'], gruppo: 'Paziente', uso: 'mostra', fa: 'vedere la cartella in breve',
        esegui: ({ p }) => {
            if (!p) return { righe: [no(serve)] };
            const u = corpi(p).slice(-1)[0], m = memoria(p);
            const voce = (n, v) => (String(v || '').trim() ? [r(`${n.padEnd(12)}${String(v).trim()}`)] : []);
            return {
                righe: [
                    r(nomePaziente(p).toUpperCase(), 'acc'),
                    r(`${sessoDi(p)}${etaAl(p) !== null ? `, ${etaAl(p)} anni` : ''}`),
                    ...voce('telefono', p.cellulare), ...voce('patologie', p.patologie), ...voce('farmaci', p.farmaci), ...voce('allergie', p.allergie), ...voce('obiettivo', p.obiettivo),
                    ...(u ? [r(`visita      ${giornoBreve(u.t)}${u.peso ? ` · ${it(u.peso, 1)} kg` : ''}${u.statura ? ` · ${it(u.statura)} cm` : ''}${u.mg ? ` · grasso ${it(u.mg.fm, 1)}% (${u.mg.nome})` : ''}`)] : [sotto('Nessuna visita')]),
                    ...m.appunti.slice(0, 3).map((a) => r(`nota        ${giornoBreve(a.quando)} · ${a.nota}`)),
                ],
            };
        },
    },
    // la cartella per intero; con un nome dopo vale per quella persona
    ...[
        ['esami', ['ematochimici', 'ematochimico', 'analisi', 'sangue', 'laboratorio'], 'vedere gli esami del sangue', gliEsami],
        ['misure', ['antropometria'], 'vedere tutte le misure', tutteLeMisure],
        ['note', ['appunti', 'annotazioni'], 'leggere tutte le note', tutteLeNote],
        ['tutto', ['cartella'], 'vedere tutta la cartella', tuttaLaCartella],
    ].map(([id, alias, fa, fai]) => ({
        id, alias, gruppo: 'Paziente', uso: id, fa,
        esegui: (ctx) => {
            const { p, db, arg } = ctx;
            if (id === 'misure' && Object.keys(leggiMisure(arg).misure).length) return trovaComando('misura').esegui(ctx);
            const chi = arg ? trova(arg.replace(/^(di|del|della|per)\s+/i, ''), db.pazienti || []).uno : p;
            if (!chi) return (arg && rispondiDomanda(`${id} ${arg}`, ctx)) || { righe: [no(`Di chi? Scrivi: ${id} <nome>, oppure apri prima un paziente`)] };
            return { righe: fai(chi, db), pid: chi.id, dice: `mostra ${id === 'tutto' ? 'tutta la cartella' : id} di ${nomePaziente(chi)}` };
        },
    })),
    {
        id: 'visite', alias: ['storia', 'log'], gruppo: 'Paziente', uso: 'visite', fa: 'vedere tutte le visite',
        esegui: (ctx) => rispondiVisita(chiedeVisita('visite'), ctx),
    },
    {
        id: 'visita', alias: [], gruppo: 'Paziente', uso: 'visita del 1 ottobre', fa: 'aprire una visita per data',
        esegui: (ctx) => rispondiVisita(chiedeVisita(`visita ${ctx.arg}`), ctx) || { righe: [no(`Non trovo la visita «${ctx.arg}»`), sotto('visite  per le date · poi visita del 1 ottobre')] },
    },
    {
        id: 'misura', alias: ['m', 'segna'], gruppo: 'Paziente', uso: 'misura peso 81,2 vita 88', fa: 'scrivere peso e misure di oggi',
        campi: [
            { k: 'peso', domanda: 'Peso in kg? (Invio per saltare)', vuoto: true, valida: (v) => (num(v) >= 2 && num(v) <= 350) || 'Peso non valido' },
            { k: 'altezza', domanda: 'Altezza in cm? (Invio per saltare)', vuoto: true, valida: (v) => (num(v) >= 40 && num(v) <= 230) || 'Altezza in centimetri' },
            { k: 'vita', domanda: 'Vita in cm? (Invio per saltare)', vuoto: true, valida: (v) => (num(v) >= 30 && num(v) <= 250) || 'Vita non valida' },
            { k: 'fianchi', domanda: 'Fianchi in cm? (Invio per saltare)', vuoto: true, valida: (v) => (num(v) >= 30 && num(v) <= 250) || 'Fianchi non validi' },
        ],
        componi: (v) => { const l = ['peso', 'altezza', 'vita', 'fianchi'].filter((k) => v[k]).map((k) => `${k} ${v[k]}`); return l.length ? `misura ${l.join(' ')}` : ''; },
        esegui: ({ arg, p }) => {
            if (!p) return { righe: [no(serve)] };
            const { misure, resto } = leggiMisure(arg);
            if (!Object.keys(misure).length) return { righe: [no(`Non leggo misure in «${arg}». Esempi: peso 81,2 · vita 88 · plica addome 18`)] };
            return scriviMisure(p, misure, resto);
        },
    },
    {
        id: 'nota', alias: ['echo'], gruppo: 'Paziente', uso: 'nota <testo>', fa: 'scrivere un appunto',
        campi: [{ k: 'testo', domanda: 'Che cosa scrivo?' }],
        componi: (v) => `nota ${v.testo}`,
        esegui: ({ arg, p }) => (p
            ? { righe: [ok(`Nota scritta per ${nomePaziente(p)}`)], dice: `scrive la nota «${arg}»`, scrivi: suPaziente(p, salvaAppunto(p, arg), 'nota') }
            : { righe: [no(serve)] }),
    },
    {
        id: 'piani', alias: ['dieta'], gruppo: 'Paziente', uso: 'piani', fa: 'vedere le diete',
        esegui: ({ p }) => {
            if (!p) return { righe: [no(serve)] };
            const l = pianiDieta(p).slice(-8).reverse();
            return { righe: l.length ? tabella([['data', 'piano', 'kcal', ''], ...l.map((x) => [giornoBreve(x.t), nomePiano(x), x.kcal ? it(x.kcal) : '—', x.bozza ? 'bozza' : ''])]) : [sotto('Nessun piano alimentare')] };
        },
    },
    {
        id: 'schede', alias: ['allenamento'], gruppo: 'Paziente', uso: 'schede', fa: 'vedere le schede di allenamento',
        esegui: ({ p }) => {
            if (!p) return { righe: [no(serve)] };
            const l = schedeDi(p).slice(-8).reverse();
            return { righe: l.length ? tabella([['data', 'scheda', 'settimane', ''], ...l.map((x) => [giornoBreve(x.t), nomeScheda(x), (x.weeks || []).length, x.bozza ? 'bozza' : ''])]) : [sotto('Nessuna scheda')] };
        },
    },
    {
        id: 'agenda', alias: ['cal'], gruppo: 'Agenda', uso: 'agenda [giorni]', fa: 'vedere gli appuntamenti',
        esegui: ({ arg, db }) => {
            const n = Math.min(Math.max(parseInt(arg, 10) || 7, 1), 365);
            const da = fromKey(dateKey(new Date())), fino = addDays(da, n);
            const l = (db.agenda || []).filter((a) => a.stato !== 'annullato' && startOf(a) >= da && startOf(a) < fino).sort((a, b) => startOf(a) - startOf(b));
            return {
                righe: l.length
                    ? tabella([['giorno', 'ora', 'chi', 'tipo', 'min'], ...l.map((a) => [startOf(a).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' }), a.start.slice(11, 16), patientName(db, a.pid) || a.titolo || '—', tipoOf(a.tipo).label, a.dur || 30])])
                    : [sotto(`Nessun appuntamento nei prossimi ${n} giorni`)],
            };
        },
    },
    {
        id: 'prenota', alias: ['app'], gruppo: 'Agenda', uso: 'prenota <giorno> <ora> [prima|controllo] [minuti]', fa: 'fissare un appuntamento',
        campi: [
            { k: 'giorno', domanda: 'Che giorno? (domani, lunedì, 12/01)', valida: (v) => !!leggiData(v) || 'Non è un giorno: domani, lunedì, 12/01' },
            { k: 'ora', domanda: 'A che ora? (15 o 15:30)', valida: (v) => !!leggiOra(v) || 'Ora non valida' },
            { k: 'tipo', domanda: 'Prima visita o controllo? (Invio = controllo)', vuoto: true, valida: (v) => /^(prima|controllo|altro)$/i.test(v) || 'Scrivi prima, controllo o altro' },
        ],
        componi: (v) => `prenota ${v.giorno} ${v.ora} ${v.tipo || ''}`.trim(),
        esegui: ({ arg, p, db }) => {
            if (!p) return { righe: [no(serve)] };
            const [giorno = '', ora = '', ...altro] = arg.split(/\s+/);
            const g = leggiData(giorno), o = leggiOra(ora);
            if (!g || !o) return { righe: [no('Scrivi: prenota domani 15:30 controllo')] };
            const imp = agendaSettings(db.utente);
            const tipo = altro.map((x) => x.toLowerCase()).find((x) => ['prima', 'controllo', 'altro'].includes(x)) || 'controllo';
            const dur = Number(altro.find((x) => /^\d{1,3}$/.test(x))) || defaultDur(tipo, imp);
            const a = { id: newApptId(), start: `${g}T${o}`, dur, pid: p.id, titolo: '', tipo, luogo: '', note: '', stato: 'confermato' };
            const scontri = conflictsWith(db.agenda || [], a);
            const quando = `${startOf(a).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })} alle ${o}`;
            return {
                righe: [ok(`${tipoOf(tipo).label} di ${nomePaziente(p)}: ${quando}, ${dur} minuti`),
                    ...scontri.map((x) => att(`Si sovrappone a ${patientName(db, x.pid) || x.titolo || 'un altro appuntamento'} delle ${x.start.slice(11, 16)}`)),
                    ...(outsideHours(imp, a) ? [att('È fuori dagli orari di studio')] : []), sotto('annulla  per toglierlo')],
                dice: `prenota ${quando}${scontri.length ? ' (si sovrappone!)' : ''}`,
                scrivi: { lista: 'agenda', id: a.id, prima: undefined, dopo: a, testo: 'appuntamento' },
            };
        },
    },
    {
        id: 'massimale', alias: ['1rm'], gruppo: 'Calcoli', uso: 'massimale 80x5', fa: 'calcolare il massimale (1RM)',
        campi: [{ k: 'serie', domanda: 'Carico per ripetizioni? (es. 80x5)' }],
        componi: (v) => `massimale ${v.serie}`,
        esegui: ({ arg }) => {
            const m = arg.match(/(\d+(?:[.,]\d+)?)\s*(?:kg)?\s*[x×*]\s*(\d{1,2})/i);
            const righe = m ? righe1RM(num(m[1]), num(m[2])) : [no('Scrivi: massimale 80x5')];
            return { righe, dice: m ? righe[0].t : undefined };
        },
    },
    { id: 'annulla', alias: ['undo'], gruppo: 'Archivio', uso: 'annulla', fa: 'tornare indietro di una modifica', esegui: () => ({ righe: [], azione: 'annulla' }) },
    { id: 'salva', alias: ['save'], gruppo: 'Archivio', uso: 'salva', fa: 'salvare l’archivio', esegui: () => ({ righe: [], azione: 'salva', dice: 'salva il file archivio' }) },
    {
        id: 'ai', nascosto: true, alias: [], gruppo: 'AI esterna', uso: 'ai <domanda>', fa: 'domanda di studio a ChatGPT, Claude o Gemini (copia e incolla)',
        campi: [{ k: 'testo', domanda: 'Che cosa vuoi chiedere? (senza nomi, numeri o dati di salute)' }],
        componi: (v) => `ai ${v.testo}`,
        esegui: ({ arg, p }) => {
            if (normalize(arg) === 'paziente') return p ? { righe: [sotto('Apro URBIOS AI sul paziente')], azione: 'ai-paziente', dice: `lavora con l’AI su ${nomePaziente(p)}` } : { righe: [no(serve)] };
            const m = arg.match(/^riscrivi\s+([\s\S]+)/i);
            return { righe: [], azione: 'ai', ai: { uso: m ? 'testo' : 'studio', testo: m ? m[1] : arg }, dice: m ? 'prepara il testo da far riscrivere' : 'prepara la domanda per l’AI' };
        },
    },
    {
        id: 'colori', alias: ['tema', 'font', 'carattere', 'aspetto'], gruppo: 'Schermo', uso: 'colori', fa: 'cambiare colori e carattere',
        esegui: ({ arg }) => {
            const trovato = Object.entries(TEMI).find(([id, t]) => normalize(arg) === id || normalize(arg) === normalize(t.nome));
            if (trovato) return { righe: [ok(`Colori: ${trovato[1].nome}`)], azione: 'stile', stile: { tema: trovato[0], colori: {} }, dice: `usa il tema ${trovato[1].nome}` };
            if (arg) return { righe: [no(`Nessun tema «${arg}»`), sotto(Object.keys(TEMI).join(' · '))] };
            return { righe: [], azione: 'colori', dice: 'apre colori e carattere' };
        },
    },
    {
        id: 'tasti', alias: ['scorciatoie', 'tastiera'], gruppo: 'Schermo', uso: 'tasti', fa: 'vedere le scorciatoie da tastiera',
        esegui: () => ({
            righe: tabella([['tasto', 'che cosa fa'], ['↑ ↓ ← →', 'scegliere fra le cose sullo schermo o fra i suggerimenti'], ['Tab / Maiusc+Tab', 'completare; con la riga vuota, scelta dopo / prima'], ['Invio', 'eseguire la riga o la scelta'], ['Esc', 'lasciare la scelta o la domanda'], ['↑ ↓ dopo Esc', 'ripetere i comandi di prima'], ['Pag su / Pag giù', 'scorrere lo schermo'], ['Ctrl+L', 'svuotare lo schermo'], ['Ctrl+U', 'cancellare la riga'], ['Ctrl+C', 'interrompere'], ['Ctrl+Z (riga vuota)', 'annullare l’ultima modifica'], ['Alt+T', 'aprire un altro terminale'], ['Alt+1 … Alt+9', 'passare a un terminale'], ['Alt+W', 'chiudere il terminale']]),
        }),
    },
    {
        id: 'terminale', alias: ['tab', 'finestra'], gruppo: 'Schermo', uso: 'terminale [nome]', fa: 'aprire un altro terminale',
        esegui: ({ arg, db }) => {
            const fai = (terminale, dice) => ({ righe: [], azione: 'terminale', terminale, dice });
            if (/^chiudi$/i.test(arg)) return fai({ chiudi: true }, 'chiude questo terminale');
            if (/^\d$/.test(arg)) return fai({ vai: +arg }, `passa al terminale ${arg}`);
            if (!arg || /^nuovo$/i.test(arg)) return fai({ nuovo: true }, 'apre un altro terminale');
            const t = trova(arg, db.pazienti || []);
            if (t.uno) return fai({ nuovo: true, pid: t.uno.id }, `apre un altro terminale su ${nomePaziente(t.uno)}`);
            return { righe: [no(t.lista.length ? `Più di uno con «${arg}»: apri quello giusto, poi scrivi terminale` : `Nessun paziente per «${arg}»`)] };
        },
    },
    { id: 'pulisci', alias: ['clear', 'cls'], gruppo: 'Schermo', uso: 'pulisci', fa: 'svuotare lo schermo', esegui: () => ({ righe: [], azione: 'pulisci' }) },
    ...COMANDI_STUDIO,
    { id: 'esci', alias: ['exit', 'quit'], gruppo: 'Schermo', uso: 'esci', fa: 'chiudere l’archivio',
        // «esci da …» qualcos’altro non deve chiudere tutto per sbaglio
        esegui: ({ arg }) => (!arg || /^((da|dal) |dall[’'] ?)?(urbios|programma|archivio|terminale|hacker ?mode)$/i.test(arg)
            ? { righe: [], azione: 'esci' }
            : { righe: [no(`Non esco: «${arg}» non lo riconosco`), sotto('apri <nome>  cambia paziente · chiudi  lo lascia · esci  da solo chiude l’archivio')] }),
    },
];

// in vista: elenco, pannello e suggerimenti. I nascosti funzionano solo per chi li scrive
export const VISIBILI = COMANDI.filter((c) => !c.nascosto);
const veri = VISIBILI.filter((c) => !c.soloElenco);
export const trovaComando = (nome) => { const n = String(nome).toLowerCase(); return COMANDI.find((c) => !c.soloElenco && (c.id === n || c.alias.includes(n))) || null; };

// parole che si scrivono parlando e non sono né misure né nota
const RIEMPITIVI = /\b(segna|registra|aggiungi|scrivi|metti)\b/gi;

// un refuso nel nome di un comando che legge soltanto ("emtaochimici"): si esegue, dicendo come è stato letto
const LEGGONO = ['esami', 'misure', 'note', 'tutto', 'visite', 'mostra', 'aiuto', 'domande', 'agenda', 'pazienti', 'piani', 'schede'];
const quasi = (nome, ctx) => {
    const w = normalize(nome);
    if (w.length < 5 || trova(w, ctx.db.pazienti || []).uno) return null;
    const max = w.length >= 9 ? 2 : 1;
    let meglio = null, d = max + 1;
    LEGGONO.map(trovaComando).forEach((c) => [c.id, ...c.alias].forEach((a) => { const x = a.length >= 5 ? distanza(w, a, max) : d; if (x < d) { d = x; meglio = { c, parola: a }; } }));
    return meglio;
};

// riga → { righe, dice?, scrivi?, apri?, scelte?, azione?, ai?, guida? }
export const esegui = (riga, ctx) => {
    const t = String(riga || '').trim().replace(/^\//, '');
    if (!t) return { righe: [] };
    // un alias scritto da te vale come il comando intero (una volta sola: niente giri)
    const [testa, ...coda] = t.split(' ');
    const alias = !ctx.senzaAlias && ctx.db.terminale?.alias?.[testa.toLowerCase()];
    if (alias) return esegui([alias, ...coda].join(' '), { ...ctx, senzaAlias: true });
    // «nuovo terminale», «apri Pino in un altro terminale»: prima di «nuovo», che creerebbe un paziente
    if (/^(apri |crea |fai )?(un )?(altro|nuovo) terminale$/i.test(t)) return esegui('terminale', ctx);
    if (/^chiudi (il |questo )?terminale$/i.test(t)) return esegui('terminale chiudi', ctx);
    const altrove = t.match(/^(?:apri )?(.+?) in un (?:altro|nuovo) terminale$/i);
    if (altrove) return esegui(`terminale ${altrove[1]}`, ctx);
    if (/^(apri |fai |crea |inizia )?(una )?nuova visita$/i.test(t)) return esegui('misura', ctx);
    // «esci da Pino» lascia il paziente, non il terminale; «passa a Giulia» cambia
    const cambio = cambioPaziente(t, (n) => { const r = trova(n, ctx.db.pazienti || []); return !!(n && (r.uno || r.lista.length)); });
    if (cambio) return esegui(cambio, ctx);
    // i comandi scritti per intero che fanno qualcosa (azioni/); «nota …» e «ai …» restano testo libero
    const fatta = !/^(nota (?!(appuntamento|fattura|ultima|della visita|sulla visita|visita|del|dieta|al piano|esercizio|all|(?:della |alla )?(?:settimana|seduta) ))|echo |ai )/i.test(t) && azione(t, ctx);
    if (fatta) return fatta.riscrivi ? esegui(fatta.riscrivi, ctx) : fatta;
    // «apri visita del 1 ottobre», «visite di Giulia»: prima di «apri», che la leggerebbe come un nome
    const visita = chiedeVisita(t);
    const risposta1 = visita && rispondiVisita(visita, ctx);
    if (risposta1) return risposta1;
    // «alimento pane», «cerca 333 1234567»: comandi scritti per intero, non frasi da interpretare
    const [primo] = t.split(/\s+/);
    const diretto = !t.endsWith('?') && !!trovaComando(primo)?.diretto?.(t.slice(primo.length).trim());
    const domanda = !diretto && isDomanda(t);
    if (!diretto && (domanda || isRichiesta(t, ctx))) {
        const risposta = rispondiDomanda(t, ctx);
        if (risposta) return risposta;
    }
    const [, nome, arg = ''] = (domanda ? t.replace(/[?\s]+$/, '') || t : t).match(/^(\S+)(?:\s+([\s\S]*))?$/);
    if (nome === '..' || (nome.toLowerCase() === 'cd' && arg === '..')) return esegui('chiudi', ctx);

    const storto = !trovaComando(nome) && (!arg.trim() || trova(arg.replace(/^(di|del|della|per)\s+/i, ''), ctx.db.pazienti || []).uno) && quasi(nome, ctx);
    if (storto) {
        const giusto = esegui([storto.c.id, arg].join(' ').trim(), ctx);
        return { ...giusto, righe: [sotto(`Ho letto «${nome}» come «${storto.parola}»`), ...giusto.righe] };
    }
    const c = trovaComando(nome);
    const parlato = c && arg.trim() && ((c.id === 'agenda' && !/^\d+$/.test(arg.trim())) || (['pazienti', 'massimale'].includes(c.id) && /\s/.test(arg.trim())) || ['visite', 'piani', 'schede'].includes(c.id));
    if (parlato) {
        const risposta = rispondiDomanda(t, ctx);
        if (risposta) return risposta;
    }
    if (c) {
        if (!arg.trim() && c.campi) {
            const serveP = ['misura', 'nota', 'prenota'].includes(c.id);
            if (serveP && !ctx.p) return { righe: [no(serve)] };
            return { righe: [], guida: c.id, dice: `ti chiedo quello che manca per «${c.id}»` };
        }
        return c.esegui({ ...ctx, arg: arg.trim() });
    }

    if (ctx.ultimo?.attesa && !trovaComando(t)) {
        const detto = trova(t.replace(/^(di|per)\s+/i, ''), ctx.db.pazienti || []);
        const ripresa = detto.uno && riprendi(detto.uno, ctx);
        if (ripresa) return ripresa;
    }

    if (/^\d{1,2}$/.test(t) && ctx.scelte?.[+t - 1]) return esegui(`apri ${t}`, ctx);

    if (domanda) return { righe: [no('Questa domanda non la so ancora'), sotto('domande  per vedere cosa puoi chiedere')], sconosciuto: true };

    // misure scritte da sole
    const chiede = /\b(chi|quant\w*|pazienti|sopra|sotto|oltre|piu di|più di|meno di|bmi \d)\b/i.test(t);
    if (chiede) { const risposta = rispondiDomanda(t, ctx); if (risposta) return risposta; }
    const { misure, resto } = chiede ? { misure: {} } : leggiMisure(t.replace(RIEMPITIVI, ' ').trim());
    if (Object.keys(misure).length) return ctx.p ? scriviMisure(ctx.p, misure, resto) : { righe: [no(serve)] };

    // il nome di un paziente apre il paziente
    const n = trova(t, ctx.db.pazienti || []);
    if (n.uno && t.length > 2) return esegui(`apri ${t}`, ctx);

    const detta = rispondiDomanda(t, ctx);
    if (detta) return detta;

    const vicino = cerca(nome, { voci: veri.map((x) => ({ id: x.id, nome: x.id, altri: x.alias })) }).find((x) => x.tipo === 'azione');
    // un nome che in archivio non c'è
    if (!vicino && /^[a-zà-ù'’ ]{3,}$/i.test(t) && t.split(/\s+/).length <= 3 && !trova(t, ctx.db.pazienti || []).lista?.length) return { righe: [no(`In archivio non c’è nessun paziente «${t}», e non è un comando`), sotto('pazienti per l’elenco · nuovo <nome> <cognome> per inserirlo · aiuto per i comandi')], sconosciuto: true };
    return { righe: [no(`Non conosco «${nome}»`), sotto(vicino ? `Forse: ${vicino.id}` : 'aiuto  per i comandi · domande  per chiedere a parole')], sconosciuto: true };
};

// suggerimenti mentre si scrive: [{ riga, nome, spiega }]
export const completa = (riga, { db, p }) => {
    const t = riga.replace(/^\//, '');
    if (!t.trim()) {
        const inizio = p ? ['misure', 'esami', 'note', 'misura', 'nota', 'prenota', 'chiudi'] : ['pazienti', 'apri', 'nuovo', 'agenda', 'domande', 'aiuto'];
        return inizio.map((id) => ({ riga: id, nome: id, spiega: trovaComando(id).fa }));
    }
    if (p && /^(apri |mostra )?(la )?visita( del)? ?$/i.test(t)) return proposteVisite(p);
    const m = t.match(/^(apri|cd|pazienti|ls)\s+(.*)$/i);
    if (m) {
        // due omonimi: una proposta sola, e Invio mostra le schede
        const perNome = new Map();
        filtraPazienti(m[2], db.pazienti || []).forEach((x) => perNome.set(nomePaziente(x), perNome.has(nomePaziente(x)) ? 'più di uno' : anno(x)));
        return [...perNome].slice(0, 6).map(([nome, spiega]) => ({ riga: `apri ${nome}`, nome, spiega }));
    }
    const esempi = suggerisciDomande(t, { db, p });
    if (esempi.length) return esempi;
    const lunghi = proposte(t);
    if (/\s/.test(t)) return lunghi;
    const q = t.toLowerCase();
    const com = VISIBILI.filter((c) => c.id.startsWith(q) || c.alias?.some((a) => a.startsWith(q) && q.length > 1)).map((c) => ({ riga: c.id, nome: c.id, spiega: c.fa }));
    const paz = q.length > 1 ? filtraPazienti(t, db.pazienti || []).slice(0, 4).map((x) => ({ riga: `apri ${nomePaziente(x)}`, nome: nomePaziente(x), spiega: 'paziente' })) : [];
    return [...com, ...paz, ...lunghi.filter((x) => !com.some((y) => y.riga === x.riga))].slice(0, 7);
};
