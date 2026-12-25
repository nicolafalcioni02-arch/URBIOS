import test from 'node:test';
import assert from 'node:assert/strict';
import { FIGURE, adatte, festa, scaletta, poi, apertura, DICE } from '../ui/spettacolo.js';

const oggi = new Date(2026, 9, 14);   // un giorno qualunque: se no a Natale questi test cambiano

test('spettacolino: una o due figure, mai la stessa di fila', () => {
    let ultima = null; const viste = new Set(), lunghe = new Set();
    for (let i = 0; i < 3000; i++) {
        const s = scaletta({ ora: i % 24, allenamento: i % 2 === 0, finito: i % 3 === 0, oggi }, ultima);
        lunghe.add(s.length);
        for (const f of s) { assert.ok(FIGURE.includes(f), f); assert.notEqual(f, ultima); ultima = f; viste.add(f); }
    }
    assert.deepEqual([...lunghe].sort(), [1, 2]);
    assert.equal(viste.size, FIGURE.length);
});

test('spettacolino: le figure giuste per il momento', () => {
    assert.deepEqual([8, 13, 16, 21, 2].map((ora) => adatte({ ora })[0]), ['tazza', 'ciotola', 'mela', 'luna', 'luna']);
    assert.ok(adatte({ ora: 9, allenamento: true }).includes('atleta'));
    assert.ok(!adatte({ ora: 9 }).includes('atleta'));
    assert.deepEqual(adatte({ ora: 21, finito: true }), ['luna', 'fuochi', 'cuore']);
    // l'unica adatta è appena passata: se ne prende un'altra
    assert.notEqual(scaletta({ ora: 9, oggi }, 'tazza', () => 0)[0], 'tazza');
    assert.equal(scaletta({ ora: 9, oggi }, null, () => 0)[0], 'tazza');
});

test('spettacolino: si alterna con le cose da dire, ai tempi giusti', () => {
    for (const caso of [() => 0, () => .5, () => .999]) {
        let dette = 0, fatti = 0, ora = 0; const mostre = [], ordine = [];
        for (let i = 0; i < 12; i++) {
            const p = poi({ dette, fatti }, caso); ora += p.tra; ordine.push(p.fa);
            if (p.fa === 'dice') { dette++; ora += DICE; } else { if (!fatti) assert.equal(p.tra, 9000); fatti++; mostre.push(ora); }
        }
        assert.deepEqual(ordine.slice(0, 4), ['dice', 'mostra', 'dice', 'mostra']);
        mostre.slice(1).forEach((m, i) => assert.ok(m - mostre[i] >= 40000 && m - mostre[i] <= 70000, String(m - mostre[i])));
    }
    assert.equal(poi({ mostra: false, dette: 3 }).fa, 'dice');   // con meno movimento parla e basta
    assert.equal(poi({ mostra: false, cose: false }), null);
});

test('apertura: cambia ogni volta, e lo sciame torna spesso', () => {
    const giro = Array.from({ length: 18 }, (_, i) => apertura(i));
    assert.equal(giro[0], null);
    giro.slice(1).forEach((f, i) => { assert.notEqual(f, giro[i]); assert.ok(f === null || FIGURE.includes(f)); });
    assert.ok(giro.filter((f) => f === null).length >= 6);
    assert.equal(apertura('boh'), null);
});

test('feste: ognuna solo nel suo giorno, al posto dello spettacolino normale', () => {
    const giorni = (a) => { const v = {}; for (let d = new Date(a, 0, 1, 23, 59); d.getFullYear() === a; d.setDate(d.getDate() + 1)) { const f = festa(d); if (f) (v[f.figura] ||= []).push(`${d.getDate()}/${d.getMonth() + 1}`); } return v; };
    for (const [a, pasqua] of [[2024, '31/3'], [2025, '20/4'], [2026, '5/4'], [2027, '28/3'], [2028, '16/4'], [2038, '25/4']])
        assert.deepEqual(giorni(a), { capodanno: ['1/1', '31/12'], uovo: [pasqua], sole: [a % 4 ? '21/6' : '20/6'], albero: ['24/12', '25/12', '26/12'] });
    const natale = new Date(2026, 11, 25);
    assert.deepEqual(scaletta({ ora: 9, oggi: natale }, 'tazza'), ['albero']);
    assert.ok(!scaletta({ ora: 9, oggi: natale }, 'albero').includes('albero'));   // mai due volte di fila
});

test('feste: sferette sempre valide, dentro lo schermo, e il ciclo ricomincia senza salti', async () => {
    const px = new Uint8ClampedArray(4e6).fill(255), penna = new Proxy({}, { get: (o, k) => (k === 'getImageData' ? () => ({ data: px }) : k === 'measureText' ? () => ({ width: 120 }) : () => {}), set: () => true });
    globalThis.document ??= { createElement: () => ({ getContext: () => penna }) };
    const FIG = await import('../ui/mondo/figure/index.js'), vista = { destra: 1.84 };
    for (const [nome, da, a] of [['albero', 3.7, 3.7 + Math.PI * 2 / .9], ['capodanno', 4.35, 7.05], ['uovo', 3.5, 3.5 + Math.PI * 2 / 1.5], ['sole', 3.2, 3.2 + Math.PI * 2 / .8]]) {   // `da`, `a` = il `ciclo` del file
        const n = 7200, { crea, dura } = FIG[nome], f = crea(n), p = { da: [0, 0, 0], sl: [0, 0, 0], c: [0, 0, 0], s: 1 }, o = {};
        assert.equal(f.punti.length, n);
        const scatta = (eta, t = eta) => { f.eta = eta; f.battito(t, 1, 0, vista); return f.punti.map((q, i) => { f.guida(t, i, p, q, o, vista); assert.ok([o.x, o.y, o.z, o.s, ...o.c].every(Number.isFinite) && o.s >= 0, `${nome} a ${eta}`); if (o.s > .05) assert.ok(Math.abs(o.y) < 1.98 && Math.abs(o.x) < 1.9, `${nome} fuori a ${eta}: ${o.x} ${o.y}`); return [o.x, o.y, o.z, o.s]; }); };
        for (let e = 0; e < dura + 1; e += .2) scatta(e);
        assert.ok(dura > da - .5 && dura < a);
        const prima = scatta(a - 1e-4, 9), b = scatta(a + 1e-4, 9);
        prima.forEach((q, i) => { if (q[3] > .05) assert.ok(Math.hypot(q[0] - b[i][0], q[1] - b[i][1], q[2] - b[i][2]) < .03, `${nome}: salto nel ciclo`); });
    }
});
