// Hacker mode — domande su un paziente solo. Solo lettura, solo fatti: nessun giudizio sui valori.
import { etaAl, segno, sessoDi } from '../../rotta/logic/base';
import { memoria } from '../../rotta/logic/memoria';
import { nomePiano, pianiDieta, mediaGiorni } from '../../rotta/logic/dieta';
import { nomeScheda, schedeDi } from '../../rotta/logic/scheda';
import { riassunto } from '../../rotta/logic/elenco';
import { getMassimali } from '../../components/patient/training/logic/trainingModel';
import { allInvoices, computeTotals, euro } from '../../invoices/invoiceLogic';
import { MISURA } from './misure';
import { gliEsami, tuttaLaCartella, tutteLeMisure, tutteLeNote } from './cartella';
import { NON_VALUTA, nonRisponde } from './limiti';
import { nomeIgnoto, nonInArchivio } from './nomi';
import { elencoPazienti } from '../anagrafica';
import { attivi, corpi, elenco, giornoBreve, it, nel, no, nomePaziente, ok, quandoApp, quanti, r, sotto, startOf, tabella, ultimaVisita } from './comune';

// quella nominata, altrimenti l'aperta, altrimenti l'ultima di cui si è parlato
const uno = (fai) => (c) => {
    // fra omonimi vale quello aperto; se nessuno lo è, si vedono le schede per aprire quello giusto
    const aperto = c.chi.find((x) => x.id === c.p?.id);
    if (c.chi.length > 1 && !aperto) return { righe: [r('Più di uno: apri quello giusto e rifai la domanda', 'warn'), ...elencoPazienti(c.chi.slice(0, 9), c.db)], scelte: c.chi.slice(0, 9).map((x) => x.id) };
    const ignoto = !c.chi.length && nomeIgnoto(c);
    if (ignoto) return { righe: nonInArchivio(ignoto), attesa: true };
    const p = aperto || c.chi[0] || c.p || (c.db.pazienti || []).find((x) => x.id === c.ultimo?.pid);
    if (!p) return { righe: [no('Di chi? Scrivi il nome')], attesa: true };
    return { righe: [].concat(fai(p, c, nomePaziente(p))), pid: p.id };
};
// vale per una persona se è nominata, o se non si sta chiedendo di "chi" in generale
const singolo = (c) => c.chi.length > 0 || !c.collettivo;
const regola = (id, se, fai) => ({ id, se: (c) => singolo(c) && se(c), fai: uno(fai) });
const ha = (re) => (c) => re.test(c.t);
const dati = (id, re, fai) => ({ id, se: (c) => (singolo(c) || (c.p && !/\b(pazienti|uomini|donne|maschi|femmine)\b/.test(c.t))) && re.test(c.t), fai: uno(fai) });
const campo = (id, re, chiave, titolo, nullo = 'non scritto in cartella') => regola(id, ha(re), (p, c, n) => r(`${n} · ${titolo}: ${(typeof chiave === 'function' ? chiave(p) : p[chiave]) || nullo}`));

const fmt = (m, v) => (typeof v === 'number' ? `${it(v, m.dec)}${m.u === '%' ? '%' : m.u ? ` ${m.u}` : ''}` : `${v}${m.u && m.id === 'pressione' ? ' mmHg' : ''}`);

