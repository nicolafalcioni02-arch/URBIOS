// Hacker mode — domande su tutti i pazienti: conteggi, filtri e ordini per un dato scelto da chi chiede. Nessun giudizio.
import { etaAl, segno, sessoDi } from '../../rotta/logic/base';
import { riassunto } from '../../rotta/logic/elenco';
import { pianiDieta } from '../../rotta/logic/dieta';
import { schedeDi } from '../../rotta/logic/scheda';
import { dateKey } from '../../components/agenda/agendaLogic';
import { numero, pulisci, MESI } from './capire';
import { MISURA } from './misure';
import { attivi, corpi, elenco, giornoBreve, it, lista, nel, no, nomePaziente, ok, quanti, r, sotto, startOf, tabella, ultimaVisita, vuoto } from './comune';

const tutti = (c) => c.db.pazienti || [];
// "donne", "uomini sopra i 50 anni": il resto delle domande si restringe da sé
const gruppo = (c) => tutti(c).filter((p) => (/\b(donne|femmine|signore|ragazze)\b/.test(c.t) ? sessoDi(p) === 'F' : /\b(uomini|maschi|signori|ragazzi)\b/.test(c.t) ? sessoDi(p) === 'M' : true));
const nomeGruppo = (c, n) => (/\b(donne|femmine|signore|ragazze)\b/.test(c.t) ? (n === 1 ? 'donna' : 'donne') : /\b(uomini|maschi|signori|ragazzi)\b/.test(c.t) ? (n === 1 ? 'uomo' : 'uomini') : n === 1 ? 'paziente' : 'pazienti');
const chiede = (re) => (c) => !c.chi.length && re.test(c.t);
const PAZ = /\b(pazienti|paziente|chi|quali|quanti|quante|qualcuno|uomini|donne|maschi|femmine|elenca|mostra\w*|lista|dammi|trova|cerca)\b/;
const con = (re) => (c) => !c.chi.length && PAZ.test(c.t) && re.test(c.t);
const haVisita = (p) => !!ultimaVisita(p);
const ultimaDieta = (p) => { const l = pianiDieta(p).filter((x) => !x.bozza); return l[l.length - 1] || null; };
const ultimaSch = (p) => { const l = schedeDi(p).filter((x) => !x.bozza && !x.vuota); return l[l.length - 1] || null; };

// "più di 90 kg", "tra 30 e 40 anni", "sopra i 50"
const soglia = (t) => {
    let m = t.match(/\b(?:tra|fra|dai|da) (?:i )?(\d+(?:[.,]\d+)?) (?:e|ed|ai|a) (?:i )?(\d+(?:[.,]\d+)?)/);
    if (m) return { min: parseFloat(m[1]), max: parseFloat(m[2]), detto: `tra ${m[1]} e ${m[2]}` };
    m = t.match(/\b(piu di|oltre|sopra|maggiori di|over|superiore a|almeno)(?: i| gli| il| la| l)? (\d+(?:[.,]\d+)?)/);
    if (m) return { min: parseFloat(m[2]) + (m[1] === 'almeno' ? 0 : 0.001), max: Infinity, detto: `sopra ${m[2]}` };
    m = t.match(/\b(meno di|sotto|minori di|under|inferiore a)(?: i| gli| il| la| l)? (\d+(?:[.,]\d+)?)/);
    return m ? { min: -Infinity, max: parseFloat(m[2]) - 0.001, detto: `sotto ${m[2]}` } : null;
};
const valoreOra = (m) => (p) => { const s = corpi(p).map((x) => m.val(x)).filter((v) => typeof v === 'number' && v > 0); return s.length ? s[s.length - 1] : null; };
const variazione = (m) => (p) => { const s = corpi(p).map((x) => m.val(x)).filter((v) => v > 0); return s.length > 1 ? s[s.length - 1] - s[0] : null; };

const perNome = (a, b) => nomePaziente(a).localeCompare(nomePaziente(b), 'it');

