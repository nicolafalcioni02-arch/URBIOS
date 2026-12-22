// Rotta — ciò che URBIOS nota e propone. Motore locale: usa la calibrazione sulla bilancia, l'analisi del carico e i limiti di sicurezza.
// Ogni proposta è una BOZZA della linea (mai una modifica): porta la leva da toccare, il valore e una riga di motivo.
import { dayStatus } from '../../components/patient/diet/guided/guidedLogic';
import { isActive, sameDay, startOf } from '../../components/agenda/agendaLogic';
import { GIORNO, KCAL_KG, clamp, mantenimento, ritmoMedio, ritmoSettimana, statoPeso } from './peso';
import { conKcal, grammi, kcalMenu, spostaMacro } from './piatto';
import { proietta, statoCarico } from './carico';

export const it = (n, d = 1) => Number(n).toLocaleString('it-IT', { maximumFractionDigits: d, useGrouping: 'always' });
export const segno = (n, d = 1) => (Math.abs(n) < 0.5 / 10 ** d ? '0' : `${n > 0 ? '+' : n < 0 ? '−' : ''}${it(Math.abs(n), d)}`);
export const dataBreve = (t, anno = false) => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', ...(anno && { year: 'numeric' }) });
export const daQuanto = (giorni) => (giorni < 14 ? `${Math.round(giorni)} giorni` : giorni < 90 ? `${Math.round(giorni / 7)} settimane` : `${Math.round(giorni / 30.4)} mesi`);

// Verso dove va il piano: lo dice il piano stesso, altrimenti l'obiettivo scritto in anagrafica.
export const verso = (st) => {
    if (st.protetto === 'sottopeso') return 'su';
    if (st.protetto) return 'fermo';
    const g = st.attuale?.calc?.guided?.goal;
    if (g) return { dim: 'giu', mass: 'su', man: 'fermo' }[g];
    const adj = Number(st.attuale?.calc?.kcalAdjustPct) || 0;
    if (Math.abs(adj) >= 3) return adj < 0 ? 'giu' : 'su';
    const ob = String(st.p.obiettivo || '').toLowerCase();
    if (/perd|dimagr|calare|ridurre il peso|dimagrimento/.test(ob)) return 'giu';
    if (/aumentare (?:la |di )?(?:massa|peso)|mettere massa|prendere peso|ipertrof/.test(ob)) return 'su';
    return 'fermo';
};

