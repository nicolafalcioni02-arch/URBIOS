// La palla: non sta mai ferma, si prende al volo e si lancia. Dopo qualche botto forte si apre a spicchi in sei palline, che poi si ritrovano.
// Vesti: gomma, piuma, biglia. Rara: cade verso l'alto.
import { fib, luce, dolce, da, lim, GIRO } from '../figure/base.js';
import { momento, soglia, insegui, senti } from './base.js';

const PEZZI = 6, TERRA = -1.32, PICCOLA = .345, INSIEME = 3.3;
const VESTI = [{ g: 11, rimbalzo: .8, r: .62, minimo: 3.4, molle: 1 }, { g: 3.6, rimbalzo: .72, r: .7, minimo: 1.5, molle: .8 }, { g: 17, rimbalzo: .6, r: .54, minimo: 2.4, molle: .35 }];
// ogni sferetta della palla grande sta in uno spicchio (le sei facce di un dado); lo spicchio si richiude su se stesso come un sacchetto e diventa una pallina
const spicchio = (x, y, z) => {
    const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z), f = ax >= ay && ax >= az ? 0 : ay >= az ? 1 : 2, v = [x, y, z], s = Math.sign(v[f]) || 1, c = Math.abs(v[f]), a = v[(f + 1) % 3], b = v[(f + 2) % 3], l = Math.hypot(a, b) || 1e-6;
    const orlo = Math.cos(Math.atan(1 / Math.max(Math.abs(a / l), Math.abs(b / l)))), h = lim((c - orlo) / (1 - orlo)) * 2 - 1, r = Math.sqrt(1 - h * h) / l, o = [0, 0, 0];
    o[f] = h * s; o[(f + 1) % 3] = a * r; o[(f + 2) % 3] = b * r; return [f * 2 + (s < 0 ? 1 : 0), ...o];
};