// ---- le regole ----
const eta = {
    id: 'eta-pazienti',
    se: (c) => !c.chi.length && (/\b(piu (giovan\w*|anzian\w*|vecchi\w*|piccol\w*|grande)|eta media|media (dell )?eta|over|under|minorenni|maggiorenni|giovani|anziani)\b/.test(c.t) || (PAZ.test(c.t) && /\b(anni|eta)\b/.test(c.t) && !!soglia(c.t))),
    fai: (c) => {
        const l = gruppo(c).filter((p) => etaAl(p) !== null).sort((a, b) => etaAl(a) - etaAl(b));
        if (!l.length) return { righe: [sotto('Nessuna data di nascita in archivio')] };
        if (/\bmedia\b/.test(c.t)) return { righe: [ok(`Età media: ${it(l.reduce((s, p) => s + etaAl(p), 0) / l.length, 1)} anni, su ${quanti(l.length, 'paziente', 'pazienti')} con la data di nascita`)] };
        const eti = (p) => `${etaAl(p)} anni`;
        if (/\bpiu (giovan|piccol)/.test(c.t)) return elenco(l.slice(0, /giovani|piccoli/.test(c.t) ? 5 : 1), 'Il più giovane', 'età', eti);
        if (/\bpiu (anzian|vecchi|grande)/.test(c.t)) return elenco(l.slice(-(/anziani|vecchi\b|grandi/.test(c.t) ? 5 : 1)).reverse(), 'Il più grande d’età', 'età', eti);
        const s = soglia(c.t) || (/\bminorenni\b/.test(c.t) ? { min: 0, max: 17, detto: 'minorenni' } : /\bmaggiorenni\b/.test(c.t) ? { min: 18, max: 200, detto: 'maggiorenni' } : /\banziani\b/.test(c.t) ? { min: 65, max: 200, detto: 'con 65 anni o più' } : { min: 0, max: 30, detto: 'fino a 30 anni' });
        const f = l.filter((p) => etaAl(p) >= Math.ceil(s.min) && etaAl(p) <= Math.floor(s.max));
        return lista(f, `${quanti(f.length, 'paziente', 'pazienti')} ${s.detto}`, `Nessun paziente ${s.detto}`, 'età', eti);
    },
};

const variazioni = {
    id: 'variazioni',
    se: (c) => !c.chi.length && /\b(chi|quali|quanti|pazienti)\b/.test(c.t) && /\b(perso|persi|preso|dimagr\w*|ingrass\w*|calat\w*|sces\w*|salit\w*|aumentat\w*|diminuit\w*|cambiat\w*)\b/.test(c.t),
    fai: (c) => {
        const m = c.mis || MISURA('peso');
        const su = /\b(preso|ingrass\w*|salit\w*|aumentat\w*)\b/.test(c.t), giu = /\b(perso|persi|dimagr\w*|calat\w*|sces\w*|diminuit\w*)\b/.test(c.t);
        const d = variazione(m);
        const l = gruppo(c).filter((p) => d(p) !== null && (su ? d(p) > 0 : giu ? d(p) < 0 : d(p) !== 0)).sort((a, b) => (su ? d(b) - d(a) : d(a) - d(b)));
        return lista(l, `${m.nome}: ${su ? 'è salito' : giu ? 'è sceso' : 'è cambiato'} per ${quanti(l.length, 'paziente', 'pazienti')} (prima → ultima misura)`, `Nessuno con ${m.nome} ${su ? 'salito' : 'sceso'}`, 'differenza', (p) => `${segno(d(p))} ${m.u === '%' ? 'punti' : m.u}`);
    },
};

// sotto un elenco di valori calcolati si dice come sono calcolati
const COME = { bmi: 'BMI = peso ÷ altezza²', grasso: 'massa grassa secondo il metodo di ciascuna visita', magra: 'massa magra = peso − massa grassa, con il metodo di ciascuna visita', whr: 'vita ÷ fianchi' };
const conMetodo = (fai) => (c) => { const e = fai(c); return COME[c.mis?.id] ? { ...e, righe: [...e.righe, sotto(COME[c.mis.id])] } : e; };

