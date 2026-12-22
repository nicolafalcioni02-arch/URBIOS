// Rotta — ponte con un'AI esterna, a mano (copia e incolla). Nessuna rete.
// Il pacchetto è costruito PER ESCLUSIONE: parte da un testo fisso e vi entrano solo fasce e arrotondamenti presi da un elenco chiuso.
// Tutto il resto del paziente non viene nemmeno letto. Se la situazione è riconoscibile, il pacchetto non nasce.
import { redactText } from '../../ai/promptBuilder';
import { normalize } from '../../ai/foodMatcher';
import { goalById } from '../../components/patient/training/logic/science/guidelines';
import { clamp, num, ritmoSettimana } from './peso';
import { conKcal, conMacro, grammi, spostaMacro } from './piatto';
import { LIMITI } from './carico';
import { it, segno, verso } from './proposte';

export const DOMANDE = [
    { id: 'stallo', faccia: 'peso', titolo: 'Quale leva muovere ora?', testo: 'Il percorso non rende come previsto. Quale leva sposteresti per prima tra energia, proteine e attività, e di quanto?' },
    { id: 'critica', faccia: 'peso', titolo: 'Cosa non sto vedendo?', testo: 'Fai l’avvocato del diavolo: quali punti deboli vedi in questa impostazione e quale singola modifica avrebbe il miglior rapporto tra beneficio e rischio?' },
    { id: 'progressione', faccia: 'carico', titolo: 'Come proseguire i carichi?', testo: 'Il ciclo è alla fine. Come imposteresti il prossimo: aumento settimanale, durata, scarico e volume?' },
    { id: 'recupero', faccia: 'carico', titolo: 'Troppo o troppo poco?', testo: 'Valuta se volume e progressione sono adatti al livello e al recupero e proponi al massimo due correzioni.' },
];

const LEVE = {
    kcal_pct: { faccia: 'peso', nome: 'Energia', unita: '%', chiavi: /^(kcal_?pct|kcal|calorie|energia|energy)/i, min: -30, max: 30 },
    proteine_g_kg: { faccia: 'peso', nome: 'Proteine', unita: 'g/kg', chiavi: /^(prot)/i, min: 0.6, max: 3.2 },
    grassi_pct: { faccia: 'peso', nome: 'Grassi', unita: '% delle kcal', chiavi: /^(grass|fat|lipid)/i, min: 15, max: 50 },
    attivita: { faccia: 'peso', nome: 'Attività', unita: '', chiavi: /^(attivit|laf|pal)/i, min: 1.2, max: 2.4 },
    carico_pct_settimana: { faccia: 'carico', nome: 'Aumento settimanale', unita: '%', chiavi: /^(carico|progress|increment|load)/i, min: LIMITI.pct[0], max: LIMITI.pct[1] },
    settimane: { faccia: 'carico', nome: 'Durata', unita: 'settimane', chiavi: /^(settiman|durata|weeks)/i, min: LIMITI.settimane[0], max: LIMITI.settimane[1] },
    serie_per_esercizio: { faccia: 'carico', nome: 'Serie per esercizio', unita: '', chiavi: /^(serie|sets|volume)/i, min: LIMITI.serie[0], max: LIMITI.serie[1] },
    ripartenza_pct: { faccia: 'carico', nome: 'Ripartenza', unita: '%', chiavi: /^(ripart|avvio|partenza|restart)/i, min: LIMITI.avvio[0], max: LIMITI.avvio[1] },
    scarico_finale: { faccia: 'carico', nome: 'Scarico finale', unita: '', chiavi: /^(scarico|deload)/i, min: 0, max: 1 },
};
const DESCR = {
    kcal_pct: 'variazione % delle kcal attuali, es. -8',
    proteine_g_kg: 'nuovo valore in g per kg, es. 1.8',
    grassi_pct: 'nuova quota di grassi in % delle kcal',
    attivita: 'nuovo livello di attività fisica (1.2-2.4)',
    carico_pct_settimana: 'aumento % dei carichi a settimana',
    settimane: 'durata del ciclo in settimane (2-8)',
    serie_per_esercizio: 'serie in più o in meno per esercizio, es. -1',
    ripartenza_pct: 'primo carico rispetto all’ultimo usato, es. -10',
    scarico_finale: '1 = ultima settimana di scarico, 0 = senza',
};

const fascia = (v, passo) => { const a = Math.floor(v / passo) * passo; return `tra ${it(a, 2)} e ${it(a + passo, 2)}`; };

