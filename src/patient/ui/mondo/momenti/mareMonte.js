// Mare o montagna? Lei ha le onde nella pancia e la neve in testa, e diventa la parola toccata. La pancia e il sole restano gli stessi nei due mondi.
// Mare: il dito fa le onde; dopo un po' passa una vela (rara: la coda di una balena). Montagna: il dito porta in giro il sole, la neve si scalda
// e viene giù una slavina, poi riprende a nevicare (rara: fiocchi lime). Vesti: onde e cime diverse. La scelta non esce da qui.
import { fib, luce, sorte, dolce, tra, da, lim, oro, GIRO, VERDE, ONDA, LATTE, GLICINE } from '../figure/base.js';
import { momento, soglia, insegui, senti } from './base.js';

const AX = 1.55, AZ = 1.1, B = -.5, FONDO = .84, INCL = .4, CI = Math.cos(INCL), SI = Math.sin(INCL), PASSA = 1.25;
const PANCIA = 1900, SOLE = 420, VELA = 560, GABBIANI = 120, SPRUZZI = 192, MANTO = 760, ABETI = 9, AGHI = 44, FIOCCHI = 170;
const FERMO = 0, MARE = 1, MONTE = 2, VIAGGIO = 7, FRANA = 6.6;
const PELO = 0, BARCA = 1, ALA = 2, SPRUZZO = 3, ROCCIA = 4, NEVE = 5, ABETE = 6, FIOCCO = 7, ASTRO = 8, SOTTO = 9;

/* ---- una griglia sul disco: l'altezza dell'acqua o della montagna ---- */
const GX = 56, GZ = 40, DX = 2 * AX / (GX - 1), DZ = 2 * AZ / (GZ - 1), e = [0, 0, 0];
const leggi = (T, x, z) => {   // in `e`: altezza e pendenze
    const a = Math.max(0, Math.min(GX - 1.001, (x + AX) / DX)), b = Math.max(0, Math.min(GZ - 1.001, (z + AZ) / DZ)), i = a | 0, j = b | 0, u = a - i, w = b - j, k = j * GX + i, p = T[k], q = T[k + 1], r = T[k + GX], s = T[k + GX + 1];
    e[0] = (p * (1 - u) + q * u) * (1 - w) + (r * (1 - u) + s * u) * w; e[1] = ((q - p) * (1 - w) + (s - r) * w) / DX; e[2] = ((r - p) * (1 - u) + (s - q) * u) / DZ; return e[0];
};
const cella = (x, z) => Math.max(0, Math.min(GZ - 1, Math.round((z + AZ) / DZ))) * GX + Math.max(0, Math.min(GX - 1, Math.round((x + AX) / DX)));

/* ---- la montagna ---- */
const CIME = [   // x, z, altezza, raggio, seme delle creste; la prima è quella della slavina
    [[-.12, -.3, 1.72, 1.08, 1.1], [.82, -.2, 1.24, .74, 4.2], [-.96, -.1, 1.04, .62, 2.6]],
    [[.2, -.3, 1.66, 1.05, 3.3], [-.76, -.2, 1.3, .8, .7], [1.06, -.05, .86, .5, 5.1]],
    [[-.05, -.35, 1.74, .98, 5.7], [.68, -.28, 1.32, .76, 2.2], [-.8, -.22, 1.14, .74, 3.9]],
];
const rilievo = (cime) => {
    const T = new Float32Array(GX * GZ);
    for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) {
        const x = -AX + i * DX, z = -AZ + j * DZ, orlo = lim((1 - (x / AX) ** 2 - (z / AZ) ** 2) * 5); let h = .05 + .03 * Math.sin(x * 5 + 1) * Math.sin(z * 6);
        for (const [X, Z, alta, raggio, s] of cime) { const a = Math.atan2(z - Z, x - X), d = Math.hypot(x - X, z - Z) / raggio * (1 + .15 * Math.sin(a * 5 + s) + .07 * Math.sin(a * 11 + s * 3)); h = Math.max(h, alta * Math.max(0, 1 - d) ** 1.12); }
        T[j * GX + i] = h * orlo;
    }
    return T;
};
const nevica = (x, h, z) => h > .68 + .09 * Math.sin(x * 11) + .06 * Math.sin(x * 23 + z * 7);
// le sferette dove l'occhio le vede, fitte uguali dappertutto: dietro la montagna non ce ne vanno
const veduta = (T, m, buono) => {
    const passa = (p) => {
        const out = [];
        for (let y = -.95, r = 0; y < 1.3; y += p * .866, r++) for (let x = -AX + (r % 2) * p / 2; x < AX; x += p) {
            let z = AZ * Math.sqrt(1 - (x / AX) ** 2), sopra = false; const fondo = -z;
            for (; z > fondo; z -= .05) { if ((y + z * SI) / CI > B + leggi(T, x, z)) sopra = true; else break; }
            if (!sopra || z <= fondo) continue;
            for (let k = 0, su = .05; k < 5; k++) { su /= 2; z += (y + z * SI) / CI > B + leggi(T, x, z) ? -su : su; }
            const h = leggi(T, x, z); if (!buono(x, h, z)) continue;
            const l = Math.hypot(e[1], 1, e[2]); out.push([x, h, z, -e[1] / l, 1 / l, -e[2] / l]);
        }
        return out;
    };
    let p = .07 * Math.sqrt(passa(.07).length / m), v = passa(p); while (v.length > m) v = passa(p *= 1.012);
    for (let i = 0, n = v.length; v.length < m; i++) v.push(v[(i * 37) % n]);
    return v;
};