// una grandezza: ultima, iniziale, di un periodo, minima, massima, nel tempo o in differenza
const misura = (p, c, n) => {
    const m = c.mis;
    const l = corpi(p);
    if (!l.length) return sotto(`${n} non ha visite`);
    if (m.id === 'pliche') {
        const u = [...l].reverse().find((x) => Object.keys(x.sue).some((k) => k.startsWith('pl_')));
        return u ? [ok(`${n} · pliche del ${giornoBreve(u.t)} (mm)`), ...tabella([['sito', 'mm'], ...Object.entries(u.sue).filter(([k]) => k.startsWith('pl_')).map(([k, v]) => [k.slice(3), it(v, 1)])])] : sotto(`${n}: nessuna plica misurata`);
    }
    const s = l.map((x) => [x.t, m.val(x), m.come?.(x)]).filter(([, v]) => v !== null && v !== undefined && v !== '' && v !== 0);
    if (!s.length) return sotto(`${n}: ${m.nome} mai registrato`);
    const riga = ([t, v, met], quale = '') => r(`${n} · ${m.nome}${quale} ${fmt(m, v)} (${giornoBreve(t)})${met ? ` · ${met}` : ''}`);
    const numerica = s.every(([, v]) => typeof v === 'number');
    const diff = (a, b) => [riga(a, ' prima'), riga(b, ' dopo'), ...(numerica ? [ok(`differenza ${segno(b[1] - a[1], m.dec)} ${m.u === '%' ? 'punti' : m.u}`.trim())] : [])];
    if (/\b(storico|storia|nel tempo|andamento|tutti|tutte|evoluzione|grafico|serie)\b/.test(c.t)) return [ok(`${n} · ${m.nome} nel tempo`), ...tabella([['data', m.nome], ...s.slice(-12).reverse().map(([t, v]) => [giornoBreve(t), fmt(m, v)])]), ...[...new Set(s.slice(-12).map((x) => x[2]).filter(Boolean))].map((t) => sotto(t))];
    if (/\b(rispetto|dall ultima|dalla scorsa|dall ultimo controllo|dalla volta scorsa|ultima volta)\b/.test(c.t) && /\b(rispetto|dall|dalla|differenza|cambia\w*|perso|preso|variazione|sceso|salito)\b/.test(c.t)) return s.length > 1 ? diff(s[s.length - 2], s[s.length - 1]) : sotto(`${n}: una sola misura di ${m.nome}`);
    if (/\b(perso|persi|preso|presi|cambia\w*|differenza|variazione|sceso|scesa|salito|salita|calato|calata|aumentato|aumentata|diminuit\w*|dimagrit\w*|ingrassat\w*|progressi|come va|come sta)\b/.test(c.t)) {
        const da = c.per?.giorni ? s.find(([t]) => t >= c.per.da.getTime()) || s[0] : s[0];
        return s.length > 1 && da !== s[s.length - 1] ? diff(da, s[s.length - 1]) : sotto(`${n}: servono due misure di ${m.nome}`);
    }
    if (numerica && /\b(minimo|minima|piu basso|piu bassa|meno)\b/.test(c.t)) return riga(s.reduce((a, b) => (b[1] < a[1] ? b : a)), ' minimo');
    if (numerica && /\b(massimo|massima|piu alto|piu alta)\b/.test(c.t) && m.id !== 'pressione') return riga(s.reduce((a, b) => (b[1] > a[1] ? b : a)), ' massimo');
    if (/\b(iniziale|inizio|partenza|partiva|prima visita|la prima volta|all inizio)\b/.test(c.t)) return riga(s[0], ' all’inizio');
    if (c.per && /\b(pesava|era|aveva|misurava|a|nel|il)\b/.test(c.t)) {
        const dentro = s.filter(([t]) => nel(t, c.per));
        const x = dentro[dentro.length - 1] || [...s].reverse().find(([t]) => t < c.per.a.getTime());
        return x ? riga(x, dentro.length ? '' : ' (ultimo valore prima)') : sotto(`${n}: nessuna misura ${c.per.detto}`);
    }
    return riga(s[s.length - 1]);
};

