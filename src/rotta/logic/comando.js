// Rotta — comando rapido: si scrive come si parla, la linea mostra subito l'effetto. Interpretazione locale, senza AI remota.
import { normalize } from '../../ai/foodMatcher';
import { clamp, kcalPer, num } from './peso';
import { conKcal, conMacro, grammi, spostaMacro } from './piatto';
import { LIMITI } from './carico';
import { it, segno } from './proposte';

const N = '(\\d+(?:[.,]\\d+)?)';
const rx = (s) => new RegExp(s, 'i');

export const AZIONI = [
    ['scheda', 'Apri la scheda completa', 'visita anagrafica storico cartella'],
    ['menu', 'Apri il menù', 'dieta piano pasti alimenti'],
    ['allenamento', 'Apri l’allenamento', 'esercizi programma sport'],
    ['nuovo', 'Nuovo paziente', 'aggiungi crea'],
    ['tutto', 'Agenda, Chef, contabilità e il resto', 'gestionale altro agenda chef fatture home'],
    ['impostazioni', 'Impostazioni', 'aspetto profilo'],
    ['ponte', 'Consulta un’altra AI', 'esterna chiedi chatgpt claude consulente copia incolla'],
    ['tasti', 'Scorciatoie da tastiera', 'aiuto help'],
];

