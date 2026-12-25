// Il batuffolo: si accarezza e il pelo resta dove lo si lascia. Dopo un po' si scrolla come un cane bagnato, così forte che esplode.
// Vesti: liscio, riccio, a spazzola. Rara: starnutisce, e per un attimo resta senza pelo.
import { fib, luce, sorte, dolce, tra, da, molla } from '../figure/base.js';
import { momento, finisci, soglia, insegui, ospite, accoppia, arriva, inScena, vesti, senti } from './base.js';

const L = 10, CIUFFI = 560, SCROLLA = 1.15, BASE = .74, CIMA = [.1, .95, .3];
const VESTI = [{ lungo: .62, su: .42, giu: .85, riccio: 0 }, { lungo: .56, su: .75, giu: .5, riccio: .055 }, { lungo: .3, su: .95, giu: .22, riccio: 0 }];

export const spettina = momento({
    nome: 'spettina', etichetta: 'Un batuffolo da spettinare', gesto: 'liscia', umore: 'buffo', liscio: .4,
    punti: (n, g) => {
        const V = VESTI[g.variante], sotto = n - CIUFFI * L, v = [];
        for (let i = 0; i < sotto; i++) { const [x, y, z] = fib(i, sotto); v.push({ p: -1, x: x * BASE, y: y * BASE, z: z * BASE, X: x, Y: y, Z: z, l0: luce(x, y, z), s: 1.55 }); }
        for (let p = 0; p < CIUFFI; p++) {
            const [x, y, z] = fib(p, CIUFFI), cima = x * CIMA[0] + y * CIMA[1] + z * CIMA[2] > .955, lime = cima || sorte(p * 5.7) < .15 ? 1 : 0, lungo = V.lungo * (.8 + .4 * sorte(p * 8.7));
            for (let k = 0; k < L; k++) { const u = k / (L - 1), a = p * 2.4 + u * 9; v.push({ p, u, uu: u * u, X: x, Y: y, Z: z, x: x * (BASE + lungo * u), y: y * (BASE + lungo * u), z: z * (BASE + lungo * u), lungo, lime: lime * tra(u, .35, .75), rx: Math.cos(a) * V.riccio * u, ry: Math.sin(a) * V.riccio * u, s: (cima ? 1.8 - .2 * u : 1.75 - .85 * u) * (g.variante === 2 && k === L - 1 ? 1.7 : 1) }); }
        }
        return accoppia(v, ospite(g, n));
    },
    parti: (S, g) => {
        S.V = VESTI[g.variante]; S.t = new Float32Array(CIUFFI * 3); S.v = new Float32Array(CIUFFI * 3); S.fermo = new Float32Array(CIUFFI * 3); S.e = new Float32Array(CIUFFI * 3); S.cresce = 1;
        // il verso del pelo: dalla cima in giù tutto intorno, un po' a modo suo
        S.r = Array.from({ length: CIUFFI }, (_, p) => {
            const [x, y, z] = fib(p, CIUFFI), d = x * CIMA[0] + y * CIMA[1] + z * CIMA[2]; let a = -CIMA[0] + x * d, b = -CIMA[1] + y * d, c = -CIMA[2] + z * d; const l = Math.hypot(a, b, c) || 1, q = .35 + .65 * Math.min(1, l * 1.6);
            a = a / l * q + (sorte(p * 3.3) - .5) * .35; b = b / l * q; c = c / l * q + (sorte(p * 6.1) - .5) * .35; return [x, y, z, a, b, c, d > .955 ? 1 : 0];
        });
        S.strada = 0; S.meta = soglia(g, 12); S.scuoti = -99; S.ribelle = 0; S.vr = 0; S.x = S.y = 0; S.giro = 0; S.schiaccia = 0; S.starnuto = -9; S.da = 0; S.fuori = 0; S.salta = false; S.fatto = 0;
    },
    prima: (S, c, dt, v, g) => {
        const m = v.dito, vel = Math.min(9, Math.hypot(m.vx, m.vy)), V = S.V, vicino = m.giu && Math.hypot(m.x, m.y) < 1.55, q = c - S.scuoti, scossa = q < SCROLLA && q >= 0 ? Math.sin(q * 31) * Math.min(1, q * 9) * (1 - q / SCROLLA) ** .7 : 0;
        if (vicino && !S.festa && q > SCROLLA) { S.strada += vel * dt; S.da += vel * dt; if (S.da > .35) { S.da = 0; senti('pelo'); } }
        S.presa = vicino && vel > .4;
        if (!m.giu && !S.festa && S.starnuto < 0 && q > SCROLLA && (S.strada > S.meta || S.gioco > 9)) {
            S.strada = 0; S.gioco = 0; if (g.rara && !S.fatto) { S.fatto = 1; S.starnuto = c; } else { S.scuoti = c; S.salta = g.tana; senti('scossa', .6); }
        }
        if (S.scuoti > 0 && q > SCROLLA * .8 && !S.festa) { if (S.salta) { S.salta = false; arriva(S, c); } else finisci(S, c); }
        // lo starnuto: prende fiato, tutto il pelo vola via, resta nudo a tremare, poi ricresce
        const k = c - S.starnuto, fiato = S.starnuto > 0 ? dolce(k / .75) * (k < .8 ? 1 : 0) : 0; S.vola = 0; S.cresce = 1;
        if (S.starnuto > 0) { if (k > .8 && !S.fuori) { S.fuori = 1; senti('scoppio', 1); } if (k > .8) { S.vola = k - .8; S.cresce = tra(k, 2.3, 3); } if (k > 3.2) { S.starnuto = -9; S.fuori = 0; } }
        if (scossa) S.fermo.fill(0);
        const kk = scossa ? 70 : 34, zitto = S.calmo ? 0 : 1, pettina = insegui(7, dt), passa = Math.exp(-.12 * dt), forte = m.giu && !S.festa;
        for (let p = 0; p < CIUFFI; p++) {
            const i = p * 3, r = S.r[p]; let fx = scossa * 150 * (.35 + Math.abs(r[0])), fy = fiato * 26, fz = 0, w = 0;
            if (forte && r[2] > -.25) { const dx = r[0] * 1.02 - m.x, dy = r[1] * 1.02 - m.y; w = Math.exp(-(dx * dx + dy * dy) * 6.5); if (w < .01) w = 0; else { fx += m.vx * 50 * w; fy += m.vy * 50 * w; fz -= 26 * w; } }
            for (let a = 0; a < 3; a++) {
                const f = a === 0 ? fx : a === 1 ? fy : fz, j = i + a; S.v[j] += (f - (S.t[j] - S.fermo[j]) * kk - S.v[j] * 9) * dt; S.t[j] = Math.max(-1.7, Math.min(1.7, S.t[j] + S.v[j] * dt));
                if (w > .05) S.fermo[j] += (S.t[j] * .85 - S.fermo[j]) * pettina * w; else S.fermo[j] *= passa;   // dove è stato pettinato, resta
            }
            // la punta: il verso naturale più la piega data dal dito, sempre lunga uguale
            const rib = r[6] * S.ribelle, x = r[0] * V.su + r[3] * V.giu * (1 - rib) + S.t[i] + rib * ((r[0] - .1) * .8 + .3 + .16 * Math.sin(c * 2.6 + r[0] * 2)), y = r[1] * V.su + r[4] * V.giu * (1 - rib) + S.t[i + 1] + rib * 1.9, z = r[2] * V.su + r[5] * V.giu * (1 - rib) + S.t[i + 2], l = Math.hypot(x, y, z) || 1, n = (1 + rib * .35) / Math.max(.75, l);
            S.e[i] = x * n; S.e[i + 1] = y * n; S.e[i + 2] = z * n;
        }
        S.vr += (((q > .5 && q < 60 ? 1 : 0) - S.ribelle) * 120 - S.vr * 7) * dt; S.ribelle += S.vr * dt;
        const io = insegui(8, dt); S.x += ((vicino ? m.x * .1 : 0) - S.x) * io; S.y += ((vicino ? m.y * .05 : 0) - S.y) * io; S.schiaccia += ((vicino ? .05 : 0) - S.schiaccia) * io;
        S.giro = scossa * .62 + (S.vola && S.cresce < .5 ? Math.sin(c * 70) * .035 * zitto : 0); S.cg = Math.cos(S.giro); S.sg = Math.sin(S.giro);
        S.resp = 1 + .018 * Math.sin(c * 2.2) * zitto + fiato * .13 + (fiato > .6 ? Math.sin(c * 75) * .012 * zitto : 0) - (S.vola ? .12 * Math.exp(-S.vola * 6) : 0); S.jx = scossa * .1; S.ombre = [{ x: S.x, y: -1.3, r: 1.05, a: .42 }];
        S.onda = c * 1.4; inScena(S, c);
    },
    muovi: (o, q, S, c) => {
        let x, y, z;
        if (q.p < 0) { x = q.X * BASE; y = q.Y * BASE; z = q.Z * BASE; o.lu = S.vola ? da(.5, q.l0, Math.min(1, S.vola * 5) * (1 - S.cresce)) : q.l0 * .72; }
        else {
            const i = q.p * 3, u = q.u, l = q.lungo * (S.vola > 0 && S.vola < 1.4 ? 1 : S.cresce), a = l * u, X = q.X, Y = q.Y, Z = q.Z, b = a * (1 - u * .55), e = a * q.u * .95;
            x = X * (BASE + b * .8) + S.e[i] * e; y = Y * (BASE + b * .8) + S.e[i + 1] * e; z = Z * (BASE + b * .8) + S.e[i + 2] * e;
            const d2 = x * x + y * y + z * z, m = BASE + a * .34; if (d2 < m * m) { const f = m / Math.sqrt(d2); x *= f; y *= f; z *= f; }
            x += q.rx + Math.sin(S.onda + q.p) * .02 * u; y += q.ry; o.lu = (.5 + .5 * u) * (q.lime ? 1 : .55 + .5 * luce(X, Y, Z)); o.lime = q.lime;
            if (S.vola > 0 && S.cresce <= 0) { const k = S.vola, f = (1.2 + q.h * .5 + (q.p % 7) * .16) * (1 - Math.exp(-4 * k)); x += X * f * 1.2 + (q.p % 5 - 2) * .1 * k; y += Y * f * .75 - .8 * k * k; z += Z * f; o.s = q.s * (1 - tra(k, .3, .9 + .3 * q.h)); }
            else if (S.vola > 0) o.s = q.s * dolce(S.cresce * 1.6 - q.h * .6) * (1 + .3 * molla(S.cresce, 3, 9));
        }
        x *= S.resp; y *= S.resp * (1 - S.schiaccia); z *= S.resp;
        o.x = x * S.cg + z * S.sg + S.x + S.jx; o.z = z * S.cg - x * S.sg; o.y = y + S.y + .02; o.lx = o.x / 1.25; o.ly = o.y / 1.25;
        vesti(o, q, S);
    },
});