const trend = (p, c, n) => {
    const l = corpi(p);
    const metodi = [...new Set(['grasso', 'magra'].flatMap((id) => l.map((x) => (MISURA(id).val(x) > 0 ? MISURA(id).come(x) : null))).filter(Boolean))];
    const righe = ['peso', 'vita', 'fianchi', 'grasso', 'magra'].flatMap((id) => {
        const m = MISURA(id);
        const s = l.filter((x) => m.val(x) > 0);
        if (s.length < 2) return [];
        const a = s[0], b = s[s.length - 1];
        return [[m.nome, `${it(m.val(a), 1)} (${giornoBreve(a.t)})`, `${it(m.val(b), 1)} (${giornoBreve(b.t)})`, `${segno(m.val(b) - m.val(a))} ${m.u === '%' ? 'punti' : m.u}`]];
    });
    return righe.length ? [ok(`${n}, dalla prima all’ultima misura`), ...tabella([['misura', 'prima', 'ultima', 'differenza'], ...righe]), ...metodi.map((t) => sotto(t))] : sotto(`${n}: servono almeno due visite per un confronto`);
};

// ---- dieta ----
const piano = (p) => { const l = pianiDieta(p).filter((x) => !x.bozza); return l[l.length - 1] || null; };
const PASTI = /\b(colazione|spuntino|merenda|pranzo|cena)\b/;
const dieta = (p, c, n) => {
    const x = piano(p);
    if (!x) return sotto(`${n} non ha un piano alimentare`);
    const pasto = c.t.match(PASTI)?.[1];
    if (pasto || /\b(mangia|cibi|alimenti)\b/.test(c.t)) {
        const g = x.giorni[0];
        const pasti = (g?.meals || []).filter((m) => !pasto || m.title.toLowerCase().includes(pasto === 'merenda' ? 'spuntino' : pasto));
        return [ok(`${n} · ${g?.title || nomePiano(x)}`), ...pasti.flatMap((m) => [r(m.title.toUpperCase(), 'acc'), ...(m.items || []).map((i) => r(`  ${i.name}${i.weight ? `, ${it(i.weight)} g` : ''}`))]), ...(x.giorni.length > 1 ? [sotto(`Primo di ${x.giorni.length} giorni`)] : [])];
    }
    if (/\b(integrator\w*)\b/.test(c.t)) return x.integratori.length ? [ok(`${n} · integratori nel piano`), ...x.integratori.map((s) => r(`${s.name}${s.dose ? `, ${s.dose}` : ''}${s.when ? ` · ${s.when}` : ''}`))] : sotto(`${n}: nessun integratore nel piano`);
    if (/\b(indicazioni|raccomandazioni|regole|acqua|bere)\b/.test(c.t)) return x.indicazioni.length ? [ok(`${n} · indicazioni del piano`), ...x.indicazioni.map((t) => r(typeof t === 'string' ? t : t.text || ''))] : sotto(`${n}: nessuna indicazione nel piano`);
    if (/\b(proteine|carboidrati|carbo|grassi|lipidi|macro\w*)\b/.test(c.t)) {
        const m = mediaGiorni(x.giorni);
        return [ok(`${n} · ${nomePiano(x)}`), ...(x.macro ? [r(`obiettivo: carboidrati ${x.macro.c}%, proteine ${x.macro.p}%, grassi ${x.macro.f}%`)] : []), ...(m ? [r(`nei piatti, media al giorno: carboidrati ${it(m.c)} g, proteine ${it(m.p)} g, grassi ${it(m.f)} g`)] : [])];
    }
    return [r(`${n} · ${nomePiano(x)}${x.kcal ? `, ${it(x.kcal)} kcal` : ''}, dal ${giornoBreve(x.t)}`), sotto('prova: cosa mangia a pranzo? · quante proteine?')];
};