// Motivi per cui il pacchetto NON si può fare: casi rari o tutelati, che una descrizione anche generica può far riconoscere.
export const percheNo = (peso) => {
    if (!peso || peso.manca?.length) return 'Mancano peso, altezza o età: non c’è abbastanza per una descrizione generica.';
    if (peso.eta < 18) return 'È minorenne: il pacchetto non si crea.';
    if (peso.eta >= 80) return 'Oltre gli 80 anni il profilo è troppo raro per essere anonimo.';
    if (['gravidanza', 'allattamento'].includes(peso.situazione)) return 'Gravidanza e allattamento sono dati sanitari: il pacchetto non si crea.';
    if (peso.imc < 17 || peso.imc > 45) return 'Il profilo è troppo raro per essere anonimo.';
    return '';
};

const contestoPeso = (st) => {
    const g = grammi(st.base.kcal, st.base.macro);
    const r = (ritmoSettimana(st, st.base.kcal, st.laf) / st.kgOggi) * 100;
    return [
        `obiettivo: ${{ giu: 'ridurre il peso', su: 'aumentare il peso', fermo: 'mantenere il peso' }[verso(st)]}`,
        `energia prescritta: ${fascia(st.base.kcal, 200)} kcal al giorno`,
        `proteine: ${fascia(g.p / st.kgOggi, 0.4)} g per kg; grassi: ${fascia(st.base.macro.f, 10)}% delle kcal`,
        `andamento stimato: ${Math.abs(r) < 0.1 ? 'peso fermo' : `${r < 0 ? 'perde' : 'prende'} ${Math.abs(r) < 0.3 ? 'meno dello 0,3%' : Math.abs(r) < 0.7 ? 'circa mezzo punto %' : 'più dello 0,7%'} del peso a settimana`}`,
        ...(st.cal.scarto < -350 ? ['il mantenimento reale risulta parecchio più basso di quello delle formule'] : []),
        'vincolo: l’energia non deve scendere sotto un livello prudente',
    ];
};
const contestoCarico = (st) => {
    const a = st.passate[st.passate.length - 1]?.an;
    const liv = String(st.attiva.livello || '').toLowerCase();
    return [
        `obiettivo della scheda: ${goalById(st.attiva.tipo)?.label.toLowerCase() || 'non codificato'}`,
        `livello: ${['principiante', 'intermedio', 'avanzato'].includes(liv) ? liv : 'non indicato'}`,
        ...(a ? [`sedute a settimana: ${a.trainingDays >= 6 ? '6 o più' : a.trainingDays}`, `serie di lavoro a settimana: ${fascia(a.workSets, 10)}`] : []),
        `ultimo ciclo: ${st.attiva.weeks.length <= 3 ? 'breve (fino a 3 settimane)' : st.attiva.weeks.length <= 6 ? 'medio (4-6 settimane)' : 'lungo (oltre 6 settimane)'}, ${st.attiva.weeks.some((w) => w.kind === 'deload') ? 'con' : 'senza'} scarico`,
        `pausa dopo la fine del ciclo: ${st.ferma < 7 ? 'nessuna' : st.ferma < 28 ? 'qualche settimana' : 'oltre un mese'}`,
    ];
};

// La domanda scritta a mano: si accetta solo se è generica. Restituisce il motivo del rifiuto, o ''.
export const controllaTesto = (testo, { paziente, db }) => {
    const t = String(testo || '').trim();
    if (!t) return '';
    if (t.length > 300) return 'Troppo lunga: bastano due righe.';
    if (/\d/.test(t)) return 'Togli i numeri: misure, date ed età possono far riconoscere la persona.';
    if (redactText(t, paziente) !== t) return 'Contiene un nome o un recapito.';
    const parole = new Set(normalize(t).split(' '));
    const nomi = [db?.utente, ...(db?.pazienti || [])].flatMap((p) => [p?.nome, p?.cognome]).concat([paziente?.citta, paziente?.luogoNascita, paziente?.indirizzo]).flatMap((x) => normalize(x).split(' ')).filter((w) => w.length > 2 && !['via', 'viale', 'piazza', 'corso', 'della', 'del', 'dei', 'delle', 'dottore'].includes(w));
    const n = nomi.find((w) => parole.has(w));
    if (n) return `«${n}» è un nome o un luogo dell’archivio.`;
    const maiuscola = t.match(/(?<![.!?]\s)(?<!^)(?<=\s)[A-ZÀ-Ú][a-zà-ú]{2,}/);
    if (maiuscola) return `«${maiuscola[0]}» sembra un nome proprio.`;
    const salute = t.match(/\b(diabet|tiroid|gravid|incint|allatt|celiac|cardiopat|infart|ipertes|colester|dislipid|tumor|cancr|oncolog|depress|ansi(?:a|os)|anoress|bulimi|binge|epiless|asma|insulin|farmac|terapi|operat|chirurg|bariatr|malatt|patolog|sindrom|intolleran|allergi|disabil|nefro|epat|menopaus|ovai)\p{L}*/iu);
    if (salute) return `«${salute[0]}» parla della salute della persona: non può uscire.`;
    const clinica = ['patologie', 'farmaci', 'allergie', 'professione', 'anamnesi_familiare'].flatMap((k) => normalize(paziente?.[k]).split(' ')).filter((w) => w.length > 5);
    const c = clinica.find((w) => parole.has(w));
    if (c) return `«${c}» compare nella scheda clinica: non può uscire.`;
    return '';
};