export const proposteDieta = (st) => {
    if (st.manca?.length) return [];
    const out = [];
    const add = (id, dove, leve, titolo, perche, forza) => out.push({ id: `${id}:${st.attuale?.id || 0}:${st.ultima.t}`, faccia: 'peso', dove, titolo, bozza: { ...st.base, ...leve }, perche, forza });
    const dir = verso(st);
    const ritmo = ritmoSettimana(st, st.base.kcal, st.laf);
    const pct = (ritmo / st.kgOggi) * 100;
    const kcalRitmo = (kgSett) => Math.round((mantenimento(st, st.kgOggi, st.laf) + (kgSett * KCAL_KG) / 7) / 10) * 10;
    const passo = (k, max = 180) => clamp(clamp(k, st.base.kcal - max, st.base.kcal + max), st.limiti.min, st.limiti.max);
    const allena = !!statoCarico(st.p, st.oggi).attiva;

    if (!st.attuale) return [];
    if (dir === 'su' && ritmo < 0.1) {
        const k = passo(kcalRitmo(0.25), 350);
        if (k > st.base.kcal) add('sale', 'kcal', conKcal(st, st.base, k), `${it(k, 0)} kcal`, st.protetto === 'sottopeso' ? `IMC ${it(st.imc)}: con le kcal attuali non risale` : `il peso non sale: così prende ${it(ritmoMedio(st, k, st.laf), 2)} kg a settimana`, 3);
    }
    if (dir === 'fermo' && st.protetto && ritmo < -0.05) add('tutela', 'kcal', conKcal(st, st.base, kcalRitmo(0)), `${it(kcalRitmo(0), 0)} kcal`, `${st.protetto}: il piano attuale fa perdere peso`, 4);
    if (dir === 'giu') {
        if (pct < -1) {
            const k = passo(kcalRitmo(-0.007 * st.kgOggi), 400);
            add('frena', 'kcal', conKcal(st, st.base, k), `${it(k, 0)} kcal`, `perde ${it(-ritmo)} kg a settimana, oltre l’1%: rallentare protegge la massa magra`, 3);
        } else if (pct > -0.2) {
            const ora = ritmo > 0.02 ? 'il peso risale' : ritmo > -0.05 ? 'il peso è fermo' : `perde solo ${it(-ritmoMedio(st, st.base.kcal, st.laf), 2)} kg a settimana`;
            // sotto il metabolismo basale non si propone di mangiare meno: si propone di muoversi di più
            const k = Math.max(passo(kcalRitmo(-0.005 * st.kgOggi)), Math.min(st.base.kcal, Math.ceil(st.rmr / 10) * 10));
            if (k <= st.base.kcal - 80) add('stallo', 'kcal', conKcal(st, st.base, k), `${it(k, 0)} kcal`, `ora ${ora}, così ${it(Math.abs(ritmoMedio(st, k, st.laf)), 2)}`, 3);
            else {
                const laf = Math.min(2, Math.round((st.laf + 0.1) * 100) / 100);
                add('moto', 'laf', { laf }, `più movimento, attività ${it(laf, 2)}`, `ora ${ora} e il cibo è già vicino al metabolismo basale. Così ${it(Math.abs(ritmoMedio(st, st.base.kcal, laf)), 2)}`, 3);
            }
        }
    }
    const gkg = grammi(st.base.kcal, st.base.macro).p / st.kgOggi;
    const serve = dir === 'giu' && allena ? 1.6 : allena ? 1.4 : dir === 'giu' ? 1.2 : 0;
    if (serve && gkg < serve - 0.1) {
        const m = spostaMacro(st.base.macro, 'p', Math.min(35, Math.ceil((serve * st.kgOggi * 400) / st.base.kcal)));
        const g = grammi(st.base.kcal, m).p / st.kgOggi;
        if (g > gkg + 0.08) add('proteine', 'p', { macro: m }, `${it(grammi(st.base.kcal, m).p, 0)} g di proteine`, `${it(gkg)} g/kg ${dir === 'giu' ? 'in deficit' : 'con l’allenamento'}${allena && dir === 'giu' ? ' con i pesi' : ''} è poco, così ${it(g)}`, 2);
    }
    const lontano = (st.attuale.giorni || []).map((d) => dayStatus(d, Number(d.type && d.targets?.kcal) || st.base.kcal)).filter((x) => x.id === 'off').length;
    if (lontano && !out.some((x) => x.dove === 'kcal')) add('menu', 'menu', { riallinea: true }, 'di riallineare i grammi', `il menù vale ${it(kcalMenu(st.attuale.giorni), 0)} kcal, l’obiettivo ${it(st.base.kcal, 0)}: riallineo i grammi`, 1);
    return out.sort((a, b) => b.forza - a.forza);
};

export const proposteCarico = (st) => {
    if (st.vuoto) return [];
    const out = [];
    const add = (id, dove, leve, titolo, perche, forza) => out.push({ id: `${id}:${st.attiva.id}`, faccia: 'carico', dove, titolo, bozza: { ...st.base, ...leve }, perche, forza });
    if (st.ferma > 21) add('ripresa', 'avvio', { avvio: -10 }, 'di ripartire da −10%', `scheda finita da ${daQuanto(st.ferma)}`, 3);
    else if (st.oggi > st.fine - 7 * GIORNO) add('seguito', 'pct', {}, 'il ciclo dopo', st.ferma > 1 ? `scheda finita da ${daQuanto(st.ferma)}` : 'la scheda sta finendo', 2);
    const p = proietta(st, out[0]?.bozza || st.base);
    if (!out.length && p.punti.some((x) => x.acwr > 1.3)) add('scarico', 'scarico', { scarico: true, pct: 1 }, 'di salire più piano', 'salita ripida rispetto alle ultime 4 settimane', 1);
    return out;
};