// ---- scheda ----
const scheda = (p, c, n) => {
    const l = schedeDi(p).filter((x) => !x.bozza && !x.vuota), x = l[l.length - 1];
    if (/\b(massimal\w*|1rm|panca|squat|stacco)\b/.test(c.t)) {
        const tutti = Object.values(getMassimali(p));
        const uno1 = tutti.filter((m) => c.t.split(' ').some((w) => w.length > 3 && m.name.toLowerCase().includes(w)));
        const mostra = uno1.length ? uno1 : tutti;
        return mostra.length ? [ok(`${n} · massimali`), ...tabella([['esercizio', 'kg', 'dal'], ...mostra.map((m) => [m.name, it(m.kg, 1), m.date ? giornoBreve(m.date) : '—'])])] : sotto(`${n}: nessun massimale salvato`);
    }
    if (!x) return sotto(`${n} non ha una scheda di allenamento`);
    const giorni = x.weeks[0]?.days || [];
    if (/\b(esercizi|cosa fa|che fa)\b/.test(c.t)) return [ok(`${n} · ${nomeScheda(x)}, ${x.weeks[0]?.title || 'prima settimana'}`), ...giorni.flatMap((d) => [r(d.title, 'acc'), ...(d.exercises || []).map((e) => r(`  ${e.name} · ${(e.sets || []).length} serie`))])];
    if (/\b(quante volte|quanti giorni|sedute|frequenza|a settimana)\b/.test(c.t)) return r(`${n}: ${quanti(giorni.length, 'seduta', 'sedute')} a settimana (${giorni.map((d) => d.title).join(', ')})`);
    if (/\b(scade|finisce|termina|fine|scadenza|dura|durata)\b/.test(c.t)) return r(`${n}: ${x.weeks.length} settimane dal ${giornoBreve(x.t)}, fino al ${giornoBreve(x.t + x.weeks.length * 7 * 86400000)}`);
    return [r(`${n} · ${nomeScheda(x)}, ${x.weeks.length} settimane, dal ${giornoBreve(x.t)}`), sotto('prova: che esercizi fa? · quante volte si allena?')];
};

// ---- agenda di uno ----
const appuntamentiDi = (p, c, n) => {
    const tutti = attivi(c.db).filter((a) => a.pid === p.id), ora = new Date();
    if (/\b(passat\w*|precedenti|gia fatti|storico|quante volte|avuto|saltat\w*|annullat\w*)\b/.test(c.t)) {
        const l = (c.db.agenda || []).filter((a) => a.pid === p.id && startOf(a) < ora).sort((a, b) => startOf(b) - startOf(a));
        return l.length ? [ok(`${n} · appuntamenti passati`), ...tabella([['quando', 'stato'], ...l.slice(0, 10).map((a) => [quandoApp(a), a.stato])])] : sotto(`${n}: nessun appuntamento passato`);
    }
    const l = tutti.filter((a) => startOf(a) > ora);
    return l.length ? [ok(`${n}: ${quandoApp(l[0])}`), ...l.slice(1, 4).map((a) => r(`poi ${quandoApp(a)}`))] : [sotto(`${n} non ha appuntamenti in programma`), sotto(`apri ${n}, poi prenota`)];
};

const fatture = (p, c, n) => {
    const l = allInvoices(c.db).filter((x) => x.patient.id === p.id && x.inv.stato !== 'annullata');
    return l.length ? [ok(`${n} · fatture`), ...tabella([['data', 'totale', 'stato'], ...l.slice(0, 10).map((x) => [giornoBreve(x.inv.data), euro(computeTotals(x.inv).totale), x.inv.stato === 'pagata' ? 'pagata' : 'da incassare'])])] : sotto(`${n}: nessuna fattura`);
};

// prima di tutto: ciò a cui URBIOS non risponde. Al massimo ripete il dato nominato, senza commento
export const GIUDIZIO = {
    id: 'giudizio',
    se: (c) => nonRisponde(c.t) || nonRisponde(c.grezzo),
    fai: (c) => {
        const p = c.chi[0] || c.p || (c.db.pazienti || []).find((x) => x.id === c.ultimo?.pid);
        const n = p && nomePaziente(p);
        const righe = [r(NON_VALUTA, 'warn')];
        if (p && c.mis) righe.push(...[].concat(misura(p, { ...c, t: c.mis.nome, per: null }, n)));
        righe.push(sotto(p ? `Puoi leggere ciò che hai scritto: misure di ${n} · patologie di ${n} · allergie di ${n}` : 'Puoi cercare con un numero scelto da te: chi pesa più di 90 kg'));
        return { righe, pid: p?.id };
    },
};

