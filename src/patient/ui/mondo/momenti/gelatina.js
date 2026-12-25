// La gelatina: è lei, ma molle. Toccandola trema, tirandola se ne porta via un pezzo; troppo tirata si stacca in due, e le due si ritrovano.
// Vesti: molla, soda, appiccicosa. Rara: tirandola si apre a ciambella, che resta appesa al dito e gira.
import { fib, luce, dolce, tra, da, lim, GIRO, VERDE } from '../figure/base.js';
import { momento, soglia, insegui, ospite, accoppia, arriva, inScena, vesti, senti } from './base.js';

const VESTI = [{ k: 170, freno: 6.5, largo: 1.9, cede: 1 }, { k: 330, freno: 11, largo: 2.7, cede: .8 }, { k: 80, freno: 5.5, largo: 1.35, cede: 1.15 }], META = .794, TERRA = -1.32, INSIEME = 2.4;

export const gelatina = momento({
    nome: 'gelatina', etichetta: 'Una gelatina da tirare', gesto: 'tira', umore: 'buffo', liscio: .5,
    punti: (n, g) => accoppia(Array.from({ length: n }, (_, j) => { const [x, y, z] = fib(j, n), a = Math.atan2(y, x), b = 1.27 * Math.acos(Math.min(1, Math.max(-1, z))) * 2; return { x, y, z, s: 1.06, l0: luce(x, y, z), ca: Math.cos(a), sa: Math.sin(a), cb: Math.cos(b), sb: Math.sin(b) }; }), ospite(g, n)),
    parti: (S, g) => {
        S.T = VESTI[g.variante]; S.max = soglia(g, 1.45); S.P = [0, 0, 1]; S.H = [0, 0]; S.V = [0, 0]; S.conca = 0; S.vc = 0; S.onde = -9; S.u = [1, 0]; S.due = 0; S.b = [{ x: 0, y: 0 }, { x: 0, y: 0 }].map((b) => ({ ...b, vx: 0, vy: 0, sq: 0, vsq: 0, e: 0 }));
        S.sq = 0; S.vsq = 0; S.x = S.y = 0; S.tratto = 0; S.T0 = 0; S.vT = 0; S.buco = 0; S.giro = 0; S.vg = 0; S.L = 0; S.preso = false; S.lascia = 0; S.div = S.fondi = 0; S.cg = 1; S.sg = 0;
    },
    prima: (S, c, dt, v, g) => {
        const m = v.dito, T = S.T, H = S.H, W = Math.min(v.destra, 1.8), h = dt / 2, aperta = S.due > 0, tetto = Math.min(2.6, v.cy / v.R - .85); S.ombre = null;
        const festa = inScena(S, c);
        if (m.inizio && !aperta && !festa) {   // si prende il punto della pelle che sta sotto il dito
            const x = m.x - S.x, y = m.y - S.y, d = Math.hypot(x, y), k = d > .96 ? .96 / d : 1; S.P[0] = x * k; S.P[1] = y * k; S.P[2] = Math.sqrt(Math.max(.05, 1 - (x * k) ** 2 - (y * k) ** 2)); S.preso = d < 1.45; S.ox = m.x; S.oy = m.y; H[0] = H[1] = 0; S.V[0] = S.V[1] = 0;
        }
        v.colpi.forEach(() => { if (!aperta && !festa) { S.vc = 5.5; S.onde = c; S.vsq -= 1.6; senti('tira', .5); } });
        S.presa = m.giu && (S.preso || aperta);
        for (let k = 0; k < 2 && h; k++) {
            S.vc += (((m.giu && S.preso && !aperta ? .1 : 0) - S.conca) * 190 - S.vc * 9) * h; S.conca += S.vc * h; S.vsq += (-S.sq * 210 - S.vsq * 8) * h; S.sq += S.vsq * h;
            if (m.giu && S.preso && !aperta && !festa) { const io = insegui(42, h); H[0] += ((m.x - S.ox) * T.cede - H[0]) * io; H[1] += ((m.y - S.oy) * T.cede - H[1]) * io; S.V[0] = m.vx * .5; S.V[1] = m.vy * .5; }
            else for (let a = 0; a < 2; a++) { S.V[a] += (-H[a] * T.k - S.V[a] * T.freno) * h; H[a] += S.V[a] * h; }
        }
        const L = Math.hypot(H[0], H[1]); S.x += (H[0] * .2 - S.x) * insegui(18, dt); S.y += (H[1] * .2 - S.y) * insegui(18, dt);
        if (m.giu && S.preso && Math.abs(L - S.tratto) > .2) { S.tratto = L; senti('tira', L / 2); }
        if (g.rara) {   // la ciambella: si apre dove la si tira, e poi sta appesa al dito
            if (m.giu && S.preso && L > .75 && !S.buco) { S.buco = c; senti('stacca', .8); S.vT = 6; }
            if (S.buco && (c - S.buco > 6 || (!m.giu && c - S.buco > 2.2))) { S.buco = 0; S.preso = false; senti('vita', .6); S.vsq += 4; }
            S.vT += (((S.buco ? 1 : 0) - S.T0) * 120 - S.vT * 9) * dt; S.T0 += S.vT * dt;
            if (S.buco) {
                H[0] *= 1 - insegui(9, dt); H[1] *= 1 - insegui(9, dt); S.V[0] = S.V[1] = 0; const b = S.b[0];
                if (m.giu) { const dx = m.x - b.x, dy = m.y - b.y, d = Math.hypot(dx, dy) || .01, R = .4; if (d > R) { const f = d - R; b.vx += dx / d * f * 170 * dt; b.vy += dy / d * f * 170 * dt; S.vg += (dx * m.vy - dy * m.vx) * .9 * dt * 6; } b.vy -= 7 * dt; }
                else { b.vx += -b.x * 60 * dt; b.vy += -b.y * 60 * dt; }
                b.vx *= 1 - insegui(8, dt); b.vy *= 1 - insegui(8, dt); b.x += b.vx * dt; b.y += b.vy * dt; S.vg *= 1 - insegui(1, dt); S.giro += S.vg * dt;
            } else { S.b[0].x *= 1 - insegui(10, dt); S.b[0].y *= 1 - insegui(10, dt); S.giro += (Math.round(S.giro / GIRO) * GIRO - S.giro) * insegui(8, dt); S.vg = 0; }
            S.cg = Math.cos(S.giro); S.sg = Math.sin(S.giro);
        } else if (!aperta && !festa && m.giu && S.preso && (L > S.max || (S.gioco > 10 && L > .9))) {   // si stacca
            S.u = [H[0] / L, H[1] / L]; S.due = .001; S.div = S.fondi = 0; senti('stacca', 1); S.gioco = 0; const [a, b] = S.b;
            Object.assign(a, { x: S.x, y: S.y, vx: -S.u[0] * 2.4, vy: -S.u[1] * 2.4, vsq: -5, sq: .2 }); Object.assign(b, { x: S.x + S.u[0] * L * .8, y: S.y + S.u[1] * L * .8, vx: S.u[0], vy: S.u[1], vsq: -6, sq: .35 }); S.lascia = 0; S.L = L; S.H0 = [H[0], H[1]]; S.x0 = S.x; S.y0 = S.y;
        }
        if (aperta) {
            S.due += dt; const k = S.due, [a, b] = S.b; S.div = dolce(k / .22);
            if (!m.giu && !S.lascia && k > .3) S.lascia = k; if (k > 5 && !S.lascia) S.lascia = k;
            const e = S.lascia ? k - S.lascia : -1, r = META, vicini = e > INSIEME - .42;
            [[a, b], [b, a]].forEach(([p, q], i) => {
                if (i && m.giu && !S.lascia) { const io = insegui(26, dt), nx = m.x, ny = Math.max(TERRA + r, Math.min(tetto - r, m.y)); p.vx = (nx - p.x) * 14; p.vy = (ny - p.y) * 14; p.x += (nx - p.x) * io; p.y += (ny - p.y) * io; }
                else {
                    p.vy -= 10 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
                    if (p.y < TERRA + r) { const f = -p.vy; p.y = TERRA + r; if (f > 1) p.vsq -= Math.min(5, f); if (e > .25 && !vicini) { const dx = q.x - p.x; p.vy = 3.1; p.vx = Math.sign(dx) * Math.min(1.5, Math.max(0, Math.abs(dx) - r * 1.7) * 2.2); if (i) senti('urto', .3); } else { p.vy = f > 1.2 ? f * .45 : 0; p.vx *= .6; } }   // saltellano una verso l'altra
                    if (vicini) { const io = insegui(9, dt); p.x += (0 - p.x) * io; p.y += (TERRA + 1.1 - p.y) * io; p.vy += 10 * dt; }
                }
                const lim = W - r; if (Math.abs(p.x) > lim) { p.x = Math.sign(p.x) * lim; p.vx *= -.5; }
                p.vsq += (-p.sq * 240 - p.vsq * 10) * dt; p.sq += p.vsq * dt; p.e = .28 * Math.tanh(p.sq / .28);
            });
            if (!vicini && k > .3) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, dentro = r * 1.9 - d; if (dentro > 0) { const f = dentro / d; if (!(m.giu && !S.lascia)) { b.x += dx * f * .5; b.y += dy * f * .5; a.x -= dx * f * .5; a.y -= dy * f * .5; } else { a.x -= dx * f; a.y = Math.max(TERRA + r, a.y - dy * f); } } }
            if (g.tana && e > .15 && !S.festa) arriva(S, c);
            if (S.festa ? c - S.festa.da > 1.2 : e > INSIEME) { S.due = 0; S.sq = -.12; S.vsq = 5; S.vc = 0; H[0] = H[1] = S.V[0] = S.V[1] = 0; S.x = (a.x + b.x) / 2; S.y = (a.y + b.y) / 2; S.preso = false; if (!S.festa) { S.onde = c; senti('vita', .8); } }
            S.fondi = e < 0 ? 0 : dolce(tra(e, INSIEME - .36, INSIEME - .03));
            if (!S.festa) S.ombre = S.b.map((p) => ({ x: p.x, y: TERRA - .03, r: META * 1.1, a: .42 / (1 + (p.y - TERRA) * 1.1) }));
        }
        const n2 = 1 / Math.sqrt(1 + .35 * L); S.sottile = n2; S.eta = c - S.onde; S.amp = S.calmo ? 0 : .11 * Math.exp(-2.6 * S.eta); S.resp = c;
        if (!S.ombre) S.ombre = [{ x: S.x + (S.buco ? S.b[0].x : 0), y: -1.4, r: 1.1, a: .34 }];
    },
    muovi: (o, q, S, c) => {
        let x = q.x, y = q.y, z = q.z; o.lx = x; o.ly = y; o.lu = q.l0;
        const P = S.P, d2 = (x - P[0]) ** 2 + (y - P[1]) ** 2 + (z - P[2]) ** 2, lime = y < -.34 + .08 * Math.sin(x * 3.4 + c * 2.4) + .05 * Math.sin(z * 5 - c * 3); if (lime) o.k = VERDE;
        if (S.due > 0) {
            // metà di qua e metà di là: ognuna si richiude in una palla intera
            const u = S.u, co = x * u[0] + y * u[1], i = co > 0 ? 1 : 0, b = S.b[i], s = i ? 1 : -1, h = Math.abs(co), alto = 2 * h - 1, lato = Math.sqrt(Math.max(0, 1 - alto * alto) / Math.max(1e-6, 1 - h * h)), px = x - co * u[0], py = y - co * u[1];
            const X = px * lato + u[0] * s * alto, Y = py * lato + u[1] * s * alto, Z = z * lato, w = S.div, f = S.fondi, r = META * (1 - f) + f;
            let bx = b.x + X * r * (1 - b.e * .6), by = b.y + Y * r * (1 + b.e) + r * b.e * .7 * (b.e < 0 ? 1 : 0), bz = Z * r * (1 - b.e * .6);
            if (f > 0) { bx = da(b.x + X * META, S.b[0].x * .5 + S.b[1].x * .5 + x, f); by = da(b.y + Y * META, S.b[0].y * .5 + S.b[1].y * .5 + y, f); bz = da(Z * META, z, f); }
            if (w < 1) { const g = Math.exp(-S.T.largo * d2 / (1 + S.L * .5)), n = S.L ? 1 / Math.sqrt(1 + .35 * S.L) : 1; bx = da(S.x0 + x * n + S.H0[0] * g, bx, w); by = da(S.y0 + y * n + S.H0[1] * g, by, w); bz = da(z * n, bz, w); }
            o.x = bx; o.y = by; o.z = bz; o.lx = da(x, X, w * (1 - f)); o.ly = da(y, Y, w * (1 - f)); o.lu = da(luce(X, Y, Z), q.l0, f); if (w > .5) o.k = o.ly < -.34 + .08 * Math.sin(X * 3.4 + c * 2.4) ? VERDE : 0; vesti(o, q, S); return;
        }
        const L = S.sottile, H = S.H, w = Math.exp(-S.T.largo * d2 / (1 + (1 / (L * L) - 1) * 1.4)), d = Math.sqrt(d2);
        const onda = S.eta < 2 ? S.amp * Math.sin(d * 9 - S.eta * 17) * lim(S.eta * 5 - d * .3) : 0, k = L * (1 + onda + .02 * Math.sin(x * 3 + S.resp * 1.7) * Math.sin(y * 2.6 - S.resp * 1.3)), fossa = S.conca * Math.exp(-5 * d2);
        const X = x * k * (1 - S.sq * .5) - P[0] * fossa * 1.1, Y = y * k * (1 + S.sq) - P[1] * fossa * 1.1, Z = z * k - P[2] * fossa * 1.1;
        o.x = S.x + X + H[0] * w; o.y = S.y + Y + H[1] * w; o.z = Z + (Math.abs(H[0]) + Math.abs(H[1])) * .18 * w; o.lu -= fossa * 1.1 - onda * 2;
        if (S.T0 > .002) {   // la sfera si apre in un anello
            const T = S.T0, R = .82, r = .4 * (1 + .04 * Math.sin(c * 3)), ax = q.ca * S.cg - q.sa * S.sg, ay = q.sa * S.cg + q.ca * S.sg, X = ax * (R - r * q.cb), Y = ay * (R - r * q.cb), Z = r * q.sb, b = S.b[0];
            o.x = da(o.x, b.x + X, T); o.y = da(o.y, b.y + Y, T); o.z = da(o.z, Z, T); o.lu = da(o.lu, luce(-ax * q.cb, -ay * q.cb, q.sb), lim(T)); o.lx = da(o.lx, X, lim(T)); o.ly = da(o.ly, Y, lim(T)); if (T > .5) o.k = q.sa < -.34 + .08 * Math.sin(q.ca * 3.4 + c * 2.4) ? VERDE : 0;
        }
        vesti(o, q, S);
    },
});