/* ---- la barca, e la coda della balena: [x, y, z, nx, ny, nz, colore] ---- */
const barca = () => {
    const v = [], scafo = 200, vela = 210;
    for (let i = 0; i < scafo; i++) { const [x, y, z] = fib(i, scafo), t = y > 0, largo = Math.sqrt(Math.max(0, 1 - x * x)); v.push([x * .42 + .02, t ? .05 + .05 * x * x : .05 + y * .17 * largo ** .5, z * .13, x * .4, t ? 1 : y, z, t ? LATTE : GLICINE]); }
    const telo = (m, x0, x1, y0, y1, verso, k) => { for (let i = 0; i < m; i++) { const u = 1 - Math.sqrt(1 - (i + .5) / m), w = (i * .618034) % 1, x = da(x0, x1, w * (1 - u)), g = Math.sin(Math.PI * w) * (1 - u); v.push([x, da(y0, y1, u), .02 + .1 * g * verso, (w - .5) * -.8, .1, 1, k]); } };
    telo(vela, -.025, -.4, .16, .96, 1, LATTE); telo(VELA - scafo - vela - 30, .03, .4, .16, .8, 1, VERDE);
    for (let i = 0; i < 30; i++) v.push([0, .06 + i / 30 * .94, 0, 0, 0, 1, GLICINE]);
    return v;
};
const balena = () => Array.from({ length: VELA }, (_, i) => {
    if (i < 190) { const u = i / 190, a = i * oro, r = .17 * (1 - u) ** .8 + .05; return [Math.cos(a) * r, -.35 + u * .85, Math.sin(a) * r * .8, Math.cos(a), .1, Math.sin(a), GLICINE]; }
    const k = i - 190, m = (VELA - 190) / 2, lato = k % 2 ? 1 : -1, [a, b, c] = fib(k >> 1, m), u = (b + 1) / 2, corda = .16 * Math.sin(Math.PI * Math.min(1, u * .82 + .18)) ** .8;
    return [lato * u * .56, .5 + .2 * Math.sin(u * 2.4) - .02 + a * corda, c * .05 - .1 * u * u, lato * a * .3, a * .5, c > 0 ? 1 : -.3, GLICINE];
});

// a fasce di altezza, e dentro la fascia da sinistra a destra: chi cambia mondo fa poca strada
const ordina = (v) => { v.sort((a, b) => a.y - b.y); const n = Math.ceil(v.length / 34); for (let i = 0; i < v.length; i += n) v.splice(i, n, ...v.slice(i, i + n).sort((a, b) => a.x - b.x)); return v; };

let voce = null;   // la parola appena toccata