const perMisura = {
    id: 'per-misura',
    se: (c) => !c.chi.length && !!c.mis && typeof c.mis.val === 'function' && /\b(chi|quali|quanti|pazienti|media|qualcuno)\b/.test(c.t),
    fai: conMetodo((c) => {
        const m = c.mis, v = valoreOra(m), s = soglia(c.t);
        const l = gruppo(c).filter((p) => v(p) !== null);
        if (!l.length) return { righe: [sotto(`${m.nome}: nessun dato`)] };
        const fmt = (p) => `${it(v(p), m.dec)} ${m.u}`.trim();
        if (/\bmedi[oa]\b/.test(c.t)) return { righe: [ok(`${m.nome}, media dell’ultimo valore: ${it(l.reduce((a, p) => a + v(p), 0) / l.length, m.dec)} ${m.u} su ${quanti(l.length, 'paziente', 'pazienti')}`)] };
        l.sort((a, b) => v(b) - v(a));
        if (s) { const f = l.filter((p) => v(p) >= s.min && v(p) <= s.max); return lista(f, `${quanti(f.length, 'paziente', 'pazienti')} con ${m.nome} ${s.detto} ${m.u}`, `Nessuno con ${m.nome} ${s.detto} ${m.u}`, m.nome, fmt); }
        if (/\b(piu (pesante|alto|alta)|di piu|massimo|maggiore)\b/.test(c.t)) return elenco(l.slice(0, 1), `${m.nome}: il valore più alto`, m.nome, fmt);
        if (/\b(piu (leggero|leggera|basso|bassa|magro|magra)|di meno|minimo|minore|meno)\b/.test(c.t)) return elenco(l.slice(-1), `${m.nome}: il valore più basso`, m.nome, fmt);
        return elenco(l, `${m.nome}, ultimo valore, dal più alto`, m.nome, fmt);
    }),
};

// cerca nel testo della cartella, e mostra la frase trovata
const TESTI = [['allergie', /\b(allergie|intolleranze|allergic\w*)\b/, ['allergie']], ['farmaci', /\b(farmaci|prend\w*|assum\w*|integrator\w*)\b/, ['farmaci']], ['patologie', /\b(patologie|soffr\w*|malat\w*|diabet\w*|ipertes\w*)\b/, ['patologie']]];
const VIA = /\b(chi|quali|quanti|quante|sono|i|gli|le|il|la|lo|l|un|una|dei|delle|del|della|di|a|al|alla|ad|ha|hanno|con|che|pazienti|paziente|miei|mie|soffre|soffrono|soffra|prende|prendono|assume|assumono|allergie|intolleranze|patologie|farmaci|e|c|ce|qualcuno|qualcosa|fa|fanno|elenca|mostra|mostrami|trova|cerca|dammi|lista|ho|per|in|cura|scritto|cartella|problemi)\b/g;
const cartella = {
    id: 'cartella',
    se: (c) => !c.chi.length && !(c.mis && soglia(c.t)) && /\b(chi|quali|quanti|pazienti|qualcuno)\b/.test(c.t) && (TESTI.some(([, re]) => re.test(c.t)) || /\b(celiac\w*|glutine|lattosio|colesterolo|gravidanza|incinta|vegan\w*|vegetarian\w*|fum\w*|tiroid\w*|ernia|asma)\b/.test(c.t)),
    fai: (c) => {
        const voce = TESTI.find(([, re]) => re.test(c.t));
        const cercate = c.t.replace(VIA, ' ').split(' ').filter((w) => w.length > 2);
        const campi = voce && !/\b(diabet|ipertes|celiac)/.test(c.t) ? voce[2] : ['patologie', 'allergie', 'farmaci', 'note'];
        const radice = (w) => (w.length > 5 ? w.slice(0, -1) : w);
        const frase = (p) => campi.map((k) => p[k]).filter((v) => !vuoto(v)).find((v) => !cercate.length || cercate.every((w) => pulisci(v).includes(radice(w)))) || null;
        const senza = /\b(senza|nessun\w*|non ha|non hanno|non prende|non prendono)\b/.test(c.t);
        const l = gruppo(c).filter((p) => (senza ? !frase(p) : !!frase(p))).sort(perNome);
        const cosa = cercate.join(' ') || voce?.[0] || '';
        return lista(l, `Cerca in cartella «${cosa}»: ${senza ? 'non scritto' : 'scritto'} per ${quanti(l.length, 'paziente', 'pazienti')}. Leggi la frase: può essere una negazione`, `Nessun paziente ${senza ? 'senza' : 'con'} «${cosa}» in cartella`, 'in cartella', (p) => { const x = frase(p) || '—'; return x.length > 70 ? `${x.slice(0, 70)}…` : x; });
    },
};

