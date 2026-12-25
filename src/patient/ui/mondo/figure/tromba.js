// La tromba d'aria: un imbuto con una spirale di lime che attraversa lo schermo.
import { figura, sorte, dolce, tra, GIRO, VERDE } from './base.js';

export const tromba = figura({
    nome: 'tromba', etichetta: 'Una tromba d’aria', dura: 2.9, ciclo: [.8, .8 + GIRO / 2.4], posa: 0, entra: .8, vortice: 1.2, incl: .16, liscio: .45, dondolo: 0,
    punti: (n) => Array.from({ length: n }, (_, j) => { const v = sorte(j * 3.17) ** .8, fuori = sorte(j * 5.9) < .1; return { v, a: sorte(j * 7.7) * GIRO, r: .1 + 1.12 * v ** 1.7 + (fuori ? .1 + .5 * sorte(j * 2.2) : .07 * (sorte(j * 8.3) - .5)), fuori, s: fuori ? .8 : .8 + .5 * sorte(j * 4.4) }; }),
    prima: (S, c) => { S.dove = (e) => Math.sin(e * 2.4) * .75 * dolce(tra(e, .3, 1)); S.x = S.dove(c); S.ombre = [{ x: S.dove(c + .1), y: -1.52, r: .8, a: .34 }]; },
    muovi: (o, q, S, c) => {
        const a = q.a + c * (10 - q.v * 5.5), r = q.r * (1 + .1 * Math.sin(c * 7 + q.v * 9)), y = q.v * 3 - 1.5;
        o.x = Math.cos(a) * r + S.dove(c - q.v * .28 + .1) + .16 * Math.sin(q.v * 6 - c * 5) * q.v; o.y = y + (q.fuori ? .25 * Math.sin(a * 2) : 0); o.z = Math.sin(a) * r;
        o.lx = Math.cos(a) * .8; o.ly = q.v * 1.6 - .8; o.lu = .86 + .24 * Math.sin(a);
        const f = q.a / GIRO + q.v * 1.6 + 5; if (f - Math.floor(f) < .26) o.k = VERDE;
    },
});
