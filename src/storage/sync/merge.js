// Unione a tre vie dell'archivio (PURA), tutta da sola: nessuna domanda. `base` = versione da cui sono partiti
// entrambi, `mine` = quella aperta, `theirs` = l'altra.
// Regole: si tiene ciò che è cambiato da una parte sola; ciò che è aggiunto si aggiunge; ciò che è cancellato da una
// parte e rimasto intatto dall'altra si cancella (lo Storico ne ha copia); cancellato e modificato: resta.
// Stesso dato cambiato da entrambi: testi lunghi ed elenchi semplici si tengono tutti e due, altrimenti vale `mine`
// (l'altro resta nello Storico). Senza `base` non si cancella mai nulla.

import { unisciDallApp } from './dallApp.js';

const DEVICE_KEYS = new Set(['connect']); // impostazioni di QUESTO dispositivo: non viaggiano
const STAMPS = new Set(['updatedAt', 'savedAt', 'lastSavedAt']); // vale la più recente
const NAMES = { pazienti: 'Paziente', visite: 'Visita', schede: 'Scheda', fatture: 'Fattura', agenda: 'Appuntamento', spese: 'Spesa', diet_food_db: 'Alimento', diet_meal_library: 'Ricetta', chef_menus: 'Menù', training_exercise_db: 'Esercizio', formule: 'Formula' };
const RECORD_DEPTH = 2; // elenchi fino a questa profondità = schede (si nominano nel resoconto); più dentro = dettagli

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const isHeavy = (v) => !!v && typeof v === 'object';

export const equal = (a, b) => {
    if (a === b) return true;
    if (!isHeavy(a) || !isHeavy(b) || Array.isArray(a) !== Array.isArray(b)) return false;
    const ka = Object.keys(a).filter((k) => a[k] !== undefined);
    const kb = Object.keys(b).filter((k) => b[k] !== undefined);
    return ka.length === kb.length && ka.every((k) => equal(a[k], b[k]));
};

// elenco di oggetti con id → mappa (gli id ripetuti si numerano, così nessuno sparisce); altrimenti null
const keyed = (list) => {
    if (!Array.isArray(list) || !list.every((x) => isObj(x) && x.id !== undefined && x.id !== null && x.id !== '')) return null;
    const seen = new Map();
    return new Map(list.map((x) => {
        const n = seen.get(String(x.id)) || 0;
        seen.set(String(x.id), n + 1);
        return [n ? `${x.id}#${n}` : String(x.id), x];
    }));
};

const norm = (s) => String(s || '').trim().toLowerCase();
const samePerson = (a, b) => norm(a.nome) === norm(b.nome) && norm(a.cognome) === norm(b.cognome);

export const describe = (v) => {
    if (v === undefined || v === null || v === '') return '(vuoto)';
    if (Array.isArray(v)) return v.every((x) => !isHeavy(x)) ? v.join(', ').slice(0, 140) : `elenco di ${v.length} voci`;
    if (typeof v === 'object') {
        const who = [v.nome, v.cognome].filter(Boolean).join(' ');
        return who || v.titolo || v.title || v.name || (v.data ? `del ${String(v.data).slice(0, 10)}` : '') || (v.numero ? `n. ${v.numero}` : '') || 'blocco di dati';
    }
    return String(v).slice(0, 140);
};

const isText = (v) => typeof v === 'string' && (v.length > 30 || v.includes('\n'));
// solo dove unire non rovina niente: due elenchi di voci semplici o due testi (non due menù uno dopo l'altro)
const simple = (v) => Array.isArray(v) && v.every((x) => !isHeavy(x));
const canBoth = (a, b) => (simple(a) && simple(b)) || (isText(a) && isText(b));
const both = (a, b) => (Array.isArray(a) ? [...a, ...b.filter((x) => !a.some((y) => equal(x, y)))] : a.includes(b) ? a : b.includes(a) ? b : `${a}\n${b}`);

