// Schede di serie del libro: legge il testo di bookSeedText.js e applica le progressioni scritte in "SETTIMANE".
import { genId, blankSet } from './trainingModel';
import { BOOK_TEXT, BOOK_EXTRA } from './bookSeedText';
import { exerciseMuscles } from './analysis';

const GOAL = { massa: 'ipertrofia', forza: 'forza', dimagrimento: 'dimagrimento', salute: 'salute' };
const LEVEL = { principiante: 'principiante', base: 'principiante', intermedio: 'intermedio', avanzato: 'avanzato' };

// muscolo principale degli esercizi che non sono nel catalogo, così contano nell'omino e nell'analisi
const MUSCLES = [
    [/sulle punte/i, 'Polpacci'],
    [/curl nordico/i, 'Femorali'],
    [/leg raise|quadricipite|leg extension|sit-to-stand|affondo|salti sul posto/i, 'Quadricipiti'],
    [/y-t-w|aperture con|rotazione esterna/i, 'Spalle'],
    [/scapol/i, 'Dorso'],
    [/plank/i, 'Addome'],
    [/calf/i, 'Polpacci'],
    [/french press|tricipiti$|estensioni tricipiti|dip tra/i, 'Tricipiti'],
    [/curl femorali|good morning|superman/i, 'Femorali'],
    [/curl/i, 'Bicipiti'],
    [/rematore|trazioni|pullover/i, 'Dorso'],
    [/piegamenti|croci|su panca con|a terra con/i, 'Petto'],
    [/squat|affondi|step-up|wall sit|estensioni gambe/i, 'Quadricipiti'],
    [/anca|slanci glutei|stacco rumeno/i, 'Glutei'],
    [/sopra testa|tirate al mento|face pull|rotazioni esterne/i, 'Spalle'],
    [/dead bug|bird dog|bicicletta|hollow/i, 'Addome'],
];
const muscleOf = (name) => (exerciseMuscles({ name }).p.length ? '' : (MUSCLES.find(([re]) => re.test(name)) || [])[1] || '');

const parseExercise = (line) => {
    const note = (line.match(/nota: (.*?)\.?$/) || [])[1] || '';
    const rec = (line.match(/recupero (\d+s)/) || [])[1] || '';
    const rpe = (line.match(/RPE ([\d-]+)/) || [])[1] || '';
    let head = line.split(/, (?:recupero|RPE)/)[0];
    const ss = (head.match(/^([A-C])\d /) || [])[1] || '';
    if (ss) head = head.slice(3);
    const m = head.match(/^(.*?) (\d+)x(\S+)(.*)$/);
    const cardio = !m && head.match(/^(.*?) (\d+) min$/);
    const name = m ? m[1] : cardio ? cardio[1] : head;
    const count = m ? Number(m[2]) : 1;
    const reps = m ? m[3] : cardio ? `${cardio[2]}'` : '';
    const extra = m ? m[4].trim().replace(/\((\d+s)\)/, 'tenuta $1') : '';
    const sets = Array.from({ length: count }, () => ({ ...blankSet(), reps, rpe, rec }));
    return { id: genId(), name, group: muscleOf(name), ss, note: [extra, note].filter(Boolean).join(', '), sets };
};

const parseBlock = (block) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const head = lines.shift();
    const single = head.match(/^(.*?) LIVELLO: (\S+) DURATA: (.*)$/);
    const out = { name: single ? single[1] : head, tipo: '', livello: single ? LEVEL[single[2]] : '', obiettivo: '', note: single ? `Seduta singola, ${single[3]}` : '', days: [] };
    lines.forEach((line) => {
        if (line.startsWith('OBIETTIVO:')) {
            out.obiettivo = line.slice(10).trim();
            out.tipo = GOAL[out.obiettivo.split(' ')[0]] || '';
        } else if (line.startsWith('LIVELLO:')) out.livello = LEVEL[line.slice(8).trim()] || '';
        else if (line.startsWith('SETTIMANE:')) out.note = line.slice(10).trim();
        else if (line.startsWith('SEDUTA ')) out.days.push({ title: line.split(' - ')[1] || line, exercises: [] });
        else {
            if (!out.days.length) out.days.push({ title: out.name, exercises: [] });
            out.days[out.days.length - 1].exercises.push(parseExercise(line));
        }
    });
    return out;
};

// --- progressioni ---
const top = (v) => v.replace(/^\d+-(\d+)/, '$1');
const addSets = (e, n) => {
    const count = Math.max(1, e.sets.length + n);
    e.sets = Array.from({ length: count }, (_, i) => ({ ...e.sets[Math.min(i, e.sets.length - 1)], id: genId() }));
};
const setAll = (e, patch) => e.sets.forEach((s) => Object.assign(s, typeof patch === 'function' ? patch(s) : patch));
const moreRest = (e, s) => e.sets.forEach((x) => (x.rec = `${parseInt(x.rec || '0', 10) + s}s`));
const isCardioEx = (e) => /'$/.test(e.sets[0].reps);
const each = (days, fn) => days.forEach((d, di) => d.exercises.forEach((e, i) => fn(e, i, di)));
const named = (e, list) => list.includes(e.name);

