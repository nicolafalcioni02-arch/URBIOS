// Le figure dei «Messaggi»: l'aeroplanino che aspetta il via, i due fumetti che si parlano, la spunta di «Fatto!».
import { figura, luce, sorte, dolce, tra, lim, da, molla, ombra, GIRO, oro, VERDE, ONDA, GLICINE, LATTE, TERRA } from './base.js';
import { aereo } from './aereo.js';

// Il decollo: `u` sono i secondi passati dal via. Li conta la schermata, solo mentre si vede (se si passa a WhatsApp, aspetta).
export const decollo = { u: 0 };
const G = .78, norma = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
export const aereoPronto = figura({
    nome: 'aereo-pronto', etichetta: 'Un aeroplanino di carta pronto a partire', dura: 4, posa: 1, liscio: .42, dondolo: 0, entra: .8,
    punti: (n) => aereo.crea(n).punti,
    prima: (S, c, t) => {
        const u = decollo.u, carica = Math.sin(Math.PI * tra(u, 0, .34)), v = Math.max(0, (u - .3) / .95), via = 6 * v ** 2.2;
        // aspetta sul vento; poi si tira indietro, si impenna e parte: esce di lato, mai dall'alto
        S.p = [-.05 + .05 * Math.sin(t * 1.1) - .3 * carica + via, .05 + .07 * Math.sin(t * 1.7) - .1 * carica + Math.min(.75, via * .22), -.25 * v];
        const f = norma([.86 + .3 * v, .44 + .05 * Math.sin(t * 1.7) + .12 * carica - .25 * v, -.3 + .2 * v]);
        const verso = norma([-f[2] * f[0], -f[2] * f[1], 1 - f[2] * f[2]]), su = [verso[1] * f[2] - verso[2] * f[1], verso[2] * f[0] - verso[0] * f[2], verso[0] * f[1] - verso[1] * f[0]];
        const r = .95 + .2 * Math.sin(t * 1.3) * (1 - lim(u * 3)) + GIRO * dolce(tra(u, .4, 1.1)), cr = Math.cos(r), sr = Math.sin(r);
        S.f = f; S.u = su.map((x, k) => x * cr + verso[k] * sr); S.l = [f[1] * S.u[2] - f[2] * S.u[1], f[2] * S.u[0] - f[0] * S.u[2], f[0] * S.u[1] - f[1] * S.u[0]]; S.v = v; S.via = via;
        S.ombre = [{ x: S.p[0], y: -1.2, r: .85, a: .2 * (1 - lim(v * 1.5)) }];
    },
    muovi: (o, q, S, c, t) => {
        if (q.scia !== undefined) {   // il vento la porta indietro in un ricciolo; al decollo si allunga dietro di lui
            const h = (q.scia + t * .22) % 1, giro = h * 6 - t * 2.2, r = (.02 + .12 * h) * q.r, dietro = .75 * G + h * (1.05 + Math.min(2.6, S.via * .7));
            o.x = S.p[0] - S.f[0] * dietro + Math.cos(q.a) * r; o.y = S.p[1] - S.f[1] * dietro + Math.sin(q.a) * r + .13 * h * Math.sin(giro); o.z = S.p[2] - .1 + Math.sin(q.a) * r;
            o.s = q.s * (1 - h) ** .8 * 1.25 * lim(h * 12); return;
        }
        const a = q.px * G, b = q.py * G, d = q.pz * G, m = q.n;
        o.x = S.p[0] + S.f[0] * a + S.u[0] * b + S.l[0] * d; o.y = S.p[1] + S.f[1] * a + S.u[1] * b + S.l[1] * d; o.z = S.p[2] + S.f[2] * a + S.u[2] * b + S.l[2] * d;
        o.lu = luce(...[0, 1, 2].map((k) => S.f[k] * m[0] + S.u[k] * m[1] + S.l[k] * m[2])) + .05; o.lx = q.px / 1.2; o.ly = q.pz / 1.1;
    },
});

