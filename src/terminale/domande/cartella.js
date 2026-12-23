// Hacker mode — la cartella per intero: tutte le misure, gli esami e le note, così come sono scritti.
// Solo lettura: niente intervalli di riferimento, segnalazioni o commenti sui valori.
import { getVisitFields } from '../../ai/fieldRegistry';
import { measureLabel } from '../../components/patient/measureLabels';
import { etaAl, num, segno, sessoDi } from '../../rotta/logic/base';
import { memoria } from '../../rotta/logic/memoria';
import { MISURA } from './misure';
import { corpi, giornoBreve, it, nomePaziente, ok, r, sotto, tabella, vuoto } from './comune';

const COLONNE = 6; // le visite più recenti affiancate
const pieno = (v) => ['string', 'number'].includes(typeof v) && String(v).trim() !== '';
const scritto = (v) => (/^-?\d+(\.\d+)?$/.test(String(v).trim()) ? String(v).trim().replace('.', ',') : String(v).trim());
const unita = (u) => (u ? ` (${u})` : '');
const maiuscola = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// le visite con almeno uno di questi dati, dalla più recente
const conDati = (p, chiavi) => [...corpi(p)].reverse().filter((x) => chiavi(x).length);
// «questa − quella», solo quando tutte e due sono numeri
const scarto = (a, b) => (num(a) !== null && num(b) !== null ? segno(num(a) - num(b), 2) : '—');
// un gruppo di righe (nome, valore di ogni visita) → una tabella con le date in testa; conScarto: due visite, e la differenza
const griglia = (titolo, visite, righe, conScarto) => {
    const due = conScarto && visite.length === 2;
    const piene = righe.map(([nome, val]) => [nome, ...visite.map((x) => { const v = val(x); return pieno(v) ? scritto(v) : '—'; }), ...(due ? [scarto(val(visite[0]), val(visite[1]))] : [])]).filter((x) => x.slice(1).some((v) => v !== '—'));
    // griglia: i gruppi uno sotto l’altro tengono le colonne alla stessa larghezza
    return piene.length ? tabella([[maiuscola(titolo), ...visite.map((x) => giornoBreve(x.t)), ...(due ? ['differenza'] : [])], ...piene]).map((x) => ({ ...x, griglia: true })) : [];
};
const altre = (tutte) => (tutte > COLONNE ? [sotto(`Qui le ultime ${COLONNE} visite di ${tutte}`)] : []);

const dett = (k) => (x) => x.v.dettagli?.[k];
const chiaviDi = (visite, re) => [...new Set(visite.flatMap((x) => Object.entries(x.v.dettagli || {}).filter(([k, v]) => re.test(k) && pieno(v)).map(([k]) => k)))];
const calcolata = (id) => { const m = MISURA(id); return [`${maiuscola(m.nome)}${unita(m.u)}`, (x) => { const v = m.val(x); return v > 0 ? it(v, m.dec) : ''; }]; };

// le tabelle delle misure per le visite date (la più recente per prima), con le formule di ciò che è calcolato
export const tabelleMisure = (l, db, conScarto) => {
    const campo = Object.fromEntries(getVisitFields(db.rangeEmato).map((f) => [f.key, f]));
    const dalRegistro = (k) => [`${campo[k]?.label || measureLabel(k)}${unita(campo[k]?.unit)}`, dett(k)];
    const gruppo = (titolo, re, u) => griglia(titolo, l, chiaviDi(l, re).map((k) => [`${measureLabel(k)}${unita(u)}`, dett(k)]), conScarto);
    const righe = [
        ...griglia('misure', l, [['Peso (kg)', (x) => (x.peso ? it(x.peso, 1) : '')], ...['altezza', 'cm_collo', 'cm_torace', 'cm_vita_min', 'cm_fianchi_max'].map(dalRegistro), calcolata('bmi'), calcolata('grasso'), calcolata('magra')], conScarto),
        ...gruppo('circonferenze', /^circ_/, 'cm'),
        ...gruppo('pliche', /^pl_/, 'mm'),
        ...gruppo('diametri', /^dm_/), // senza unità: la scheda visita e la finestra misure ne indicano due diverse
        ...gruppo('lunghezze', /^len_/, 'cm'),
        ...griglia('bioimpedenza', l, [['Rz, resistenza (Ω)', dett('biva_rz')], ['Xc, reattanza (Ω)', dett('biva_xc')]], conScarto),
        ...griglia('stato generale', l, ['pa_max', 'pa_min', 'hr', 'spo2', 'ore_sonno', 'stress', 'alvo', 'diuresi'].map(dalRegistro), conScarto),
    ];
    const formule = ['bmi', 'grasso', 'magra'].map(MISURA).map((m) => [m, m.val(l[0]) > 0 && m.come?.(l[0])]).filter(([, c]) => c).map(([m, c]) => sotto(`${m.nome}: ${c}`));
    return [...righe, ...formule];
};