const lei = (o, q, S, c) => {
    const r = 1.22 + S.urto * Math.sin(9 * Math.hypot(q.x - S.px, q.y - S.py) - (c - S.pt) * 16), x = q.x, y = q.y, onda = -.3 + .09 * Math.sin(x * 4 + c * 2.6) + .05 * Math.sin(x * 9 - c * 3.4), dente = Math.abs(((x * 2.1 + 9.3) % 1) - .5), neve = .42 + .5 * dente + .1 * Math.sin(x * 7);
    o.x = x * r; o.y = y * r; o.z = q.z * r; o.s = 1.06; o.lu = q.l0; o.lx = x; o.ly = y; o.k = y < onda ? VERDE : y < onda + .07 ? LATTE : y > neve ? LATTE : 0;
};
const sotto = (o, a, S, mare) => {   // la pancia: la stessa nei due mondi, col suo lime in fondo
    o.x = a.x; o.z = a.z; o.y = a.y; if (mare) o.y += leggi(S.T, a.x, a.z) * (1 - a.d) ** 2;
    o.s = 1.25; o.lu = a.l0; o.k = a.d > .5 + S.filo * Math.sin(a.x * 4 + S.c * 1.8) ? VERDE : mare ? ONDA : 0; o.lx = a.x / 1.5; o.ly = -a.d * .8;
};
const sole = (o, a, S, c, x, y, z, r) => {
    if (a.raggio) { const g = a.a + c * .25, d = r * (1.32 + .1 * a.f + .05 * Math.sin(c * 2.2 + a.n)) + a.f * .05; o.x = x + Math.cos(g) * d; o.y = y + Math.sin(g) * d; o.z = z; o.s = 1.5 - .3 * a.f; o.k = VERDE; return; }
    o.x = x + a.x * r; o.y = y + a.y * r; o.z = z + a.z * r; o.k = VERDE; o.lu = .3 + luce(a.x, a.y, a.z) * .75; o.s = 1.3;
};

const mare = (o, q, S, c) => {
    const a = q.a;
    switch (a.t) {
    case PELO: {
        const h = leggi(S.T, a.x, a.z), hx = e[1], hz = e[2], l = 1 / Math.sqrt(1 + hx * hx + hz * hz), cresta = S.F[a.g] + .1 * (q.h - .5);
        o.x = a.x; o.y = B + h; o.z = a.z; o.s = 1.2; o.lx = a.x / 1.6 + hx * .3; o.ly = a.z;
        if (cresta > .7) { o.k = LATTE; o.lu = 1; o.s = 1.45; } else { o.k = ONDA; o.lu = Math.min(1, .52 + .42 * (.45 - .42 * hx * -l - .62 * hz * l) + h * 1.1); }
        const via = (a.x - S.sx) / (.13 + .1 * (a.z + AZ)); if (via * via < 5) o.lime = lim(1.5 * Math.exp(-via * via) * (.55 + .6 * Math.sin(a.z * 22 + a.x * 9 - c * 3 + q.h)));
        return;
    }
    case BARCA: {
        const k = S.barca < 0 ? -1 : (c - S.barca) / VIAGGIO;
        if (k < 0) { o.x = a.x - 1.2; o.y = B; o.z = -.6; o.s = 0; o.subito = true; return; }
        if (S.rara) { const y = a.y - S.immersa, piega = S.piega * lim(a.y + .1), g = lim((y + .14) * 9); o.x = S.bx + a.x * 1.35; o.y = S.by + y * 1.35 * Math.cos(piega); o.z = S.bz + a.z * 1.35 + y * 1.35 * Math.sin(piega); o.s = 1.5 * g; o.k = a.k; o.lu = luce(a.nx, a.ny, a.nz) - .2; o.lx = a.x; o.ly = a.y - .5; return; }
        const g = S.grande, x = a.x * S.rc - a.y * S.rs, y = a.x * S.rs + a.y * S.rc; o.x = S.bx + (x * .94 + a.z * .34) * g; o.y = S.by + y * g; o.z = S.bz + (a.z * .94 - x * .34) * g; o.s = 1.2 * g; o.k = a.k; o.lu = .12 + luce(a.nx, a.ny, a.nz); return;
    }
    case ALA: {
        const f = a.n * 2.1, t = c * (.42 + .05 * a.n) + f, batte = Math.sin(c * 6.5 + f) * lim(.35 + Math.sin(c * .9 + f)), u = a.u, g = 1 + .25 * a.n, x = u * .2 * g;
        o.x = -.45 + a.n * .3 + Math.cos(t) * (.62 + .12 * a.n) + x; o.y = .82 + a.n * .26 + Math.sin(t * 1.7) * .1 + g * (.1 * Math.sin(Math.abs(u) * 2.2) * (1 + batte) - .05 * batte) + a.w; o.z = -.2 + Math.sin(t) * .5; o.k = GLICINE; o.lu = .32; o.s = 1.25 - .4 * Math.abs(u); return;
    }
    case SPRUZZO: {
        const j = a.j, k = c - S.gt[j]; o.subito = true; if (k < 0 || k > 1.1) { o.x = 0; o.y = B; o.z = 0; o.s = 0; return; }
        const f = S.gf[j], y = B + .04 + (1.2 + 1.5 * a.v) * f * k - 2.7 * k * k; o.x = S.gx[j] + a.ca * k * (.25 + .5 * a.v) * f; o.z = S.gz[j] + a.sa * k * .4 * f; o.y = y; o.k = a.v > .6 ? LATTE : ONDA; o.s = y < B - .02 ? 0 : (1 + a.v) * lim(k * 30); return;
    }
    case ASTRO: sole(o, a, S, c, S.sx, -.12 + .03 * Math.sin(c * .8), -1.22, .36); return;
    default: sotto(o, a, S, true);
    }
};