export const rimbalza = momento({
    nome: 'rimbalza', etichetta: 'Una palla da lanciare', gesto: 'lancia', umore: 'vivo',
    punti: (n) => Array.from({ length: n }, (_, j) => { const [X, Y, Z] = fib(j, n), [p, x, y, z] = spicchio(X, Y, Z); return { p, x, y, z, X, Y, Z, s: 1.03 }; }),
    parti: (S, g) => {
        S.T = VESTI[g.variante]; S.su = g.rara ? -1 : 1; S.meta = Math.round(soglia(g, 7));
        S.b = Array.from({ length: PEZZI }, () => ({ x: 0, y: .3, vx: .8, vy: 0, sx: 0, vsx: 0, sy: 0, vsy: 0, g: 0, mx: 1, my: 0, st: 0, cg: 1, sg: 0, ex: 0, ey: 0 }));
        S.botti = 0; S.rotta = 0; S.w = 0; S.una = 1; S.ombre = null;
    },
    prima: (S, c, dt, v) => {
        const m = v.dito, uno = S.b[0], T = S.T, W = Math.min(v.destra, 1.8), aperta = S.rotta > 0, tot = aperta ? PEZZI : 1, tetto = Math.min(2.6, v.cy / v.R - .85), su = S.su;
        if (aperta) {
            S.rotta += dt; const k = S.rotta;
            S.w += (1 - S.w) * insegui(k < INSIEME ? 11 : 0, dt);
            if (k >= INSIEME) S.w = 1 - dolce((k - INSIEME) / .38);   // al centro si richiudono, e torna una
            if (k > INSIEME + .4) { S.rotta = 0; S.w = 0; S.botti = 0; S.gioco = 0; uno.vsx = 5; uno.vsy = -5; uno.vx = .6; uno.vy = 2.4 * su; uno.g = 0; senti('vita', .8); }
        }
        const colpisci = (x, y) => {
            if (aperta) { S.b.forEach((b) => { const d = Math.hypot(b.x - x, b.y - y); if (d < 1) { b.vx += (b.x - x) / (d + .1) * 4 * (1 - d); b.vy += 3.4 * (1 - d) * su; } }); return; }
            if (Math.hypot(x - uno.x, y - uno.y) < T.r + .28) { if (m.giu) S.presa = true; uno.vsx += 3 * T.molle; uno.vsy -= 3 * T.molle; if (!m.giu) uno.vy += 3 * su; } else { uno.vx += (x - uno.x) * 2.6; uno.vy += 4.6 * su; }
        };
        v.colpi.forEach(([x, y]) => colpisci(x, y));
        if (S.presa && !m.giu) { S.presa = false; const l = Math.hypot(m.vx, m.vy), k = l > 9 ? 9 / l : 1; uno.vx = m.vx * k; uno.vy = m.vy * k; if (l > 2) senti('urto', .3); }
        const h = dt / 2; if (!h) return;
        const urta = (b, f, asse) => {   // si schiaccia contro quello che ha colpito, e di lato si allarga
            const q = Math.min(f, 9) * 1.15 * T.molle; b[asse ? 'vsy' : 'vsx'] -= q; b[asse ? 'vsx' : 'vsy'] += q * .8;
            if (f > 2.4 && (f > 3.6 || b !== uno)) senti('urto', Math.min(1, f / 9));
            if (b === uno && !aperta && S.gioco > 0 && f > 4.4) S.botti++;
        };
        for (let giro = 0; giro < 2; giro++) for (let i = 0; i < tot; i++) {
            const b = S.b[i], r = aperta ? PICCOLA : T.r;
            if (S.presa && !i) { const k = insegui(30, h), y = Math.min(tetto, Math.max(TERRA + r, m.y)); b.vx = m.vx; b.vy = m.vy; b.x += (m.x - b.x) * k; b.y += (y - b.y) * k; b.g -= b.vx * h * .4; }
            else {
                const lontana = aperta ? S.rotta - (INSIEME - .6) : -1; if (lontana > 0) { const k = Math.min(1, lontana * 3) * 60; b.vx += (-b.x * k - b.vx * 9) * h; b.vy += ((.1 - b.y) * k - b.vy * 9) * h; b.g += (Math.round(b.g / GIRO) * GIRO - b.g) * insegui(9, h); }   // si chiamano
                else b.vy -= T.g * su * h;
                if (T.g < 5) { b.vx += Math.sin(c * 2.1 + i) * 1.6 * h; b.vx *= 1 - .5 * h; }
                b.x += b.vx * h; b.y += b.vy * h; if (lontana < 0) b.g -= b.vx / r * h;
                if (b.y < TERRA + r && b.vy < 0) { b.y = TERRA + r; urta(b, -b.vy, 1); b.vy = su > 0 ? Math.max(aperta ? 2.4 : T.minimo, -b.vy * T.rimbalzo) : -b.vy * T.rimbalzo; b.vx *= .97; }
                if (b.y > tetto - r && b.vy > 0) { b.y = tetto - r; urta(b, b.vy, 1); b.vy = su > 0 ? -b.vy * .6 : -Math.max(aperta ? 2.4 : T.minimo, b.vy * T.rimbalzo); }
                if (Math.abs(b.x) > W - r) { b.x = Math.sign(b.x) * (W - r); if (b.vx * b.x > 0) { urta(b, Math.abs(b.vx), 0); b.vx *= -.82; } }
            }
            b.vsx += (-b.sx * 260 - b.vsx * 15) * h; b.sx += b.vsx * h; b.vsy += (-b.sy * 260 - b.vsy * 15) * h; b.sy += b.vsy * h;
        }
        if (aperta && S.rotta < INSIEME - .6 && S.rotta > .12) for (let i = 0; i < PEZZI; i++) for (let j = i + 1; j < PEZZI; j++) {   // si urtano tra loro
            const a = S.b[i], b = S.b[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, dentro = PICCOLA * 2 - d; if (dentro <= 0) continue;
            const nx = dx / d, ny = dy / d, vr = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; a.x -= nx * dentro / 2; b.x += nx * dentro / 2; a.y -= ny * dentro / 2; b.y += ny * dentro / 2;
            if (vr < 0) { a.vx += nx * vr * .95; a.vy += ny * vr * .95; b.vx -= nx * vr * .95; b.vy -= ny * vr * .95; const q = Math.min(5, -vr); [a, b].forEach((e) => { e.vsx -= q * Math.abs(nx); e.vsy -= q * Math.abs(ny); }); }
        }
        if (!aperta && !S.presa && (S.botti >= S.meta || (S.gioco > 8 && S.botti > 2 && uno.sy < -.1))) {
            S.rotta = .001; senti('scoppio', 1);
            const cg = Math.cos(uno.g), sg = Math.sin(uno.g), [px, py] = [uno.x, uno.y];
            S.b.forEach((b, i) => { const f = i >> 1, s = i & 1 ? -1 : 1, X = f === 0 ? s : 0, Y = f === 1 ? s : 0, Z = f === 2 ? s : 0, x = X * cg - Y * sg, y = X * sg + Y * cg; Object.assign(b, { x: px + x * .02, y: py + y * .02, vx: x * 4.4 + Z * 1.6, vy: (3.4 + y * 2.6 + Math.abs(Z) * 1.4) * su, g: uno.g, sx: 0, sy: 0, vsx: 0, vsy: 0 }); });
        }
        S.b.forEach((b) => { const l = Math.hypot(b.vx, b.vy) || 1; b.mx = b.vx / l; b.my = b.vy / l; b.st += ((S.presa && b === uno ? 0 : Math.min(.13, l * .016 * T.molle)) - b.st) * insegui(14, dt); b.cg = Math.cos(b.g); b.sg = Math.sin(b.g); b.ex = lim2(b.sx); b.ey = lim2(b.sy); });
        const base = su > 0 ? TERRA - .03 : null;
        S.ombre = base === null ? null : S.b.slice(0, tot).map((b) => ({ x: b.x, y: base, r: da(T.r, PICCOLA, S.w) * 1.05, a: .5 / (1 + (b.y - TERRA) * 1.1) }));
    },
    muovi: (o, q, S, c) => {
        const w = S.w, b = S.rotta > 0 ? S.b[q.p] : S.b[0], r = da(S.T.r, PICCOLA, w);
        let X = q.X, Y = q.Y, Z = q.Z; if (w > 0) { X = da(X, q.x, w); Y = da(Y, q.y, w); Z = da(Z, q.z, w); }
        const x = X * b.cg - Y * b.sg, y = X * b.sg + Y * b.cg, l = (x * b.mx + y * b.my) * b.st, k = 1 - b.st * .5;
        o.x = b.x + (x * k + b.mx * l * 1.5) * r * (1 + b.ex); o.y = b.y + (y * k + b.my * l * 1.5) * r * (1 + b.ey) + r * b.ey * (b.y < 0 ? 1 : 0) * .9; o.z = Z * r * (1 + (b.ex + b.ey) * -.4);
        o.lx = X; o.ly = Y; o.lu = luce(x, y, Z) + .08 - .3 * (1 - Math.abs(Z)) ** 2; if (Y < -.35 + .08 * Math.sin(X * 4 + c * 4)) o.k = 1;
    },
});
const lim2 = (v) => .34 * Math.tanh(v / .34);