export const creaPacchetto = ({ domanda, libera = '', peso, carico, faccia, paziente, db, giri = [] }) => {
    const no = percheNo(peso) || controllaTesto(libera, { paziente, db }) || (faccia === 'carico' && (!carico || carico.vuoto) ? 'Non c’è ancora una scheda da descrivere.' : '');
    if (no) return { errore: no };
    const leve = Object.keys(LEVE).filter((k) => LEVE[k].faccia === faccia);
    const eta = Math.floor(peso.eta / 20) * 20;
    const testo = [
        'Sei un consulente per un professionista della nutrizione e dell’allenamento. Rispondi a lui, non al paziente.',
        '',
        `DOMANDA: ${libera.trim() || domanda.testo}`,
        '',
        'SITUAZIONE (volutamente generica, in fasce; non chiedere dati personali):',
        `- persona adulta, ${eta < 20 ? 'sotto i 20 anni' : `fascia ${eta}-${eta + 19} anni`}`,
        ...(faccia === 'peso' ? contestoPeso(peso) : contestoCarico(carico)).map((x) => `- ${x}`),
        ...(giri.length ? ['', 'GIRI PRECEDENTI (tue proposte e decisione del professionista):', ...giri.slice(-6).map((g) => `- ${g.leva} ${segno(g.valore, 2)}: ${g.esito}`)] : []),
        '',
        'RISPONDI SOLO con questo JSON, senza altro testo. Al massimo 3 proposte, motivo in una riga:',
        '{"proposte":[{"leva":"' + leve[0] + '","valore":0,"motivo":"..."}],"avviso":"..."}',
        'Leve ammesse:',
        ...leve.map((k) => `- ${k}: ${DESCR[k]}`),
    ].join('\n');
    // ultima rete: se nel testo finito compare comunque qualcosa del paziente, non esce niente
    if (redactText(testo, paziente) !== testo) return { errore: 'Il testo contiene qualcosa che identifica la persona: pacchetto non creato.' };
    return { testo };
};

// ---------------------------------------------------------------- rientro
const estrai = (raw) => {
    const t = String(raw || '').replace(/[“”„‟«»]/g, '"').replace(/[‘’]/g, "'");
    const a = t.indexOf('{');
    if (a < 0) return null;
    // dal primo '{' si prova a chiudere sempre più indietro: regge testo dopo, virgole finali e risposte troncate
    const corpo = t.slice(a);
    const prove = [corpo.slice(0, corpo.lastIndexOf('}') + 1)];
    const ogg = corpo.lastIndexOf('}');
    if (ogg > 0) prove.push(corpo.slice(0, ogg + 1) + ']}');
    for (const p of prove) {
        try { return JSON.parse(p.replace(/,\s*([}\]])/g, '$1').replace(/([:\s])([+])(\d)/g, '$1$3').replace(/(\d),(\d)/g, '$1.$2')); } catch { /* si prova il successivo */ }
    }
    return null;
};
const numero = (v) => {
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (/^(s[iì]|yes|true|con)\b/i.test(String(v))) return 1;
    if (/^(no|false|senza)\b/i.test(String(v))) return 0;
    const m = String(v ?? '').replace('−', '-').match(/[+-]?\d+(?:[.,]\d+)?/);
    return m ? num(m[0]) : null;
};
const pulito = (s) => String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 160);