const monte = (o, q, S, c) => {
    const a = q.b, L = S.L;
    switch (a.t) {
    case ROCCIA: {
        const d = a.nx * L[0] + a.ny * L[1] + a.nz * L[2]; o.x = a.x; o.y = a.y; o.z = a.z; o.k = a.k; o.s = 1.12; o.lx = a.x / 1.5; o.ly = a.h - .7;
        o.lu = a.k === VERDE ? .5 + .6 * Math.max(0, d) : a.k === LATTE ? .18 + .95 * Math.max(0, d) : .1 + 1.02 * Math.max(0, d); return;
    }
    case NEVE: {
        const k = S.frana < 0 ? -1 : c - S.frana - a.ritardo; o.k = LATTE; o.s = 1.4;
        if (k < 0) { const d2 = (a.x - S.px) ** 2 + (a.y - S.py) ** 2, su = S.urto * Math.exp(-d2 * 7) * (.6 + q.h); o.x = a.x + a.nx * (.03 + su); o.y = a.y + a.ny * .03 + su; o.z = a.z + a.nz * (.03 + su); o.lu = .12 + .98 * Math.max(0, a.nx * L[0] + a.ny * L[1] + a.nz * L[2]); return; }
        const giu = 1.05 + .45 * a.v, u = Math.min(1, k / giu); o.lu = .7 + .4 * a.v;
        const riposa = FRANA - 2.6 + .9 * a.v - a.ritardo;
        if (k < riposa) {   // rotola giù, rimbalza e si ammucchia
            const s = u * u, x = da(a.x, a.X, s), z = da(a.z, a.Z, s); o.x = x; o.z = z; o.y = B + leggi(S.M, x, z) + .04 + Math.abs(Math.sin(k * (9 + 5 * a.v))) * .2 * a.v * Math.sin(Math.PI * Math.min(1, s * 1.02)) + a.pila * dolce((u - .7) * 3.4); o.s = (1.4 + .5 * a.v) * (1 - dolce((k - riposa + .35) / .35)); return;
        }
        const n = tra(k - riposa, 0, 1.15), su = (1 - n) * (1 - n); o.subito = n < .1; o.x = a.x + a.nx * .03 + Math.sin(n * 7 + q.h * 6) * .08 * (1 - n); o.y = a.y + .03 + su * (1.75 - a.y); o.z = a.z + a.nz * .03; o.s = 1.4 * lim(n * 6); o.lu = .95; return;   // rinevica
    }
    case ABETE: { const w = a.h * a.h * (.05 * Math.sin(c * 1.4 + a.n) + S.scossa * Math.sin(c * 21 + a.n * 2)); o.x = a.x + w; o.y = a.y; o.z = a.z; o.k = 0; o.s = 1.15; o.lx = -.7; o.ly = -.3; o.lu = .18 + .6 * Math.max(0, a.nx * L[0] + a.ny * L[1] + a.nz * L[2]); return; }
    case FIOCCO: {
        const k = S.frana < 0 ? -1 : c - S.frana - .75 - a.v * .8; o.subito = true;
        if (k >= 0 && k < 1.5) { const s = 1 - Math.exp(-2.6 * k); o.x = S.vx + a.ca * .85 * s * (.4 + a.v); o.z = .45 + a.sa * .4 * s; o.y = B + .1 + (.25 + .5 * a.w) * s; o.k = LATTE; o.lu = .9; o.s = 2.6 * Math.sin(Math.PI * k / 1.5) ** .6; return; }   // la nuvola di neve
        const n = (c * (.12 + .06 * a.v) + a.w) % 1; o.x = a.x + .09 * Math.sin(c * 1.1 + a.w * 30); o.z = a.z; o.y = 1.55 - n * (1.75 - .5 * a.v); o.k = S.rara ? VERDE : LATTE; o.lu = .72; o.s = (1.1 + .7 * a.v) * lim(n * 8) * lim((1 - n) * 8); return;
    }
    case ASTRO: sole(o, a, S, c, S.mx, S.my, -.8, .29); return;
    default: sotto(o, a, S, false);
    }
};
const MONDI = [lei, mare, monte];