// due fumetti gonfi: quello che arriva ha la sua pelle, quello che parte è lime. Si parlano a turno
const FUMETTI = [{ cx: -.3, cy: .44, lx: .9, ly: .47, z: -.16, coda: -1 }, { cx: .36, cy: -.46, lx: .82, ly: .42, z: .2, coda: 1 }], TURNO = 1.9;
export const fumetti = figura({
    nome: 'fumetti', etichetta: 'Due fumetti che si parlano', dura: 6, posa: 2, liscio: .42, incl: .06, dondolo: .1, entra: .8,
    punti: (n) => {
        const v = [], peso = [.48, .39];
        FUMETTI.forEach((b, chi) => {
            const r = .34, ax = b.lx - r, ay = b.ly - r, griglia = (quante, f) => {
                // a girasole e un po' mosse, più piccole: in file ordinate e sovrapposte disegnerebbero spigoli
                const una = 4 * b.lx * b.ly * .95 / quante, fine = (b.lx ** 2 + (b.ly + .32) ** 2) * Math.PI / una;
                for (let i = 0; i < fine; i++) {
                    const r1 = Math.sqrt((i + .5) * una / Math.PI), mosso = Math.sqrt(una) * .5, x = r1 * Math.cos(i * oro) + (sorte(i * 3.7) - .5) * mosso, y = r1 * Math.sin(i * oro) + (sorte(i * 9.1) - .5) * mosso; if (Math.abs(x) > b.lx || y > b.ly || y < -b.ly - .32) continue;
                    const d = Math.hypot(Math.max(Math.abs(x) - ax, 0), Math.max(Math.abs(y) - ay, 0)) / r, h = (-b.ly - y) / .32, cx = b.coda * (b.lx - r - .04 + Math.max(0, h) * .22), coda = d > 1 && h > -.2 && Math.abs(x - cx) < .19 * (1 - h);
                    if (d > 1 && !coda) continue;
                    // un cuscino bombato: spesso in mezzo, tondo ai bordi
                    const bx = lim(1 - (x / b.lx) ** 4), by = lim(1 - (y / b.ly) ** 2), su = coda ? .12 : Math.sqrt(Math.max(0, 1 - d ** 4)) * (.1 + .2 * Math.sqrt(bx * by));
                    v.push({ chi, x, y, z: f * su, nx: (x / b.lx) ** 3 * .7, ny: y / b.ly * .8, nz: f * .75, bordo: d > .88, k: chi ? VERDE : 0, s: .86 + .2 * sorte(i * 5.3) });
                }
            };
            griglia(Math.round(n * peso[chi] * .78), 1); griglia(Math.round(n * peso[chi] * .22), -1);
        });
        // i tre puntini di chi scrive: palline vere
        const resto = Math.max(6, n - v.length), una = Math.floor(resto / 6);
        for (let chi = 0; chi < 2; chi++) for (let k = 0; k < 3; k++) for (let i = 0; i < una; i++) { const y = 1 - (i + .5) / una * 2, w = Math.sqrt(1 - y * y), a = i * oro; v.push({ chi, dito: k, x: Math.cos(a) * w, y, z: Math.sin(a) * w, k: chi ? ONDA : LATTE, s: 1.05 }); }
        return v.slice(0, n);
    },
    prima: (S, c, t) => {
        S.b = FUMETTI.map((b, chi) => {
            const k = c - .25 - chi * .45, nasce = k <= 0 ? .01 : 1 - Math.exp(-6 * k) * Math.cos(k * 13), g = (t / TURNO + chi) % 2, parla = g < 1 ? Math.sin(Math.PI * g) : 0;
            return { k: lim(nasce) === 0 ? .01 : nasce * (1 + .045 * parla), parla, g, y: .045 * Math.sin(t * 1.5 + chi * Math.PI), giro: .035 * Math.sin(t * 1.2 + chi * 2) };
        });
    },
    muovi: (o, q, S, c, t) => {
        const b = FUMETTI[q.chi], s = S.b[q.chi]; let x = q.x, y = q.y, z = q.z;
        if (q.dito !== undefined) {
            const salto = Math.max(0, Math.sin(lim(s.g * 1.25 - q.dito * .13) * GIRO * 1.5)) * (s.parla > 0 ? 1 : 0), r = .092 * (1 + .18 * salto);
            x = (q.dito - 1) * .32 + q.x * r; y = q.y * r + .11 * salto; z = .27 + q.z * r; o.lu = luce(q.x, q.y, q.z);
        } else { z *= 1 + .12 * s.parla * Math.sin(t * 5 + q.x * 3); o.lu = luce(q.nx, q.ny, q.nz); if (q.bordo && !q.chi) o.lu -= .05; }
        const cg = Math.cos(s.giro), sg = Math.sin(s.giro), px = -b.coda * -(b.lx - .3), py = -b.ly;   // cresce dalla codina, da chi parla
        x = px + (x - px) * s.k; y = py + (y - py) * s.k; z *= s.k;
        o.x = b.cx + x * cg - y * sg; o.y = b.cy + s.y + x * sg + y * cg; o.z = b.z + z; o.lx = q.x / b.lx * .8; o.ly = q.y / b.ly * .8;
    },
});

