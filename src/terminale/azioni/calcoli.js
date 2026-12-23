// Hacker mode, azioni — conti e conversioni: solo aritmetica, con la formula accanto. Non scrivono niente.
import { percentuale, tabella as ripetizioni, tonnellaggio, zone, KCAL_KG, FC_MAX } from '../../rotta/logic/calcoli';
import { dire, errore, giornoEsteso, data, it, leggo, num, r, sotto, tabella } from './comune';
import { fromKey } from '../../components/agenda/agendaLogic';

const N = '(\\d+(?:[.,]\\d+)?)';
const re = (s) => new RegExp(`^(?:calcola |quanto fa |quanto sono |converti )?${s.replace(/N/g, N)}$`, 'i');
const n = (x, d = 1) => it(x, d);
const conto = (risultato, formula) => dire(r(risultato, 'ok'), sotto(formula));
const conv = (forma, uso, fa, fattore, da, a, formula) => leggo(re(forma), uso, fa, (m) => conto(`${m[1]} ${da} = ${n(num(m[1]) * fattore, 2)} ${a}`, formula));

// aritmetica scritta a mano: niente eval, solo numeri, + − × ÷ e parentesi
const calcola = (testo) => {
    const t = testo.replace(/,/g, '.').replace(/[×x]/g, '*').replace(/÷|:/g, '/').replace(/−/g, '-').replace(/\s/g, '');
    let i = 0;
    const primo = () => {
        if (t[i] === '-') { i += 1; return -primo(); }
        if (t[i] === '(') { i += 1; const v = somma(); i += 1; return v; }
        const m = t.slice(i).match(/^\d+(\.\d+)?/);
        if (!m) return NaN;
        i += m[0].length;
        return +m[0];
    };
    const prodotto = () => { let v = primo(); while (t[i] === '*' || t[i] === '/') { const op = t[i]; i += 1; const w = primo(); v = op === '*' ? v * w : v / w; } return v; };
    const somma = () => { let v = prodotto(); while (t[i] === '+' || t[i] === '-') { const op = t[i]; i += 1; const w = prodotto(); v = op === '+' ? v + w : v - w; } return v; };
    const v = somma();
    return i === t.length && Number.isFinite(v) ? v : null;
};

const giorniTra = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const lista = (t) => t.trim().split(/[\s;]+/).map(num).filter((x) => x !== null && Number.isFinite(x));

