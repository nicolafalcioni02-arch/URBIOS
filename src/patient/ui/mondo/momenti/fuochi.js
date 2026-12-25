// I fuochi d'artificio: un tocco e da lei parte un razzo che scoppia sotto il dito; tenendo premuto si carica e viene più grande.
// Il settimo scrive l'iniziale del nome (o un cuore, se il nome manca), con altri fuochi intorno. Poi si ricomincia.
// Le sferette sono dodici scoppi: chi non è in cielo sta in lei, la palla in basso. Rara: le punte scoppiettano.
import { fib, sorte, dolce, tra, da, lim, luce, gonfia, GIRO, oro, PELLE, VERDE, ONDA, GLICINE } from '../figure/base.js';
import { momento, insegui, senti } from './base.js';
import { primoNome } from '../../nome.js';

const SCOPPI = 12, VIA = .2, VITA = 1.9, SETTIMO = 7, FESTA = 4.4, DIAMETRO = .5, BASSO = -1.02, LETTERA = 9, SU = .68;
const COPPIE = [[ONDA, VERDE], [GLICINE, ONDA], [VERDE, ONDA], [ONDA, GLICINE]], LUCE = { [VERDE]: .76, [ONDA]: .84, [GLICINE]: .62 };
const INTORNO = [[-1.1, 1.75], [1.12, 1.65], [1.15, -.6]];   // i tre fuochi intorno all'iniziale