// una regola per scheda (nell'ordine del testo): [settimana 2, settimana 3 (sulla 2), scarico (sulla 1)]
const firstTwo = (d) => each(d, (e, i) => i < 2 && addSets(e, 1));
const topAll = (d) => each(d, (e) => !isCardioEx(e) && setAll(e, (s) => ({ reps: top(s.reps) })));
const lighter = (rpe, rest) => (d) =>
    each(d, (e) => {
        addSets(e, -1);
        setAll(e, { rpe });
        moreRest(e, rest);
    });
const RULES = [
    [(d) => each(d, (e, i, di) => named(e, di === 0 ? ['Squat', 'Panca piana', 'Lat machine'] : ['Pressa', 'Panca manubri', 'Pulley']) && addSets(e, 1)), topAll, lighter('5-6', 15)],
    [firstTwo, (d) => { topAll(d); each(d, (e, i) => i === 3 && addSets(e, 1)); }, lighter('5-6', 15)],
    [firstTwo, (d) => { topAll(d); each(d, (e, i) => i === 2 && addSets(e, 1)); }, lighter('6-7', 15)],
    [firstTwo, (d) => each(d, (e, i) => i >= 2 && setAll(e, (s) => ({ reps: s.reps.replace(/\d+/g, (n) => String(Number(n) + 1)) }))), (d) => each(d, (e, i) => { addSets(e, i < 2 ? -2 : -1); setAll(e, { rpe: '6-7' }); moreRest(e, 15); })],
    [(d) => each(d, (e, i) => i === 0 && addSets(e, 1)), (d) => each(d, (e, i) => i === 0 && (addSets(e, 5 - e.sets.length), setAll(e, { reps: '4', rpe: '8' }))), (d) => each(d, (e, i) => { if (i === 0) { addSets(e, 3 - e.sets.length); setAll(e, { reps: '5', rpe: '6' }); } else { addSets(e, -1); setAll(e, { rpe: '6' }); } moreRest(e, 30); })],
    [(d) => each(d, (e, i) => { if (i < 2) addSets(e, 1); if (isCardioEx(e)) setAll(e, { reps: "17'" }); }), topAll, (d) => each(d, (e) => { if (isCardioEx(e)) return setAll(e, { reps: "10'", rpe: '5-6' }); addSets(e, -1); setAll(e, { rpe: '5-6' }); moreRest(e, 15); })],
    [(d) => each(d, (e) => named(e, ['Squat a corpo libero', 'Piegamenti sulle braccia', 'Ponte glutei']) && addSets(e, 1)), topAll, lighter('5-6', 15)],
];

const week = (days, n, deload) => ({
    id: genId(),
    title: deload ? `Settimana ${n} (scarico)` : `Settimana ${n}`,
    kind: deload ? 'deload' : '',
    note: '',
    days: days.map((d) => ({ id: genId(), title: d.title, collapsed: false, minutes: '', sessionRpe: '', note: '', exercises: d.exercises })),
});
const copy = (days) => days.map((d) => ({ ...d, exercises: d.exercises.map((e) => ({ ...e, id: genId(), sets: e.sets.map((s) => ({ ...s, id: genId() })) })) }));

export const BOOK_SEED = BOOK_TEXT.split(/^NOME: /m)
    .slice(1)
    .map(parseBlock)
    .map((p, i) => {
        const rules = RULES[i];
        let weeks = [week(p.days, 1)];
        if (rules) {
            const w2 = copy(p.days);
            rules[0](w2);
            const w3 = copy(w2);
            rules[1](w3);
            const w4 = copy(p.days);
            rules[2](w4);
            weeks = [week(p.days, 1), week(w2, 2), week(w3, 3), week(w4, 4, true)];
        }
        return { id: `seed-${i}`, seed: true, single: !rules, name: p.name, note: p.note, savedAt: '', tipo: p.tipo, livello: p.livello, obiettivo: p.obiettivo, extraMin: 10, weeks };
    });