export const CALCOLI = [
    leggo(/^([\d\s.,()+\-−*÷/:]*\d[\d\s.,()+\-−*÷/:]*[+\-−*÷/][\d\s.,()+\-−*÷/:]*[\d)])$|^(?:calcola|quanto fa) (.+)$/i, 'calcola (80+75)/2', 'fare un conto', (m) => {
        if (!m[2] && /^\d{1,2}[/]\d{1,2}([/]\d{2,4})?$/.test(m[1].trim())) return null;
        const x = calcola(m[1] || m[2]);
        return x === null ? errore('Non è un conto che so fare', 'per esempio: calcola (80+75)/2') : conto(`${(m[1] || m[2]).trim()} = ${n(x, 4)}`, 'aritmetica');
    }),
    leggo(re('bmi N N'), 'bmi 70 175', 'BMI da peso e altezza', (m) => {
        const h = num(m[2]) < 3 ? num(m[2]) : num(m[2]) / 100;
        return conto(`BMI ${n(num(m[1]) / h ** 2)}`, `peso ÷ altezza² = ${m[1]} ÷ ${n(h, 2)}²`);
    }),
    leggo(re('vita[ /]altezza N N'), 'vita altezza 80 175', 'rapporto vita/altezza', (m) => conto(`Vita ÷ altezza = ${n(num(m[1]) / num(m[2]), 2)}`, `${m[1]} ÷ ${m[2]}`)),
    leggo(re('vita[ /]fianchi N N'), 'vita fianchi 80 95', 'rapporto vita/fianchi', (m) => conto(`Vita ÷ fianchi = ${n(num(m[1]) / num(m[2]), 2)}`, `${m[1]} ÷ ${m[2]}`)),
    leggo(re('N ?% di N'), '80% di 120', 'percentuale di un numero', (m) => conto(`${n(num(m[2]) * num(m[1]) / 100, 2)}`, `${m[2]} × ${m[1]} ÷ 100`)),
    leggo(re('(?:che percentuale è |percentuale )N (?:su|di) N'), 'percentuale 15 su 60', 'che percentuale è', (m) => conto(`${n(num(m[1]) / num(m[2]) * 100, 2)}%`, `${m[1]} ÷ ${m[2]} × 100`)),
    leggo(re('N ?\\+ ?N ?%'), '80 + 22%', 'aggiungere una percentuale', (m) => conto(n(num(m[1]) * (1 + num(m[2]) / 100), 2), `${m[1]} × (1 + ${m[2]} ÷ 100)`)),
    leggo(re('(?:sconto N ?% (?:su|di) N)'), 'sconto 10% su 80', 'togliere uno sconto', (m) => conto(n(num(m[2]) * (1 - num(m[1]) / 100), 2), `${m[2]} − ${m[1]}%`)),
    leggo(re('scorporo(?: iva)? N(?: (?:al )?N ?%?)?'), 'scorporo iva 122', 'togliere l’IVA da un totale', (m) => { const a = num(m[2] || '22'); return conto(`Imponibile ${n(num(m[1]) / (1 + a / 100), 2)} €`, `${m[1]} ÷ (1 + ${a} ÷ 100)`); }),
    leggo(re('iva(?: su)? N(?: (?:al )?N ?%?)?'), 'iva su 100', 'calcolare l’IVA', (m) => { const a = num(m[2] || '22'); return conto(`IVA ${n(num(m[1]) * a / 100, 2)} € · totale ${n(num(m[1]) * (1 + a / 100), 2)} €`, `${m[1]} × ${a}%`); }),
    conv('N ?(?:kg|chili) in (?:lb|libbre)', '70 kg in libbre', 'chili in libbre', 2.20462262, 'kg', 'lb', '1 kg = 2,20462 lb'),
    conv('N ?(?:lb|libbre) in kg', '150 libbre in kg', 'libbre in chili', 0.45359237, 'lb', 'kg', '1 lb = 0,45359 kg'),
    conv('N ?cm in (?:pollici|inch|in)', '170 cm in pollici', 'centimetri in pollici', 1 / 2.54, 'cm', 'pollici', '1 pollice = 2,54 cm'),
    conv('N ?(?:pollici|inch) in cm', '10 pollici in cm', 'pollici in centimetri', 2.54, 'pollici', 'cm', '1 pollice = 2,54 cm'),
    conv('N ?kcal in kj', '500 kcal in kj', 'kcal in kJ', 4.184, 'kcal', 'kJ', '1 kcal = 4,184 kJ'),
    conv('N ?kj in kcal', '2000 kj in kcal', 'kJ in kcal', 1 / 4.184, 'kJ', 'kcal', '1 kcal = 4,184 kJ'),
    conv('N ?(?:g|grammi) in (?:once|oz)', '100 g in once', 'grammi in once', 1 / 28.349523, 'g', 'once', '1 oncia = 28,35 g'),
    conv('N ?(?:once|oz) in (?:g|grammi)', '8 once in g', 'once in grammi', 28.349523, 'once', 'g', '1 oncia = 28,35 g'),
    conv('N ?km in miglia', '10 km in miglia', 'chilometri in miglia', 0.621371, 'km', 'miglia', '1 miglio = 1,609 km'),
    conv('N ?miglia in km', '6 miglia in km', 'miglia in chilometri', 1.609344, 'miglia', 'km', '1 miglio = 1,609 km'),
    leggo(re('N ?cm in (?:piedi|ft)'), '180 cm in piedi', 'centimetri in piedi e pollici', (m) => { const poll = num(m[1]) / 2.54; return conto(`${m[1]} cm = ${Math.floor(poll / 12)}′ ${n(poll % 12)}″`, '1 piede = 12 pollici = 30,48 cm'); }),
    leggo(re('(?:macro|grammi) N N N N'), 'macro 2000 50 20 30', 'da kcal e percentuali ai grammi', (m) => {
        const [k, c, p, f] = m.slice(1, 5).map(num);
        return conto(`carboidrati ${n(k * c / 400, 0)} g · proteine ${n(k * p / 400, 0)} g · grassi ${n(k * f / 900, 0)} g`, `kcal × % ÷ 4 (grassi ÷ 9)${c + p + f === 100 ? '' : ` · le percentuali sommano ${c + p + f}`}`);
    }),
    leggo(/^(?:calorie|kcal) da (\d+) ?c (\d+) ?p (\d+) ?[gf]$/i, 'kcal da 250c 100p 60g', 'dai grammi alle kcal', (m) => conto(`${it(4 * m[1] + 4 * m[2] + 9 * m[3])} kcal`, `${m[1]} × 4 + ${m[2]} × 4 + ${m[3]} × 9`)),
    leggo(re('N ?g/kg (?:x|×|per|su) N(?: kg)?'), '1,6 g/kg x 70', 'grammi per chilo di peso', (m) => conto(`${n(num(m[1]) * num(m[2]), 0)} g`, `${m[1]} g/kg × ${m[2]} kg`)),
    leggo(re('N ?kcal (?:in|/) ?(?:kg|chili)'), '7700 kcal in kg', 'kcal in chili (costante)', (m) => conto(`${n(num(m[1]) / KCAL_KG, 2)} kg`, `kcal ÷ ${KCAL_KG} (costante convenzionale)`)),
    leggo(/^tonnellaggio (\d+) ?[x×] ?(\d+) ?[x×] ?(\d+(?:[.,]\d+)?)$/i, 'tonnellaggio 4x8x80', 'serie × ripetizioni × carico', (m) => conto(`${it(tonnellaggio(m[1], m[2], m[3]))} kg`, `${m[1]} × ${m[2]} × ${m[3]}`)),
    leggo(re('tabella massimale N'), 'tabella massimale 100', 'carichi per ripetizioni da un massimale', (m) => ({ righe: [r(`Da un massimale di ${m[1]} kg`, 'acc'), ...tabella([['ripetizioni', 'carico', '% del massimale'], ...ripetizioni(num(m[1])).map((x) => [x.reps, `${n(x.load)} kg`, `${n(x.pct, 0)}%`])]), sotto('formula di Epley ed equivalenti, come in Allenamento')] })),
    leggo(re('N ?% del massimale (?:di )?N'), '75% del massimale di 100', 'carico a una percentuale', (m) => conto(`${n(percentuale(num(m[2]), num(m[1])))} kg`, `${m[2]} × ${m[1]}%, arrotondato a 2,5 kg`)),
    leggo(/^fc ?max (\d{1,3})$/i, 'fc max 30', 'frequenza massima dall’età', (m) => ({ righe: [r(`Frequenza cardiaca massima a ${m[1]} anni`, 'acc'), ...tabella([['formula', 'bpm'], ...FC_MAX.map((f) => [f.nome, it(zone({ eta: +m[1], formula: f.id }).max, 0)])]), sotto('ogni formula è una media di popolazione: il valore di una persona si misura')] })),
    leggo(/^zone (?:fc |cardiache )?(\d{1,3})(?: (\d{2,3}))?$/i, 'zone 30 60', 'zone di frequenza (età, battiti a riposo)', (m) => {
        const z = zone({ eta: +m[1], formula: FC_MAX[0].id, riposo: m[2] ? +m[2] : undefined });
        return { righe: [r(`Zone a ${m[1]} anni · massima ${it(z.max, 0)} bpm (${FC_MAX[0].nome})${m[2] ? ` · riposo ${m[2]}` : ''}`, 'acc'), sotto(z.metodo), ...tabella([['zona', 'da', 'a'], ...z.zone.map((x) => [`Z${x.z}`, it(x.da, 0), it(x.a, 0)])])] };
    }),
    leggo(/^(?:consumo|dispendio) (\d(?:[.,]\d)?|\d\d(?:[.,]\d)?) met (\d{2,3}) ?kg (\d{1,3}) ?(?:min|minuti)$/i, 'consumo 8 met 70kg 45 min', 'kcal di un’attività dai MET', (m) => {
        return conto(`${it((num(m[1]) - 1) * num(m[2]) * num(m[3]) / 60, 0)} kcal`, `(MET − 1) × kg × ore = (${m[1]} − 1) × ${m[2]} × ${m[3]}/60`);
    }),
    leggo(/^ritmo (\d+(?:[.,]\d+)?) ?km (?:in )?(\d{1,3})(?:[:.](\d{2}))? ?(?:min|minuti)?$/i, 'ritmo 10 km 52 min', 'passo al chilometro e velocità', (m) => {
        const km = num(m[1]), min = +m[2] + (+m[3] || 0) / 60, passo = min / km;
        return conto(`${Math.floor(passo)}:${String(Math.round((passo % 1) * 60)).padStart(2, '0')} al km · ${n(km / (min / 60))} km/h`, 'tempo ÷ distanza');
    }),
    leggo(/^et[aà] (?:di chi è nato il )?(\d{1,2}[/.-]\d{1,2}[/.-]\d{4})$/i, 'età 9/3/1997', 'anni da una data di nascita', (m) => {
        const [g, me, a] = m[1].split(/[/.-]/).map(Number), o = new Date();
        return conto(`${o.getFullYear() - a - (o < new Date(o.getFullYear(), me - 1, g) ? 1 : 0)} anni`, `nato il ${m[1]}`);
    }),
    leggo(/^giorni (?:tra|fra|dal) (\S+(?: [a-z]+)?) (?:e|al) (\S+(?: [a-z]+)?)$/i, 'giorni tra 1/1 e 1/3', 'giorni fra due date', (m) => {
        const a = data(m[1]), b = a && data(m[2], { oggi: fromKey(a) });
        return a && b ? conto(`${giorniTra(a, b)} giorni (${n(giorniTra(a, b) / 7)} settimane)`, `dal ${giornoEsteso(a)} al ${giornoEsteso(b)}`) : errore('Scrivi: giorni tra 1/1 e 1/3');
    }),
    leggo(/^(?:quanti giorni )?mancano (?:a|al) (.+)$/i, 'mancano al 1/6', 'giorni che mancano a una data', (m) => {
        const a = data(m[1]);
        return a ? conto(`${giorniTra(data('oggi'), a)} giorni`, `al ${giornoEsteso(a)}`) : null;
    }),
    leggo(/^(?:che giorno (?:è|e|sar[aà]) )?(?:tra|fra) (\d{1,3}) (giorni|settimane|mesi)$/i, 'tra 30 giorni', 'che data sarà', (m) => {
        const o = new Date(), k = +m[1];
        const d = m[2] === 'mesi' ? new Date(o.getFullYear(), o.getMonth() + k, o.getDate()) : new Date(o.getFullYear(), o.getMonth(), o.getDate() + k * (m[2] === 'settimane' ? 7 : 1));
        return dire(giornoEsteso(d.toLocaleDateString('en-CA')));
    }),
    leggo(/^che giorno (?:è|e|era|sar[aà]) (?:il )?(.+)$/i, 'che giorno è il 25/12', 'il giorno della settimana', (m) => { const d = data(m[1]); return d ? dire(giornoEsteso(d)) : null; }),
    leggo(/^media (?:di )?([\d\s.,;]+)$/i, 'media 70 72 71', 'media di più numeri', (m) => { const l = lista(m[1]); return l.length ? conto(n(l.reduce((a, b) => a + b, 0) / l.length, 3), `somma ÷ ${l.length}`) : null; }),
    leggo(/^somma (?:di )?([\d\s.,;]+)$/i, 'somma 40 60 35', 'somma di più numeri', (m) => { const l = lista(m[1]); return conto(n(l.reduce((a, b) => a + b, 0), 3), `${l.length} numeri`); }),
    leggo(re('differenza (?:tra )?N (?:e )?N'), 'differenza 72 70', 'differenza fra due numeri', (m) => conto(n(num(m[1]) - num(m[2]), 3), `${m[1]} − ${m[2]}`)),
];
