// Il soffione: passando il dito di lato i semi volano via col loro ombrellino. L'ultimo scende fino a terra e da lì ricresce tutto,
// di un altro colore. Vesti: glicine, lime, azzurro. Rara: i semi restano a girargli intorno, come una giostra.
import { fib, luce, dolce, tra, da, lim, sorte, oro, GIRO, TERRA, VERDE, ONDA, LATTE, GLICINE } from '../figure/base.js';
import { momento, soglia, senti } from './base.js';

const SEMI = 90, CHICCO = 8, BECCO = 12, FILI = 12, PUNTE = 4, L = CHICCO + BECCO + FILI * PUNTE;
const ALTO = .44, RAGGIO = .76, PIEDE = TERRA - .02, ATTACCATO = 0, VOLA = 1;
const TINTE = [[GLICINE, ONDA, .92], [VERDE, VERDE, .7], [ONDA, ONDA, 1]];   // filo, punta, luce del filo
const SEME = 0, GAMBO = 1, FOGLIA = 2, CUORE = 3;

export const soffione = momento({
    nome: 'soffione', etichetta: 'Un soffione da soffiare', gesto: 'soffia', umore: 'calmo', calmo: true, liscio: .45,
    punti: (n) => {
        const v = [];
        for (let k = 0; k < SEMI; k++) {
            // posto nel seme: l = lungo il suo asse (0 = dove si apre l'ombrellino), a e b = di lato
            const p = (l, a, b, parte, s) => v.push({ t: SEME, k, l, a, b, parte, s });
            for (let i = 0; i < CHICCO; i++) { const q = i / (CHICCO - 1); p(-.6 + q * .13, (i % 2 ? 1 : -1) * .011 * Math.sin(Math.PI * q), 0, 0, 1.15); }
            for (let i = 0; i < BECCO; i++) p(-.45 + .45 * i / (BECCO - 1), 0, 0, 1, .46);
            for (let f = 0; f < FILI; f++) for (let i = 1; i <= PUNTE; i++) { const a = f / FILI * GIRO + k * 1.7, t = i / PUNTE, r = .2 * t * (f % 2 ? 1 : .8); p(.1 * t * t + (f % 2 ? 0 : .045 * t), Math.cos(a) * r, Math.sin(a) * r, i === PUNTE ? 3 : 2, i === PUNTE ? 1.02 : .56 + .06 * i); }
        }
        const resto = n - v.length, gambo = Math.round(resto * .36), foglie = Math.round(resto * .48), cuore = resto - gambo - foglie;
        for (let i = 0; i < gambo; i++) { const a = i * oro; v.push({ t: GAMBO, q: (i + .5) / gambo, cx: Math.cos(a), cz: Math.sin(a), s: 1.1 }); }
        const FOGLIE = [[-.95, .3, .12], [.9, .2, .1], [-.55, .56, -.16], [.6, .5, -.14]];
        for (let i = 0; i < foglie; i++) {   // foglie a dente di leone
            const f = i % 4, [X, H, z] = FOGLIE[f], u = sorte(i * 3.7 + f), denti = 1 - ((u * 4.2) % 1), largo = .15 * Math.sin(Math.PI * (.06 + .9 * u)) * (.3 + .7 * denti), w = i % 9 < 2 ? 0 : (sorte(i * 8.3) * 2 - 1);
            const x = X * u, y = H * Math.sin(u * 2.2) + .02, dx = X, dy = H * 2.2 * Math.cos(u * 2.2), r = Math.hypot(dx, dy);
            v.push({ t: FOGLIA, x: .06 + x - dy / r * w * largo, y: PIEDE + y + dx / r * w * largo * Math.sign(X), z: z + Math.abs(w) * .05, u, c: VERDE, l: w === 0 ? 1 : .52 + .3 * (w > 0) + .1 * (1 - f % 2), s: 1.45 });
        }
        for (let i = 0; i < cuore; i++) { const [x, y, z] = fib(i, cuore); v.push({ t: CUORE, x: x * .15, y: y * .15, z: z * .15, c: i % 5 ? GLICINE : VERDE, l: i % 5 ? luce(x, y, z) - .5 : luce(x, y, z), s: 1.15 }); }
        return v;
    },
    parti: (S, g) => {
        S.tinta = g.variante; S.rara = g.rara; S.soglia = soglia(g, 7.5);
        S.n = Array.from({ length: SEMI }, (_, k) => {   // il verso di ogni seme, con due assi di lato
            const [x, y, z] = fib(k, SEMI), [a, b, c] = Math.abs(z) > .9 ? [0, z, -y] : [y, -x, 0], l = Math.hypot(a, b, c);
            return { x, y, z, ax: a / l, ay: b / l, az: c / l, stato: ATTACCATO, px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, w: 0, via: 0, quando: 0, B: new Float32Array(12), s: 1, g: 1, chino: 0 };
        });
        S.restano = SEMI; S.ultimo = -1; S.posato = 0; S.ricresce = -9; S.hx = S.hv = 0; S.folata = 0; S.quiete = 0; S.cx = 0; S.cy = ALTO;
    },
    prima: (S, c, dt, v) => {
        const m = v.dito, vel = Math.hypot(m.vx, m.vy), N = S.n, destra = Math.min(v.destra, 1.8), fermo = v.calmo ? 0 : 1;
        S.presa = m.giu && m.tiene > .35;
        // il gambo si piega sotto il dito e torna molleggiando
        if (m.giu && m.y < .2 && Math.abs(m.x) < .5) S.hv += m.vx * 3.5 * dt;
        S.hv += (-S.hx * 34 - S.hv * 4) * dt; S.hx = Math.max(-.3, Math.min(.3, S.hx + S.hv * dt));
        S.cx = S.hx + .035 * Math.sin(c * 1.15) * fermo; S.cy = ALTO + .012 * Math.sin(c * 2.3) * fermo - S.hx * S.hx * .5;
        const ricresciuto = S.ricresce < 0 || c - S.ricresce > 1.4;
        const stacca = (s, k, fx, fy) => {
            s.stato = VOLA; s.quando = c; s.px = S.cx + s.x * RAGGIO; s.py = S.cy + s.y * RAGGIO; s.pz = s.z * RAGGIO; s.via = 0;
            const vx = fx * .34 + s.x * .5 + (sorte(k * 3.3 + c) - .5) * .25, vy = fy * .24 + s.y * .35 + .25 + sorte(k * 5.1) * .15, l = Math.hypot(vx, vy), q = Math.min(1, 2.6 / (l || 1));
            s.vx = v.calmo ? 0 : vx * q; s.vy = v.calmo ? .1 : vy * q; s.vz = v.calmo ? 0 : s.z * .2;
            S.restano--; if (!S.restano) S.ultimo = k;
        };
        let partiti = 0;
        if (ricresciuto) for (let k = 0; k < SEMI; k++) {
            const s = N[k]; if (s.stato !== ATTACCATO) continue;
            const x = S.cx + s.x * RAGGIO, y = S.cy + s.y * RAGGIO;
            let fx = 0, fy = 0, via = false;
            for (const [X, Y] of v.colpi) { const d = Math.hypot(x - X, y - Y); if (d < .27) { via = true; fx = (x - X) / (d + .05) * 1.6; fy = (y - Y) / (d + .05); } }
            const d = m.giu ? Math.hypot(x - m.x, y - m.y) : 9;
            if (!m.inizio && d < .27 && vel > .35) { via = true; fx = m.vx; fy = m.vy; }
            s.chino += ((d < .55 && !via ? (.55 - d) : 0) - s.chino) * Math.min(1, 12 * dt);   // il dito vicino li piega già
            if (via) { stacca(s, k, fx, fy); partiti++; }
        }
        // il finale arriva comunque: dopo un po' di gioco una folata, e gli ultimi pochi se ne vanno da soli
        S.quiete = m.giu || v.colpi.length ? 0 : S.quiete + dt;
        if (ricresciuto && S.restano && S.restano < SEMI && (S.gioco > S.soglia || (S.restano <= 9 && S.quiete > .5) || (S.restano <= 36 && S.quiete > 2.5))) {
            S.folata += dt; if (S.folata > (S.restano <= 9 ? .3 : .03)) { S.folata = 0; const k = N.findIndex((s) => s.stato === ATTACCATO); stacca(N[k], k, S.restano > 9 ? 2.2 : .8, .4); partiti++; }
        }
        if (partiti) senti('tratto', .4);
        // il volo
        const verso = S.restano > SEMI / 2 ? 1 : -1;
        for (let k = 0; k < SEMI; k++) {
            const s = N[k];
            if (s.stato === VOLA) {
                const eta = c - s.quando, ultimo = k === S.ultimo, io = Math.min(1, 1.1 * dt);
                s.w += ((v.calmo ? 0 : 1) - s.w) * Math.min(1, 3.2 * dt); s.chino = 0;
                if (ultimo && !v.calmo) {   // l'ultimo scende fino a terra
                    const giu = s.py > PIEDE + .6; s.vx += ((Math.sin(eta * 2.6) * .42 - s.px * .5) * (giu ? 1 : 0) - s.vx) * io * 1.4; s.vy += ((giu ? -.62 : 0) - s.vy) * io;
                    s.px += s.vx * dt; s.py = Math.max(PIEDE + .6, s.py + s.vy * dt); s.pz += (.45 - s.pz) * io;
                    if (!S.posato && (!giu || eta > 6)) S.posato = c;
                } else if (!v.calmo) {
                    let wx = (sorte(k * 8.3) < .8 ? verso : -verso) * (.4 + .45 * sorte(k)) + .2 * Math.sin(c * .9 + k), wy = .18 + .3 * sorte(k * 4.1) + .14 * Math.sin(c * 1.3 + k * 2);
                    if (S.rara) { const a = Math.atan2(s.py - .1, s.px) + .7, r = .95 + .5 * sorte(k * 2.7); wx = (Math.cos(a) * Math.min(r, destra - .3) - s.px) * 1.3; wy = (Math.sin(a) * r * 1.05 + .1 - s.py) * 1.3; }
                    s.vx += (wx - s.vx) * io; s.vy += (wy - s.vy) * io; s.vz -= s.vz * io;
                    s.px += s.vx * dt; s.py += s.vy * dt; s.pz += s.vz * dt;
                    if (!S.rara && (Math.abs(s.px) > destra - .45 || s.py > 1.4 || eta > 2.2 + 1.8 * sorte(k * 1.9))) s.via += dt * 2.2;
                    s.px = Math.max(.2 - destra, Math.min(destra - .2, s.px)); s.py = Math.max(TERRA + .5, Math.min(1.62, s.py));
                } else { s.py += s.vy * dt; s.via += dt * 1.4; }
                if (S.ricresce > -9 && c - S.ricresce < 1.4) s.via = 1;
                s.s = 1 - lim(s.via);
            } else { s.s = 1; s.w = 0; }
        }
        if (v.calmo && !S.restano && !S.posato) S.posato = c;
        // da terra ricresce tutto, di un altro colore
        if (S.posato && c - S.posato > 1.1) {
            S.posato = 0; S.ricresce = c; S.ultimo = -1; S.restano = SEMI; S.tinta = (S.tinta + 1) % 3; S.gioco = 0; S.hv += fermo * .9; senti('vita', .7);
            for (const s of N) { s.stato = ATTACCATO; s.s = 1; s.w = 0; s.chino = 0; }
        }
        // per ogni seme: dove si apre l'ombrellino, il suo asse e i due assi di lato
        for (let k = 0; k < SEMI; k++) {
            const s = N[k], w = s.w, B = s.B;
            const cresce = S.ricresce < 0 ? 1 : tra(c - S.ricresce - sorte(k * 7.7) * .7, 0, .65); s.g = dolce(cresce) + .16 * Math.sin(Math.PI * cresce) * cresce;
            const onda = .28 * Math.sin(c * 2 + k) * fermo;
            let ux = da(s.x, onda + .3 * Math.sin(k * 2.3), w) + (s.stato === ATTACCATO ? (s.x - (m.x - S.cx)) * s.chino * .8 * fermo : 0), uy = da(s.y, .82, w), uz = da(s.z, .42 + .25 * Math.sin(k * 1.3), w); const l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l;
            const d = s.ax * ux + s.ay * uy + s.az * uz; let ax = s.ax - ux * d, ay = s.ay - uy * d, az = s.az - uz * d; const la = Math.hypot(ax, ay, az) || 1; ax /= la; ay /= la; az /= la;
            const vola = s.stato === VOLA;
            B[0] = vola ? s.px : S.cx + s.x * RAGGIO * s.g; B[1] = vola ? s.py : S.cy + s.y * RAGGIO * s.g; B[2] = vola ? s.pz : s.z * RAGGIO * s.g;
            B[3] = ux; B[4] = uy; B[5] = uz; B[6] = ax; B[7] = ay; B[8] = az; B[9] = uy * az - uz * ay; B[10] = uz * ax - ux * az; B[11] = ux * ay - uy * ax;
        }
        S.ombre = [{ x: .05, y: TERRA - .04, r: 1.05, a: .3 }];
    },
    muovi: (o, q, S) => {
        if (q.t === SEME) {
            const s = S.n[q.k], B = s.B, l = q.l < 0 ? q.l * (1 - .42 * s.w) * s.g : q.l * s.g, a = q.a * s.g, b = q.b * s.g, T = TINTE[S.tinta];
            o.x = B[0] + B[3] * l + B[6] * a + B[9] * b; o.y = B[1] + B[4] * l + B[7] * a + B[10] * b; o.z = B[2] + B[5] * l + B[8] * a + B[11] * b;
            if (q.parte === 0) { o.k = GLICINE; o.lu = -.2; }
            else if (q.parte === 1) { o.k = GLICINE; o.lu = .66; }
            else { o.k = T[q.parte === 3 ? 1 : 0]; o.lu = q.parte === 3 ? 1 : T[2]; o.lx = q.k * .11 % 2 - 1; o.ly = s.z; }
            o.s = q.s * s.s * Math.min(1, s.g * 1.4);
            if (s.stato === VOLA || S.ricresce > -9) o.subito = true;
            return;
        }
        if (q.t === GAMBO) {
            const u = q.q, v = 1 - u, x = v * v * .06 + 2 * v * u * -.14 + u * u * S.cx, y = v * v * PIEDE + 2 * v * u * -.48 + u * u * S.cy, r = .045 - .017 * u;
            o.x = x + q.cx * r; o.y = y; o.z = q.cz * r; o.k = VERDE; o.lu = luce(q.cx, .1, q.cz) - .08; return;
        }
        if (q.t === CUORE) { o.x = S.cx + q.x; o.y = S.cy + q.y; o.z = q.z; o.k = q.c; o.lu = q.l; return; }
        o.x += S.hx * .06 * q.u; o.k = q.c; o.lu = q.l;
    },
});
