// Il pluriball: si schiacciano le bolle una per una, o si passa il dito e ne scoppia una fila. Finite tutte, l'ospite o un'onda che le fa saltare.
// Rara: una bolla sola, enorme, che resiste a due tocchi e al terzo scoppia.
import { luce, dolce, tra, da, lim, sorte, molla, GIRO, VERDE } from '../figure/base.js';
import { momento, ospite, accoppia, arriva, inScena, vesti, senti } from './base.js';

const oro = Math.PI * (3 - Math.sqrt(5));
const griglia = (righe, passo, alto) => righe.flatMap((q, r) => Array.from({ length: q }, (_, k) => [(k - (q - 1) / 2) * passo, ((righe.length - 1) / 2 - r) * alto + .06]));
const POSTI = [   // quattro per cinque, nido d'ape, fiore di 19: [dove, raggio]
    [griglia([4, 4, 4, 4, 4], .72, .72), .338],
    [griglia([4, 3, 4, 3, 4], .74, .66), .35],
    [griglia([3, 4, 5, 4, 3], .61, .53), .292],
];
const UNA = [[[0, 0]], 1.24], SCHIZZO = .5;
const quali = (g) => (g.rara ? UNA : POSTI[g.variante]);

export const pluriball = momento({
    nome: 'pluriball', etichetta: 'Bolle da scoppiare', gesto: 'tocca', umore: 'vivo', calmo: true, liscio: .3,
    punti: (n, g) => {
        const [P, r] = quali(g), B = P.length, per = n / B;
        const v = Array.from({ length: n }, (_, j) => {
            const b = j % B, i = Math.floor(j / B), u = Math.min(1, (i + .5) / per), a = i * oro, d = Math.sqrt(u), alto = Math.sqrt(1 - u * .96), X = Math.cos(a) * d, Y = Math.sin(a) * d;
            const giu = (alto - .2) / .8 * 2 - 1, largo = Math.sqrt(1 - giu * giu) / (d || 1);   // la stessa sferetta sulla palla intera: la cupola si chiude come un sacchetto
            const orlo = Math.exp(-(((d - .84) / .13) ** 2)), piega = Math.sin(X * 7 + b * 2) * Math.cos(Y * 6 - b);
            return { b, u: X, v: Y, alto, d, px: X * largo, py: Y * largo, pz: giu, orlo, piega, lp: luce(-X * .8 + piega * .25, -Y * .8 - piega * .2, alto * .8) + orlo * .16, l0: luce(X, Y, alto), y: P[b][1] + Y * r, x: P[b][0] + X * r, z: 0, sp: sorte(j * 5.3) < .08 ? .5 + sorte(j * 2.2) : 0, s: 1.02 };
        });
        return accoppia(v, ospite(g, n));
    },
    parti: (S, g) => {
        [S.P, S.r] = quali(g); const B = S.B = S.P.length;
        S.giu = new Float32Array(B); S.v = new Float32Array(B); S.fatta = new Uint8Array(B); S.quando = new Float32Array(B).fill(-9); S.volo = new Float32Array(B); S.gz = new Float32Array(B); S.gy = new Float32Array(B); S.ca = new Float32Array(B).fill(1); S.sa = new Float32Array(B);
        S.dopo = S.P.map(([x, y]) => (x - y + 2.6) * .16);   // l'onda parte dall'angolo in alto a sinistra
        S.fine = 0; S.vita = 3; S.gonfia = 1; S.vg = 0; S.fossa = 0; S.vf = 0; S.fx = S.fy = 0; S.botto = -9; S.parte = 0; S.nata = 0;
    },
    prima: (S, c, dt, v, g) => {
        const m = v.dito, P = S.P, B = S.B, libera = !S.fine;
        if (g.rara) {
            const tocca = (x, y) => {
                if (Math.hypot(x, y) > S.r + .1 || S.botto > 0) return;
                S.vita--; S.fx = x; S.fy = y; S.vf = 9; S.vg = -1.2;
                if (S.vita > 0) senti('urto', .7); else { S.botto = c; senti('scoppio', 1); }
            };
            if (libera) v.colpi.forEach(([x, y]) => tocca(x, y));
            S.vg += ((1 + (3 - Math.max(1, S.vita)) * .07 - S.gonfia) * 150 - S.vg * 7) * dt; S.gonfia += S.vg * dt;
            S.vf += ((m.giu && libera ? .3 : 0) - S.fossa) * 170 * dt - S.vf * 8 * dt; S.fossa += S.vf * dt; if (m.giu) { S.fx += (m.x - S.fx) * .3; S.fy += (m.y - S.fy) * .3; }
            S.trema = S.vita < 3 && !S.calmo ? (3 - S.vita) * .006 : 0;
            if (S.botto > 0 && libera && c > S.botto + .75) { S.fine = c; if (g.tana) arriva(S, c); }
            if (S.fine && !inScena(S, c)) { S.fine = 0; S.vita = 3; S.nata = c; S.botto = -9; S.gonfia = 1; S.vg = 0; }
            return;
        }
        const premi = (x, y) => {
            for (let b = 0; b < B; b++) {
                if (S.fatta[b] || Math.hypot(P[b][0] - x, P[b][1] - y) > S.r * 1.12) continue;
                S.fatta[b] = 1; S.v[b] = 22; S.quando[b] = c; senti('pop', .5, S.fatta.reduce((t, k) => t + k, 0));
                for (let k = 0; k < B; k++) if (!S.fatta[k]) { const d = Math.hypot(P[k][0] - P[b][0], P[k][1] - P[b][1]); S.v[k] += 7 * Math.exp(-d * d * 1.6); }   // le vicine sussultano
            }
        };
        if (libera) {
            v.colpi.forEach(([x, y]) => premi(x, y));
            if (m.giu) { premi(m.x, m.y); premi(m.x - m.vx * .008, m.y - m.vy * .008); }   // anche dove il dito è passato in fretta
            if (S.fatta.every(Boolean)) S.fine = c + (S.calmo ? .5 : .28);
        }
        if (S.fine && c > S.fine) {
            if (!S.parte) { S.parte = c; if (g.tana) arriva(S, c); else senti('scoppio', .6); }
            const dentro = inScena(S, c), via = g.tana ? S.parte + 2.9 : S.parte; let finite = 0;
            for (let b = 0; b < B; b++) {
                const k = (c - via - S.dopo[b]) / .72, prima = S.volo[b]; S.volo[b] = lim(k);
                if (k > .5 && S.fatta[b]) { S.fatta[b] = 0; S.giu[b] = 0; S.v[b] = 0; }
                if (k >= 1 && prima < 1) { S.v[b] = 9; if (!g.tana) senti('pop', .3); }
                if (k >= 1) finite++;
            }
            if (finite === B && !dentro) { S.fine = S.parte = 0; S.volo.fill(0); S.fatta.fill(0); }
        }
        for (let b = 0; b < B; b++) {
            S.v[b] += ((S.fatta[b] - S.giu[b]) * 420 - S.v[b] * 17) * dt; S.giu[b] += S.v[b] * dt;
            const k = S.calmo ? 0 : S.volo[b], su = Math.sin(Math.PI * k), a = GIRO * dolce(k); S.gz[b] = su * .75; S.gy[b] = su * .2; S.ca[b] = Math.cos(a); S.sa[b] = Math.sin(a);
        }
    },
    muovi: (o, q, S, c) => {
        const r = S.r;
        if (S.B === 1) {   // la bolla enorme
            const k = c - S.botto, G = S.gonfia * (S.nata ? .2 + .8 * dolce((c - S.nata) / .5) * (1 + .1 * molla(c - S.nata - .4, 5, 14)) : 1), x = q.u * r * G, y = q.v * r * G, d = (x - S.fx) ** 2 + (y - S.fy) ** 2, f = S.fossa * Math.exp(-d * 5), onda = S.trema * Math.sin(c * 60 + q.u * 9);
            o.x = x + (x - S.fx) * f * .3 + onda; o.y = y + (y - S.fy) * f * .3 - onda; o.z = (.85 * q.alto) * G - f * 1.5; o.lx = q.u; o.ly = q.v; o.lu = q.l0 - f * 1.1; if (f > .2) o.lime = lim((f - .2) * 3);
            if (k < 2 && k >= 0 && S.botto > 0) { const w = 1 - Math.exp(-4.5 * k), l = 1.1 + q.h * 1.3; o.x += (q.u * l + (q.h - .5) * .5) * w; o.y += q.v * l * w * .8 - 1.6 * k * k; o.z += w * q.alto; o.s = q.s * 1.5 * (1 - lim((k - .2 * q.h) / .7)); if (q.h > .45) o.k = VERDE; if (S.w > .05) { o.s = 1; } }
            else if (S.calmo && S.nata) o.s = q.s * dolce((c - S.nata) / .4);
            vesti(o, q, S); return;
        }
        const b = q.b, g = S.giu[b], P = S.P[b], e = g < 0 ? 0 : g > 1 ? 1 : g, R = r * (1 + .045 * g), alto = da(.3 * q.alto, .05 * q.orlo + .012 * q.piega, g);
        let x = q.u * R, y = q.v * R, z = alto; o.lu = da(q.l0, q.lp, e);
        const k = S.volo[b];
        if (k > 0 && k < 1) {   // salta fuori dal foglio, diventa una palla intera, fa una capriola e ricade gonfia
            const t = dolce(Math.sin(Math.PI * k) * 1.5), X = da(x, q.px * r * .92, t), Y = da(y, q.py * r * .92, t), Z = da(z, q.pz * r * .92, t); x = X; y = Y * S.ca[b] - Z * S.sa[b]; z = Y * S.sa[b] + Z * S.ca[b];
            const ny = q.py * S.ca[b] - q.pz * S.sa[b], nz = q.py * S.sa[b] + q.pz * S.ca[b]; o.lu = da(o.lu, luce(q.px, ny, nz), t); y += S.gy[b]; z += S.gz[b];
        }
        o.x = P[0] + x; o.y = P[1] + y; o.z = z; o.lx = o.x / 1.5; o.ly = o.y / 1.8; if (S.fatta[b]) o.k = VERDE;
        if (q.sp && !S.calmo) {   // le goccioline che schizzano quando scoppia
            const f = c - S.quando[b]; if (f < 1) { if (f < SCHIZZO) { const l = (.25 + q.sp * .4) * (1 - Math.exp(-7 * f)); o.x += q.u / (q.d || 1) * l; o.y += q.v / (q.d || 1) * l - 1.4 * f * f; o.z += .5 * l; o.s = (1.1 + q.sp * .7) * (1 - f / SCHIZZO); o.k = VERDE; o.lu = 1; o.subito = true; } else { o.s = q.s * tra(f, SCHIZZO, .8); o.subito = true; } }
        }
        vesti(o, q, S);
    },
});