const compleanni = {
    id: 'compleanni',
    se: chiede(/\b(compleann\w*|compie|compiono|auguri|nati)\b/),
    fai: (c) => {
        const oggi = dateKey(new Date());
        const giorno = c.per && c.per.a - c.per.da <= 86400000 * 1.5 ? dateKey(c.per.da).slice(5) : /\boggi\b/.test(c.t) ? oggi.slice(5) : null;
        const settimana = c.per && !giorno && c.per.a - c.per.da <= 86400000 * 8;
        const mese = c.per ? c.per.da.getMonth() : new Date().getMonth();
        const giorniSettimana = settimana ? Array.from({ length: 7 }, (_, i) => dateKey(new Date(c.per.da.getTime() + i * 86400000 + 3600000)).slice(5)) : null;
        const l = tutti(c).filter((p) => { const g = String(p.dataNascita || '').slice(5); return g && (giorno ? g === giorno : giorniSettimana ? giorniSettimana.includes(g) : +g.slice(0, 2) === mese + 1); })
            .sort((a, b) => a.dataNascita.slice(5).localeCompare(b.dataNascita.slice(5)));
        const quando = giorno ? (c.per?.detto || 'oggi') : settimana ? c.per.detto : `a ${MESI[mese]}`;
        return { righe: l.length ? [ok(`Compleanni ${quando}`), ...tabella([['giorno', 'paziente', 'compie'], ...l.map((p) => [giornoBreve(p.dataNascita, false), nomePaziente(p), new Date().getFullYear() - +p.dataNascita.slice(0, 4)])])] : [sotto(`Nessun compleanno ${quando}`)] };
    },
};

const nonVisti = {
    id: 'non-visti',
    se: chiede(/\bnon (ved\w*|ho visto|vengono|viene|torna\w*|visti|si fa vedere|si fanno vedere|si presenta\w*)\b|\b(sparit\w*|persi di vista|da richiamare|devo richiamare|inattivi|fermi)\b/),
    fai: (c) => {
        const m = c.t.match(/(\d+|un|una|due|tre|quattro|cinque|sei|sette|dodici)\s*(mes|settiman|giorn|ann)\w*/);
        const giorni = m ? numero(m[1]) * { m: 30, s: 7, g: 1, a: 365 }[m[2][0]] : 60;
        const limite = Date.now() - giorni * 86400000;
        const l = gruppo(c).filter((p) => haVisita(p) && ultimaVisita(p).t < limite).sort((a, b) => ultimaVisita(a).t - ultimaVisita(b).t);
        return lista(l, `Senza una visita da più di ${giorni} giorni: ${l.length}`, `Tutti visti negli ultimi ${giorni} giorni (chi non ha visite non è contato)`);
    },
};