// «Fatto!»: l'anello gira e si chiude, il segno si disegna con un colpo solo e tutto rimbalza
const TRATTI = [[-.58, .04, -.15, -.4], [-.15, -.4, .64, .46]], LUNGHI = TRATTI.map(([a, b, c, d]) => Math.hypot(c - a, d - b)), TOT = LUNGHI[0] + LUNGHI[1];
export const spunta = figura({
    nome: 'spunta', etichetta: 'Spunta: fatto', dura: 3, posa: 2, liscio: .42, incl: .06, dondolo: .22, entra: .7,
    punti: (n) => {
        const v = [], anello = Math.round(n * .5), segno = Math.round(n * .42);
        for (let i = 0; i < anello; i++) { const a = (i + .5) / anello * GIRO, b = i * oro; v.push({ a, cb: Math.cos(b), sb: Math.sin(b), s: 1.15 }); }
        for (let i = 0; i < segno; i++) {
            const h = (i + .5) / segno * (TOT + .34) - .17, k = h < LUNGHI[0] ? 0 : 1, [ax, ay, bx, by] = TRATTI[k], l = LUNGHI[k], w = h - (k ? LUNGHI[0] : 0), fuori = k ? Math.max(0, w - l) : Math.max(0, -w), r = Math.sqrt(Math.max(.0004, .17 * .17 - fuori * fuori)), f = i * oro, dx = (bx - ax) / l, dy = (by - ay) / l;
            v.push({ h: (h + .17) / (TOT + .34), via: (h + .17) / (TOT + .34), x: ax + dx * w - dy * Math.cos(f) * r, y: ay + dy * w + dx * Math.cos(f) * r, z: Math.sin(f) * r, nx: -dy * Math.cos(f), ny: dx * Math.cos(f), nz: Math.sin(f), k: VERDE, s: 1.15 });
        }
        while (v.length < n) { const i = v.length; v.push({ festa: sorte(i * 2.1), a: sorte(i * 5.3) * GIRO, k: i % 3 === 0 ? VERDE : i % 3 === 1 ? ONDA : GLICINE, s: .7 + .9 * sorte(i * 8.1) }); }
        return v;
    },
    prima: (S, c, t) => {
        S.segno = dolce(tra(c, .55, .95)); const g = molla(c - .9, 3.6, 12); S.sx = 1 + .12 * g; S.sy = 1 - .1 * g; S.y = .03 * Math.sin(t * 1.8) + .14 * Math.sin(Math.PI * tra(c, .9, 1.25)); S.k = c - .9;
        S.ombre = [{ ...ombra(0, S.y, 1, .28), y: TERRA - .06 }];
    },
    muovi: (o, q, S, c, t) => {
        if (q.festa !== undefined) {   // un anello di coriandoli allo schiocco, poi restano a girare piano
            const f = lim(S.k / .9), esce = 1 - (1 - f) ** 3, a = q.a + t * .25, r = 1.12 + (.2 + .5 * q.festa) * esce; o.x = Math.cos(a) * r; o.y = Math.sin(a) * r * .95; o.z = .5 * Math.sin(q.a * 3 + t); o.s = q.s * (S.k <= 0 ? 0 : .35 + .9 * (1 - f) + .25 * Math.sin(t * 3 + q.j)); return;
        }
        if (q.a !== undefined) {
            const onda = Math.max(0, Math.cos(q.a + t * 2)) ** 14, r = .1 * (1 + .35 * onda), a = q.a + 2.4 * (1 - dolce(c / .9)), R = 1.12 + q.cb * r;
            o.x = Math.cos(a) * R * S.sx; o.y = Math.sin(a) * R * S.sy + S.y; o.z = q.sb * r; o.lu = luce(Math.cos(a) * q.cb, Math.sin(a) * q.cb, q.sb); o.lx = Math.cos(a) * .8; o.ly = Math.sin(a) * .8; if (onda > .5) o.k = VERDE; return;
        }
        const u = Math.min(1, S.segno * 1.02), qui = q.via <= u; let x = q.x, y = q.y, z = q.z;
        if (!qui) { const h = u * (TOT + .34) - .17, k = h < LUNGHI[0] ? 0 : 1, [ax, ay, bx, by] = TRATTI[k], w = Math.max(0, h - (k ? LUNGHI[0] : 0)) / LUNGHI[k]; x = da(ax, bx, w) + q.nx * .1; y = da(ay, by, w) + q.ny * .1; z = q.nz * .1; }   // la punta che disegna
        z += .05 * Math.sin(t * 2.4 - q.x * 2.5); o.x = x * S.sx; o.y = y * S.sy + S.y; o.z = z + .05; o.lu = luce(q.nx, q.ny, q.nz) + .08; if (!S.segno) o.s = 0;
    },
});