// --- casi particolari e sport ---
const after = (line) => line.slice(line.indexOf(':') + 1).trim();
const parseExtra = (block) => {
    const lines = block.split('\n').map((l) => l.trim().replace(/^---\s*/, '')).filter(Boolean);
    const head = lines.shift();
    const isCase = head.startsWith('CASO:');
    const sport = !isCase && head.match(/^NOME: (.*?) SPORT: .*? PERIODO: (.*)$/);
    const out = { name: isCase ? after(head) : sport[1], note: sport ? `Periodo: ${sport[2]}` : '', alerts: null, days: [] };
    const alerts = {};
    lines.forEach((line) => {
        if (line.startsWith('Riferimenti:')) alerts.Riferimenti = after(line);
        else if (line.startsWith('PRIMA DI INIZIARE:')) alerts['Prima di iniziare'] = after(line);
        else if (line.startsWith('DA EVITARE:')) alerts['Da evitare'] = after(line);
        else if (line.startsWith('FERMARSI SE:')) alerts['Fermarsi se'] = after(line);
        else if (line.startsWith('PREVENZIONE:')) alerts['Previene'] = after(line);
        else if (line.startsWith('SETTIMANE:')) out.note = [out.note, after(line)].filter(Boolean).join('. ');
        else if (line.startsWith('SEDUTA ')) out.days.push({ title: line.split(' - ')[1] || `Seduta ${line.slice(7)}`, exercises: [] });
        else out.days[out.days.length - 1].exercises.push(parseExercise(line));
    });
    out.alerts = alerts;
    out.isCase = isCase;
    return out;
};

const drop = (days, names) => days.forEach((d) => (d.exercises = d.exercises.filter((e) => !names.includes(e.name))));
const plus = (names) => (d) => each(d, (e) => names.includes(e.name) && addSets(e, 1));
const walk = (min) => (d) => each(d, (e) => e.name === 'Camminata' && setAll(e, { reps: `${min}'` }));
// per ogni caso: cosa manca nelle settimane 1-2 e cosa cambia nelle 3-4, come scritto in "SETTIMANE"
const CASES = {
    'Lombalgia ricorrente': [[], plus(['Dead bug', 'Bird dog'])],
    'Dolore cervicale': [[], plus(['Chin tuck in supino', 'Retrazione scapolare'])],
    'Dolore alla spalla (subacromiale)': [['Rotazione esterna con elastico']],
    'Artrosi del ginocchio': [[], (d) => each(d, (e) => e.name === 'Sit-to-stand' && (e.note += ', aumenta leggermente l’escursione'))],
    'Dopo ricostruzione del crociato (solo dopo il via libera del fisioterapista)': [['Leg raise da supino', 'Ponte glutei', 'Leg press a basso carico']],
    'Ipertensione controllata': [[], plus(['Sit-to-stand', 'Bird dog', 'Ponte glutei'])],
    'Diabete tipo 2': [[], walk(17)],
    Obesità: [[], walk(12)],
    Osteoporosi: [['Esercizio di equilibrio: appoggio monopodalico']],
    'Over 65': [[], plus(['Sit-to-stand', 'Ponte glutei'])],
    'Gravidanza senza complicazioni': [['Esercizi di kegel', 'Mobilità delle spalle']],
    'Dopo il parto': [['Ponte glutei', 'Mobilità delle spalle']],
};
const warning = (a) => ['Da evitare', 'Fermarsi se'].filter((k) => a[k]).map((k) => `${k}: ${a[k]}`).join('\n');

export const BOOK_EXTRAS = BOOK_EXTRA.split(/^(?=CASO: |NOME: )/m)
    .filter((b) => b.trim())
    .map(parseExtra)
    .map((p, i) => {
        let weeks;
        if (p.isCase) {
            const [late = [], change] = CASES[p.name] || [];
            p.days.forEach((d) => (d.note = warning(p.alerts)));
            const early = copy(p.days);
            drop(early, late);
            const next = copy(p.days);
            change?.(next);
            weeks = [week(early, 1), week(copy(early), 2), week(next, 3), week(copy(next), 4)];
        } else {
            const w2 = copy(p.days);
            firstTwo(w2);
            const w3 = copy(w2);
            each(w3, (e) => setAll(e, (s) => ({ reps: /^\d+$/.test(s.reps) ? String(Number(s.reps) + 1) : s.reps })));
            const w4 = copy(p.days);
            each(w4, (e) => {
                addSets(e, 2 - e.sets.length);
                setAll(e, { rpe: '6' });
                moreRest(e, 30);
            });
            weeks = [week(p.days, 1), week(w2, 2), week(w3, 3), week(w4, 4, true)];
        }
        const days = (w) => ({ ...w, days: w.days.map((d, k) => ({ ...d, note: p.isCase ? warning(p.alerts) : '' })) });
        return { id: `extra-${i}`, seed: true, group: p.isCase ? 'casi' : 'sport', name: p.name, note: p.note, alerts: p.alerts, savedAt: '', tipo: p.isCase ? 'salute' : 'forza', livello: p.isCase ? 'principiante' : 'intermedio', obiettivo: p.name, extraMin: 10, weeks: weeks.map(days) };
    });
