// Lettore del PDF «Riassunto del percorso» che il paziente crea dalla sua app URBIOS (src/patient/ui/summaryPdf.js).
// Quel PDF non è compresso: il testo si legge qui, in locale, senza librerie. Altri PDF: si copia il testo e si incolla.
import { isoDi, num } from '../logic/base';
import { leggiData, nuovaRiga } from './testo';

const WIN = { 0x80: '€', 0x82: '‚', 0x84: '„', 0x85: '…', 0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x95: '•', 0x96: '–', 0x97: '—' };
const latino = (dati) => { const u = new Uint8Array(dati); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return s; };
const sciogli = (s) => s.replace(/\\([0-7]{3})/g, (_, o) => { const c = parseInt(o, 8); return WIN[c] || String.fromCharCode(c); }).replace(/\\(.)/g, '$1');

export const riconosceDati = (dati) => { const s = latino(dati); return s.startsWith('%PDF') && /\/Producer \(URBIOS\)/.test(s) && /Riassunto del percorso/.test(s); };

// blocchi di testo con posizione → righe della pagina, dall'alto in basso
export const righePdf = (dati) => {
    const s = latino(dati), out = [];
    const pagine = [...s.matchAll(/stream\n([\s\S]*?)\nendstream/g)].map((m) => m[1]);
    pagine.forEach((p) => {
        const per = new Map();
        [...p.matchAll(/BT \/F(\d) ([\d.]+) Tf [^()]*? ([\d.-]+) ([\d.-]+) Td \(((?:\\.|[^\\)])*)\) Tj ET/g)].forEach((m) => {
            const y = +m[4]; if (y < 50) return; // piè di pagina
            const k = [...per.keys()].find((q) => Math.abs(q - y) < 1) ?? y;
            per.set(k, [...(per.get(k) || []), { x: +m[3], forte: m[1] === '2', corpo: +m[2], t: sciogli(m[5]) }]);
        });
        [...per.entries()].sort((a, b) => b[0] - a[0]).forEach(([, c]) => out.push(c.sort((a, b) => a.x - b.x)));
    });
    return out;
};

export const leggiDati = (dati) => {
    const righe = [], X0 = 42;
    let sezione = '', data = null, es = null, pasto = '';
    const base = () => ({ data: data ? isoDi(data) : null });
    righePdf(dati).forEach((c, i) => {
        const tutto = c.map((x) => x.t).join(' ').trim(), n = i + 1;
        if (c[0].corpo === 8 && c[0].forte) { sezione = tutto.toLowerCase(); data = null; es = null; pasto = ''; return; }
        if (c[0].corpo === 7.5) return; // intestazioni di colonna
        if (/peso/.test(sezione)) {
            const d = leggiData(c[0].t, { oggi: Date.now() }), kg = c[1] && num(c[1].t);
            if (d?.t && kg) { data = d.t; righe.push(nuovaRiga({ ...base(), n, tipo: 'peso', testo: `Peso ${c[1].t}`, kg })); }
        } else if (/da dire/.test(sezione)) {
            const d = leggiData(c[0].t, { oggi: Date.now() });
            if (d?.t) { data = d.t; const t = c.slice(1).map((x) => x.t).join(' '); righe.push(nuovaRiga({ ...base(), n, tipo: 'nota', testo: t, nota: t })); }
            else { const u = righe[righe.length - 1]; if (u?.tipo === 'nota') { u.testo += ` ${tutto}`; u.nota = u.testo; } else righe.push(nuovaRiga({ ...base(), n, tipo: 'nota', testo: tutto, nota: tutto })); }
        } else if (/allenament/.test(sezione)) {
            const d = c[0].forte && leggiData(tutto, { oggi: Date.now() });
            if (d?.t) { data = d.t; es = null; return; }
            if (c.length === 1 && c[0].forte) { es = nuovaRiga({ ...base(), n, tipo: 'esercizio', seduta: 'Allenamento', testo: tutto, nome: tutto, serie: [], nota: '' }); righe.push(es); return; }
            if (/^Prescritto/.test(tutto) || !es) return;
            const kg = c.map((x) => x.t.match(/^([\d.,]+) kg$/)).find(Boolean), rpe = c.find((x) => x.x > X0 + 230 && x.x < X0 + 290 && /^\d+(?:[.,]\d)?$/.test(x.t)), nota = c.filter((x) => x.x > X0 + 285).map((x) => x.t).join(' ');
            if (/ª serie/.test(tutto)) es.serie.push({ ...(kg ? { kg: num(kg[1]) } : {}), ...(rpe ? { rpe: num(rpe.t) } : {}) });
            if (nota) es.nota = [es.nota, nota].filter(Boolean).join('; ');
        } else if (/aliment/.test(sezione)) {
            if (/^Obiettivo giornaliero/.test(tutto)) return;
            const d = c[0].forte && leggiData(tutto.replace(/:\s+[\d.]+ kcal.*$/, ''), { oggi: Date.now() });
            if (d?.t) { data = d.t; pasto = ''; return; }
            const titolo = c.find((x) => x.forte && x.x < X0 + 100), voci = c.filter((x) => !x.forte && x.x < X0 + 380).map((x) => x.t).join(' '), kcal = c.map((x) => x.t.match(/^([\d.]+) kcal$/)).find(Boolean);
            if (titolo) pasto = titolo.t;
            if (!voci) return;
            // una riga del PDF può andare a capo: si ricuce con quella prima
            const u = righe[righe.length - 1];
            if (!titolo && u?.elenco && u.pasto === pasto) { u.elenco += ` ${voci}`; return; }
            righe.push({ ...nuovaRiga({ ...base(), n, tipo: 'alimento', pasto: pasto || 'Pasto non indicato' }), elenco: voci, kcalApp: kcal ? num(kcal[1]) : null });
        }
    });
    // «Riso, crudo 80 g, Olio … 10 g»: nei nomi dell'archivio c'è la virgola, quindi si divide dopo i grammi
    const finite = righe.flatMap((r) => (!r.elenco ? [r] : (r.elenco.match(/.+?\s[\d.,]+ g(?=,|$)|.+$/g) || [r.elenco]).map((x) => { const t = x.replace(/^[\s,]+/, ''), m = t.match(/^(.*?)\s([\d.,]+) g$/); const { elenco, kcalApp, ...b } = r; return { ...b, id: nuovaRiga({}).id, testo: t, nome: m ? m[1] : t, grammi: m ? num(m[2]) : null, occhio: false }; })));
    return { righe: finite, avvisi: finite.length ? [] : ['In questo PDF non ci sono registrazioni.'] };
};
export default { id: 'pdf-app', nome: 'PDF dell’app paziente', estensioni: ['pdf'], binario: true, riconosceDati, leggiDati };