// chi manca di qualcosa
const MANCA = [
    ['telefono', /\btelefono\b/, (p) => !(p.cellulare || p.telefono)], ['email', /\bemail\b/, (p) => !p.email], ['data di nascita', /\b(nascita|eta)\b/, (p) => !p.dataNascita],
    ['codice fiscale', /\bcodice fiscale\b/, (p) => !p.cf], ['visite', /\bvisit[ae]\b/, (p) => !haVisita(p)], ['dieta', /\bdieta\b/, (p) => !ultimaDieta(p)],
    ['scheda di allenamento', /\bscheda\b/, (p) => !ultimaSch(p)], ['obiettivo', /\bobiettivo\b/, (p) => !p.obiettivo],
];
const senza = {
    id: 'senza',
    se: (c) => !c.chi.length && /\b(senza|non (ha|hanno)|manca\w*|mai (avuto|fatto)|da fare)\b/.test(c.t) && !/\bappuntamenti\b/.test(c.t),
    fai: (c) => {
        const m = MANCA.find(([, re]) => re.test(c.t));
        if (m) { const l = gruppo(c).filter(m[2]).sort(perNome); return lista(l, `${quanti(l.length, 'paziente', 'pazienti')} senza ${m[0]}`, `Nessun paziente è senza ${m[0]}`); }
        const l = gruppo(c).filter((p) => riassunto(p).mancano.length);
        return lista(l, `Con dati mancanti: ${l.length}`, 'Nessun dato essenziale mancante', 'manca', (p) => riassunto(p).mancano.join(', '));
    },
};

const senzaApp = {
    id: 'senza-appuntamento',
    se: chiede(/\b(senza|non (ha|hanno))( un| nessun| alcun)? appuntamenti\b|\bda prenotare\b|\bdevo prenotare\b/),
    fai: (c) => {
        const conApp = new Set(attivi(c.db).filter((a) => startOf(a) > new Date()).map((a) => a.pid));
        const l = gruppo(c).filter((p) => !conApp.has(p.id)).sort(perNome);
        return lista(l, `Senza un appuntamento in programma: ${l.length}`, 'Tutti hanno un appuntamento in programma');
    },
};

const conPiano = {
    id: 'con-piano',
    se: con(/\b(dieta|scheda)\b/),
    fai: (c) => {
        const d = /\bdieta\b/.test(c.t), prendi = d ? ultimaDieta : ultimaSch;
        const fine = (p) => { const x = ultimaSch(p); return x ? x.t + x.weeks.length * 7 * 86400000 : null; };
        if (!d && /\b(scad\w*|finisc\w*|termin\w*|da rinnovare|rinnov\w*)\b/.test(c.t)) {
            const l = gruppo(c).filter((p) => fine(p) && fine(p) < Date.now() + (c.per?.giorni || 21) * 86400000).sort((a, b) => fine(a) - fine(b));
            return lista(l, `Schede finite o in scadenza: ${l.length}`, 'Nessuna scheda in scadenza', 'fino al', (p) => giornoBreve(fine(p)));
        }
        const l = gruppo(c).filter(prendi).sort(perNome);
        return lista(l, `${quanti(l.length, 'paziente', 'pazienti')} con ${d ? 'una dieta' : 'una scheda'}`, `Nessuno ha ${d ? 'una dieta' : 'una scheda'}`, 'dal', (p) => giornoBreve(prendi(p).t));
    },
};

// visite fatte in un periodo, pazienti nuovi, ultimi visti
const visteNel = {
    id: 'visite-periodo',
    se: (c) => !c.chi.length && (/\b(ho visto|visitat\w*|sono venut\w*|e venut\w*|ho fatto|visite fatte|quante visite|visite (di|del|della|nel|in) |visti|viste|nuovi pazienti|pazienti nuovi|prime visite fatte)\b/.test(c.t) || /\bultim[oi] (paziente|pazienti|visite|visita)\b/.test(c.t)),
    fai: (c) => {
        const nuovi = /\bnuov[oi]\b|\bprime visite\b/.test(c.t);
        if (!c.per && !nuovi) {
            const l = gruppo(c).filter(haVisita).sort((a, b) => ultimaVisita(b).t - ultimaVisita(a).t);
            const n = /\bultimo paziente\b|\bultima visita\b/.test(c.t) ? 1 : 10;
            return lista(l.slice(0, n), n === 1 ? 'L’ultima visita fatta' : 'Gli ultimi visti', 'Nessuna visita in archivio');
        }
        const per = c.per || { da: new Date(Date.now() - 30 * 86400000), a: new Date(Date.now() + 86400000), detto: 'negli ultimi 30 giorni' };
        const conta = gruppo(c).map((p) => { const l = corpi(p); return [p, l.filter((x) => nel(x.t, per) && (!nuovi || x === l[0]))]; }).filter(([, l]) => l.length);
        const tot = conta.reduce((a, [, l]) => a + l.length, 0);
        return lista(conta.map(([p]) => p), `${per.detto}: ${quanti(tot, nuovi ? 'prima visita' : 'visita', nuovi ? 'prime visite' : 'visite')}, ${quanti(conta.length, 'paziente', 'pazienti')}`, `Nessuna ${nuovi ? 'prima visita' : 'visita'} ${per.detto}`, 'data', (p) => giornoBreve(conta.find(([x]) => x === p)[1].slice(-1)[0].t));
    },
};

