// Rotta — scenari: un valore e una data scritti dal professionista sulla linea, e l'aritmetica che ne segue. Un calcolo, non una stima di ciò che accadrà.
// Vivono in paziente.rotta.scenari finché non se ne conferma uno.
import { cloneWeeks } from '../../components/patient/training/logic/trainingModel';
import { daEnergia, daPeso } from './calcoli';
import { datiCalcolo, aggiornaDettagli, grammiDi, inVigore, nomePiano, nuovaVersione, nuovoPiano, percentualiDa, pianiDieta, scala, scriviObiettivi } from './dieta';
import { aggiornaScheda, nomeScheda, normName, schedeDi, versioneScheda } from './scheda';
import { conMemoria, kcalEsterno, memoria, salvaObiettivo } from './memoria';
import { leggi, livelli } from './livelli';
import { GIORNO, isoDi, it, ms, num, SETTIMANA } from './base';

export const MASSIMO = 3;
export const NOMI = ['A', 'B', 'C'];
export const scenari = (p) => memoria(p).scenari;
export const salvaScenario = (p, s) => conMemoria(p, (m) => ({ scenari: m.scenari.some((x) => x.id === s.id) ? m.scenari.map((x) => (x.id === s.id ? s : x)) : [...m.scenari, s].slice(0, MASSIMO) }));
export const togliScenario = (p, id) => conMemoria(p, (m) => ({ scenari: m.scenari.filter((x) => x.id !== id) }));
export const nomeLibero = (p) => NOMI.find((n) => !scenari(p).some((x) => x.nome === n)) || null;
// si traccia su misure e carichi: i gradini dei piani si muovono di conseguenza
export const tracciabile = (l) => !!l && l.forma === 'linea' && !l.massimale && !['imc', 'whtr', 'whr', 'ffmi', 'fmi'].includes(l.id);

const macroBase = (x, e) => {
    if (x?.macro) return x.macro;
    const g = e && [num(e.c), num(e.p), num(e.f)];
    return g?.every((y) => y !== null) ? percentualiDa({ c: g[0], p: g[1], f: g[2] }).macro : null;
};
// ciò da cui si parte: il piano in uso, poi quello esterno. Senza nessuno dei due resta la sola differenza.
export const partenza = (p, oggi) => {
    const x = inVigore(pianiDieta(p), oggi), e = memoria(p).esterni.filter((y) => y.ambito === 'dieta' && ms(y.da) <= oggi && (!y.a || ms(y.a) >= oggi) && kcalEsterno(y).kcal).pop();
    if (x?.kcal && !(e && ms(e.da) > x.t)) return { kcal: x.kcal, macro: x.macro, piano: x, nome: nomePiano(x) };
    return e ? { kcal: kcalEsterno(e).kcal, macro: macroBase(null, e), piano: null, nome: 'dato esterno' } : { kcal: null, macro: null, piano: x || null, nome: '' };
};

