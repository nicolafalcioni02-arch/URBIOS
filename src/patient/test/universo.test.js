import test from 'node:test';
import assert from 'node:assert/strict';
import { conti, riepilogo, parole, diSettimana, disposizione, siCoprono, PENDE } from '../ui/universo.js';

const day = { titolo: 'Lower body', esercizi: [{ serie: '4x8' }, { serie: '10x10' }] };   // 14 serie
// d = fatto, p = iniziato, t = da fare; uno spazio separa le settimane, '-' = settimana vuota
const fai = (s) => s.split(' ').flatMap((x, w) => [...x].filter((l) => l !== '-').map((l, d) => ({ w, d, day, st: l === 'd' ? { state: 'done', done: 14, date: '2026-12-12' } : l === 'p' ? { state: 'part', done: 6, date: '2026-12-20' } : { state: 'todo', done: 0 } })));
const somma = (c) => assert.equal(c.fatti + c.saltati + c.daFare, c.tot);
const testi = (s, qui) => riepilogo(conti(fai(s), qui)).map((x) => x.testo);

test('Universo: fatti, saltati, a metà e oggi', () => {
    const casi = [
        ['dtdtt', 1, 'fatto oggi fatto dafare dafare', [2, 0, 3]],   // oggi rimasto indietro resta oggi
        ['dtdpt', 3, 'fatto saltato fatto oggi dafare', [2, 1, 2]],
        ['dpdtt', 3, 'fatto meta fatto oggi dafare', [2, 0, 3]],     // a metà ma non oggi: non è saltato
        ['dttp', 1, 'fatto oggi saltato meta', [1, 1, 2]],
        ['ddd', 3, 'fatto fatto fatto', [3, 0, 0]],
        ['tdt', -1, 'saltato fatto dafare', [1, 1, 1]],              // scheda vecchia: «oggi» non esiste
        ['t', 0, 'oggi', [0, 0, 1]],
    ];
    for (const [s, qui, stati, n] of casi) { const c = conti(fai(s), qui); assert.equal(c.stati.join(' '), stati, s); assert.deepEqual([c.fatti, c.saltati, c.daFare], n, s); somma(c); }
    assert.deepEqual(conti([], 0), { stati: [], fatti: 0, saltati: 0, daFare: 0, tot: 0 });
});

test('Universo: i conti sommano sempre al totale', () => {
    for (let n = 0; n < 3 ** 5; n++) { const s = [...n.toString(3).padStart(5, '0')].map((x) => 'dpt'[x]).join(''); for (let q = -1; q <= 5; q++) { const c = conti(fai(s), q); somma(c); assert.equal(riepilogo(c).reduce((t, x) => t + +(/\d+/.exec(x.testo)[0]), 0), 5); } }
});

test('Universo: riepilogo al singolare, al plurale e a zero', () => {
    assert.deepEqual(testi('dtdpt', 3), ['2 fatti', '1 saltato', '2 da fare']);
    assert.deepEqual(testi('tdttd', 0), ['2 fatti', '2 saltati', '1 da fare']);
    assert.deepEqual(testi('dt', 1), ['1 fatto', '1 da fare']);
    assert.deepEqual(testi('tt', 0), ['2 da fare']);
    assert.deepEqual(testi('d', 1), ['Fatto']);
    assert.deepEqual(testi('dddd dddd', 8), ['Tutti gli 8 fatti']);
    assert.deepEqual(testi('ddddd', 5), ['Tutti i 5 fatti']);
    assert.deepEqual(riepilogo(conti([], 0)), []);
    assert.deepEqual(riepilogo(conti(fai('dtdpt'), 3)).map((x) => x.segno), ['fatto', 'saltato', 'dafare']);
});

