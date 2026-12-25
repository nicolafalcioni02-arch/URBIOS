// La luna della cena: una culla che dondola, con l'anello di stelle che le gira intorno e una stella cadente.
import { figura, luce, sorte, dolce, tra, lim, GIRO, oro, VERDE, LATTE, ONDA } from './base.js';

const STELLE = 9, APRE = 1.95;   // quanto è lunga la falce, dal mezzo alla punta
export const luna = figura({
    nome: 'luna', etichetta: 'La luna con le stelle', dura: 3.6, ciclo: [1.36, 1.36 + GIRO / 1.05], posa: 1.4, liscio: .4, incl: .12,
    punti: (n) => {
        const v = [], m = Math.round(n * .7), PASSI = 200, r = (u) => .4 * Math.sin(Math.PI * u) ** .8 + .012, area = [0];
        for (let k = 1; k <= PASSI; k++) area.push(area[k - 1] + r((k - .5) / PASSI));
        for (let i = 0, k = 1; i < m; i++) {
            const quanto = (i + .5) / m * area[PASSI]; while (k < PASSI && area[k] < quanto) k++;
            const u = (k - 1 + (quanto - area[k - 1]) / (area[k] - area[k - 1])) / PASSI, a = Math.PI * 1.08 + (u - .5) * 2 * APRE, b = i * oro, cb = Math.cos(b), sb = Math.sin(b), rr = r(u), dentro = cb < 0 ? .72 : 1;   // l'interno è più piatto: falce, non salsiccia
            const buca = [[.42, .9], [.62, -.7], [.33, -.9]].some(([w, g]) => Math.hypot((u - w) * 4.6, Math.atan2(sb, cb) - g) < .34);
            v.push({ x: Math.cos(a) * (.82 + cb * rr * dentro) + .12, y: Math.sin(a) * (.82 + cb * rr * dentro), z: sb * rr * .95, nx: Math.cos(a) * cb, ny: Math.sin(a) * cb, nz: sb, buca, s: buca ? 1 : 1.12 });
        }
        const stelle = Math.round(n * .2); for (let i = 0; i < stelle; i++) {   // stelle a cinque punte, gonfie al centro
            const a = sorte(i * 3.1) * GIRO, giro = Math.abs(((a / GIRO * 5) % 1) - .5) * 2, massimo = .42 + .58 * giro ** 1.5, d = Math.sqrt(sorte(i * 8.7)) * massimo;
            v.push({ stella: i % STELLE, px: Math.sin(a) * d, py: -Math.cos(a) * d, pz: (i % 2 ? 1 : -1) * .3 * (1 - d / massimo), k: VERDE, s: .95 });
        }
        while (v.length < n) { const i = v.length; v.push({ scia: sorte(i * 1.9) ** 1.7, a: sorte(i * 6.1) * GIRO, k: ONDA, s: .5 + .7 * sorte(i * 2.2) }); }
        return v;
    },
    prima: (S, c, t) => {
        const culla = .3 * Math.sin(c * 2.1) * dolce(c / .9), spin = 2.2 * (1 - dolce(tra(c, 0, 1.3))) + .35 * Math.sin(c * 1.05); S.cc = Math.cos(culla); S.sc = Math.sin(culla); S.ca = Math.cos(spin); S.sa = Math.sin(spin); S.y = .06 * Math.sin(c * 2.1);
        S.stelle = Array.from({ length: STELLE }, (_, k) => {
            const a = k / STELLE * GIRO + c * 1.05, r = 1.5 + .1 * Math.sin(k * 2.7), g = t * 1.5 + k; return { x: Math.cos(a) * r, y: Math.sin(a) * .62 + Math.cos(a) * .35, z: Math.sin(a) * 1.25, c: Math.cos(g), s: Math.sin(g), r: (.11 + .07 * sorte(k * 4.1)) * (1 + .3 * Math.sin(t * 5 + k * 1.9)) * dolce(tra(c, .15 + k * .07, .5 + k * .07)) };
        });
        // la stella cadente parte poco dopo l'arrivo e attraversa lo schermo; il pulviscolo si spegne prima e si riaccende dopo
        const giro = GIRO / 1.05, f = ((c - 1.38) % giro + giro) % giro; S.cade = f < 1.1 ? f / 1.1 * 1.34 : 0; S.polvere = f < 1.1 ? 0 : dolce(tra(f, 1.15, 1.9)) * (1 - dolce(tra(f, giro - .45, giro - .05)));
        S.pelo = -.42;
    },
    muovi: (o, q, S, c, t, vista) => {
        if (q.stella !== undefined) { const b = S.stelle[q.stella]; o.x = b.x + (q.px * b.c + q.pz * b.s) * b.r * 1.5; o.y = b.y + q.py * b.r * 1.5; o.z = b.z + (q.pz * b.c - q.px * b.s) * b.r * 1.5; o.s = q.s * lim(b.r * 14); o.lu = .85 + .15 * dolce(.5 + b.z * 1.2); return; }
        if (q.scia !== undefined) {
            const u = S.cade - q.scia * .34, D = vista.destra + .5, l = (1 - q.scia) ** 1.5; o.subito = c > .9;
            if (!S.cade) { const g = q.a + t * .5; o.x = Math.cos(g) * (1.1 + q.scia); o.y = Math.sin(g) * (1.1 + q.scia) * 1.1; o.z = -1.1; o.s = q.s * .5 * S.polvere * lim(c - .3) * (.5 + .5 * Math.sin(t * 3 + q.j)); return; }
            o.x = D - 2 * D * u + Math.cos(q.a) * .07 * l; o.y = 1.75 - 1.7 * u - .5 * u * u + Math.sin(q.a) * .07 * l; o.z = .75; o.s = q.s * (.35 + 1.7 * l) * lim(u * 25) * lim((1 - u) * 25); o.k = q.scia < .12 ? VERDE : q.scia < .3 ? LATTE : ONDA; return;
        }
        const x1 = q.x * S.ca + q.z * S.sa, z1 = q.z * S.ca - q.x * S.sa;
        o.x = x1 * S.cc - q.y * S.sc; o.y = x1 * S.sc + q.y * S.cc + S.y; o.z = z1; o.lx = q.x / 1.2; o.ly = o.y / 1.15;
        o.lu = luce(q.nx * S.ca + q.nz * S.sa, q.ny, q.nz * S.ca - q.nx * S.sa) - (q.buca ? .5 : 0);
    },
});