export const mareMonte = {
    ...momento({
        nome: 'mare-monte', etichetta: 'Mare o montagna?', gesto: 'scegli', umore: 'vivo', liscio: .4, incl: INCL,
        punti: (n, g) => {
            const M = rilievo(CIME[g.variante]), [PX, PZ] = CIME[g.variante][0], pancia = [], astro = [], a = [], b = [], y0 = CIME[g.variante];
            for (let i = 0, m = Math.round(PANCIA * 3.05); pancia.length < PANCIA; i = (i + 1) % m) { const [x, y, z] = fib(i, m); if (y < 0 && z > -.3) pancia.push({ t: SOTTO, x: x * AX, y: B + y * FONDO, z: z * AZ, d: -y, l0: .08 + luce(x, y, z) }); }
            for (let i = 0; i < SOLE; i++) { if (i < 48) { astro.push({ t: ASTRO, raggio: true, n: Math.floor(i / 4), a: Math.floor(i / 4) / 12 * GIRO, f: i % 4, x: .8, y: .3, z: -1.2 }); continue; } const m = Math.round((SOLE - 48) / .6), [x, z, y] = fib(i - 48, m); astro.push({ t: ASTRO, x, y, z }); }
            const resto = n - PANCIA - SOLE, acqua = resto - VELA - GABBIANI - SPRUZZI, pietra = resto - MANTO - ABETI * AGHI - FIOCCHI;
            for (let i = 0; i < acqua; i++) { const r = Math.sqrt((i + .5) / acqua), t = i * oro, x = Math.cos(t) * r * AX, z = Math.sin(t) * r * AZ; a.push({ t: PELO, x, y: B - z * .4, z, g: cella(x, z) }); }
            (g.rara ? balena() : barca()).forEach(([x, y, z, nx, ny, nz, k]) => { const l = Math.hypot(nx, ny, nz) || 1; a.push({ t: BARCA, x, y, z, nx: nx / l, ny: ny / l, nz: nz / l, k }); });
            for (let i = 0; i < GABBIANI; i++) { const u = Math.floor(i / 6) / (GABBIANI / 6 - 1) * 2 - 1; a.push({ t: ALA, n: i % 3, u, w: (i % 6 > 2 ? .022 : 0) * (1 - Math.abs(u)), x: u, y: 1, z: 0 }); }
            for (let i = 0; i < SPRUZZI; i++) { const t = sorte(i * 3.1) * GIRO; a.push({ t: SPRUZZO, j: Math.floor(i / 16), ca: Math.cos(t), sa: Math.sin(t), v: sorte(i * 5.7), x: Math.cos(t), y: B, z: 0 }); }
            const suCima = (x, h, z) => nevica(x, h, z) && y0.every(([X, Z, alta, r], i) => !i || Math.hypot(x - PX, z - PZ) < Math.hypot(x - X, z - Z) * .9 + (y0[0][3] - r) * .5);
            veduta(M, pietra, () => true).forEach(([x, h, z, nx, ny, nz]) => b.push({ t: ROCCIA, x, y: B + h, z, h, nx, ny, nz, k: h < .13 + .04 * Math.sin(x * 13) ? VERDE : nevica(x, h, z) && !suCima(x, h, z) ? LATTE : 0 }));
            veduta(M, MANTO, suCima).forEach(([x, h, z, nx, ny, nz], i) => {   // la neve che può cadere: dove finisce, e quando parte
                const v = sorte(i * 4.3), w = sorte(i * 9.7), X = Math.max(-1.05, Math.min(1.05, PX + (x - PX) * 1.9 + (w - .5) * .5)), Z = Math.min(.86 * AZ * Math.sqrt(1 - (X / AX) ** 2), .42 + .42 * v);
                b.push({ t: NEVE, x, y: B + h, z, nx, ny, nz, X, Z, v, pila: .14 * w * (1 - Math.abs(X - PX) * .6), ritardo: Math.max(0, y0[0][2] - h) * .3 + w * .22 });
            });
            for (let k = 0; k < ABETI; k++) {
                let x = 0, z = 0; for (let j = 0; j < 40; j++) { const t = .35 + (k + sorte(k * 3.3 + j)) / ABETI * 2.45, r = .66 + .24 * sorte(k * 7.1 + j * 1.7); x = Math.cos(t) * r * AX; z = Math.sin(t) * r * AZ; if (leggi(M, x, z) < .16) break; }
                const h = leggi(M, x, z), grande = .24 + .14 * sorte(k * 5.3);
                for (let i = 0; i < AGHI; i++) { const u = i / AGHI, t = i * oro, r = .42 * grande * (1 - u) * (.72 + .28 * ((u * 3) % 1 < .5 ? 1 : .4)); b.push({ t: ABETE, n: k, h: u, x: x + Math.cos(t) * r, y: B + h + .03 + u * grande, z: z + Math.sin(t) * r, nx: Math.cos(t) * .9, ny: .4, nz: Math.sin(t) * .9 }); }
            }
            for (let i = 0; i < FIOCCHI; i++) { const t = sorte(i * 2.9) * GIRO, w = sorte(i * 8.3), r = Math.sqrt(sorte(i * 6.1)); b.push({ t: FIOCCO, x: Math.cos(t) * r * 1.4, y: 1.3 - w * 1.6, z: Math.sin(t) * r * .8, ca: Math.cos(t), sa: Math.sin(t), v: sorte(i * 5.1), w }); }
            ordina(a); ordina(b);
            const v = [...pancia, ...astro].map((p) => ({ a: p, b: p, x: p.x, y: p.y })); a.forEach((p, i) => v.push({ a: p, b: b[i], x: p.x, y: p.y }));
            const palla = ordina(Array.from({ length: n }, (_, i) => { const [x, y, z] = fib(i, n); return { x, y, z }; })); ordina(v).forEach((q, i) => { Object.assign(q, palla[i]); q.l0 = luce(q.x, q.y, q.z); });
            return v;
        },
        parti: (S, g) => {
            voce = null; S.ora = S.era = FERMO; S.w = 1; S.rara = g.rara; S.mossa = [1, 1.3, .72][g.variante]; S.M = rilievo(CIME[g.variante]); S.vx = CIME[g.variante][0][0]; S.T = new Float32Array(GX * GZ); S.F = new Float32Array(GX * GZ); S.U = new Float32Array(GX * GZ); S.V = new Float32Array(GX * GZ);
            const N = SPRUZZI / 16; S.gx = new Float32Array(N); S.gz = new Float32Array(N); S.gt = new Float32Array(N).fill(-9); S.gf = new Float32Array(N); S.gn = 0; S.ultimo = -9;
            S.sx = .82; S.barca = S.frana = -1; S.tonfo = false; S.scossa = 0; S.ang = S.meta = 2.2; S.mx = S.my = 0; S.L = [0, 1, 0]; S.fatto = 0; S.serve = soglia(g, 3.2); S.px = S.py = 0; S.pt = -9; S.urto = 0; S.filo = .05; S.grande = 0; S.bx = -1.2; S.by = B; S.bz = -.5; S.rc = 1; S.rs = 0; S.immersa = 1; S.piega = 0;
        },
        prima: (S, c, dt, v) => {
            const m = v.dito;
            if (voce !== null && S.w >= 1) { if (voce !== S.ora) { S.era = S.ora; S.ora = voce; S.w = 0; S.fatto = 0; S.gioco = 0; if (voce === MARE) S.barca = -1; else { S.frana = -1; S.ang = S.meta = 2.2; } senti('vita', 1); } voce = null; }
            S.w = Math.min(1, S.w + dt / PASSA); S.presa = m.giu && S.ora !== FERMO;
            v.colpi.forEach(([x, y]) => { S.px = S.ora ? x : x / 1.22; S.py = S.ora === MONTE ? (y + .1) / CI : S.ora ? y : y / 1.22; S.pt = c; S.fatto += .8; senti('urto', .3); });
            S.urto = (S.ora === FERMO ? .06 : .16) * Math.exp(-3.2 * (c - S.pt)) * lim((c - S.pt) * 40 + .3);
            const c2 = S.ora === MARE || (S.era === MARE && S.w < 1);
            if (c2) acqua(S, c, dt, v);
            if (S.ora === MONTE || S.era === MONTE) {
                if (m.giu) { let a = Math.atan2(m.y + .35, m.x); if (a < -Math.PI / 2) a += GIRO; S.meta = Math.max(.24, Math.min(Math.PI - .24, a)); } else S.meta += .05 * dt * (S.meta < 1.57 ? 1 : -1);
                const prima = S.ang; S.ang += (S.meta - S.ang) * insegui(m.giu ? 11 : 3, dt); S.fatto += Math.abs(S.ang - prima) * .9;
                S.mx = 1.4 * Math.cos(S.ang); S.my = -.3 + 1.82 * Math.sin(S.ang); const l = Math.hypot(S.mx, S.my + .2, .85); S.L[0] = S.mx / l; S.L[1] = (S.my + .2) / l; S.L[2] = .85 / l;
                const k = S.frana < 0 ? -1 : c - S.frana; S.scossa = k < 0 ? 0 : .09 * dolce(k * 2) * Math.exp(-Math.max(0, k - 1.2) * 2.4);
                if (k > .95 && !S.tonfo) { S.tonfo = true; senti('scoppio', .7); } if (k > FRANA) S.frana = -1;
            }
            if (S.w >= 1 && S.ora !== FERMO && (S.fatto > S.serve || S.gioco > 8.5)) {   // il finale: la vela, o la slavina
                if (S.ora === MARE ? S.barca < 0 : S.frana < 0) { if (S.ora === MARE) S.barca = c; else { S.frana = c; S.tonfo = false; } senti('scossa', 1); }
                S.fatto = 0; S.gioco = 0;
            }
            S.ombre = [{ x: 0, y: -1.5, r: 1.35, a: .32 }];
        },
        muovi: (o, q, S, c) => {
            MONDI[S.ora](o, q, S, c); if (S.w >= 1) return;
            const w = dolce(S.w * 1.5 - q.h * .5), x = o.x, y = o.y, z = o.z, s = o.s, k = o.k, lu = o.lu, lime = o.lime, lx = o.lx, ly = o.ly, g = Math.sin(Math.PI * w) * (q.h - .4) * .7;
            o.lx = o.ly = undefined; o.lime = 0; o.lu = 1; MONDI[S.era](o, q, S, c); o.subito = false;
            o.lx = da(o.lx ?? o.x / 1.25, lx ?? x / 1.25, w); o.ly = da(o.ly ?? o.y / 1.25, ly ?? y / 1.25, w); o.x = da(o.x, x, w) - g * .3; o.y = da(o.y, y, w) + Math.abs(g) * .8; o.z = da(o.z, z, w) + g * .5; o.s = da(o.s, s, w); o.lu = da(o.lu, lu, w); o.lime = da(o.lime, lime, w); if (w > .5) o.k = k;
        },
    }),
    voci: [['Mare', MARE], ['Montagna', MONTE]],
    scegli: (quale) => { voce = quale; },
};