const chiamati = {
    id: 'per-nome',
    se: (c) => /\bchiama(no|to|ta)?\b|\bdi nome\b|\bdi cognome\b|\bnome (e|che)\b/.test(c.t) || /^(cerca|trova|c e (un|una)|ho (un|una))\b/.test(c.t),
    fai: (c) => {
        const m = c.grezzo.match(/(?:chiama(?:no|to|ta)?|di (?:nome|cognome)|cerca|trova|c e (?:un|una)|ho (?:un|una))\s+(.*)$/);
        const cercato = (m?.[1] || c.grezzo.split(' ').slice(-1)[0]).split(' ').filter((x) => !['il', 'la', 'i', 'un', 'una', 'di', 'paziente', 'pazienti'].includes(x));
        const l = c.chi.length ? c.chi : tutti(c).filter((p) => { const parole = pulisci(nomePaziente(p)).split(' '); return cercato.length && cercato.every((w) => parole.some((x) => x.startsWith(w))); });
        return l.length ? elenco(l, l.length === 1 ? `Un paziente: ${nomePaziente(l[0])}` : `${l.length} pazienti si chiamano così`) : { righe: [no(`Nessun paziente si chiama «${cercato.join(' ')}»`)] };
    },
};

const conteggio = {
    id: 'conteggio',
    se: (c) => !c.chi.length && /\b(quanti|quante|totale)\b/.test(c.t) && /\b(pazienti|uomini|donne|maschi|femmine|ne ho)\b/.test(c.t),
    fai: (c) => {
        const l = tutti(c), f = l.filter((p) => sessoDi(p) === 'F').length, g = gruppo(c);
        if (g.length !== l.length || /\b(donne|uomini|maschi|femmine)\b/.test(c.t)) return { righe: [ok(`${g.length} ${nomeGruppo(c, g.length)}, su ${l.length} in archivio`)] };
        return { righe: [ok(`${l.length} pazienti in archivio: ${quanti(f, 'donna', 'donne')}, ${quanti(l.length - f, 'uomo', 'uomini')}`), sotto('pazienti  per l’elenco')] };
    },
};

const tuttiQuanti = {
    id: 'elenco',
    se: chiede(/^(chi sono |quali sono |elenca\w* |mostra\w* |dammi |lista |fammi vedere |vedi )?((la )?lista (dei |delle )?|(l )?elenco (dei |delle )?)?(tutti |tutte )?(i |gli |le )?(miei |mie )?(pazienti|donne|uomini|maschi|femmine)( che ho| in archivio| ho)?$|^(quali|che) (pazienti|donne|uomini) ho$|^chi (ho|c e) in archivio$/),
    fai: (c) => { const l = gruppo(c).sort(perNome); return lista(l, `${l.length} ${nomeGruppo(c, l.length)}`, 'Nessun paziente. Scrivi: nuovo'); },
};

export const INSIEME = [chiamati, compleanni, senzaApp, nonVisti, variazioni, eta, cartella, senza, conPiano, visteNel, perMisura, conteggio, tuttiQuanti];
