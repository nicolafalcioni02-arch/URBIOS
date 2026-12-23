// Hacker mode, azioni — l'archivio alimenti: aggiungere, correggere, copiare, togliere.
import { archivioAlimenti } from '../../rotta/logic/dieta';
import { az, conferma, errore, it, leggo, normalize, num, ok, r, sotto, tabella } from './comune';
import { NOMI_NUTRIENTI, quale, trovaNutriente, scrivi as conUnita } from './nutrienti';

const titolo = (s) => s.trim().replace(/\s+/g, ' ').replace(/^./, (c) => c.toUpperCase());
const stesso = (db, nome) => archivioAlimenti(db).find((f) => normalize(f.name) === normalize(nome));
const NUM = '(\\d+(?:[.,]\\d+)?)';
const scriviAlimento = (c, prima, dopo, frase, note = []) => ({
    righe: [ok(frase), ...note.map(sotto), sotto('annulla  per tornare indietro')], dice: frase,
    scrivi: { lista: 'diet_food_db', chiave: 'name', id: (prima || dopo).name, prima, dopo, base: archivioAlimenti(c.db), inTesta: true, testo: frase },
});

// «… 380 kcal 20p 45c 12g fibre 3 porzione 40 categoria Dolci» → i valori per 100 g e il nome che resta davanti
const LETTURE = [
    ['categoria', /\bcategoria (.+)$/i],
    ['kcal', new RegExp(`\\b(?:kcal ?${NUM}|${NUM} ?(?:kcal|calorie))`, 'i')],
    ['porzione', new RegExp(`\\bporzione ?${NUM}(?: ?g)?`, 'i')],
    ['fibre', new RegExp(`\\b(?:fibre ?${NUM}|${NUM} ?g? (?:di )?fibre)`, 'i')],
    ['p', new RegExp(`\\b(?:(?:p|pro|proteine) ?${NUM}(?: ?g\\b)?|${NUM} ?(?:g )?(?:p|pro|proteine)\\b)`, 'i')],
    ['c', new RegExp(`\\b(?:(?:c|cho|carbo|carboidrati) ?${NUM}(?: ?g\\b)?|${NUM} ?(?:g )?(?:c|cho|carbo|carboidrati)\\b)`, 'i')],
    ['f', new RegExp(`\\b(?:(?:grassi|lipidi|f|g) ?${NUM}(?: ?g\\b)?|${NUM} ?(?:g (?:di )?)?(?:grassi|lipidi|f|g)\\b)`, 'i')],
];
const leggiAlimento = (testo) => {
    let resto = testo;
    const v = {};
    LETTURE.forEach(([k, re]) => {
        const m = resto.match(re);
        if (!m) return;
        v[k] = k === 'categoria' ? titolo(m[1]) : num(m[1] ?? m[2]);
        resto = `${resto.slice(0, m.index)} | ${resto.slice(m.index + m[0].length)}`;
    });
    return { nome: titolo(resto.split('|')[0].replace(/[:,;(-]+\s*$/, '')), ...v };
};
export const nuovo = (nome, v) => {
    const p = v.p ?? 0, c = v.c ?? 0, f = v.f ?? 0, kcal = v.kcal ?? Math.round(4 * p + 4 * c + 9 * f);
    return { name: nome, category: v.categoria || 'Aggiunti da me', kcal, p, c, f, energy_kcal: kcal, proteins: p, available_carbohydrates: c, lipids: f, ...(v.fibre !== undefined && { total_fiber: v.fibre }), ...(v.porzione && { portion: v.porzione }) };
};

const azioniSuUno = (re, uso, fa, gruppoNome, riga, fai) => az(re, uso, fa, (m, c) => {
    const { uno, esito } = quale(c.db, m[gruppoNome], (n) => riga(m, n));
    return uno ? fai(m, c, uno) : esito;
}, { libero: true });

export const ALIMENTI = [
    az(/^(?:nuovo|crea(?: un)?|inserisci(?: un)?|aggiungi(?: un)?) alimento (.+)$/i, 'nuovo alimento Barretta cacao 380 kcal 20p 45c 12g', 'un alimento nuovo, con i valori per 100 g', (m, c) => {
        const { nome, ...v } = leggiAlimento(m[1]);
        if (!nome || (v.kcal === undefined && v.p === undefined && v.c === undefined && v.f === undefined)) return errore('Scrivi nome e valori per 100 g', 'nuovo alimento Barretta cacao 380 kcal 20p 45c 12g');
        if (stesso(c.db, nome)) return errore(`«${nome}» c’è già`, `imposta proteine 20 a ${nome}  per correggerlo`);
        const f = nuovo(nome, v);
        return scriviAlimento(c, undefined, f, `Nuovo alimento «${nome}»: ${it(f.kcal)} kcal · P ${it(f.p, 1)} · C ${it(f.c, 1)} · G ${it(f.f, 1)} (per 100 g)`, v.kcal === undefined ? ['kcal = 4 × proteine + 4 × carboidrati + 9 × grassi'] : []);
    }, { libero: true }),
    az(new RegExp(`^(?:imposta|correggi|scrivi) (${[...NOMI_NUTRIENTI].sort((a, b) => b.length - a.length).join('|')}) ${NUM}(?: ?(?:g|mg|µg|mcg|kcal))? (?:a|al|di|del|della|per|in) (?:alimento )?(.+)$`, 'i'), 'imposta ferro 2,5 a pane bianco', 'correggere un valore (per 100 g)', (m, c) => {
        const n = trovaNutriente(m[1]);
        if (!n.chiave) return errore(`${n.nome} è un valore calcolato: non si scrive a mano da qui`);
        const { uno, esito } = quale(c.db, m[3], (x) => `imposta ${m[1]} ${m[2]} a ${x}`);
        if (!uno) return esito;
        const val = num(m[2]);
        const dopo = { ...uno, [n.chiave]: val, ...(n.voce && { [n.voce]: val }) };
        return scriviAlimento(c, uno, dopo, `${uno.name}: ${n.nome.toLowerCase()} ${conUnita(val, n)} per 100 g`, ['i piani già scritti tengono le kcal e i macro di quando l’hai aggiunto']);
    }, { libero: true }),
    azioniSuUno(/^duplica(?: l['’])? ?alimento (.+?) come (.+)$/i, 'duplica alimento pane bianco come Pane di casa', 'copiare un alimento per modificarlo', 1, (m, n) => `duplica alimento ${n} come ${m[2]}`, (m, c, f) => {
        const nome = titolo(m[2]);
        return stesso(c.db, nome) ? errore(`«${nome}» c’è già`) : scriviAlimento(c, undefined, { ...f, name: nome }, `«${nome}» creato copiando ${f.name}`);
    }),
    azioniSuUno(/^rinomina(?: l['’])? ?alimento (.+?) (?:in|come) (.+)$/i, 'rinomina alimento pane bianco in Pane comune', 'cambiare nome a un alimento', 1, (m, n) => `rinomina alimento ${n} in ${m[2]}`, (m, c, f) => {
        const nome = titolo(m[2]);
        return stesso(c.db, nome) ? errore(`«${nome}» c’è già`) : scriviAlimento(c, f, { ...f, name: nome }, `${f.name} ora si chiama «${nome}»`, ['nei piani già scritti resta il nome di prima']);
    }),
    azioniSuUno(/^(?:elimina|cancella|togli|rimuovi)(?: l['’])? ?alimento (.+)$/i, 'elimina alimento pane bianco', 'togliere un alimento dall’archivio (chiede conferma)', 1, (m, n) => `elimina alimento ${n}`, (m, c, f) => conferma(scriviAlimento(c, f, undefined, `Tolto «${f.name}» dall’archivio alimenti`), `Tolgo «${f.name}» dall’archivio alimenti?`)),
    azioniSuUno(new RegExp(`^porzione (?:di |del |della )?(.+?) ${NUM} ?(?:g|grammi)?$`, 'i'), 'porzione di pane bianco 60', 'scrivere la porzione di un alimento', 1, (m, n) => `porzione di ${n} ${m[2]}`, (m, c, f) => scriviAlimento(c, f, { ...f, portion: num(m[2]) }, `${f.name}: porzione ${m[2]} g`)),
    azioniSuUno(/^categoria (?:di |del |della )?(.+?) ?: ?(.+)$/i, 'categoria di pane bianco: Cereali', 'spostare un alimento di categoria', 1, (m, n) => `categoria di ${n}: ${m[2]}`, (m, c, f) => scriviAlimento(c, f, { ...f, category: titolo(m[2]) }, `${f.name}: categoria «${titolo(m[2])}»`)),
    leggo(/^(?:miei alimenti|alimenti (?:miei|aggiunti|nuovi))$/i, 'miei alimenti', 'gli alimenti aggiunti o rinominati da te', (m, c) => {
        const base = new Set(archivioAlimenti({}).map((f) => f.name)), l = archivioAlimenti(c.db).filter((f) => !base.has(f.name));
        return { righe: l.length ? [r(`Alimenti tuoi: ${l.length}`, 'acc'), ...tabella([['alimento', 'kcal', 'proteine', 'carboidrati', 'grassi', 'categoria'], ...l.slice(0, 60).map((f) => [f.name, it(num(f.energy_kcal ?? f.kcal)), it(num(f.proteins ?? f.p), 1), it(num(f.available_carbohydrates ?? f.c), 1), it(num(f.lipids ?? f.f), 1), f.category || '—'])])] : [sotto('Nessuno: nuovo alimento <nome> 250 kcal 10p 30c 8g')] };
    }),
    leggo(/^categorie(?: (?:degli |di )?alimenti)?$/i, 'categorie alimenti', 'le categorie dell’archivio', (m, c) => {
        const n = new Map();
        archivioAlimenti(c.db).forEach((f) => n.set(f.category || '—', (n.get(f.category || '—') || 0) + 1));
        return { righe: [r('Categorie degli alimenti', 'acc'), ...tabella([['categoria', 'alimenti'], ...[...n].sort((a, b) => a[0].localeCompare(b[0], 'it')).map(([k, v]) => [k, v])]), sotto('alimenti in categoria <nome>  per leggerne una')] };
    }),
    leggo(/^alimenti (?:in|di|della) categoria (.+)$/i, 'alimenti in categoria Legumi', 'gli alimenti di una categoria', (m, c) => {
        const l = archivioAlimenti(c.db).filter((f) => normalize(f.category || '').includes(normalize(m[1])));
        return l.length ? { righe: [r(`${l[0].category}: ${l.length}`, 'acc'), ...tabella([['alimento', 'kcal', 'proteine', 'carboidrati', 'grassi'], ...l.slice(0, 40).map((f) => [f.name, it(num(f.energy_kcal ?? f.kcal)), it(num(f.proteins ?? f.p), 1), it(num(f.available_carbohydrates ?? f.c), 1), it(num(f.lipids ?? f.f), 1)])]), ...(l.length > 40 ? [sotto(`primi 40 di ${l.length}`)] : [])] } : errore(`Nessuna categoria «${m[1]}»`, 'categorie alimenti');
    }, { libero: true }),
];