test('Universo: nome, riga sotto e tasto', () => {
    const di = (s, i, qui) => { const t = fai(s), p = parole(t, i, conti(t, qui)); return [p.nome, p.sotto, p.azione]; };
    assert.deepEqual(di('dd td', 2, 2), ['Lower body', 'Sei qui, settimana 2', 'Vai a oggi']);
    assert.deepEqual(di('dd pt', 2, 2), ['Lower body', 'Sei qui, 6 di 14 serie fatte', 'Vai a oggi']);
    assert.deepEqual(di('dd tt', 1, 2), ['Lower body', 'Fatto il 12/12, settimana 1', 'Vai alla settimana 1']);
    assert.deepEqual(di('dp dt', 1, 3), ['Lower body', '6 di 14 serie fatte, settimana 1', 'Vai alla settimana 1']);
    assert.deepEqual(di('dt dt', 1, 3), ['Lower body', 'Saltato, settimana 1', 'Vai alla settimana 1']);
    assert.deepEqual(di('dt tt', 3, 1), ['Lower body', 'Da fare, settimana 2', 'Vai alla settimana 2']);
    assert.deepEqual(di('dt', 2, 1), ['Traguardo', 'Manca 1 allenamento', 'Vai al traguardo']);
    assert.deepEqual(di('dtt', 3, 1), ['Traguardo', 'Mancano 2 allenamenti', 'Vai al traguardo']);
    assert.deepEqual(di('dd', 2, 2), ['Traguardo', 'Tutta la scheda è completata', 'Vai al traguardo']);
    // scheda vecchia: mai «oggi», né «sei qui»
    for (let i = 0; i < 4; i++) { const p = di('dt pd', i, -1); assert.ok(!/oggi|qui/i.test(p.join(' ')), p.join()); assert.equal(p[2], `Vai alla settimana ${i < 2 ? 1 : 2}`); }
    const senza = [{ w: 0, d: 2, day: {}, st: { state: 'done' } }]; assert.deepEqual(parole(senza, 0, conti(senza, 1)), { nome: 'Allenamento 3', sotto: 'Fatto, settimana 1', azione: 'Vai alla settimana 1' });
});

test('Universo: toccando il nome di una settimana', () => {
    const t = fai('dd dt - tt');
    assert.equal(diSettimana(t, 0, 3), 0); assert.equal(diSettimana(t, 1, 3), 3); assert.equal(diSettimana(t, 3, 3), 4); assert.equal(diSettimana(t, 1, -1), 3); assert.equal(diSettimana(t, 2, 3), -1);
    assert.equal(diSettimana(fai('dtt'), 0, 2), 2);   // oggi vince sulla prima non fatta
});

const quota = (p) => p.y * Math.cos(PENDE) - p.z * Math.sin(PENDE);   // altezza sullo schermo, in unità
test('Universo: le isole restano grandi', () => {
    const u = (p, W = 390, H = 420) => disposizione(p, W, H).u * 2;   // larghezza di un'isola in px
    assert.ok(u([3]) >= 84); assert.ok(u(Array(8).fill(5)) >= 36, u(Array(8).fill(5))); assert.ok(u(Array(16).fill(6)) >= 22, u(Array(16).fill(6)));
});

test('Universo: ogni scheda sta intera nello schermo, senza isole coperte', () => {
    const piani = [[3, 5, 1, 7], [3, 0, 4], [7, 1], [1, 1, 1, 6], [9, 2]]; for (let w = 1; w <= 16; w++) for (let m = 1; m <= 7; m++) piani.push(Array(w).fill(m));
    for (const piano of piani) for (const [W, H] of [[375, 290], [390, 420], [430, 480]]) {
        const o = disposizione(piano, W, H), dove = `${piano.join()} su ${W}x${H}`;
        assert.equal(o.posti.length, piano.reduce((t, m) => t + m, 0), dove); assert.ok(o.u >= 5, dove);
        for (const p of o.posti) assert.ok((Math.abs(p.x) + 1) * o.u <= W / 2 + 1e-6, 'largo ' + dove);
        const giu = Math.min(...o.nomi.map(quota)) * o.u - 20, su = Math.max(quota(o.traguardo) + 2.15, ...o.posti.map((p) => quota(p) + 1)) * o.u;
        assert.ok(su - giu <= H + 1, `alto ${dove}: ${su - giu}`);
        const l = o.posti.map((p) => ({ x: p.x, y: quota(p), lato: p.lato, z: p.z })); l.forEach((p, i) => { for (let j = 0; j < i; j++) assert.ok(!siCoprono(p, l[j], o.roccia), `isole ${j} e ${i} coperte ${dove}`); });
        assert.deepEqual(o.nomi.map((x) => x.w), piano.map((m, w) => (m ? w : -1)).filter((w) => w >= 0), dove); assert.equal(o.scie.length, o.nomi.length, dove);
        // chi sta più in alto sullo schermo sta più lontano: davanti non passa mai quello dietro
        let n = 0; piano.forEach((m) => { const sue = l.slice(n, n + m); sue.forEach((p) => sue.forEach((q) => { if (p.y > q.y + .5) assert.ok(p.z < q.z, 'profondità ' + dove); })); n += m; });
        assert.ok(quota(o.traguardo) >= Math.max(...o.nomi.map(quota)), 'traguardo in cima ' + dove);
    }
    assert.deepEqual(disposizione([3, 5], 390, 420), disposizione([3, 5], 390, 420));
    const vuota = disposizione([], 390, 420); assert.equal(vuota.posti.length, 0); assert.ok(Number.isFinite(vuota.traguardo.y));
});
