// L'atleta: il corpo vero (i tracciati di bodyData) con le articolazioni. Si accovaccia e spinge il bilanciere sopra la testa;
// i muscoli che lavorano si accendono di lime.
import DATA from '../../bodyData.js';
import { campiona } from '../forme.js';
import { figura, luce, dolce, tra, lim, da, molla, ombra, GIRO, oro, VERDE, ONDA, LATTE } from './base.js';

// spalla, gomito, polso, anca, ginocchio, caviglia, nelle misure della figura (il lato destro è lo specchio)
const SP = [.22, .7], GO = [.31, .4], PO = [.46, .08], ANCA = .03, GIN = -.46, CAV = -1.03;
const A1 = Math.atan2(GO[1] - SP[1], GO[0] - SP[0]), A2 = Math.atan2(PO[1] - GO[1], PO[0] - GO[0]);
const L1 = Math.hypot(GO[0] - SP[0], GO[1] - SP[1]), L2 = Math.hypot(PO[0] - GO[0], PO[1] - GO[1]), C1 = ANCA - GIN, C2 = GIN - CAV;
const K = 1.04, PARTE = .95, GIROREP = 1.95;   // quando comincia, e quanto dura una ripetizione
const GAMBE = { quads: 1, glutes: 1, hams: 1, calves: 1 }, SPINTA = { shoulders: 1, triceps: 1, traps: 1, chest: 1 };
const braccio = (x, y) => Math.abs(x) > (y > .45 ? .205 : y > .2 ? .225 : .29) && y > -.25 && y < .8;

