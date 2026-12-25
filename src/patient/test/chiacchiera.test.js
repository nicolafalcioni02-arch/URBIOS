import test from 'node:test';
import assert from 'node:assert/strict';
import { salutoDi, segna, aspetta, invito, dopoAllenamento, BATTUTE } from '../ui/chiacchiera.js';
import { raccogli } from '../diario.js';

const il = (d, h = 9) => new Date(2026, 11, d, h).getTime();
const u = (giorni) => { const t = {}; for (const [d, x] of giorni) segna(t, { visto: true, ...x }, il(d)); return t.urbios; };

test('URBIOS: saluta una volta al giorno', () => {
    assert.equal(salutoDi(undefined, il(10)).dice[0], 'Ti faccio compagnia!');
    assert.notEqual(salutoDi(u([[9, {}]]), il(10)).dice[0], 'Ti faccio compagnia!');   // il benvenuto è uno solo, anche per chi non risponde
    assert.equal(salutoDi(u([[9, { umore: 'bene' }]]), il(10, 0)), null);   // di notte tace, e la mattina saluta
    assert.ok(salutoDi(u([[9, { umore: 'bene' }]]), il(10, 7)));
    assert.equal(salutoDi(u([[10, { umore: 'bene' }]]), il(10, 20)), null);
});

test('URBIOS: ricorda il giorno storto e si accorge delle assenze', () => {
    assert.deepEqual(salutoDi(u([[9, { umore: 'meh', cosa: 'il lavoro' }]]), il(10)).dice, ['Ieri il lavoro…', 'Meglio oggi?']);
    assert.equal(salutoDi(u([[8, { umore: 'meh' }], [9, { umore: 'male' }]]), il(10)).risposte.length, 0);   // chiesto ieri: oggi non si richiede
    assert.equal(salutoDi(u([[2, { umore: 'bene' }]]), il(10)).dice[0], 'Si riparte da oggi!');
    for (const cosa of ['il lavoro', 'casa', 'la testa piena']) for (const g of [7, 8, 9]) salutoDi(u([[g, { umore: 'meh', cosa }]]), il(10)).dice.forEach((d) => assert.ok(d.length <= 24, d));
});

test('URBIOS: ogni ramo finisce, e ciò che si risponde non parte per il professionista', () => {
    const visti = new Set(), giro = (n) => {
        if (visti.has(n)) return;
        visti.add(n);
        assert.ok(n.dice.length);
        assert.ok(n.risposte.length <= 3, n.dice.join(' '));
        n.dice.forEach((d) => assert.ok(d.length <= 24, d));   // deve stare scritta con le sferette
        n.risposte.forEach((x) => giro(x.poi));
    };
    [salutoDi(undefined, il(1)), ...Array.from({ length: 8 }, (_, n) => dopoAllenamento(n)), ...BATTUTE, ...Array.from({ length: 20 }, (_, i) => [9, 19].map((h) => salutoDi(u([[9 + i, { umore: 'bene' }]]), il(10 + i, h)))).flat()].forEach(giro);
    const tools = { notes: [] };
    segna(tools, { umore: 'male', cosa: 'SEGRETO' }, il(10));
    const d = raccogli({ log: { sessions: {}, meals: {}, extras: {}, weights: [], tools }, documento: () => null, cosa: { allenamenti: true, pasti: true, pesi: true, note: true } });
    assert.ok(!JSON.stringify(d).includes('SEGRETO'));
});

test('URBIOS: fa poche domande, e mai la stessa battuta in due settimane', () => {
    const t = {}, dette = []; let domande = 0;
    for (let d = 1; d <= 60; d++) {
        const ora = new Date(2027, 0, d, 9).getTime(), s = salutoDi(t.urbios, ora);
        if (s.risposte.length) domande++;
        const b = BATTUTE.findIndex((x) => x.dice.every((y) => s.dice.includes(y)));
        if (b >= 0) { assert.ok(!dette.slice(-9).includes(b), 'ripetuta ' + s.dice); dette.push(b); }
        segna(t, { visto: true, ...(d % 3 ? {} : { umore: 'bene' }) }, ora);
    }
    assert.ok(domande <= 11, String(domande));   // una ogni 6 giorni al massimo, e quasi sempre è «Cuore o farfalla?»
});

test('URBIOS: senza piano lo aspetta e poi saluta, anche se la Home di oggi si è già vista', () => {
    assert.deepEqual(aspetta(u([[10, {}]]), il(10)).dice, ['Nessuna fretta!', 'Ti faccio compagnia!', 'Da oggi, ogni giorno!']);
    assert.deepEqual(aspetta(u([[9, {}]]), il(10, 1)).dice, ['Nessuna fretta!']);   // di notte
    assert.equal(aspetta(undefined, il(10)).risposte.length, 0);
});

test('URBIOS: le notizie al professionista non si chiedono mai con «Come va?»', () => {
    assert.equal(invito('Studio Rossi'), 'Scriviamo a Studio Rossi?');
    for (const n of ['', undefined, 'Centro Nutrizione Applicata', 'Montecristallo']) assert.equal(invito(n), 'Mandiamo?');
});