// Da risposta qualsiasi a proposte. → { capite:[{leva,valore,motivo,...}], scartate:[testo], avviso }
export const leggiRisposta = (raw) => {
    const testo = String(raw || '').slice(0, 20000);
    const capite = [];
    const scartate = [];
    const metti = (chiave, val, motivo, orig) => {
        const k = Object.keys(LEVE).find((x) => x === chiave) || Object.keys(LEVE).find((x) => LEVE[x].chiavi.test(String(chiave).trim()));
        const v = numero(val);
        if (!k || v === null) return scartate.push(pulito(orig).slice(0, 90));
        const L = LEVE[k];
        if (v < L.min || v > L.max) return scartate.push(`${L.nome} ${it(v, 2)}${L.unita ? ' ' + L.unita : ''}: fuori dai limiti prudenti`);
        if (capite.some((c) => c.leva === k)) return undefined;
        return capite.push({ leva: k, valore: v, motivo: pulito(motivo), nome: L.nome, unita: L.unita, faccia: L.faccia });
    };
    const j = estrai(testo);
    const lista = Array.isArray(j) ? j : j && (j.proposte || j.proposals || j.suggerimenti);
    if (Array.isArray(lista)) lista.forEach((x) => x && typeof x === 'object' && metti(x.leva ?? x.lever ?? x.nome ?? '', x.valore ?? x.value ?? x.variazione, x.motivo ?? x.perche ?? x.reason, `${pulito(x.leva ?? x.lever ?? x.nome) || 'voce senza nome'}, non è una leva di questa linea`));
    else {
        // niente JSON: si leggono le frasi una per una
        testo.split(/\n+|(?<=[.;])\s+/).map((r) => r.replace(/^[\s\-*•\d.)]+/, '').trim()).filter((r) => r.length > 6).forEach((r) => {
            const giu = /ridu|tagli|diminu|abbass|cal(a|are)\b|togli|meno/i.test(r);
            let m;
            if ((m = r.match(/(\d+(?:[.,]\d+)?)\s*g\s*(?:\/|per)\s*kg/i)) && /prote/i.test(r)) metti('proteine_g_kg', m[1], r, r);
            else if ((m = r.match(/([+\-−]?\d+(?:[.,]\d+)?)(?:\s*[-–]\s*\d+)?\s*%/)) && /kcal|calori|energ/i.test(r)) metti('kcal_pct', giu && !/^[-−]/.test(m[1]) ? '-' + m[1] : m[1], r, r);
            else if ((m = r.match(/([+\-−]?\d+(?:[.,]\d+)?)\s*%/)) && /caric|progress|settiman/i.test(r)) metti(/ripart/i.test(r) ? 'ripartenza_pct' : 'carico_pct_settimana', giu && !/^[-−]/.test(m[1]) ? '-' + m[1] : m[1], r, r);
            else if (/scarico|deload/i.test(r)) metti('scarico_finale', /senza|evita|non serve/i.test(r) ? 0 : 1, r, r);
            else if (/\d/.test(r)) scartate.push(pulito(r));
        });
    }
    return { capite, scartate: scartate.slice(0, 4), avviso: pulito(j?.avviso || j?.warning) };
};

// L'abbinamento ai numeri veri avviene solo qui, sul dispositivo.
export const applicaLeva = (x, { peso, carico, bozzaPeso, bozzaCarico }) => {
    if (x.faccia === 'peso') {
        const b = bozzaPeso || peso.base;
        if (x.leva === 'kcal_pct') return { ...b, ...conKcal(peso, b, clamp(Math.round((peso.base.kcal * (1 + x.valore / 100)) / 10) * 10, peso.limiti.min, Math.max(peso.limiti.max, peso.base.kcal))) };
        if (x.leva === 'proteine_g_kg') return { ...b, ...conMacro(b, spostaMacro(b.macro, 'p', (x.valore * peso.kgOggi * 400) / b.kcal)) };
        if (x.leva === 'grassi_pct') return { ...b, ...conMacro(b, spostaMacro(b.macro, 'f', x.valore)) };
        return { ...b, laf: x.valore };
    }
    if (carico.vuoto) return null;
    const b = bozzaCarico || carico.base;
    return { ...b, ...{ carico_pct_settimana: { pct: x.valore }, settimane: { settimane: Math.round(x.valore) }, serie_per_esercizio: { serie: Math.round(x.valore) }, ripartenza_pct: { avvio: x.valore }, scarico_finale: { scarico: !!x.valore } }[x.leva] };
};
