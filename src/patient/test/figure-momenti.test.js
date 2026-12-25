// Ogni momento, in ogni veste: posizioni, grandezze e colori sempre validi. Dal primo fotogramma, che arriva con dt = 0, a un dito che va a caso (LUNGO=1 per provarli tutti, a lungo).
import test from 'node:test';
import assert from 'node:assert/strict';

const colore = (g) => { let k = '#000'; const px = new Uint8ClampedArray(200 * 200 * 4); for (let y = 30; y < 190; y++) for (let x = 40; x < 160; x++) px[(y * 200 + x) * 4 + 3] = 255; return new Proxy({}, { get: (o, n) => (n === 'getImageData' ? () => ({ data: px }) : n === 'fillStyle' ? k : () => {}), set: (o, n, v) => { if (n === 'fillStyle') k = v; return true; } }); };
globalThis.document ??= { createElement: () => ({ getContext: colore }) };
globalThis.Path2D ??= class {};
const { TUTTI, OSPITI } = await import('../ui/mondo/momenti/index.js');
const { ascolta } = await import('../ui/sensi.js');

const N = 7200, F = 25, LUNGO = !!process.env.LUNGO, valido = (...v) => v.every(Number.isFinite);
const gioca = (nome, g, { calmo = false, secondi = 10, una = false } = {}) => {
    let finito = 0; const smetti = ascolta((n) => { if (n === 'fine') finito ||= k / F; }); let k = 0;
    const f = TUTTI[nome].figura({ nome, giorno: 20820, giro: 0, chiave: 'x', variante: 0, rara: false, tana: false, germoglio: { specie: 0, eta: 3 }, ospite: OSPITI[0], ...g }).crea(N), o = {};
    const m = { giu: false, inizio: false, fine: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, tiene: 0 }, v = { destra: 1.84, cx: 195, cy: 369, R: 106, ca: 1, sa: 0, calmo, colpi: [], dito: m };
    const p = f.punti.map((q) => ({ da: [q.x, q.y, q.z], sl: [0, 0, 0], c: [0, 0, 0], s: 1 })); let seme = 7; const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
    const guarda = (t, passo, da) => { for (let i = da; i < N; i += passo) { f.guida(t, i, p[i], f.punti[i], o, v); if (!valido(o.x, o.y, o.z, o.s, ...o.c) || o.s < -.5) assert.fail(`${nome} ${JSON.stringify(g)} calmo:${calmo} a ${t.toFixed(2)} s, sferetta ${i}: ${[o.x, o.y, o.z, o.s, o.c]}`); } };
    f.eta = 0; f.battito(0, 0, 0, v); guarda(0, 1, 0); f.battito(0, 0, 0, v); guarda(0, 1, 0);   // due volte ferma: dt = 0
    let resta = 0;
    for (k = 1; k < secondi * F * (LUNGO ? 3 : 1) && !finito; k++) {
        const t = k / F, era = m.giu; if (--resta < 0) { m.giu = !m.giu; resta = Math.floor(caso() * (m.giu ? 60 : 20)); if (m.giu) { m.x = caso() * 3 - 1.5; m.y = caso() * 3 - 1.5; v.colpi = [[m.x, m.y, 0]]; } }
        if (TUTTI[nome].scegli && (una ? k === 20 : k % 90 === 20)) TUTTI[nome].scegli(1 + Math.floor(k / 90) % 2);   // mare, poi montagna
        m.inizio = m.giu && !era; m.fine = !m.giu && era; if (m.giu) { const x = Math.max(-1.7, Math.min(1.7, m.x + (caso() - .5) * .5)), y = Math.max(-1.8, Math.min(1.8, m.y + (caso() - .5) * .5)); m.vx = (x - m.x) * F; m.vy = (y - m.y) * F; m.x = x; m.y = y; m.tiene = m.inizio ? 0 : m.tiene + 1 / F; }
        f.eta = t; f.battito(t, 60 / F, 0, v); v.colpi = []; guarda(t, 41, k % 41);
    }
    f.eta = 0; f.battito(0, 0, 0, v); guarda(0, 1, 0);   // e quando rientra in scena
    smetti(); return finito;
};
for (const nome of Object.keys(TUTTI)) test(`${nome}: sempre al suo posto, in ogni veste`, () => {
    for (const variante of [0, 1, 2]) for (const carta of [{}, { rara: true }, { tana: true }]) if (LUNGO || !variante || (variante === 1 ? carta.tana : carta.rara)) gioca(nome, { variante, ...carta });
    if (nome === 'germoglio') for (let eta = 0; eta < 7; eta++) gioca(nome, { germoglio: { specie: eta % 6, eta } }, { secondi: 5 });
    if (TUTTI[nome].calmo) gioca(nome, { tana: true }, { calmo: true });
});
// chi gioca arriva sempre alla fine: esplode e torna lei. Col dito a caso, che è peggio di chi ci prova
for (const nome of Object.keys(TUTTI)) test(`${nome}: ha una fine`, () => {
    for (const carta of [{}, { rara: true }, { tana: true }]) { const t = gioca(nome, carta, { secondi: 60, una: true }); if (process.env.TEMPI) console.log(nome, JSON.stringify(carta), t.toFixed(1)); assert.ok(t > 2, `${nome} ${JSON.stringify(carta)}: finito a ${t} s`); }
    if (TUTTI[nome].calmo) assert.ok(gioca(nome, {}, { calmo: true, secondi: 60 }) > 0, `${nome} in calma`);
});
test('31 ospiti, tutti diversi, ognuno con il suo nome da dire', () => { assert.equal(new Set(OSPITI.map((o) => o.nome)).size, 31); OSPITI.forEach((o) => assert.match(o.voce, /^(Un |Una |Un’)/)); });