// Una riga, sotto il nome: il giudizio.
export const verdettoPeso = (st) => {
    if (st.manca?.length) return '';
    const gg = (st.oggi - st.ultima.t) / GIORNO;
    if (!st.attuale) return `Nessun piano ancora: per restare a ${it(st.kgOggi)} kg servono circa ${it(st.mant, 0)} kcal.`;
    const r = st.attuale.meta.rotta;
    if (r && st.ultima.t > r.da + 5 * GIORNO && st.ultima.t <= r.a + 14 * GIORNO) {
        const atteso = r.kg0 + (r.kg1 - r.kg0) * clamp((st.ultima.t - r.da) / (r.a - r.da), 0, 1);
        const d = st.ultima.kg - atteso;
        return Math.abs(d) < 0.4 ? 'In rotta: il peso è dove doveva essere.' : `${it(Math.abs(d))} kg ${d > 0 ? 'sopra' : 'sotto'} la rotta prevista.`;
    }
    const ritmo = ritmoMedio(st, st.base.kcal, st.laf);
    const corsa = Math.abs(ritmo) < 0.05 ? 'il peso resta dov’è' : `${ritmo < 0 ? 'perde' : 'prende'} ${it(Math.abs(ritmo), 2)} kg a settimana`;
    if (gg > 35) return `Ultima pesata ${daQuanto(gg)} fa. Con il piano attuale ${corsa}.`;
    const inizio = st.ps.find((x) => x.t >= st.attuale.t - 7 * GIORNO);
    const d = inizio ? st.ultima.kg - inizio.kg : 0;
    return `${Math.abs(d) >= 0.3 ? `${segno(d)} kg da quando segue il piano. ` : ''}Da qui ${corsa}.`;
};
export const verdettoCarico = (st) => {
    if (st.vuoto) return 'Nessuna scheda ancora.';
    if (st.ferma > 7) return `Scheda finita da ${daQuanto(st.ferma)}.`;
    const mancano = (st.fine - st.oggi) / GIORNO;
    return mancano > 0 ? `Scheda in corso, finisce tra ${daQuanto(mancano)}.` : 'La scheda finisce ora: si prepara il ciclo dopo.';
};
// Dietro il giudizio: quanto fidarsi (compare toccando la riga)
export const base = (st) => {
    if (st.manca?.length) return '';
    const tutela = st.protetto ? `${st.limiti.perche[0].toUpperCase()}${st.limiti.perche.slice(1)} sotto il mantenimento. ` : '';
    const f = st.mant - st.cal.scarto;
    if (!st.cal.tratti) return `${tutela}Stima da formula (${it(st.mant, 0)} kcal di mantenimento)${st.lafDato ? '' : `, attività non indicata: uso ${it(st.laf, 2)}`}. Con due pesate sotto lo stesso piano si tara sulla persona.`;
    const d = Math.abs(st.cal.scarto) > 350 ? ` La sola formula direbbe ${it(f, 0)}: attività o aderenza da verificare.` : '';
    return `${tutela}Tarata su ${st.cal.tratti} ${st.cal.tratti === 1 ? 'tratto' : 'tratti'} di bilancia: mantenimento ${it(st.mant, 0)} kcal.${d}`;
};

// Ordine dei pazienti: prima chi è in agenda oggi, poi chi ha bisogno di una decisione.
const cache = new WeakMap();
export const bisogno = (p, oggi) => {
    const giorno = Math.floor(oggi / GIORNO);
    const c = cache.get(p);
    if (c?.giorno === giorno) return c.v;
    let v = 0;
    try {
        const a = statoPeso(p, oggi);
        const b = statoCarico(p, oggi);
        v = Math.max(0, ...proposteDieta(a).map((x) => x.forza), ...proposteCarico(b).map((x) => x.forza));
        if ((p.status || 'Attivo') !== 'Attivo') v = 0;
    } catch { v = 0; }
    cache.set(p, { giorno, v });
    return v;
};
export const giro = (db, oggi) => {
    const app = new Map();
    (db.agenda || []).filter((a) => a.pid && isActive(a) && sameDay(startOf(a), new Date(oggi))).forEach((a) => { if (!app.has(a.pid) || startOf(a) < app.get(a.pid)) app.set(a.pid, startOf(a)); });
    return (db.pazienti || [])
        .map((p, i) => ({ p, i, ora: app.get(p.id) || null, bisogno: bisogno(p, oggi) }))
        .sort((a, b) => (a.ora ? a.ora.getTime() : Infinity) - (b.ora ? b.ora.getTime() : Infinity) || b.bisogno - a.bisogno || a.i - b.i || 0);
};
