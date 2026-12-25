// La farfalla: apre le ali, sbatte, e se ne va in giro per lo schermo.
import { figura, gonfia, luce, sorte, dolce, tra, lim, GIRO, VERDE, LATTE } from './base.js';

// un'ala sola (la destra), vista di piatto: sopra grande e appuntita, sotto tonda con la codina
const SOPRA = 'M100 250 C150 120 270 20 372 34 C404 40 392 96 366 150 C338 210 268 262 100 262 Z', SOTTO = 'M100 258 C200 262 306 270 312 330 C316 382 262 398 246 440 C240 458 222 452 214 428 C196 376 130 330 100 268 Z';
export const farfalla = figura({
    nome: 'farfalla', etichetta: 'Una farfalla che vola', dura: 3.6, ciclo: [.8, .8 + GIRO / 1.5], posa: 0, liscio: .16, incl: .1, dondolo: 0,
    punti: (n) => {
        // ali piene, gonfie come cuscini: le sferette si devono vedere una per una
        const pieno = (d) => gonfia(400, 480, n * .225 * (d === SOPRA ? 1.12 : .82), (g) => g.fill(new Path2D(d)), 1 / 230, .13, 44), v = [];
        const bordo = (d) => { const p = new Path2D(d), g = document.createElement('canvas').getContext('2d'); g.lineWidth = 26; return (x, y) => g.isPointInStroke(p, x * 230 + 200, 240 - y * 230); };
        [SOPRA, SOTTO].forEach((d, w) => { const orlo = bordo(d); pieno(d).forEach(([x, y, z, nx, ny, nz]) => { const px = x + .435, macchia = w ? Math.hypot(px - .62, y + .28) < .1 : Math.hypot(px - .92, y - .56) < .11 || Math.hypot(px - .66, y - .66) < .065; [1, -1].forEach((lato) => v.push({ lato, px, py: y + .04, pz: z, nx, ny, nz, w, k: macchia ? LATTE : orlo(x, y) && px > .1 ? VERDE : 0, s: 1.75 })); }); });
        const corpo = Math.max(60, Math.round(n * .05)); for (let i = 0; i < corpo; i++) { const h = i / corpo, b = i * 2.39996, r = .02 + .055 * Math.sin(Math.PI * Math.min(1, h * 1.02)) ** .6; v.push({ corpo: 1, x: Math.cos(b) * r, y: .34 - h * .92, z: Math.sin(b) * r, k: 2, s: 1.1 }); }
        [1, -1].forEach((lato) => { for (let i = 0; i < 40; i++) { const h = i / 40; v.push({ corpo: 1, x: lato * (.02 + .3 * h ** 1.4), y: .32 + .42 * h - .06 * h * h, z: .1 * h, k: i > 36 ? VERDE : 2, s: i > 36 ? 1.9 : .75 }); } });
        while (v.length < n) { const i = v.length; v.push({ polvere: sorte(i * 3.9), a: sorte(i * 7.2) * GIRO, k: i % 3 ? 2 : VERDE, s: .4 + .6 * sorte(i * 1.1) }); }
        return v.slice(0, n);
    },
    prima: (S, c) => {
        S.dove = (e) => { const g = Math.max(0, e - .8) * 1.5, f = dolce((e - .8) / .7); return [Math.sin(g) * .42 * f, (Math.sin(g * 2) * .26 + .08 * Math.sin(e * 13)) * f + .02, (1 - Math.cos(g)) * .3 * f]; };
        [S.x, S.y, S.z] = S.dove(c); const [x1] = S.dove(c - .08);
        S.piega = -(S.x - x1) * 5.5 - .1; S.cp = Math.cos(S.piega); S.sp = Math.sin(S.piega); S.batte = c * 13;
        S.ombre = [{ x: S.x, y: -1.55, r: .75, a: .16 }];
    },
    muovi: (o, q, S, c) => {
        if (q.polvere !== undefined) { const e = c - q.polvere * .9, [x, y, z] = S.dove(Math.max(0, e)), l = q.polvere; o.x = x + Math.cos(q.a) * (.12 + .3 * l); o.y = y - .3 - .5 * l * l + Math.sin(q.a) * .2; o.z = z - .1; o.s = q.s * (1 - l) * lim(e - .6) * 1.6; return; }
        let x = q.x, y = q.y, z = q.z;
        if (!q.corpo) {   // la punta arriva dopo la radice: l'ala si flette
            const a = .25 + .82 * Math.sin(S.batte - q.px * .9 - q.w * .35), l = q.px; const ca = Math.cos(a), sa = Math.sin(a); x = q.lato * (l * ca - q.pz * sa); z = l * sa + q.pz * ca; y = q.py - (q.w ? 0 : .06 * Math.sin(a));
            o.lx = q.lato * l / 1.25; o.ly = q.py / 1.1; o.lu = .12 + luce(q.lato * (q.nx * ca - q.nz * sa), q.ny, q.nx * sa + q.nz * ca);
        }
        y += .035 * Math.sin(S.batte + 2); const y1 = y * .93 + z * .36, z1 = z * .93 - y * .36;
        o.x = S.x + (x * S.cp - y1 * S.sp) * 1.12; o.y = S.y + (x * S.sp + y1 * S.cp) * 1.12; o.z = S.z + z1 * 1.12;
    },
});
