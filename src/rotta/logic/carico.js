// Rotta, lato SPORT — la linea del carico: settimane già programmate, e le prossime generate dalla progressione che l'app ha già.
import { analyzeScheda, isCardio } from '../../components/patient/training/logic/analysis';
import { generateWeeks } from '../../components/patient/training/logic/periodization';
import { genId, getMassimali, getProfile, getSchede, isWorkSet, pickActiveScheda, removeScheda, todayIso, upsertScheda } from '../../components/patient/training/logic/trainingModel';
import { schedaTitle } from '../../components/patient/training/guided/trainingGuidedLogic';
import { numOrNull } from '../../components/patient/training/logic/science/parse';
import { roundTo } from '../../components/patient/training/logic/science/oneRm';
import { SETTIMANA, GIORNO, clamp } from './peso';

const MODELLO = { pct: 2.5, settimane: 4, scarico: true, serie: 0, avvio: 0 };
export const LIMITI = { pct: [-5, 7.5], settimane: [2, 8], serie: [-2, 3], avvio: [-20, 10] };
const piena = (w) => (w.days || []).some((d) => (d.exercises || []).some((e) => e.name && e.sets?.length));
const testata = (s) => ({ ...s, livello: String(s?.livello || '').toLowerCase() });

export const statoCarico = (p, oggi = Date.now()) => {
    const schede = getSchede(p)
        .filter((s) => (s.weeks || []).some(piena))
        .map((s) => ({ ...s, t: new Date(String(s.data || s.updatedAt || todayIso()).slice(0, 10) + 'T12:00').getTime() }))
        .filter((s) => !Number.isNaN(s.t))
        .sort((a, b) => a.t - b.t);
    if (!schede.length) return { p, oggi, schede, vuoto: true };
    const ctx = { massimali: getMassimali(p), profile: getProfile(p) };
    const passate = schede.flatMap((s, si) => {
        const an = analyzeScheda({ weeks: s.weeks, header: testata(s), ...ctx }).weeks;
        const fine = schede[si + 1]?.t ?? Infinity;
        // una scheda sostituita prima della fine smette di contare quando comincia la successiva
        return s.weeks.map((w, i) => ({ t: s.t + i * SETTIMANA, w, an: an[i], scheda: s })).filter((x) => x.t < fine && x.an.trainingDays);
    });
    const conKg = passate.some((x) => x.an.volumeLoad > 0);
    const misura = conKg ? (a) => a.volumeLoad : (a) => a.workSets;
    const attiva = schede.find((s) => s.id === pickActiveScheda(p)?.id) || schede[schede.length - 1];
    const fine = attiva.t + attiva.weeks.length * SETTIMANA;
    // si riparte dall'ultima settimana di lavoro vera (non dallo scarico)
    const ultima = [...attiva.weeks].reverse().find((w) => piena(w) && w.kind !== 'deload') || attiva.weeks.find(piena);
    return { p, oggi, schede, attiva, passate, conKg, misura, fine, ultima, ctx, inizio: Math.max(oggi, fine), ferma: Math.max(0, (oggi - fine) / GIORNO), base: { ...MODELLO }, unita: conKg ? 'kg' : 'serie' };
};

