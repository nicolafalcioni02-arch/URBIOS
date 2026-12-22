// Il perimetro in un test: nessuna parola di consiglio, giudizio, diagnosi o causa nei testi della schermata; nessuna rete, nessun beige, nessun vecchio modulo.
// Vedi docs/regolamentazione-dispositivo-medico.md.   node --test src/rotta/test/linguaggio.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const RADICE = join(process.cwd(), 'src/rotta');
const file = (d) => readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? (x.name === 'test' ? [] : file(join(d, x.name))) : [join(d, x.name)]));
const sorgenti = file(RADICE).filter((f) => /\.(jsx?|css)$/.test(f)).map((f) => ({ f: relative(RADICE, f), t: readFileSync(f, 'utf8') }));
// si guardano i testi, non i commenti; nel ponte l'elenco delle parole di salute serve proprio a non farle uscire
const senzaCommenti = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1').replace(/const salute = .*$/m, '').replace(/const clinica = .*$/m, '');

const VIETATE = [
    /\bconsigli(?:a|amo|ato|ata|o|ati)?\b/i, /\bsugger/i, /\bpropon(?:e|iamo)\b/i, /\bpropost[ao]\b/i, /\braccomand/i, /\bdovrebbe/i, /\bdovresti/i, /\bottimal/i, /\bideale per/i, /\brischi/i, /\btutel/i, /\bsicur[oaie]\b/i, /\bpericol/i,
    /\bdiagnos/i, /\bterapi/i, /\bcura(?:re)?\b/i, /\baderenza/i, /\bdimagri/i, /non rispett/i, /seguito (?:bene|male)/i, /\bprogress[io] (?:ottim|buon|scars)/i, /\bha causato|\bcausat[oa] da|\bgrazie a(?:l|lla)?\b/i, /\bprevision/i, /\bprevist/i, /\bpeggior/i, /\bmiglior/i,
    /\bfuori norma|\bnella norma|\bnormopeso|\bsottopeso|\bsovrappeso|\bobes/i, /\bcompliance/i, /\bdeve (?:mangiare|allenarsi|perdere|ridurre|aumentare)/i, /\btroppo (?:basso|alto|poc|bass|alt)/i,
];
// «propone» e simili come nome di variabile non sono testo per chi legge
const PERMESSE = [/const proposte|proposte\.(?:map|length)/g, /Non è una previsione/g];

test('nessuna parola di consiglio, giudizio, diagnosi o causa', () => {
    const trovate = sorgenti.filter((x) => !x.f.endsWith('.css')).flatMap(({ f, t }) => senzaCommenti(PERMESSE.reduce((s, r) => s.replace(r, ''), t)).split('\n').flatMap((r, i) => VIETATE.filter((v) => v.test(r)).map((v) => `${f}:${i + 1} ${r.match(v)[0]} … ${r.slice(Math.max(0, r.search(v) - 40), r.search(v) + 50).trim()}`)));
    assert.deepEqual(trovate, []);
});
test('nessuna rete, nessun dato in localStorage', () => {
    const t = sorgenti.filter((x) => /jsx?$/.test(x.f)).flatMap(({ f, t: s }) => (senzaCommenti(s).match(/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|https?:\/\//g) || []).map((m) => `${f}: ${m}`));
    assert.deepEqual(t, []);
});
test('non si riaprono i vecchi moduli: unica uscita, Agenda, Chef e contabilità', () => {
    const imp = sorgenti.flatMap(({ f, t }) => [...t.matchAll(/from '([^']+)'/g)].map((m) => ({ f, da: m[1] })));
    assert.deepEqual(imp.filter((x) => /DietPlan|TrainingPlan|PatientDetail|VisitForm|GuidedDiet/.test(x.da)).map((x) => `${x.f}: ${x.da}`), []);
    assert.deepEqual(imp.filter((x) => /ProfessionalSuite/.test(x.da)).map((x) => x.f), ['Rotta.jsx']);
});
test('nessun colore caldo: niente beige, crema, sabbia, grigi caldi', () => {
    const caldi = sorgenti.flatMap(({ f, t }) => (t.match(/#[0-9a-f]{6}\b/gi) || []).filter((h) => { const [r, , b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return r > b; }).map((h) => `${f}: ${h}`));
    assert.deepEqual(caldi, []);
});
test('niente emoji', () => assert.deepEqual(sorgenti.filter((x) => /\p{Extended_Pictographic}/u.test(x.t.replace(/[©®™↔]/g, ''))).map((x) => x.f), []));
