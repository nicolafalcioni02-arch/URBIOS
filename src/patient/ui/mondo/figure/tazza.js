// La tazza della colazione: atterra girando, dondola (il caffè resta in piano), cade una goccia e fa la corona.
import { figura, tornio, luce, sorte, dolce, tra, lim, molla, ombra, GIRO, VERDE, ONDA, GLICINE, LATTE, TERRA } from './base.js';

const R = (u) => .52 + .2 * Math.sqrt(1 - u), ALTO = .52, PELO = .3;   // raggio della parete dall'orlo (u 0) al fondo (u 1)
const GOCCIA = 2.15, TOCCA = 2.55, GIRO_TAZZA = 5.2;   // quando ricomincia, il dondolio riparte da dov'era
const dondola = (c) => .3 * Math.sin((c - 1.1) * 4.2) * dolce(tra(c, 1.1, 1.3)) * (1 - dolce(tra(c, 2.3, 2.7)));
export const tazza = figura({
    nome: 'tazza', etichetta: 'Una tazza che fuma', dura: 3.6, ciclo: [1.6, 1.6 + GIRO_TAZZA], posa: 1.2, incl: .34, liscio: .42,
    punti: (n) => {
        const v = [];
        tornio(Math.round(n * .4), R, (u) => ALTO - 1.12 * u).forEach(([x, y, z, nx, ny, nz, u]) => v.push({ x, y, z, nx, ny, nz, s: 1.1, k: u < .035 ? LATTE : 0, corpo: 1 }));
        const caffe = Math.round(n * .13); for (let i = 0; i < caffe; i++) { const a = i * 2.39996, d = Math.sqrt((i + .5) / caffe) * .67; v.push({ x: Math.cos(a) * d, y: PELO, z: Math.sin(a) * d, d, k: VERDE, s: 1.2, caffe: 1, corona: d > .1 && d < .34 }); }
        const manico = Math.round(n * .09); for (let i = 0; i < manico; i++) { const a = -1.75 + 3.5 * ((i + .5) / manico), b = i * 2.39996, r = .33 + Math.cos(b) * .075; v.push({ x: .66 + Math.cos(a) * r, y: 0 + Math.sin(a) * r, z: Math.sin(b) * .075, nx: Math.cos(a) * Math.cos(b), ny: Math.sin(a) * Math.cos(b), nz: Math.sin(b), corpo: 1 }); }
        const piatto = Math.round(n * .22); for (let i = 0; i < piatto; i++) { const a = i * 2.39996, d = Math.sqrt(.16 + (i + .5) / piatto * 1.4); v.push({ x: Math.cos(a) * d, y: -.72 + Math.max(0, d - .6) ** 2 * .3, z: Math.sin(a) * d, k: d > 1.17 ? VERDE : ONDA, s: 1.2, d, piatto: 1 }); }
        const goccia = Math.round(n * .02); for (let i = 0; i < goccia; i++) v.push({ goccia: 1, u: i / goccia, k: VERDE, s: 1.3 });
        while (v.length < n) { const i = v.length; v.push({ vapore: i % 3, f: sorte(i * 1.7), a: sorte(i * 9.1) * GIRO, k: GLICINE, s: .55 + .6 * sorte(i * 3.3) }); }
        return v;
    },
    prima: (S, c, t) => {
        const giu = tra(c, 0, .75);
        S.y = 1.2 * (1 - giu * giu) + .16 * Math.sin(Math.PI * tra(c, .75, 1.1));   // cade e fa un rimbalzo
        const g = molla(c - .75, 4, 12) + .6 * molla(c - 1.1, 5, 14); S.sx = 1 + .12 * g; S.sy = 1 - .14 * g;
        S.piega = dondola(c) + dondola(c - GIRO_TAZZA);   // dondola sul fondo
        S.cp = Math.cos(S.piega); S.sp = Math.sin(S.piega); S.tp = Math.tan(S.piega);
        const spin = -.5 + 5.2 * (1 - dolce(tra(c, 0, 1.2))) + .3 * Math.sin(t * .9); S.ca = Math.cos(spin); S.sa = Math.sin(spin);
        S.k = c - TOCCA; S.gy = c < GOCCIA ? 9 : 1.9 - 1.6 * tra(c, GOCCIA, TOCCA) ** 2;
        S.pelo = -.12; S.ombre = [ombra(0, S.y, 1.35, .34)];
    },
    muovi: (o, q, S, c, t) => {
        if (q.vapore !== undefined) {
            const h = (q.f + t * .24) % 1, giro = h * 5.5 + q.vapore * 2.1 + t * 1.3, r = .1 + .22 * h;
            o.x = (q.vapore - 1) * .22 + Math.cos(giro) * r + Math.cos(q.a) * .05 * (1 + h); o.z = Math.sin(giro) * r + Math.sin(q.a) * .05; o.y = PELO + .1 + S.y + h * (.8 + .6 * sorte(q.a * 5.3));
            o.s = q.s * Math.sin(Math.PI * h ** .8) * 1.4 * lim(c - .5); o.k = h > .6 ? LATTE : GLICINE; return;
        }
        if (q.goccia) {
            const r = .1, [a, b] = [q.u * 40, q.u * 2 - 1], w = Math.sqrt(1 - b * b) * r;
            if (S.k < 0) { o.x = Math.cos(a) * w; o.z = Math.sin(a) * w; o.y = S.gy + b * r * 1.5 + (b > 0 ? b * .1 : 0); if (S.gy > 5) { o.s = 0; o.subito = true; } }
            else {   // il colpo di ritorno: una colonnina che sale e ricade
                const su = Math.max(0, .75 * Math.sin(Math.PI * tra(S.k, .12, .85))); o.x = Math.cos(a) * w * .6; o.z = Math.sin(a) * w * .6; o.y = PELO + su * q.u + (q.u > .7 ? b * .06 : 0); o.s = q.s * lim(su * 8); o.subito = true;
            }
            return;
        }
        let x = q.x, y = q.y, z = q.z;
        if (q.piatto) {
            o.x = x * S.sx * S.ca + z * S.sa; o.z = z * S.ca - x * S.sa; o.y = y + S.y * .8 + .06 * molla(c - .75, 4, 16) * q.d; o.lx = x / 1.3; o.ly = z / 1.3; o.lu = q.d < .8 ? .55 + .45 * lim((q.d - .35) * 1.4) : 1; return;
        }
        const rx = x * S.ca + z * S.sa, rz = z * S.ca - x * S.sa;   // prima gira, poi si piega: così dondola sempre di lato
        if (q.caffe) {
            y = PELO - rx * S.tp * .9 + .035 * Math.sin(q.d * 15 - t * 5) + .05 * Math.sin(rx * 4 + t * 6) * Math.min(1, Math.abs(S.piega) * 5);
            const k = S.k;
            if (k > 0 && k < 1.2) {
                y += .1 * Math.exp(-3 * k) * Math.sin(q.d * 18 - k * 20);
                if (q.corona && k < .7) { const p = k / .7, punta = .55 + .45 * Math.sin(Math.atan2(q.z, q.x) * 7), alto = q.d / .34; y += 2.6 * p * (1 - p) * .85 * punta * alto; o.x = rx * (1 + .9 * p * alto); o.z = rz * (1 + .9 * p * alto); o.y = y + S.y; o.s = q.s * (1.15 - .4 * p); return; }
            }
            o.lu = .75 + .5 * (y - PELO + .1 * rx) + .2;
        } else { const nx = q.nx * S.ca + q.nz * S.sa, nz = q.nz * S.ca - q.nx * S.sa; o.lu = luce(nx, q.ny, nz); }
        const by = y + .6;   // il perno è il fondo
        o.lx = rx / .95; o.ly = y / .8;
        o.x = (rx * S.cp - by * S.sp) * S.sx; o.y = -.6 + (rx * S.sp + by * S.cp + Math.abs(S.sp) * .5) * S.sy + S.y; o.z = rz * S.sx;
    },
});
