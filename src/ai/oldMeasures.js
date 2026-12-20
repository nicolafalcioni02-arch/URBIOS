// Vecchie misure sparse in file qualsiasi: l'AI le riordina in JSON, qui le controlliamo e diventano visite.
import { CIRC_SITES, PLI_SITES } from '../views/analisi/sections/measureSites';

// [chiave salvata nella visita, nome, unità, minimo, massimo]
export const FIELDS = [
    ['peso', 'Peso', 'kg', 20, 400],
    ['altezza', 'Altezza', 'cm', 50, 250],
    ...CIRC_SITES.map((s) => [s.key, s.label.replace(/ \((min|max|dx)\)/, ''), 'cm', 10, 250]),
    ...PLI_SITES.map((s) => [s.key, `Plica ${s.label.toLowerCase()}`, 'mm', 1, 90]),
];

export const buildImportPrompt = (note = '') => `Ti allego dei file con misure antropometriche raccolte in date diverse, in formati disordinati. Riordinale.

Rispondi SOLO con questo JSON, senza altro testo:
{"format":"URBIOS-VISITE","visite":[{"data":"AAAA-MM-GG","peso":70.5,"note":""}]}

Un oggetto per ogni data. Campi ammessi oltre a "data" e "note" (usa esattamente queste chiavi):
${FIELDS.map(([k, label, unit]) => `- "${k}": ${label} in ${unit}`).join('\n')}

Regole: non inventare e non stimare nulla; ometti i campi che non ci sono; se una data è incerta non includere quella riga; se un valore è in un'altra unità convertilo; se destra e sinistra sono separate usa la destra. Non riportare nomi, contatti o altri dati personali.${note.trim() ? `\nIndicazioni sui file: ${note.trim()}` : ''}`;

const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(`${d}T12:00:00Z`).toISOString?.().slice(0, 10) === d;

// -> { ok, fatal, notes, visits: [{ data, peso, note, dettagli, exists }] }
export const parseImport = (text, existingDates = []) => {
    let raw;
    try {
        raw = JSON.parse(String(text).slice(String(text).indexOf('{'), String(text).lastIndexOf('}') + 1));
    } catch {
        return { ok: false, fatal: 'Non riesco a leggere la risposta: copia tutto il codice che ti ha dato l\'AI.', notes: [], visits: [] };
    }
    if (!Array.isArray(raw.visite)) return { ok: false, fatal: 'Nella risposta non ci sono visite. Usa la richiesta copiata da URBIOS.', notes: [], visits: [] };

    const notes = [];
    const seen = new Set();
    const visits = [];
    for (const r of raw.visite) {
        const data = String(r?.data || '');
        let valid = false;
        try { valid = isDate(data) && data <= new Date().toLocaleDateString('en-CA'); } catch { /* data impossibile */ }
        if (!valid) { notes.push(`Saltata una riga con data non valida: "${data}".`); continue; }
        if (seen.has(data)) { notes.push(`La data ${data} compare due volte: tengo la prima.`); continue; }
        const values = {};
        for (const [key, label, , min, max] of FIELDS) {
            if (r[key] === undefined || r[key] === null || r[key] === '') continue;
            const n = Number(String(r[key]).replace(',', '.'));
            if (Number.isFinite(n) && n >= min && n <= max) values[key] = n;
            else notes.push(`${data}: ${label} "${r[key]}" fuori scala, non importato.`);
        }
        const { peso, ...dettagli } = values;
        if (!peso) { notes.push(`${data}: manca il peso, riga saltata.`); continue; }
        seen.add(data);
        visits.push({ data, peso, note: String(r.note || '').slice(0, 500), dettagli, exists: existingDates.includes(data) });
    }
    visits.sort((a, b) => b.data.localeCompare(a.data));
    if (!visits.length) return { ok: false, fatal: ['Nessuna visita importabile.', ...notes].join(' '), notes, visits };
    return { ok: true, fatal: '', notes, visits };
};