const cuore = (c) => { c.beginPath(); c.moveTo(100, 172); c.bezierCurveTo(-6, 100, 26, 18, 100, 62); c.bezierCurveTo(174, 18, 206, 100, 100, 172); c.fill(); };
const segno = () => {
    const l = (Array.from(primoNome())[0] || '').toLocaleUpperCase('it');
    const F = /\p{L}/u.test(l) ? gonfia(200, 200, 5400, (c) => { c.font = '800 156px system-ui, -apple-system, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(l, 100, 156); }, .0172, .24, 11) : [];
    return F.length > 500 ? F : gonfia(200, 200, 5400, cuore, .0155, .34, 34);
};
const dentro = (v, a, b) => Math.min(b, Math.max(a, v));
const orlo = (v, a, b) => (v > b ? b + .24 * Math.tanh((v - b) / .24) : v < a ? a - .24 * Math.tanh((a - v) / .24) : v);   // nessuna scintilla tagliata

export const fuochi = momento({
    nome: 'fuochi', etichetta: 'Fuochi d’artificio', gesto: 'tocca', umore: 'vivo', liscio: .3,
    punti: (n) => {
        const F = segno();
        return Array.from({ length: n }, (_, j) => {
            // un posto a caso ogni dodici: uno scoppio solo copre tutta lei, senza righe
            const [X, Y, Z] = fib(Math.min(n - 1, j - (j % SCOPPI) + (j % SCOPPI + Math.floor(sorte(Math.floor(j / SCOPPI) * 3.1) * SCOPPI)) % SCOPPI), n);
            return { g: j % SCOPPI, i: Math.floor(j / SCOPPI), X, Y, Z, l0: luce(X, Y, Z), F, s: 1.05, x: X * DIAMETRO, y: BASSO + Y * DIAMETRO, z: Z * DIAMETRO };
        });
    },
    parti: (S, g) => {
        const z = () => new Float32Array(SCOPPI);
        S.st = new Uint8Array(SCOPPI); S.t0 = z(); S.tb = z(); S.fx = z(); S.fy = z(); S.gx = z(); S.gy = z(); S.R = z(); S.car = z(); S.fase = z(); S.libero = z().fill(-9);
        S.tipo = new Uint8Array(SCOPPI); S.col = new Uint8Array(SCOPPI); S.posto = new Int8Array(SCOPPI).fill(-1);
        S.rara = g.rara; S.n = 0; S.tutti = 0; S.tieni = -1; S.ultimo = -1; S.fa = -1; S.fatti = 0; S.prossimo = .55; S.rr = DIAMETRO; S.sq = 0; S.vq = 0; S.battito = 0;
    },
    prima: (S, c, dt, v, g) => {
        const m = v.dito;
        // un razzo nuovo verso (x, y): prende lo scoppio che aspetta da più tempo, o il più vecchio in cielo
        const lancia = (x, y, R) => {
            let k = -1, meglio = 9e9;
            for (let b = 0; b < SCOPPI; b++) {
                if (b === S.tieni || (S.fa >= 0 && S.posto[b] >= 0)) continue;
                const v0 = S.st[b] === 0 ? S.libero[b] : 1e4 + (S.st[b] === 2 ? S.tb[b] : c);
                if (v0 < meglio) { meglio = v0; k = b; }
            }
            if (k < 0) return -1;
            S.st[k] = 1; S.t0[k] = c; S.fx[k] = dentro(x, -1.66, 1.66); S.fy[k] = dentro(y, -1.2, 2.3); S.R[k] = R || .88; S.car[k] = R ? -1 : 0;   // -1 = parte da solo, non si carica
            S.tipo[k] = (S.tutti + g.variante) % 3; S.col[k] = (S.tutti + g.variante) % COPPIE.length; S.fase[k] = sorte(S.tutti * 3.7 + 1) * GIRO; S.tutti++;
            S.vq += 2.6; return k;
        };
        const scoppia = (k) => {
            S.st[k] = 2; S.tb[k] = c; const R = S.R[k] = S.car[k] < 0 ? S.R[k] : .9 + .42 * S.car[k];
            S.gx[k] = dentro(S.fx[k], R * .93 - 1.72, 1.72 - R * .93); S.gy[k] = dentro(S.fy[k], -.35, 1.75);
            senti('scoppio', .3 + .6 * Math.max(0, S.car[k]));
        };
        const finale = (k) => { S.ultimo = k; S.n = 0; S.gioco = 0; };
        v.colpi.forEach(([x, y]) => {
            const k = lancia(x, y); if (k < 0) return;
            if (S.tieni >= 0) S.tieni = -1;
            if (m.giu) S.tieni = k;
            senti('soffio', .5);
            if (S.fa < 0 && S.ultimo < 0 && (++S.n >= SETTIMO || S.gioco > 10)) finale(k);
        });
        if (S.tieni >= 0) {
            const k = S.tieni, e = c - S.t0[k];
            if (m.giu && e < 1.7) {   // si carica sotto il dito
                S.fx[k] = dentro(m.x, -1.66, 1.66); S.fy[k] = dentro(m.y, -1.2, 2.3); S.car[k] = dolce((e - .2) / 1.1);
                if (e > .35 && c - S.battito > .16) { S.battito = c; senti('tira', S.car[k]); }
            } else S.tieni = -1;
        }
        S.presa = S.tieni >= 0 && c - S.t0[S.tieni] > .35;
        for (let b = 0; b < SCOPPI; b++) {
            if (S.st[b] === 1 && b !== S.tieni && c - S.t0[b] >= VIA) scoppia(b);
            else if (S.st[b] === 2 && c - S.tb[b] > VITA) { S.st[b] = 0; S.libero[b] = c; }
        }
        // da soli: due di benvenuto, poi uno ogni tanto se nessuno tocca
        if (S.fa < 0 && c >= S.prossimo && (c < 1.4 || c - S.tocco > 2.6)) {
            const a = sorte(S.tutti * 5.1 + 2), b = sorte(S.tutti * 8.3 + 4), lato = S.tutti % 2 ? 1 : -1;
            lancia(lato * (.35 + .6 * a), .35 + 1.05 * b, c < 1.4 ? 1 : .86); S.prossimo = c < 1 ? c + .6 : c + 2.3;
        }
        // gesti lenti o pochi: il finale arriva lo stesso
        if (S.fa < 0 && S.ultimo < 0 && S.gioco > 12.5 && S.n > 0) { const k = lancia(0, .8); if (k >= 0) finale(k); }
        if (S.fa < 0 && S.ultimo >= 0 && S.st[S.ultimo] === 2 && c - S.tb[S.ultimo] > .5) {
            S.fa = c; S.fatti = 0; senti('vita', 1);
            // tre scoppi restano per il cielo intorno (i più liberi), gli altri nove scrivono
            const ordine = Array.from({ length: SCOPPI }, (_, b) => b).sort((a, b) => (a === S.ultimo) - (b === S.ultimo) || S.st[a] - S.st[b] || S.libero[a] - S.libero[b]);
            S.posto.fill(-1); ordine.slice(SCOPPI - LETTERA).forEach((b, r) => { S.posto[b] = r; }); S.tieni = -1;
        }
        if (S.fa >= 0) {
            const k = c - S.fa;
            if (S.fatti < INTORNO.length && k > .7 + S.fatti * .65) { lancia(INTORNO[S.fatti][0], INTORNO[S.fatti][1], .66); S.fatti++; }
            if (k > FESTA) {   // la scritta è tornata in lei
                for (let b = 0; b < SCOPPI; b++) if (S.posto[b] >= 0) { S.st[b] = 0; S.libero[b] = -9; }
                S.fa = -1; S.ultimo = -1; S.posto.fill(-1); S.prossimo = c + 1.5;
            }
        }
        // lei: si fa piccola quando ha molto in cielo, e a ogni lancio sobbalza
        let libere = 0; for (let b = 0; b < SCOPPI; b++) if (!S.st[b]) libere++;
        S.rr += (DIAMETRO * Math.max(.5, Math.sqrt(libere / SCOPPI)) - S.rr) * insegui(5, dt);
        S.vq += (-S.sq * 180 - S.vq * 9) * dt; S.sq += S.vq * dt;
        S.pelo = -.2;
        S.ombre = [{ x: 0, y: BASSO - DIAMETRO - .04, r: S.rr * 1.5, a: .24 * (S.fa < 0 ? 1 : Math.max(1 - tra(c - S.fa, 0, .6), tra(c - S.fa, FESTA - .7, FESTA))) }];
    },
    muovi: (o, q, S, c) => {
        const b = q.g, st = S.st[b], sq = dentro(S.sq, -.16, .16), r = S.rr * (1 + sq * .6);
        // il suo posto in lei
        const giro = c * .5, cg = Math.cos(giro), sg = Math.sin(giro), rx = (q.X * cg + q.Z * sg) * r, ry = BASSO + q.Y * S.rr * (1 - sq) - (DIAMETRO - S.rr), rz = (q.Z * cg - q.X * sg) * r;
        if (st === 0) {
            o.x = rx; o.y = ry; o.z = rz; o.k = PELLE; o.lx = q.X; o.ly = q.Y; o.lu = q.l0;
            const e = c - S.libero[b]; if (e < 1) { o.s = q.s * dolce((e - q.h * .4) / .5); o.subito = true; }
        } else {
            const [A, B] = COPPIE[S.col[b]], i = q.i;
            if (st === 1) {   // il razzo, da lei al dito, e la palla che si carica
                const e = c - S.t0[b], seme = i < 46, u = seme ? 1 : dolce((e - (i % 100) * .0009) / .12), car = Math.max(0, S.car[b]);
                const a = e * (5 + 4 * car), ca = Math.cos(a), sa = Math.sin(a), R = (.12 + .26 * car) * (i % 5 ? 1 : 1.5 + .25 * Math.sin(e * 22 + i));
                const x = S.fx[b] + (q.X * ca + q.Z * sa) * R, y = S.fy[b] + q.Y * R, z = (q.Z * ca - q.X * sa) * R;
                o.x = da(rx, x, u) + Math.sin(Math.PI * u) * (q.h - .5) * .14; o.y = da(ry, y, u); o.z = da(rz, z, u);
                if (u > .25) { o.k = i % 7 ? A : B; o.lu = LUCE[o.k]; o.lx = q.X; o.ly = q.Y; } else { o.lx = q.X; o.ly = q.Y; o.lu = q.l0; }
                o.s = q.s * (seme ? 1.5 : da(1, .55 + .8 * q.h, u)); if (seme) o.subito = true;
            } else {   // lo scoppio
                const h = c - S.tb[b], R = S.R[b], tipo = S.tipo[b], f = S.fase[b], entra = 1 - Math.exp(-11 * h), x0 = da(S.fx[b], S.gx[b], entra), y0 = da(S.fy[b], S.gy[b], entra);
                let x, y, z = 0, s, k = A, fine = VITA;
                if (tipo === 1) {   // il salice: scie lunghe che ricadono
                    const M = 15, ray = Math.floor(i / M), m = i % M, a = f + ray * oro, l = R * (.55 + .5 * sorte(ray * 4.7 + f)), hm = Math.max(0, h - m * .03), d = l * (1 - Math.exp(-3 * hm));
                    x = x0 + Math.cos(a) * d * 1.04; y = y0 + Math.sin(a) * d * .86 + .12 * d - .34 * hm * hm; z = Math.sin(ray * 2.3) * d * .25;
                    s = 2.15 - 1.5 * m / M; if (m < 2) k = B; fine = VITA - m * .03;
                } else if (tipo === 2 && i >= 432) {   // l'anello inclinato dentro la corona
                    const a = (i - 432) / 168 * GIRO + h * .9, d = R * .62 * (1 - Math.exp(-4.5 * h)), t = f * .5, ex = Math.cos(a) * d, ey = Math.sin(a) * d * .34;
                    x = x0 + ex * Math.cos(t) - ey * Math.sin(t); y = y0 + ex * Math.sin(t) + ey * Math.cos(t) - .2 * h * h; z = Math.sin(a) * d * .3; s = 1.5; k = B; fine = VITA - .25;
                } else {
                    const corona = tipo === 2, lunghi = corona ? 36 : 30, M = corona ? 12 : 16, fuori = i < lunghi * M, mm = fuori ? M : 5, n = fuori ? i : i - lunghi * M;
                    const ray = Math.floor(n / mm), m = n % mm, a = f + ray / (fuori ? lunghi : 24) * GIRO;
                    const l = R * (fuori ? (corona ? 1 : ray % 2 ? .82 : 1.04) : .55), D = l * (1 - Math.exp(-4.2 * h)), lungo = fuori ? da(.92, .55, tra(h, .25, 1.5)) * (corona ? .75 : 1) : .6;
                    const d = D * (1 - m / mm * lungo), giu = .24 * h * h * (1 - m / mm * .35);
                    x = x0 + Math.cos(a) * d; y = y0 + Math.sin(a) * d - giu; z = Math.sin(ray * 2.1) * d * .22;
                    s = (fuori ? 2.35 : 1.9) - 1.45 * m / mm; if (!fuori) k = B; else if (m === 0) { k = B; s = 2.9; } fine = VITA - m * .022 - (fuori ? 0 : .3);
                    if (S.rara && fuori && m < 6 && h > .55) {   // le punte scoppiettano
                        const w = 1 - Math.exp(-9 * (h - .55)), t = m / 6 * GIRO + ray, rag = .19 * w * (R + .2);
                        x = x0 + Math.cos(a) * D + Math.cos(t) * rag; y = y0 + Math.sin(a) * D - .24 * h * h + Math.sin(t) * rag; s = 1.7; k = m % 2 ? A : B; fine = VITA - .15;
                    }
                }
                o.x = orlo(x, -1.52, 1.52); o.y = orlo(y, -1.35, 2.35); o.z = z; o.k = k; o.lu = LUCE[k]; o.lx = (x - x0) / (R || 1); o.ly = (y - y0) / (R || 1);
                o.s = s * (1 + .5 * tra(h, .7, 1.1) * Math.sin(h * 34 + i * 1.7)) * (1 - tra(h, fine - .65, fine)) * (.75 + .25 * R);
                o.subito = true;
            }
        }
        if (S.fa >= 0 && S.posto[b] >= 0) {   // la scritta
            const k = c - S.fa, w = dolce(tra(k - q.h * .35, 0, .75)) * (1 - dolce(tra(k - (FESTA - 1.05) - q.h * .35, 0, .7)));
            if (w <= 0) return;
            const F = q.F[Math.floor((q.i * LETTERA + S.posto[b]) % 5400 / 5400 * q.F.length)], a = .34 * Math.sin((k - .7) * 1.7) * dolce(tra(k, .7, 1.4)), ca = Math.cos(a), sa = Math.sin(a);
            const su = k > .9 ? .05 * Math.sin((k - .9) * 3) : 0, arco = Math.sin(Math.PI * w) * (q.h - .5);
            o.x = da(o.x, F[0] * ca + F[2] * sa, w) + arco * .5; o.y = da(o.y, F[1] + SU + su, w) + arco * .35; o.z = da(o.z, F[2] * ca - F[0] * sa, w) + arco;
            if (w > .45) {
                const luccica = q.h > .93 && Math.sin(c * 7 + q.i) > .2;
                o.k = luccica ? VERDE : ONDA; o.lx = F[0] / 1.2; o.ly = F[1] / 1.2; o.lu = luccica ? .85 : luce(F[3] * ca + F[5] * sa, F[4], F[5] * ca - F[3] * sa) - .08;
            }
            o.s = da(o.s, q.h > .93 ? 1.45 : 1.08, w); o.subito = false;
        }
    },
});
