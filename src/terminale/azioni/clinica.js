// Hacker mode, azioni — ciò che si scrive nelle visite (parametri, testi, esami, correzioni) e i documenti.
// Solo trascrizione: il valore scritto resta com'è, senza intervalli né commenti.
import { DEFAULT_RANGE_EMATO } from '../../logic/db_defaults';
import { DOCS, docOf, fmtDate, oggi } from '../../components/patient/info/documentsLogic';
import { scriviVisita, togliVisita } from '../../rotta/logic/visita';
import { diciMisure, leggiMisure } from '../../rotta/logic/riga';
import { isIndependent } from '../../components/patient/diet/guided/guidedLogic';
import { azP, conferma, data, dire, errore, giornoBreve, leggo, nomePaziente, normalize, num, r, scriviP, sotto, tabella } from './comune';

const giorno = (v) => String(v.data).slice(0, 10);
const visite = (p) => (p.visite || []).filter((v) => !isIndependent(v)).sort((a, b) => giorno(a).localeCompare(giorno(b)));
// «del 1 ottobre», «ultima», «del 1/10»
const quale = (p, testo) => {
    const l = visite(p);
    const t = String(testo || '').trim().replace(/^(la |della |di |del )/i, '');
    if (!t || /^ultima( visita)?$/i.test(t)) return l[l.length - 1] || null;
    const g = data(t, { passato: true });
    return (g && l.find((v) => giorno(v) === g)) || null;
};
const suVisita = (re, uso, faCosa, coda, fai, altro) => azP(re, uso, faCosa, (m, c) => {
    const v = quale(c.p, m[coda]);
    return v ? fai(m, c, v) : errore(`${nomePaziente(c.p)}: nessuna visita ${m[coda] ? `«${m[coda].trim()}»` : ''}`, 'visite  per le date');
}, altro);
const scriviIn = (c, v, patch, testo, frase, note) => scriviP(c.p, scriviVisita(c.p, v?.id || null, patch)[0], testo, frase, note);
const oggiIn = (c, patch, testo, scritto) => scriviIn(c, null, patch, testo, `${nomePaziente(c.p)}, visita di oggi · ${scritto}`);

// parametri della visita di oggi
const intero = (re, uso, nome, k, min, max, unita) => azP(re, uso, `scrivere ${nome} di oggi`, (m, c) => {
    const x = num(m[1]);
    return x >= min && x <= max ? oggiIn(c, { [k]: String(x).replace('.', ',') }, nome, `${nome} ${m[1]} ${unita}`.trim()) : errore(`${nome}: valore fuori dal campo (${min}–${max})`);
});
const parametri = [
    azP(/^(?:misura |segna )?pressione (\d{2,3}) ?(?:\/|su) ?(\d{2,3})$/i, 'pressione 120/80', 'scrivere la pressione di oggi', (m, c) => oggiIn(c, { pa_max: m[1], pa_min: m[2] }, 'pressione', `pressione ${m[1]}/${m[2]}`)),
    intero(/^(?:battiti|frequenza cardiaca|bpm|fc) (\d{2,3})$/i, 'battiti 62', 'frequenza cardiaca', 'hr', 25, 250, 'bpm'),
    intero(/^(?:saturazione|spo2) (\d{2,3}) ?%?$/i, 'saturazione 98', 'saturazione', 'spo2', 50, 100, '%'),
    intero(/^(?:ore di sonno|sonno|dorme) (\d{1,2}(?:[.,]5)?)(?: ore)?$/i, 'sonno 7', 'ore di sonno', 'ore_sonno', 0, 20, 'ore'),
    azP(/^(?:livello di )?stress (basso|medio|alto)$/i, 'stress medio', 'scrivere lo stress riferito', (m, c) => { const x = m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(); return oggiIn(c, { stress: x }, 'stress', `stress ${x}`); }),
    ...[['alvo', 'alvo', 'alvo regolare'], ['diuresi', 'diuresi', 'diuresi regolare']].map(([k, nome, esempio]) =>
        azP(new RegExp(`^${nome}:? (.+)$`, 'i'), esempio, `scrivere: ${nome}`, (m, c) => oggiIn(c, { [k]: m[1][0].toUpperCase() + m[1].slice(1) }, nome, `${nome}: ${m[1]}`), { libero: true })),
];