// → [{ id, testo, nota, bozza?, faccia?, peso?, misura?, paziente?, azione? }]
export const interpreta = (testo, { peso, carico, bozzaPeso, bozzaCarico, pazienti = [], faccia }) => {
    const s = String(testo || '').trim();
    if (!s) return [];
    const out = [];
    const q = normalize(s);
    let m;
    const pronto = peso && !peso.manca?.length;
    if (pronto) {
        const b = bozzaPeso || peso.base;
        const dieta = (id, t, leve, nota) => out.push({ id, testo: t, nota, faccia: 'peso', bozza: { ...b, ...leve } });
        if ((m = s.match(rx(`^(?:a |verso )?${N}\\s*(?:kg|chili)?\\s*(?:in|entro|tra|per)\\s*(\\d+)\\s*(sett|mes)`)))) {
            const sett = clamp(Math.round(Number(m[2]) * (/^m/i.test(m[3]) ? 4.345 : 1)), 2, 26);
            const kg = num(m[1]);
            const r = kcalPer(peso, { kg, giorni: sett * 7, laf: b.laf });
            dieta('meta', `${it(kg)} kg in ${sett} settimane`, { ...conKcal(peso, b, r.kcal), settimane: sett }, r.fermo ? `fin dove si può: ${it(r.kcal, 0)} kcal` : `servono ${it(r.kcal, 0)} kcal`);
        } else if ((m = s.match(rx(`^([+\\-−])\\s*(\\d{2,4})\\s*(?:kcal|cal)?$`)))) {
            const k = clamp(b.kcal + (m[1] === '+' ? 1 : -1) * Number(m[2]), 800, 6000);
            dieta('delta', `${it(k, 0)} kcal`, conKcal(peso, b, k), `${segno(k - peso.base.kcal, 0)} rispetto al piano`);
        } else if ((m = s.match(rx(`^(\\d)[. ]?(\\d{3})\\s*(?:kcal|cal)?$`)) || s.match(/^(\d{3,4})\s*k?cal$/i))) {
            const k = Number(m.slice(1).join(''));
            if (k >= 800 && k <= 6000) dieta('kcal', `${it(k, 0)} kcal`, conKcal(peso, b, k), `${segno(k - peso.base.kcal, 0)} rispetto al piano`);
        }
        if ((m = s.match(rx(`^(prot|carb|gras)\\w*\\s*(?:a\\s*)?${N}\\s*(g/kg|%|g)?`)) || (s.match(rx(`^${N}\\s*g/kg`)) && [null, 'prot', s.match(rx(N))[1], 'g/kg']))) {
            const k = { p: 'p', c: 'c', g: 'f' }[m[1][0].toLowerCase()];
            const v = num(m[2]);
            const u = m[3] || (v < 5 ? 'g/kg' : v <= 70 ? '%' : 'g');
            const pct = u === '%' ? v : ((u === 'g/kg' ? v * peso.kgOggi : v) * (k === 'f' ? 900 : 400)) / b.kcal;
            const macro = spostaMacro(b.macro, k, pct);
            const g = grammi(b.kcal, macro)[k];
            dieta('macro', `${{ p: 'Proteine', c: 'Carboidrati', f: 'Grassi' }[k]} ${it(g, 0)} g`, conMacro(b, macro), `${it(g / peso.kgOggi)} g/kg, ${macro[k]}% delle kcal`);
        }
        if ((m = s.match(rx(`^(?:attivit\\w*|laf)\\s*${N}`)))) dieta('laf', `Attività ${it(clamp(num(m[1]), 1.2, 2.4), 2)}`, { laf: clamp(num(m[1]), 1.2, 2.4) }, '');
    }
    // una pesata: "84,1" oppure "peso 84"
    if ((m = s.match(rx(`^(?:peso\\s*)?${N}\\s*(?:kg)?$`)))) {
        const kg = num(m[1]);
        const rif = peso?.ultima?.kg;
        if (kg >= 25 && kg <= 300 && (!rif || Math.abs(kg - rif) < rif * 0.35)) out.unshift({ id: 'pesata', testo: `Oggi pesa ${it(kg)} kg`, nota: rif ? `${segno(kg - rif)} kg dall’ultima volta` : 'prima pesata', faccia: 'peso', peso: kg });
    }
    if (carico && !carico.vuoto) {
        const b = bozzaCarico || carico.base;
        const sport = (id, t, leve, nota = '') => out.push({ id, testo: t, nota, faccia: 'carico', bozza: { ...b, ...leve } });
        if ((m = s.match(rx(`^(?:carico|carichi|sale|progressione)?\\s*([+\\-−])?\\s*${N}\\s*%`)))) {
            const v = clamp((/[-−]/.test(m[1] || '') ? -1 : 1) * num(m[2]), ...LIMITI.pct);
            sport('pct', `${segno(v)}% a settimana`, { pct: v }, 'carichi della scheda');
        }
        if ((m = s.match(/^(?:altre\s+)?(\d+)\s*settiman/i))) sport('sett', `${clamp(Number(m[1]), ...LIMITI.settimane)} settimane`, { settimane: clamp(Number(m[1]), ...LIMITI.settimane) });
        if (/^(senza |no )?scarico/i.test(s)) sport('scarico', /^(senza|no)/i.test(s) ? 'Senza scarico finale' : 'Con scarico finale', { scarico: !/^(senza|no)/i.test(s) });
        if ((m = s.match(rx(`^([+\\-−])\\s*(\\d)\\s*seri`)))) sport('serie', `${m[1] === '+' ? '+' : '−'}${m[2]} serie per esercizio`, { serie: clamp((m[1] === '+' ? 1 : -1) * Number(m[2]), ...LIMITI.serie) });
        if ((m = s.match(rx(`^(?:riparti|avvio|partenza)\\w*\\s*(?:da\\s*)?([+\\-−])?\\s*(\\d+)`)))) sport('avvio', `Riparte da ${m[1] === '+' ? '+' : '−'}${m[2]}%`, { avvio: clamp((m[1] === '+' ? 1 : -1) * Number(m[2]), ...LIMITI.avvio) });
    }
    if (q.length > 1 && 'peso'.startsWith(q) && faccia !== 'peso') out.push({ id: 'vp', testo: 'Linea del peso', nota: 'spazio', azione: 'peso' });
    if (q.length > 1 && 'carico'.startsWith(q) && faccia !== 'carico') out.push({ id: 'vc', testo: 'Linea del carico', nota: 'spazio', azione: 'carico' });
    if (/[a-zà-ú]/i.test(s)) {
        const parole = q.split(' ');
        pazienti
            .filter((p) => { const n = normalize(`${p.nome} ${p.cognome} ${p.id}`); return parole.every((w) => n.split(' ').some((x) => x.startsWith(w))); })
            .slice(0, 5)
            .forEach((p) => out.push({ id: 'p' + p.id, testo: `${p.nome} ${p.cognome}`, nota: 'paziente', paziente: p.id }));
        AZIONI.filter(([, t, k]) => parole.every((w) => normalize(`${t} ${k}`).split(' ').some((x) => x.startsWith(w)))).forEach(([id, t]) => out.push({ id: 'a' + id, testo: t, nota: '', azione: id }));
    }
    return out.slice(0, 7);
};
