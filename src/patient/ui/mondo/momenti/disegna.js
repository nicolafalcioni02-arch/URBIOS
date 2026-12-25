// Il disegno: la pallina è un gomitolo che si srotola sotto il dito. Alzandolo il segno prende vita: chiuso si gonfia e galleggia
// (e il primo della tana diventa l'ospite), aperto corre via come un serpente e si riavvolge da solo. Il terzo segno esplode.
// Vesti: inchiostro, perle, treccia. Rara: ogni segno si ripete in sei, come in un caleidoscopio.
import { fib, luce, dolce, tra, da, lim, molla, GIRO, VERDE, ONDA } from '../figure/base.js';
import { momento, finisci, insegui, ospite, accoppia, arriva, inScena, vesti, senti } from './base.js';

const PASSO = .02, MAX = 1080, PER = 6, CODA = 420, CASA = .05, RAGGIO = .62, PERLA = 7;
const FERMA = 0, GONFIA = 1, CORRE = 2, GIRA = 3, VIVA = 2.9;
const TERZO = 2;   // due segni già fatti: questo è l'ultimo

export const disegna = momento({
    nome: 'disegna', etichetta: 'Una pallina con cui disegnare', gesto: 'disegna', umore: 'calmo', calmo: true, liscio: .4,
    punti: (n, g) => {
        const passo = 2731;   // le sferette della pallina in ordine sparso: srotolandosi resta piena dappertutto
        return accoppia(Array.from({ length: n }, (_, j) => {
            const [x, y, z] = fib((j * passo) % n, n), q = { x: x * RAGGIO, y: y * RAGGIO + CASA, z: z * RAGGIO, X: x, Y: y, Z: z, l0: luce(x, y, z), i: Math.floor(j / PER), v: (j >> 1) / (n / 2), r: Math.sqrt(((j >> 1) * .6180339887) % 1), lato: j % 2 ? 1 : -1, s: 1.06 };
            const k = j % PER, a = k / PER * GIRO + q.i * .5; q.a = Math.cos(a) * .062; q.b = Math.sin(a) * .062; q.t = 0; q.grana = 1.1;   // nel filo: di quanto sta a lato, verso chi guarda, avanti
            if (g.rara) { q.a = q.b = 0; q.grana = 2.2; q.copia = k; }
            else if (g.variante === 1) { const m = PER * PERLA, [px, py, pz] = fib(j % m, m); q.i = Math.floor(j / m) * PERLA + 3; q.a = px * .088; q.b = pz * .088; q.t = py * .088; q.grana = 1.15; }
            else if (g.variante === 2) { const f = q.i * .13 + (k % 3) / 3 * GIRO; q.a = Math.sin(f) * .075; q.b = Math.cos(f) * .075 + (k > 2 ? .03 : -.03); q.grana = 1.75; q.trefolo = k % 3; }
            const l = Math.hypot(q.a, q.b, q.t) || 1; q.na = q.a / l; q.nb = g.rara ? 1 : q.b / l; q.nt = q.t / l; return q;
        }), ospite(g, n));
    },
    parti: (S) => {
        const T = MAX + CODA + 2; S.px = new Float32Array(T); S.py = new Float32Array(T); S.nx = new Float32Array(T); S.ny = new Float32Array(T); S.n = 0; S.fase = FERMA; S.t0 = 0; S.bx = 0; S.by = CASA; S.vx = S.vy = 0; S.salto = 0; S.vs = 0; S.sq = 0; S.vq = 0;
        S.corsa = 0; S.fine = 0; S.scena = 0; S.segni = 0; S.ca = 1; S.sa = 0; S.k = 1; S.scatta = 0; S.penna = [0, 0]; S.lungo = 0; S.e = 0; S.piccola = 1; S.disegna = S.stop = false; S.g = 0; S.torna = 0; S.su = 0;
        S.ci = Array.from({ length: PER }, (_, k) => Math.cos(k * GIRO / PER)); S.si = Array.from({ length: PER }, (_, k) => Math.sin(k * GIRO / PER));
    },
    prima: (S, c, dt, v, g) => {
        const m = v.dito, P = S.penna, W = Math.min(v.destra, 1.8), festa = inScena(S, c);
        const segna = (x, y) => {   // un punto ogni PASSO, con la sua perpendicolare
            const i = S.n, dx = x - (i ? S.px[i - 1] : x), dy = y - (i ? S.py[i - 1] : y), l = Math.hypot(dx, dy) || 1; S.px[i] = x; S.py[i] = y;
            const j = Math.max(0, i - 4), ax = x - S.px[j], ay = y - S.py[j], r = Math.hypot(ax, ay) || l; S.nx[i] = i ? -ay / r : 0; S.ny[i] = i ? ax / r : 1; if (i === 1 || i === 3) for (let k = 0; k < i; k++) { S.nx[k] = S.nx[i]; S.ny[k] = S.ny[i]; } S.n++;
        };
        const nasce = () => {   // il dito si è alzato: il segno prende vita
            const n = S.n; S.disegna = false; S.t0 = c; if (n < 14) { S.n = 0; S.vs = 3.4; S.vq = -4; S.fase = FERMA; senti('pop', .4); return; }
            const [x0, y0, x1, y1] = [S.px[0], S.py[0], S.px[n - 1], S.py[n - 1]], chiuso = Math.hypot(x1 - x0, y1 - y0) < .5 && n * PASSO >= 1.5; senti('vita', .8);
            if (g.rara) { S.fase = GIRA; return; }
            if (chiuso) {
                let x = 0, y = 0, t = 0; for (let i = 0; i < n; i++) { x += S.px[i]; y += S.py[i]; } x /= n; y /= n; for (let i = 0; i < n; i++) t += Math.hypot(S.px[i] - x, S.py[i] - y); S.cx = x; S.cy = y; S.medio = t / n; S.fase = GONFIA; return;
            }
            // aperto: la strada continua da sola, fa una curva larga e torna a casa
            let x = x1, y = y1, a = Math.atan2(S.nx[n - 1], -S.ny[n - 1]) + Math.PI; const verso = x1 * Math.sin(a) - (y1 - CASA) * Math.cos(a) > 0 ? 1 : -1; let k = n; a = Math.atan2(y1 - S.py[Math.max(0, n - 6)], x1 - S.px[Math.max(0, n - 6)]);
            for (; k < n + CODA; k++) {
                const f = (k - n) / CODA, d = Math.hypot(x, y - CASA), casa = Math.atan2(CASA - y, -x), manca = Math.atan2(Math.sin(casa - a), Math.cos(casa - a)); a += verso * .012 * (1 - f) + manca * (.012 + .1 * f * f) + Math.sin(k * .06) * .018 * (1 - f);
                const spinta = Math.abs(x) > W - .25 && x * Math.cos(a) > 0 ? .12 : 0; a += spinta * Math.sign(Math.sin(a) || 1) * Math.sign(x);
                x += Math.cos(a) * PASSO; y += Math.sin(a) * PASSO; S.px[k] = x; S.py[k] = y; S.nx[k] = -Math.sin(a); S.ny[k] = Math.cos(a); if (f > .25 && d < .04) { k++; break; }
            }
            S.fine = k - 1; S.corsa = 0; S.vel = 60; S.fase = CORRE;
        };
        if (S.fase === FERMA && !festa) {
            if (m.giu && !S.disegna && !S.stop) { S.disegna = true; S.n = 0; S.lungo = 0; P[0] = m.x; P[1] = m.y; segna(m.x, m.y); }
            if (S.disegna) {
                const io = insegui(48, dt), x = P[0] + (m.x - P[0]) * io, y = P[1] + (Math.max(-1.75, m.y) - P[1]) * io;
                for (let s = 0; s < 60 && S.n < MAX; s++) { const X = S.px[S.n - 1], Y = S.py[S.n - 1], d = Math.hypot(x - X, y - Y); if (d < PASSO) break; segna(X + (x - X) / d * PASSO, Y + (y - Y) / d * PASSO); }
                P[0] = x; P[1] = y; if (S.n * PASSO - S.lungo > .15) { S.lungo = S.n * PASSO; senti('tratto', .3); }
                const f = insegui(9 + Math.min(40, m.tiene * 130), dt); S.bx += (x - S.bx) * f; S.by += (y - S.by) * f; if (!m.giu || S.n >= MAX) { S.stop = m.giu; nasce(); }
            } else { const io = insegui(7, dt); S.bx += -S.bx * io; S.by += (CASA - S.by) * io; }
        }
        if (!m.giu) S.stop = false; S.presa = !!S.disegna && S.n > 2;
        const k = c - S.t0; S.w = festa ? S.w : 0; S.g = 0;
        if (S.fase === GONFIA) {
            if (m.inizio && k > .8) S.scatta = c; const durata = S.scatta ? Math.min(VIVA, S.scatta - S.t0 + .4) : VIVA, torna = dolce(tra(k, durata - .45, durata));
            S.g = dolce(k / .45) * (1 + .16 * molla(k - .32, 4, 13)); S.torna = torna; S.su = S.calmo ? 0 : .28 * dolce(k / 1.6) + .06 * Math.sin(k * 3) * lim(k); const a = S.calmo ? 0 : .55 * Math.sin((k - .4) * 2.1) * lim((k - .4) * 2); S.ca = Math.cos(a); S.sa = Math.sin(a);
            S.bx = S.cx * (1 - torna); S.by = da(S.cy + S.su, CASA, torna);
            if (g.tana && !S.scena && k > .75) { S.scena = 1; arriva(S, c); }
            if (!S.festa && S.segni >= TERZO && k > 1.8) finisci(S, c);
            else if (S.festa ? c - S.festa.da > 1.2 : k > durata) { S.segni++; S.fase = FERMA; S.n = 0; S.g = 0; S.scatta = 0; S.stop = m.giu; S.bx = 0; S.by = CASA; S.vq = 4; }
        } else if (S.fase === CORRE) {
            S.vel += ((S.n + S.fine) / 2.1 - S.vel) * insegui(3, dt); S.corsa += S.vel * dt; const testa = Math.min(S.fine, S.n - 1 + S.corsa), i = Math.floor(testa); S.bx = S.px[i]; S.by = S.py[i];
            if (S.corsa > S.fine - 22) { if (S.segni >= TERZO) finisci(S, c); S.segni++; S.fase = FERMA; S.n = 0; S.vq = -4; S.vs = 1.6; senti('pop', .5); }
        } else if (S.fase === GIRA) {
            const e = dolce(tra(k, 1.9, 2.5)), a = (S.calmo ? .25 : 1.5) * k * k * .5 + 1.2 * e; S.ca = Math.cos(a); S.sa = Math.sin(a); S.k = (1 + .1 * Math.sin(k * 5) * lim(k * 2)) * (1 - e); S.e = e; S.bx *= 1 - insegui(5, dt); S.by += (CASA - S.by) * insegui(5, dt);
            if (S.segni >= TERZO && k > 1.8) finisci(S, c);
            else if (k > 2.5) { S.segni++; S.fase = FERMA; S.n = 0; S.k = 1; S.ca = 1; S.sa = 0; S.vq = 4; S.stop = m.giu; }
        }
        if (S.fase !== GIRA && S.fase !== GONFIA) { S.ca = 1; S.sa = 0; S.k = 1; S.e = 0; }
        S.vs += (-S.salto * 60 - S.vs * 5) * dt; S.salto += S.vs * dt; S.vq += (-S.sq * 230 - S.vq * 10) * dt; S.sq += S.vq * dt;
        const restano = S.fase === CORRE ? 1 - (Math.min(S.n, S.fine - S.corsa) * PER) / 7200 : 1 - S.n * PER / 7200; S.piccola += ((S.disegna ? .56 : 1) - S.piccola) * insegui(S.disegna ? 12 : 4, dt); S.br = S.piccola * RAGGIO * Math.cbrt(Math.max(.02, restano)) * (1 + .02 * Math.sin(c * 2.2));
        S.lago = -.3 + .5 * (1 - restano); if (!S.festa) S.ombre = [{ x: S.bx, y: -1.36, r: S.fase === GONFIA ? S.medio * 1.2 : .3 + S.br * .8, a: .36 / (1 + Math.max(0, S.by + .7)) }];
    },
    muovi: (o, q, S, c) => {
        let i = q.i, filo = i < S.n; if (S.fase === CORRE && filo) { i += Math.floor(S.corsa); filo = i < S.fine; }
        const br = S.br, X = q.X * br * (1 - S.sq * .5), Y = q.Y * br * (1 + S.sq), Z = q.Z * br;
        o.x = S.bx + X; o.y = S.by + S.salto + Y; o.z = Z; o.lx = q.X; o.ly = q.Y; o.lu = q.l0; if (q.Y < S.lago + .08 * Math.sin(q.X * 3.4 + c * 2.4)) o.k = VERDE;
        if (filo) {
            const viva = S.fase === CORRE ? .035 * lim(S.corsa / 90) * Math.sin(i * .09 - c * 9) : 0, nx = S.nx[i], ny = S.ny[i], a = q.a + viva; let x = S.px[i] + nx * a + ny * q.t, y = S.py[i] + ny * a - nx * q.t;
            if (q.copia !== undefined) { if (q.copia % 2) x = -x; const C = S.ci[q.copia], D = S.si[q.copia]; const e = x * C - (y - CASA) * D, f = x * D + (y - CASA) * C; x = (e * S.ca - f * S.sa) * S.k; y = (e * S.sa + f * S.ca) * S.k + CASA; }
            o.x = x; o.y = y; o.z = q.b + (q.copia !== undefined ? .01 * q.copia : Math.min(.3, q.i * .0003)); o.s = q.grana * (q.copia !== undefined ? .35 + .65 * S.k : 1); o.k = ONDA; o.lx = q.i * .017 + (q.trefolo || 0); o.ly = 0; o.lu = luce(nx * q.na + ny * q.nt, ny * q.na - nx * q.nt, q.nb);
            if (S.e > 0) { o.x = da(o.x, S.bx + X, S.e); o.y = da(o.y, S.by + Y, S.e); o.z = da(o.z, Z, S.e); o.s = da(o.s, q.s, S.e); }
            const l = .5 + .5 * Math.sin(q.i * .028 - c * 2.4); o.lime = q.trefolo === undefined ? l * l * l : q.trefolo === 0 ? 1 : 0;
        }
        if (S.g > 0) {   // il disegno si gonfia come un cuscino: da questo momento è lei, con questa forma
            const n = S.n, e = Math.min(n - 1, Math.floor(q.v * n)), dx = S.px[e] - S.cx, dy = S.py[e] - S.cy, r = q.r * (1 + .06 * S.g), alto = Math.sqrt(1 - q.r * q.r), z = alto * q.lato * S.medio * .72 * S.g, x = dx * r, y = dy * r, u = lim(S.g * 1.3), l = Math.hypot(dx, dy) || 1, t = S.torna;
            let ax = S.cx + x * S.ca + z * S.sa, ay = S.cy + y + S.su, az = z * S.ca - x * S.sa; const N = dx / l * q.r, M = dy / l * q.r, K = alto * q.lato;
            ax = da(o.x, ax, u); ay = da(o.y, ay, u); az = da(o.z, az, u); if (t > 0) { ax = da(ax, S.bx + X, t); ay = da(ay, S.by + Y, t); az = da(az, Z, t); }
            o.x = ax; o.y = ay; o.z = az; o.s = da(o.s, 1.1, u); o.lime *= 1 - u; o.lu = da(luce(N * S.ca + K * S.sa, M, K * S.ca - N * S.sa), q.l0, t); o.lx = da(x / S.medio * .8, q.X, t); o.ly = da(y / S.medio * .8, q.Y, t); if (u > .4) o.k = o.ly < -.3 + .08 * Math.sin(o.lx * 3.4 + c * 2.4) ? VERDE : 0;
        }
        vesti(o, q, S);
    },
});