const TESTI = [['Anamnesi', 'anamnesi', 'anamnesi: dorme poco da un mese'], ['Attivita_Fisica', 'attività fisica|attivita fisica|sport', 'attività fisica: corsa 3 volte'],
    ['valutazione_report', 'conclusioni|conclusione', 'conclusioni: controllo tra un mese'], ['Note_Rilevanti', 'note rilevanti', 'note rilevanti: viaggia spesso']];
const testi = TESTI.map(([k, come, esempio]) => azP(new RegExp(`^(?:(?:scrivi|aggiungi) (?:in |nelle |nell['’]))?(?:${come}) ?:? (?!di |familiare)(.+)$`, 'i'), esempio, `scrivere nella visita: ${come.split('|')[0]}`, (m, c) => {
    const prima = String(visite(c.p).find((v) => giorno(v) === oggi())?.dettagli?.[k] || '').trim();
    return oggiIn(c, { [k]: prima ? `${prima}\n${m[1]}` : m[1] }, come.split('|')[0], `${come.split('|')[0]}: ${m[1]}`);
}, { libero: true }));

// esami: «glicemia 92», «vitamina d 24»; i nomi sono quelli dell'archivio (anche quelli aggiunti da te)
const ALTRI_NOMI = { bl_col_tot: ['colesterolo', 'colesterolo totale'], bg_hba1c: ['glicata', 'emoglobina glicata'], bl_trig: ['trigliceridi'], br_sideremia_ferro: ['ferro', 'sideremia'], br_vitamina_d25oh: ['vitamina d', 'vit d'], br_vitamina_b12: ['b12'], br_urico: ['uricemia', 'acido urico'], br_crea: ['creatinina'], br_gamma_gt: ['ggt', 'gamma gt'], br_ast: ['got'], br_alt: ['gpt'], br_estradiolo_e2: ['estradiolo'], br_testosterone_tot: ['testosterone'], bl_hdl: ['colesterolo hdl'], bl_ldl: ['colesterolo ldl'], br_lh_luteinizzante: ['lh'], br_fsh_follicolo: ['fsh'] };
const chiave = (s) => normalize(s).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const nomiEsami = (range) => {
    const tutti = { ...DEFAULT_RANGE_EMATO, ...(range || {}) }, per = new Map();
    Object.entries(tutti).filter(([k]) => /^b[a-z]_/.test(k)).forEach(([k, x]) => {
        const label = x.label || k;
        [label, label.replace(/\(.*?\)/g, ''), ...(ALTRI_NOMI[k] || [])].forEach((n) => { const c = chiave(n); if (c && !per.has(c)) per.set(c, { k, label, unit: x.unit || '' }); });
    });
    return per;
};
const esami = [
    azP(/^(?:(?:misura|segna|esame|esami|registra) )?([a-zà-ù][a-zà-ù0-9 ()\-+.]*?) ?:? (\d+(?:[.,]\d+)?)(?: ?(?:mg\/dl|ng\/ml|pg\/ml|u\/l|g\/dl|µg\/dl|μg\/dl|%))?$/i, 'glicemia 92', 'scrivere un esame del sangue (ogni esame, col suo nome)', (m, c) => {
        const e = nomiEsami(c.db.rangeEmato).get(chiave(m[1]));
        return e ? oggiIn(c, { [e.k]: m[2] }, e.label, `${e.label} ${m[2]} ${e.unit}`.trim()) : null;
    }, { vago: true }),
    azP(/^(?:cancella|togli|elimina) (?:l['’])?esame (.+)$/i, 'cancella esame glicemia', 'togliere un esame dalla visita di oggi', (m, c) => {
        const e = nomiEsami(c.db.rangeEmato).get(chiave(m[1])), v = visite(c.p).reverse().find((x) => x.dettagli?.[e?.k]);
        return v ? scriviIn(c, v, { [e.k]: '' }, `cancellazione di ${e.label}`, `Cancellato ${e.label} (${v.dettagli[e.k]}) dalla visita del ${giornoBreve(giorno(v))}`) : errore(`Non trovo l’esame «${m[1]}»`);
    }),
];

const correzioni = [
    azP(/^visita del (.+?) ?: ?(.+)$/i, 'visita del 3/9: peso 52 vita 66', 'inserire o completare una visita passata', (m, c) => {
        const g = data(m[1], { passato: true }), { misure } = leggiMisure(m[2]);
        if (!g || !Object.keys(misure).length) return errore('Scrivi: visita del 3/9: peso 52 vita 66');
        if (g > oggi()) return errore('Quel giorno non è ancora arrivato');
        const c0 = visite(c.p).find((v) => giorno(v) === g);
        const nuovo = c0 ? c.p : { ...c.p, visite: [...(c.p.visite || []), { id: Date.now(), data: g, dietStatus: 'todo', note: '', peso: '', dettagli: {} }].sort((a, b) => giorno(b).localeCompare(giorno(a))) };
        const id = c0 ? c0.id : nuovo.visite.find((v) => giorno(v) === g && !(c.p.visite || []).includes(v)).id;
        return scriviP(c.p, scriviVisita(nuovo, id, misure)[0], `visita del ${giornoBreve(g)}`, `${c0 ? 'Aggiornata' : 'Creata'} la visita del ${giornoBreve(g)}: ${diciMisure(misure)}`);
    }, { libero: true }),
    suVisita(/^correggi (.+?) (?:della|del)(?: visita del| visita)? (.+?) (?:in |con |a )?(\d+(?:[.,]\d+)?)$/i, 'correggi peso del 1 ottobre 51,8', 'correggere una misura di una visita', 2, (m, c, v) => {
        const { misure } = leggiMisure(`${m[1]} ${m[3]}`);
        return Object.keys(misure).length ? scriviIn(c, v, misure, 'correzione', `Visita del ${giornoBreve(giorno(v))} · ${diciMisure(misure)}`) : errore(`Non leggo «${m[1]} ${m[3]}» come misura`);
    }),
    suVisita(/^nota (?:della |sulla )?(?:(?:visita )?del |(ultima visita))(.*?) ?: ?(.+)$/i, 'nota ultima visita: portare il diario', 'annotare una visita', 2, (m, c, v) =>
        scriviIn(c, v, { note: [v.note, m[3]].filter(Boolean).join(' · ') }, 'nota di visita', `Visita del ${giornoBreve(giorno(v))} · nota «${m[3]}»`), { libero: true }),
    suVisita(/^(?:sposta|cambia la data del)(?:la)? (?:visita )?(?:del |della )?(.+?) (?:al|a) (\d{1,2}[/.-]\d{1,2}(?:[/.-]\d{2,4})?|\d{1,2} [a-z]+(?: \d{4})?)$/i, 'sposta visita del 1/10 al 2/10', 'correggere la data di una visita', 1, (m, c, v) => {
        const g = data(m[2], { passato: true });
        return g ? scriviIn(c, v, { data: g }, 'data della visita', `La visita del ${giornoBreve(giorno(v))} ora è del ${giornoBreve(g)}`) : errore(`Non capisco il giorno «${m[2]}»`);
    }),
    suVisita(/^(?:elimina|cancella|togli)(?: la)? (?:(ultima) visita|visita (?:del |di )?(.+))$/i, 'elimina ultima visita', 'togliere una visita (chiede conferma)', 2, (m, c, v) => {
        const dopo = togliVisita(c.p, v);
        return dopo ? conferma(scriviP(c.p, dopo, 'eliminazione della visita', `Eliminata la visita del ${giornoBreve(giorno(v))}`), `Elimino la visita del ${giornoBreve(giorno(v))} di ${nomePaziente(c.p)}?`)
            : errore('Quella visita contiene un piano alimentare: prima elimina dieta');
    }),
];

// documenti da far firmare
const documento = (p, id, patch, frase) => scriviP(p, { ...p, documenti: { ...(p.documenti || {}), [id]: { ...docOf(p, id), ...patch } } }, 'documenti', `${nomePaziente(p)} · ${frase}`);
const DOC = { privacy: /privacy|consenso|informativa/i, incarico: /incarico|lettera|contratto/i };
const idDoc = (t) => (DOC.incarico.test(t) ? 'incarico' : 'privacy');
const nomeDoc = (id) => DOCS.find((d) => d.id === id).label;
const QUALE = '(privacy|consenso(?: privacy)?|informativa(?: privacy)?|incarico|lettera(?: di incarico)?|contratto)';
const docs = [
    azP(new RegExp(`^(?:consegna(?:t[oa])?(?: la| il| l['’])? ${QUALE}|${QUALE} consegnat[oa])(?: il (.+))?$`, 'i'), 'consegnata privacy', 'segnare un documento consegnato', (m, c) => {
        const id = idDoc(m[1] || m[2]), g = m[3] ? data(m[3], { passato: true }) : oggi();
        return g ? documento(c.p, id, { stato: 'consegnato', dataConsegna: g }, `${nomeDoc(id)}: consegnato il ${fmtDate(g)}`) : errore(`Non capisco il giorno «${m[3]}»`);
    }),
    azP(new RegExp(`^(?:firma(?:t[oa])?(?: la| il| l['’])? ${QUALE}|${QUALE} firmat[oa])(?: il (.+))?$`, 'i'), 'privacy firmata', 'segnare un documento firmato', (m, c) => {
        const id = idDoc(m[1] || m[2]), g = m[3] ? data(m[3], { passato: true }) : oggi();
        return g ? documento(c.p, id, { stato: 'firmato', dataConsegna: docOf(c.p, id).dataConsegna || g, dataFirma: g }, `${nomeDoc(id)}: firmato il ${fmtDate(g)}`) : errore(`Non capisco il giorno «${m[3]}»`);
    }),
    azP(new RegExp(`^(?:annulla firma(?: del| della| dell['’])? ${QUALE}|${QUALE} da consegnare)$`, 'i'), 'incarico da consegnare', 'rimettere un documento da consegnare', (m, c) => {
        const id = idDoc(m[1] || m[2]);
        return documento(c.p, id, { stato: 'da_consegnare', dataConsegna: '', dataFirma: '' }, `${nomeDoc(id)}: da consegnare`);
    }),
    azP(/^(?:firma tutto|documenti firmati|tutto firmato)$/i, 'firma tutto', 'segnare firmati tutti i documenti', (m, c) =>
        scriviP(c.p, { ...c.p, documenti: { ...(c.p.documenti || {}), ...Object.fromEntries(DOCS.map((d) => [d.id, { stato: 'firmato', dataConsegna: docOf(c.p, d.id).dataConsegna || oggi(), dataFirma: oggi() }])) } }, 'documenti', `${nomePaziente(c.p)} · tutti i documenti firmati oggi`)),
    leggo(/^documenti$/i, 'documenti', 'vedere lo stato dei documenti', (m, c) => ({
        righe: [r(`Documenti di ${nomePaziente(c.p)}`, 'acc'), ...tabella([['documento', 'stato', 'consegnato', 'firmato'], ...DOCS.map((d) => { const s = docOf(c.p, d.id); return [d.label, s.stato.replace(/_/g, ' '), s.dataConsegna ? fmtDate(s.dataConsegna) : '—', s.dataFirma ? fmtDate(s.dataFirma) : '—']; })]), sotto('privacy firmata  ·  incarico consegnato')],
    }), { p: true }),
];

export const CLINICA = [...parametri, ...testi, ...esami, ...correzioni, ...docs];