const memo = new WeakMap();
// Le prossime settimane, con i numeri veri: carichi arrotondati ai dischi, analisi e avvisi del modulo Allenamento.
export const proietta = (st, b) => {
    if (!memo.has(st)) memo.set(st, new Map());
    const chiave = JSON.stringify([b.pct, b.settimane, b.scarico, b.serie, b.avvio, b.da]);
    const m = memo.get(st);
    if (m.has(chiave)) return m.get(chiave);
    const base = JSON.parse(JSON.stringify((b.da && st.passate.find((x) => x.w.id === b.da)?.w) || st.ultima));
    Object.assign(base, { id: genId(), title: 'Settimana 1', kind: '', note: '' });
    base.days.forEach((d) => {
        d.id = genId();
        d.exercises = d.exercises.map((e) => {
            const x = { ...e, id: genId() };
            if (isCardio(e)) return x;
            let sets = e.sets.map((s) => ({ ...s, id: genId() }));
            for (let k = 0; k < b.serie; k++) { const u = [...sets].reverse().find(isWorkSet); if (u) sets.push({ ...u, id: genId() }); }
            for (let k = 0; k > b.serie; k--) { const lavoro = sets.filter(isWorkSet); if (lavoro.length > 1) sets = sets.filter((s) => s !== lavoro[lavoro.length - 1]); }
            if (b.avvio) sets.forEach((s) => ['load', 'pct'].forEach((k) => { const v = numOrNull(s[k]); if (v !== null) s[k] = String(k === 'load' ? roundTo(v * (1 + b.avvio / 100), 2.5) : Math.round(v * (1 + b.avvio / 100))); }));
            return { ...x, sets };
        });
    });
    const weeks = generateWeeks(base, { model: 'lineare', total: b.settimane, increment: b.pct, unit: 'pct', deload: b.scarico, massimali: st.ctx.massimali });
    // le ultime 4 settimane fatte entrano nell'analisi: servono al rapporto acuto/cronico
    const prima = st.passate.slice(-4).map((x) => x.w);
    const an = analyzeScheda({ weeks: [...prima, ...weeks], header: testata(st.attiva), ...st.ctx });
    const nuove = an.weeks.slice(prima.length);
    const ids = new Set(weeks.map((w) => w.id));
    const out = {
        weeks,
        an: nuove,
        punti: nuove.map((a, i) => ({ t: st.inizio + i * SETTIMANA, y: st.misura(a), scarico: weeks[i].kind === 'deload', acwr: a.acwr })),
        avvisi: an.warnings.filter((w) => ids.has(w.week)),
        picco: Math.max(...nuove.map((a) => st.misura(a))),
    };
    m.set(chiave, out);
    return out;
};

// Fascia prudente: tra 0,8 e 1,3 volte la media delle 4 settimane precedenti (acuto/cronico).
export const fascia = (st, punti) => {
    const serie = [...st.passate.slice(-4).map((x) => st.misura(x.an)), ...punti.map((p) => p.y)];
    const n = serie.length - punti.length;
    return punti.map((p, i) => {
        const prev = serie.slice(Math.max(0, n + i - 4), n + i).filter((x) => x > 0);
        const m = prev.length ? prev.reduce((a, b) => a + b, 0) / prev.length : p.y;
        return { t: p.t, lo: m * 0.8, hi: m * 1.3 };
    });
};

// Il gesto: carico della settimana più pesante e durata → aumento settimanale (o serie, se la scheda non ha carichi scritti).
export const levePer = (st, b, { y, t }) => {
    const settimane = clamp(Math.round((t - st.inizio) / SETTIMANA) + 1 + (b.scarico ? 1 : 0), ...LIMITI.settimane);
    const leva = st.conKg ? 'pct' : 'serie';
    const [a, z] = LIMITI[leva];
    let best = null;
    for (let v = a; v <= z + 1e-9; v += leva === 'pct' ? 0.5 : 1) {
        const prova = { ...b, settimane, [leva]: v };
        const lavoro = proietta(st, prova).punti.filter((p) => !p.scarico);
        const d = Math.abs(lavoro[lavoro.length - 1].y - y);
        if (!best || d < best.d) best = { d, prova };
    }
    return best.prova;
};

// punto da afferrare: l'ultima settimana di lavoro (lo scarico viene dopo)
export const manico = (punti) => [...punti].reverse().find((p) => !p.scarico) || punti[punti.length - 1];

export const salvaScheda = ({ st, weeks, onUpdateDb }) => {
    const { t, ...testa } = st.attiva;
    const id = genId();
    const prima = st.p.allenamento?.attiva;
    const titolo = `${schedaTitle(st.attiva).replace(/ · seguito( \d+)?$/, '')} · seguito`;
    const n = st.schede.filter((s) => String(s.titolo || '').startsWith(titolo)).length;
    const scheda = { ...testa, id, titolo: n ? `${titolo} ${n + 1}` : titolo, data: new Date(st.inizio).toLocaleDateString('en-CA'), stato: 'pending', weeks: JSON.parse(JSON.stringify(weeks)), updatedAt: new Date().toISOString() };
    onUpdateDb((prev) => upsertScheda(prev, st.p.id, scheda));
    return { id, annulla: () => onUpdateDb((prev) => removeScheda(prev, st.p.id, id, prima)) };
};