export const atleta = figura({
    nome: 'atleta', etichetta: 'Un atleta che solleva il bilanciere', dura: 4.6, ciclo: [PARTE, PARTE + GIROREP * 2], posa: 0, liscio: .42, incl: .1, dondolo: 0,
    punti: (n) => {
        const v = [];
        const disco = (m, x, r, k, spesso) => { for (let i = 0; i < m; i++) { const h = (i + .5) / m, a = i * oro, lato = i % 5; const d = lato < 3 ? Math.sqrt(h) : 1, px = lato < 3 ? (i % 2 ? 1 : -1) * spesso : (((i * .618) % 1) - .5) * 2 * spesso; [1, -1].forEach((sg) => v.push({ ferro: 1, x: sg * (x + px), y: Math.cos(a) * r * d, z: Math.sin(a) * r * d, k: d > .93 ? LATTE : d < .26 ? ONDA : k, s: 1.15, nx: sg * Math.sign(px) * (lato < 3 ? 1 : 0), ny: lato < 3 ? 0 : Math.cos(a), nz: lato < 3 ? 0 : Math.sin(a) })); } };
        disco(Math.round(n * .11), .9, .37, VERDE, .05); disco(Math.round(n * .05), 1.04, .26, 0, .04);
        const asta = Math.round(n * .05); for (let i = 0; i < asta; i++) { const h = (i + .5) / asta * 2 - 1, a = i * oro; v.push({ ferro: 1, asta: 1, x: h * 1.2, y: Math.cos(a) * .026, z: Math.sin(a) * .026, k: ONDA, s: .85, nx: 0, ny: Math.cos(a), nz: Math.sin(a) }); }
        [...campiona(DATA.mf, 1), ...campiona(DATA.mb, -1)].forEach((p) => {
            const arto = braccio(p.x, p.y) ? 1 : 0, sg = Math.sign(p.x) || 1;
            v.push({ x: p.x, y: p.y, z: p.z * 1.15, m: p.m, arto, sg, s: p.m ? .92 : .85, nz: p.z > 0 ? 1 : -1, gambe: GAMBE[p.m], spinta: SPINTA[p.m] });
        });
        return v.slice(0, n);
    },
    prima: (S, c, t) => {
        const k = c < PARTE ? 0 : ((c - PARTE) % GIROREP) / GIROREP;
        S.giu = dolce(tra(k, 0, .3)) * (1 - dolce(tra(k, .33, .56)));   // 1 = accosciata piena
        S.su = dolce(tra(k, .42, .62)) * (1 - dolce(tra(k, .78, .97)));   // 1 = braccia distese in alto
        const th = 1.28 * S.giu, fi = Math.asin(Math.min(1, C1 * Math.sin(th) / C2));
        S.th = th; S.fi = fi; S.cala = C1 * (1 - Math.cos(th)) + C2 * (1 - Math.cos(fi)); S.busto = .3 * S.giu;
        S.a1 = da(-.62, 1.08, S.su) - A1; S.a2 = da(1.42, 1.5, S.su) - A2; S.entraBr = dolce(tra(c, 0, .8));
        const gx = SP[0] + L1 * Math.cos(A1 + S.a1), gy = SP[1] + L1 * Math.sin(A1 + S.a1); S.gx = gx; S.gy = gy; S.px = gx + L2 * Math.cos(A2 + S.a2); S.py = gy + L2 * Math.sin(A2 + S.a2);
        const botta = k > .6 ? molla((k - .6) * GIROREP, 5, 22) : 0; S.flette = .1 * S.giu * (k < .4 ? 1 : 2) - .09 * botta; S.hop = .1 * Math.sin(Math.PI * tra(k, .52, .68));
        const yaw = .5 * Math.sin((c - PARTE) * GIRO / GIROREP / 2 + .9) + 1.6 * (1 - dolce(tra(c, 0, 1))); S.ca = Math.cos(yaw); S.sa = Math.sin(yaw);
        S.forza = tra(k, .3, .4) * (1 - tra(k, .6, .8)); S.alza = tra(k, .42, .5) * (1 - tra(k, .82, .95));
        S.zb = .13; S.ombre = [ombra(0, S.hop, .95, .36)]; S.t = t;
    },
    muovi: (o, q, S, c, t) => {
        let x = q.x, y = q.y, z = q.z, nx = q.nx || 0, ny = q.ny || 0, nz = q.nz;
        if (q.ferro) { y += S.py + .075 - S.flette * x * x; z += S.zb; }
        else if (q.arto) {
            const ax = Math.abs(x), l1 = (ax - SP[0]) * Math.cos(A1) + (y - SP[1]) * Math.sin(A1), w1 = dolce((l1 + .1) / .16), r = S.a1 * w1, dx = ax - SP[0], dy = y - SP[1];
            const l2 = (ax - GO[0]) * Math.cos(A2) + (y - GO[1]) * Math.sin(A2), w2 = dolce((l2 + .05) / .1);
            const bx = SP[0] + dx * Math.cos(r) - dy * Math.sin(r), by = SP[1] + dx * Math.sin(r) + dy * Math.cos(r);
            let ex = ax - GO[0], ey = y - GO[1]; const oltre = l2 - L2; if (oltre > .02) { const f = .55; const lx = Math.cos(A2), ly = Math.sin(A2), lat = -ex * ly + ey * lx; const lungo = L2 + oltre * f; ex = lungo * lx - lat * ly * .62; ey = lungo * ly + lat * lx * .62; z *= 1.6; }
            const fx = S.gx + ex * Math.cos(S.a2) - ey * Math.sin(S.a2), fy = S.gy + ex * Math.sin(S.a2) + ey * Math.cos(S.a2);
            x = q.sg * da(bx, fx, w2); y = da(by, fy, w2); z += S.zb * lim(l1 / .5);
        }
        // il busto si piega appena in avanti; le gambe si piegano davvero, coi piedi fermi a terra
        if (q.ferro || q.y > ANCA + .1 || q.arto) { const h = y - ANCA; z += h * Math.sin(S.busto) * .55; y = ANCA + h * Math.cos(S.busto) - S.cala; }
        else {
            const w = dolce((ANCA + .1 - y) / .16), th = S.th * w, g = dolce((GIN + .05 - y) / .1), dy = y - ANCA;
            const cy = ANCA + dy * Math.cos(th) + z * Math.sin(th) * .8, cz = -dy * Math.sin(th) + z * Math.cos(th);   // coscia
            const kz = C1 * Math.sin(S.th), ky = ANCA - C1 * Math.cos(S.th), piede = y < CAV, d2 = (piede ? CAV : y) - GIN;
            let sy = ky + d2 * Math.cos(S.fi) - z * Math.sin(S.fi) * .5, sz = kz + d2 * Math.sin(S.fi) + z * Math.cos(S.fi);   // stinco
            if (piede) { sy = ky - C2 * Math.cos(S.fi) + (y - CAV); sz = z + (z > 0 ? .1 * (CAV - y) * 6 : 0); }
            x += q.sg * (.16 * Math.sin(S.th) * lim((ANCA - q.y) / C1) * (1 - .45 * g)) + q.sg * .05 * lim((ANCA - q.y) / C1);
            y = da(cy, sy, g) - S.cala; z = da(cz, sz, g);
        }
        if (q.gambe && S.forza > lim(.15 + (q.y + 1) * .5) * .9 || q.spinta && S.alza > .2 + .5 * Math.abs(q.x)) o.k = VERDE;
        y += S.hop; const X = x * S.ca + z * S.sa, Z = z * S.ca - x * S.sa;
        o.x = X * K; o.y = y * K - .07; o.z = Z * K; o.lx = X / .95; o.ly = y / 1.2;
        o.lu = q.ferro ? luce(nx * S.ca + nz * S.sa, ny, nz * S.ca - nx * S.sa) + .08 : .77 + .5 * (Math.abs(q.z) - .1) - (q.nz < 0 ? .1 : 0) + (q.m ? .04 : -.06);
    },
});