// `deleted` si passa da un'unione alla successiva: ciò che è stato cancellato non torna con una copia uguale
export const merge3 = (base, mine, theirs, prefix = '', deleted = new Map()) => {
    const conflicts = [];
    const removals = [];
    const recovered = [];
    const additions = []; // schede nuove arrivate dall'altro
    const kept = []; // pazienti non cancellati perché sparivano in troppi insieme

    // l'altro ha tolto qualcosa che qui è rimasto com'era
    const removedThere = (value, ctx) => {
        if (ctx.keep) {
            kept.push(ctx.label);
            return value;
        }
        if (ctx.depth <= RECORD_DEPTH && (ctx.item || isHeavy(value))) removals.push(ctx.label);
        deleted.set(ctx.path.join('/'), value);
        return undefined;
    };

    const walk = (b, m, t, ctx) => {
        if (equal(m, t)) return m;
        if (b !== undefined && equal(t, b)) return m; // cambiato solo qui (anche: cancellato qui)
        if (m === undefined) {
            if (deleted.has(ctx.path.join('/')) && equal(t, deleted.get(ctx.path.join('/')))) return undefined;
            if (b !== undefined) recovered.push(ctx.label); // cancellato qui ma modificato di là: torna
            return t;
        }
        if (t === undefined) {
            if (b === undefined) return m;
            if (equal(m, b)) return removedThere(m, ctx);
            recovered.push(ctx.label); // cancellato di là ma modificato qui: resta
            return m;
        }
        if (ctx.key === 'dallApp' && isObj(m) && isObj(t)) return unisciDallApp(m, t); // si accumula: non si sceglie
        if (isObj(m) && isObj(t)) {
            const out = {};
            new Set([...Object.keys(m), ...Object.keys(t)]).forEach((k) => {
                const v = DEVICE_KEYS.has(k) && !ctx.path.length ? m[k] : walk(isObj(b) ? b[k] : undefined, m[k], t[k], child(ctx, k));
                if (v !== undefined) out[k] = v;
            });
            return out;
        }
        const mk = keyed(m);
        const tk = keyed(t);
        if (mk && tk) return list(keyed(b) || new Map(), mk, tk, ctx);
        const key = ctx.path[ctx.path.length - 1];
        if (b !== undefined && equal(m, b)) return t; // cambiato solo di là
        if (STAMPS.has(key)) return String(t) > String(m) ? t : m;
        if (key === 'schemaVersion') return Math.max(m, t);
        conflicts.push({ id: ctx.id, label: ctx.label, mine: describe(m), theirs: describe(t) });
        // le impostazioni dell'app paziente non si incollano una sotto l'altra: il messaggio resta uno
        return canBoth(m, t) && ctx.path[0] !== 'appPaziente' ? both(m, t) : m;
    };

    // il nome di un elenco (pazienti, visite...) non si ripete: lo dice già la voce che contiene
    const child = (ctx, k) => ({ path: [...ctx.path, k], id: `${ctx.id}/${k}`, label: [ctx.label, NAMES[k] ? '' : k].filter(Boolean).join(' · '), depth: ctx.depth, key: k, item: false });

    const list = (bk, mk, tk, ctx) => {
        const depth = ctx.depth + 1;
        const name = NAMES[ctx.key] || ctx.key || 'Voce';
        const out = [];
        let added = false;
        // l'ordine è di chi ha toccato l'elenco: se qui è rimasto com'era vale quello di là (se no due Mac si rincorrono)
        const untouched = equal([...mk.values()], [...bk.values()]);
        // più di metà dei pazienti spariti in un colpo (archivio azzerato per sbaglio?): non si cancella nessuno
        const gone = [...mk.keys()].filter((id) => bk.has(id) && !tk.has(id) && equal(mk.get(id), bk.get(id)));
        const keep = ctx.key === 'pazienti' && gone.length > 2 && gone.length * 2 > mk.size;
        new Set(untouched ? [...tk.keys(), ...mk.keys()] : [...mk.keys(), ...tk.keys()]).forEach((id) => {
            const m = mk.get(id);
            const t = tk.get(id);
            const b = bk.get(id);
            const item = { path: [...ctx.path, id], id: `${ctx.id}/${id}`, label: [ctx.label, `${name} ${describe(m || t)}`].filter(Boolean).join(' · '), depth, key: ctx.key, item: true, keep };
            // due persone diverse nate con lo stesso codice sui due dispositivi: si tengono entrambe
            if (ctx.key === 'pazienti' && !b && m && t && !samePerson(m, t)) {
                out.push(m, { ...t, id: `${t.id}-2` });
                additions.push(`Paziente ${describe(t)}`);
                added = true;
                return;
            }
            const v = walk(b, m, t, item);
            if (v !== undefined) {
                out.push(v);
                if (!m) {
                    added = true;
                    if (depth <= RECORD_DEPTH) additions.push(item.label);
                }
            }
        });
        if (added && ctx.key === 'visite') out.sort((x, y) => String(y.data).localeCompare(String(x.data))); // l'app legge la prima come ultima visita
        return out;
    };

    const data = walk(base, mine, theirs, { path: [], id: prefix, label: '', depth: 0, key: '', item: false });
    return { data, conflicts, removals, recovered, additions, kept };
};

// cose che l'unione non può sistemare da sola ma il professionista deve sapere
export const warnings = (db) => {
    const out = [];
    const seen = new Set();
    const once = (key, text) => (seen.has(key) ? out.push(text) : seen.add(key));
    (db.pazienti || []).forEach((p) => {
        once(`p|${norm(p.nome)}|${norm(p.cognome)}|${p.dataNascita || ''}`, `Forse c’è due volte lo stesso paziente: ${describe(p)}`);
        (p.fatture || []).forEach((f) => once(`f|${f.prefisso || ''}|${f.numero}|${f.anno}`, `Due fatture con il numero ${f.prefisso || ''}${f.numero}/${f.anno}`));
    });
    return out;
};

const some = (list) => list.slice(0, 2).join(', ') + (list.length > 2 ? ` e altre ${list.length - 2} voci` : '');
// una riga per dire cosa è successo, senza chiedere niente
export const summary = ({ additions, removals, kept = [], warnings: notes = [] }) =>
    [
        additions.length && `Arrivato: ${some(additions)}`,
        removals.length && `Cancellato: ${some(removals)}`,
        kept.length && `Non ho cancellato ${kept.length} pazienti in un colpo solo`,
        notes[0],
    ].filter(Boolean).join(' · ') || 'Aggiornato con le modifiche dell’altro dispositivo';