// il mare: due onde lunghe che vengono avanti, più l'acqua che risponde al dito (equazione dell'onda sulla griglia)
function acqua(S, c, dt, v) {
    const { U, V, T, F } = S, m = v.dito, tuo = S.ora === MARE && S.w > .5;
    const spingi = (x, z, r, f) => { const i0 = Math.max(0, Math.floor((x - r * 2 + AX) / DX)), i1 = Math.min(GX - 1, Math.ceil((x + r * 2 + AX) / DX)), j0 = Math.max(0, Math.floor((z - r * 2 + AZ) / DZ)), j1 = Math.min(GZ - 1, Math.ceil((z + r * 2 + AZ) / DZ)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) V[j * GX + i] += f * Math.exp(-((-AX + i * DX - x) ** 2 + (-AZ + j * DZ - z) ** 2) / (r * r)); };
    const schizza = (x, z, f) => { const j = S.gn = (S.gn + 1) % S.gt.length; S.gx[j] = x; S.gz[j] = z; S.gf[j] = f; S.gt[j] = c; S.ultimo = c; };
    const dove = (x, y) => { const X = Math.max(-1.4, Math.min(1.4, x)), Z = AZ * .92 * Math.sqrt(1 - (X / AX) ** 2); return [X, Math.max(-Z, Math.min(Z, (B * CI - y) / SI))]; };
    if (tuo) {
        v.colpi.forEach(([x, y]) => { const [X, Z] = dove(x, y); spingi(X, Z, .2, -3.4); schizza(X, Z, 1); });
        if (m.giu && dt) { const [X, Z] = dove(m.x, m.y), corsa = Math.min(3, Math.hypot(m.vx, m.vy)); spingi(X, Z, .17, -(3 + 9 * corsa) * dt); S.fatto += corsa * dt * .55; if (corsa > 1.2 && c > S.ultimo + .09) schizza(X, Z, .35 + .2 * corsa); }
    }
    const k = S.barca < 0 ? -1 : (c - S.barca) / VIAGGIO;
    if (k >= 1) S.barca = -1;
    else if (k >= 0) {
        if (S.rara) { const t = k * VIAGGIO; S.bx = -.1; S.bz = -.05; S.by = B; S.immersa = 1.15 - 1.12 * dolce((t - .2) / 1.3) + 1.2 * dolce((t - 3.9) / 1.1); S.piega = -.5 + .75 * dolce((t - .8) / 2.4) + .12 * Math.sin(t * 2); for (const [i, q] of [.55, 4.55].entries()) if (t >= q && t - dt < q) { spingi(-.1, -.05, .26, i ? -5 : 3.5); for (let n = 0; n < 5; n++) schizza(-.1 + (n - 2) * .12, .05 * (n % 2), 1.25); senti('goccia', 1); } }
        else { S.grande = 1.4 * dolce(k * 7) * dolce((1 - k) * 7); S.bx = -1.18 + 2.36 * k; S.bz = -.62 + .95 * k; S.by = B + .03 + leggi(T, S.bx, S.bz) * .8; const a = -.09 + Math.atan(e[1]) * .4 + .05 * Math.sin(c * 1.7); S.rc = Math.cos(a); S.rs = Math.sin(a); spingi(S.bx - .2 * S.grande, S.bz, .1, -2.4 * S.grande * dt); }
    }
    const h = dt / 2, fx = 2.1 / (DX * DX), fz = 2.1 / (DZ * DZ), freno = Math.exp(-1.15 * h);
    for (let n = 0; n < 2 && h; n++) {
        for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) { const p = j * GX + i, u = U[p]; V[p] = (V[p] + ((U[i ? p - 1 : p] + U[i < GX - 1 ? p + 1 : p] - 2 * u) * fx + (U[j ? p - GX : p] + U[j < GZ - 1 ? p + GX : p] - 2 * u) * fz - u * 3) * h) * freno; }
        for (let p = 0; p < U.length; p++) U[p] = Math.max(-.3, Math.min(.34, U[p] + V[p] * h));
    }
    for (let j = 0, p = 0; j < GZ; j++) for (let i = 0; i < GX; i++, p++) {
        const x = -AX + i * DX, z = -AZ + j * DZ, forza = .72 + .28 * Math.sin(x * 1.9 - c * .6 + z), a = Math.exp(2 * Math.sin(4.9 * (.42 * x + .9 * z) - 2.3 * c) - 2) * forza, b = Math.exp(1.5 * Math.sin(7.6 * (-.6 * x + .8 * z) - 2.9 * c) - 1.5);
        T[p] = (.35 * a + .09 * b - .12) * S.mossa + U[p]; F[p] = a + Math.max(0, U[p]) * 3.2;
    }
}