export const tutteLeMisure = (p, db) => {
    const tutte = [...corpi(p)].reverse(), l = tutte.slice(0, COLONNE);
    if (!l.length) return [sotto(`${nomePaziente(p)} non ha visite. Scrivi: misura peso 80`)];
    return [ok(`${nomePaziente(p)} · misure`), ...tabelleMisure(l, db), ...altre(tutte.length)];
};

const EMATO = /^b[a-z]_/;
export const tabelleEsami = (l, db, conScarto) => {
    const range = db.rangeEmato || {}, ordine = Object.keys(range);
    const chiavi = chiaviDi(l, EMATO).sort((a, b) => (ordine.indexOf(a) + 1 || 999) - (ordine.indexOf(b) + 1 || 999));
    return griglia('esame', l, chiavi.map((k) => [`${range[k]?.label || measureLabel(k.slice(3))}${unita(range[k]?.unit)}`, dett(k)]), conScarto);
};
export const haEsami = (x) => chiaviDi([x], EMATO).length;
export const gliEsami = (p, db) => {
    const tutte = conDati(p, (x) => chiaviDi([x], EMATO));
    if (!tutte.length) return [sotto(`${nomePaziente(p)}: nessun esame del sangue registrato`)];
    return [ok(`${nomePaziente(p)} · esami del sangue`), ...tabelleEsami(tutte.slice(0, COLONNE), db), ...altre(tutte.length)];
};

// i testi scritti in visita, con il loro nome
const TESTI = [['note', ''], ['Anamnesi', 'anamnesi'], ['Note_Rilevanti', 'note rilevanti'], ['Note_Benessere_Psico_Fisico', 'benessere psico-fisico'], ['Note_Funzioni_Organiche', 'funzioni organiche'], ['Note_Metabolismo_Cardio', 'metabolismo e cuore'], ['Attivita_Fisica', 'attività fisica'], ['valutazione_report', 'conclusioni']];
const voce = (nome, testo) => r(nome ? `${nome}: ${testo}` : testo);
const sezione = (titolo, righe) => (righe.length ? [r(titolo.toUpperCase(), 'acc'), ...righe] : []);
export const testiVisita = (x) => TESTI.map(([k, nome]) => [nome, k === 'note' ? x.v.note : x.v.dettagli?.[k]]).filter(([, t]) => pieno(t)).map(([n, t]) => voce(n, t));

export const tutteLeNote = (p) => {
    const inCartella = [['', p.note], ['anamnesi familiare', p.anamnesi_familiare]].filter(([, t]) => !vuoto(t)).map(([n, t]) => voce(n, t));
    const appunti = memoria(p).appunti.map((a) => r(`${giornoBreve(a.quando)} · ${a.nota}`));
    const visite = [...corpi(p)].reverse().flatMap((x) => sezione(`visita del ${giornoBreve(x.t)}`, testiVisita(x)));
    const righe = [...sezione('cartella', inCartella), ...sezione('appunti', appunti), ...visite];
    return righe.length ? [ok(`${nomePaziente(p)} · note`), ...righe] : [sotto(`Nessuna nota per ${nomePaziente(p)}`)];
};

const DATI = [['nato il', (p) => p.dataNascita && giornoBreve(p.dataNascita)], ['codice fiscale', (p) => p.cf], ['telefono', (p) => p.cellulare || p.telefono], ['email', (p) => p.email], ['indirizzo', (p) => [p.indirizzo, p.cap, p.citta].filter(Boolean).join(', ')], ['lavoro', (p) => p.professione], ['obiettivo', (p) => p.obiettivo], ['patologie', (p) => p.patologie], ['farmaci e integratori', (p) => p.farmaci], ['allergie', (p) => p.allergie]];

export const tuttaLaCartella = (p, db) => [
    ok(`${nomePaziente(p)} · ${sessoDi(p) === 'F' ? 'donna' : 'uomo'}${etaAl(p) !== null ? `, ${etaAl(p)} anni` : ''}`),
    ...sezione('dati', DATI.map(([n, v]) => [n, v(p)]).filter(([, t]) => pieno(t)).map(([n, t]) => voce(n, t))),
    ...tutteLeMisure(p, db).slice(1),
    ...gliEsami(p, db).slice(1),
    ...tutteLeNote(p).slice(1),
];