export const calcola = (p, s, oggi) => {
    const livs = livelli(p, oggi), l = livs.find((x) => x.id === s.ind), da = l && leggi(l, oggi), valore = num(s.valore), t = ms(s.entro);
    if (!da || !(valore > 0) || !(t > oggi)) return null;
    const settimane = (t - oggi) / SETTIMANA, delta = valore - da.v, out = { l, da, valore, t, delta, settimane, aSettimana: delta / settimane };
    const peso = leggi(livs.find((x) => x.id === 'peso') || { punti: [] }, oggi)?.v ?? null, fm = leggi(livs.find((x) => x.id === 'fm') || { punti: [] }, oggi)?.v ?? null;
    let kg = null;
    if (s.ind === 'peso') kg = delta;
    else if (s.ind === 'fm' && peso && valore < 90) { kg = (peso * (1 - da.v / 100)) / (1 - valore / 100) - peso; out.ipotesi = 'a massa magra invariata'; }
    else if (s.ind === 'fmkg') { kg = delta; out.ipotesi = 'a massa magra invariata'; }
    if (kg !== null) {
        const b = partenza(p, oggi);
        out.kg = kg; out.peso = peso !== null ? peso + kg : null; out.fm = fm;
        out.energia = daPeso(kg, settimane); out.base = b;
        if (b.kcal) {
            out.kcal = Math.round(b.kcal + out.energia);
            if (b.macro && out.kcal > 0) {
                const g0 = grammiDi(b.kcal, b.macro);
                // proteine ferme in grammi: la differenza si divide tra carboidrati e grassi come nel piano di partenza
                if (s.macro === 'proteine') { const resto = out.kcal - g0.p * 4, q = g0.c * 4 + g0.f * 9; out.grammi = resto > 0 && q > 0 ? { p: g0.p, c: (resto * (g0.c * 4)) / q / 4, f: (resto * (g0.f * 9)) / q / 9 } : null; } else out.grammi = grammiDi(out.kcal, b.macro);
            }
        }
    }
    if (l.carico) {
        const n = Math.max(1, Math.min(16, Math.round(settimane))), sch = [...schedeDi(p)].reverse().find((x) => !x.bozza && !x.vuota && x.t <= oggi) || null;
        out.carichi = Array.from({ length: n }, (_, i) => Math.round((da.v + (delta * (i + 1)) / n) / 2.5) * 2.5);
        out.scheda = sch && sch.weeks.some((w) => w.days.some((d) => d.exercises.some((e) => normName(e.name) === l.id.slice(7)))) ? sch : null;
    }
    return out;
};
// il verso contrario: dall'energia scritta al valore a quella data (solo per il peso)
export const daKcal = (p, s, kcal, oggi) => {
    const r = calcola(p, s, oggi);
    if (!r?.base?.kcal || s.ind !== 'peso') return s;
    const valore = Math.round((r.da.v + daEnergia(kcal - r.base.kcal, r.settimane)) * 1000) / 1000; // tre decimali: le kcal scritte tornano uguali
    return valore > 0 ? { ...s, valore } : s; // con un peso sotto zero il riquadro sparirebbe
};

// Confermare: l'obiettivo resta scritto e nasce una versione nuova, in bozza. Il piano in uso non cambia. → [paziente, { vista, id } | null]
export const conferma = (p, s, oggi, { grammi = true } = {}) => {
    const r = calcola(p, s, oggi);
    if (!r) return [p, null];
    let n = conMemoria(salvaObiettivo(p, { ind: s.ind, valore: Math.round(r.valore * 10) / 10, entro: s.entro }), () => ({ scenari: [] })), vista = null;
    if (r.kcal > 0) {
        const macro = r.grammi ? percentualiDa(r.grammi).macro : r.base.macro;
        let id;
        if (r.base.piano) {
            [n, id] = nuovaVersione(n, r.base.piano, Number(datiCalcolo(p).weight)); // la bozza parte dal peso di oggi
            n = aggiornaDettagli(n, id, (d) => { const y = { ...d, ...scriviObiettivi(d, { kcal: r.kcal, macro }) }; return grammi ? { ...y, diet_plan_data: (y.diet_plan_data || []).map((g) => ((g.meals || []).some((m) => m.items.length) ? scala(g, r.kcal) : g)) } : y; });
        } else [n, id] = nuovoPiano(n, { kcal: r.kcal, macro });
        vista = { foglio: 'piano', id };
    } else if (r.scheda) {
        let id; [n, id] = versioneScheda(n, r.scheda.id);
        n = aggiornaScheda(n, id, (x) => {
            const ultima = x.weeks[x.weeks.length - 1];
            return { ...x, weeks: r.carichi.map((kg, i) => { const [w] = cloneWeeks([ultima]); return { ...w, title: `Settimana ${i + 1}`, days: w.days.map((d) => ({ ...d, exercises: d.exercises.map((e) => (normName(e.name) === s.ind.slice(7) ? { ...e, sets: e.sets.map((y) => (y.tipo ? y : { ...y, load: String(kg) })) } : e)) })) }; }) };
        });
        vista = { foglio: 'scheda', id };
    }
    return [n, vista];
};
export const cosaNasce = (r) => (r?.kcal > 0 ? `nuova versione da ${it(r.kcal)} kcal` : r?.scheda ? `nuova versione di «${nomeScheda(r.scheda)}», ${r.carichi.length} settimane` : 'obiettivo scritto sulla linea');
