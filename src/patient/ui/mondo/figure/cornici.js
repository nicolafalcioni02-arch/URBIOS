// Le cornici: lei si apre e gira attorno alle parole, lasciando libero il mezzo. Poi si richiude e diventa la figura dopo.
import { figura, sorte, lim, GIRO, PELLE, VERDE, ONDA } from './base.js';

const DURA = 2;
const cornice = (nome, etichetta, muovi) => figura({
    nome, etichetta, dura: DURA, posa: 1.2, entra: .75, vortice: 1.1, liscio: .5, dondolo: 0,
    punti: (n) => Array.from({ length: n }, (_, j) => ({ a: sorte(j * 7.7) * GIRO, r: sorte(j * 1.71) ** 1.5, v: sorte(j * 4.13) - .5, w: sorte(j * 9.1) - .5, lato: j % 2 ? 1 : -1, k: j % 5 === 0 ? VERDE : j % 5 === 1 ? ONDA : PELLE, s: .7 + .75 * sorte(j * 3.3) })),
    muovi,
});
// quanto corre: parte forte e rallenta, così si legge
const corsa = (c, piano = 1.1) => c * piano + 1.6 * (1 - Math.exp(-2.2 * c));

// un vortice che le gira intorno
export const anello = cornice('anello', 'Un vortice intorno alle parole', (o, q, S, c) => {
    const a = q.a + corsa(c) * (1.15 - .35 * q.r), onda = .07 * Math.sin(a * 5 - c * 4);
    o.x = Math.cos(a) * (1.42 + .5 * q.r + onda); o.y = Math.sin(a) * (1.12 + .42 * q.r + onda); o.z = .3 * Math.sin(a * 2 + c) + q.v * .3;
    o.lx = Math.cos(a) * .85; o.ly = Math.sin(a) * .85; o.lu = .95;
});
// due orbite incrociate, come un atomo
export const orbite = cornice('orbite', 'Due orbite intorno alle parole', (o, q, S, c) => {
    const a = q.a + corsa(c, 1.4) * q.lato, x = Math.cos(a) * 1.72, y = Math.sin(a) * 1.02, t = .42 * q.lato, testa = lim(Math.sin(a * 1.5 + q.lato) * .5 + .7), g = (.05 + .16 * testa) * 1.5;
    o.x = x * Math.cos(t) - y * Math.sin(t) + q.v * g; o.y = x * Math.sin(t) + y * Math.cos(t) + q.w * g; o.z = Math.sin(a) * .5 * q.lato + q.v * .2; o.s = q.s * (.6 + .6 * testa);
    o.lx = Math.cos(a) * .85; o.ly = Math.sin(a) * .85 * q.lato;
});
// due nastri che scorrono, uno sopra e uno sotto: entrano ed escono dai lati
export const nastri = cornice('nastri', 'Due nastri che scorrono', (o, q, S, c, t, vista) => {
    const L = vista.destra + .35, h = ((q.a / GIRO + corsa(c, .32) * .42) % 1), x = q.lato * (h * 2 - 1) * L, giro = x * 2.3 - c * 2.6 * q.lato, gira = Math.cos(giro * .8 + q.lato);
    o.x = x; o.y = q.lato * (1.2 + .2 * Math.sin(giro)) + q.v * 1.0 * gira; o.z = q.v * .9 * Math.sin(giro * .8 + q.lato) + q.w * .06;
    o.lx = Math.sin(giro * .5) * .8; o.ly = q.v * 1.4; o.k = Math.abs(q.v) > .44 ? VERDE : PELLE; o.lu = .82 + .2 * Math.abs(gira);
});
export const DURA_CORNICE = DURA;