export const PERSONA = [
    campo('codicefiscale', /\bcodice fiscale\b/, 'cf', 'codice fiscale'),
    campo('email', /\bemail\b/, 'email', 'email'),
    campo('telefono', /\btelefono\b|\b(come|dove) (lo|la) (chiamo|contatto)\b/, (p) => p.cellulare || p.telefono, 'telefono', 'non scritto'),
    campo('indirizzo', /\b(indirizzo|abita|vive|residen\w*|citta|di dove)\b/, (p) => [p.indirizzo, p.cap, p.citta].filter(Boolean).join(', '), 'indirizzo'),
    campo('lavoro', /\b(lavoro|lavora|occupa)\b/, 'professione', 'lavoro'),
    campo('obiettivo', /\b(obiettivo|vuole (ottenere|fare|raggiungere|perdere)|perche viene|motivo)\b/, 'obiettivo', 'obiettivo'),
    campo('allergie', /\b(allergie|intolleranze|evitare)\b/, 'allergie', 'allergie e intolleranze scritte in cartella', 'nessuna'),
    campo('patologie', /\b(patologie|soffre|diabet\w*|ipertes\w*|celiac\w*)\b/, 'patologie', 'patologie scritte in cartella', 'nessuna'),
    regola('integratori-dieta', ha(/\bintegrator\w*/), (p, c, n) => (piano(p)?.integratori.length ? dieta(p, c, n) : r(`${n} · farmaci e integratori: ${p.farmaci || 'nessuno scritto in cartella'}`))),
    campo('farmaci', /\b(farmaci|assume|assumendo|prende)\b(?!.*\b(kg|peso)\b)/, 'farmaci', 'farmaci scritti in cartella', 'nessuno'),
    campo('familiarita', /\b(familiar\w*|genitori|in famiglia)\b/, 'anamnesi_familiare', 'anamnesi familiare'),
    campo('attivita', /\b(sport|attivita fisica|sedentari\w*|si muove)\b/, (p) => ultimaVisita(p)?.v.dettagli?.Attivita_Fisica, 'attività fisica'),
    campo('statocivile', /\b(stato civile|sposat\w*|coniugat\w*|celibe|nubile)\b/, 'statoCivile', 'stato civile'),
    campo('luogonascita', /\b(dove e nat\w|luogo di nascita)\b/, 'luogoNascita', 'nato a'),
    regola('compleanno', ha(/\b(compleanno|compie|quando e nat\w|data di nascita)\b/), (p, c, n) => r(p.dataNascita ? `${n}: ${sessoDi(p) === 'F' ? 'nata' : 'nato'} il ${giornoBreve(p.dataNascita)}${etaAl(p) !== null ? `, ${etaAl(p)} anni` : ''}` : `${n}: data di nascita non scritta`)),
    regola('eta', (c) => /\b(anni ha|quanti anni|eta|nat[oa])\b/.test(c.t) && !/\bda quanti anni\b/.test(c.t), (p, c, n) => r(etaAl(p) === null ? `${n}: data di nascita non scritta` : `${n}: ${etaAl(p)} anni, ${sessoDi(p) === 'F' ? 'nata' : 'nato'} il ${giornoBreve(p.dataNascita)}`)),
    regola('sesso', ha(/\b(sesso|uomo o donna|maschio o femmina)\b/), (p, c, n) => r(`${n}: ${sessoDi(p) === 'F' ? 'donna' : 'uomo'}`)),
    regola('dieta', ha(/\b(dieta|mangia|mangiare|kcal|calorie|proteine|carboidrati|carbo|lipidi|macro\w*|colazione|pranzo|cena|spuntino|merenda|indicazioni|raccomandazioni|bere|acqua)\b|\b(quanti )?grassi\b/), dieta),
    regola('scheda', ha(/\b(scheda|allena\w*|esercizi|massimal\w*|1rm|panca|squat|stacco|sedute)\b/), scheda),
    regola('fatture-paziente', ha(/\b(fattur\w*|pagat\w*|deve|incassare)\b/), fatture),
    regola('mancanti', ha(/\b(manc\w*|incomplet\w*)\b/), (p, c, n) => r(riassunto(p).mancano.length ? `${n}: mancano ${riassunto(p).mancano.join(', ')}` : `${n}: non manca niente di essenziale`)),
    dati('note', /\b(note|nota|appunti|annotazioni|scritto)\b/, (p) => tutteLeNote(p)),
    regola('da-quanto', ha(/\b(da quanto|da quando|da quanti (mesi|anni|tempo)|prima visita|la prima volta|quando ha iniziato|quando ho iniziato)\b/), (p, c, n) => {
        if (c.mis) return misura(p, c, n);
        const l = corpi(p);
        return l.length ? r(`${n}: prima visita il ${giornoBreve(l[0].t)}, ${Math.round((Date.now() - l[0].t) / 86400000)} giorni fa (${quanti(l.length, 'visita', 'visite')})`) : sotto(`${n} non ha visite`);
    }),
    regola('quante-visite', ha(/\bquante (visite|volte e venut\w)\b|\bnumero (di )?visite\b/), (p, c, n) => r(`${n}: ${quanti(corpi(p).length, 'visita', 'visite')}`)),
    regola('appuntamenti-paziente', (c) => !/\bperche\b/.test(c.t) && /\b(appuntamenti|viene|torna|rivedo|prossim[oa] (visita|controllo|volta))\b/.test(c.t) && (c.chi.length > 0 || (c.p && !c.per)), appuntamentiDi),
    regola('ultima-visita', (c) => !c.mis && /\b(ultim[ao] (visita|volta|controllo)|ho visto|visto l ultima|vist[oa])\b/.test(c.t), (p, c, n) => {
        const u = ultimaVisita(p);
        return r(u ? `${n}: ultima visita il ${giornoBreve(u.t)}, ${Math.round((Date.now() - u.t) / 86400000)} giorni fa` : `${n} non ha visite`);
    }),
    regola('misura', (c) => !!c.mis, misura),
    regola('andamento', ha(/\b(andando|andamento|cambia\w*|differenza|progressi|risultati|miglior\w*|come va|come sta|come procede|confront\w*|dimagr\w*|ingrass\w*|perso|preso)\b/), trend),
    dati('misure-ultime', /\b(misure|valori|parametri|antropometri\w*)\b/, (p, c) => tutteLeMisure(p, c.db)),
    dati('esami', /\b(esami|sangue|analisi|referti|laboratorio)\b/, (p, c) => gliEsami(p, c.db)),
    regola('tutta-la-cartella', ha(/\b(dimmi tutto|tutto (di|su)|tutta la cartella|cartella completa|tutti i dati)\b/), (p, c) => tuttaLaCartella(p, c.db)),
];

// "chi è Pino", "dimmi tutto di Pino", o solo il nome dentro una frase
export const RIEPILOGO = {
    id: 'riepilogo',
    se: (c) => (c.chi.length > 0 || (c.p && /\b(riepilogo|riassunto|dimmi tutto|situazione|chi e|parlami)\b/.test(c.t))),
    fai: uno((p, c, n) => {
        const u = ultimaVisita(p), d = piano(p);
        return [ok(`${n}${etaAl(p) !== null ? `, ${etaAl(p)} anni` : ''}`), r(u ? `ultima visita ${giornoBreve(u.t)}${u.peso ? `, ${it(u.peso, 1)} kg` : ''}` : 'nessuna visita'),
            ...(p.obiettivo ? [r(`obiettivo: ${p.obiettivo}`)] : []), ...(d ? [r(`dieta: ${nomePiano(d)}`)] : []), sotto(`apri ${n}  per entrare`)];
    }),
};
