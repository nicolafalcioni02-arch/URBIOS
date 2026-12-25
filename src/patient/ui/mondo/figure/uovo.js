// L'uovo di Pasqua: dondola, si crepa a zigzag, e spunta un pulcino di lime col guscio in testa che saluta con l'ala.
import { figura, tornio, palla, luce, sorte, dolce, tra, da, lim, molla, ombra, TERRA, GIRO, oro, VERDE, ONDA, GLICINE, LATTE } from './base.js';

const Y0 = TERRA + 1.2, SCHIUDE = 2.15, PASSO = 1.5, DENTI = 9, TESTA = .74;
const crepa = (a) => .06 + .1 * (Math.abs(((a / GIRO * DENTI) % 1 + 1) % 1 - .5) * 4 - 1);   // a che altezza passa la crepa, girando
const faccia = (x, y) => [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))];
const CORPO = [[faccia(-.36, .1), .1, ONDA, 0, 90], [faccia(.36, .1), .1, ONDA, 0, 90], [faccia(-.6, -.16), .1, GLICINE, 1, 50], [faccia(.6, -.16), .1, GLICINE, 1, 50]];   // occhi e guance: [dove, raggio, colore, luce, quante]
export const uovo = figura({
    nome: 'uovo', etichetta: 'Un uovo che si schiude: esce un pulcino', dura: 5.6, ciclo: [3.5, 3.5 + GIRO / PASSO], posa: 4.4, incl: .16, liscio: .4, dondolo: .06,
    punti: (n) => {
        const v = [];
        tornio(Math.round(n * .56), (u) => .97 * Math.sin(Math.PI * u) * (1 - .14 * Math.cos(Math.PI * u)), (u) => 1.22 * Math.cos(Math.PI * u)).forEach(([x, y, z, nx, ny, nz]) => {
            const a = Math.atan2(z, x), d = y - crepa(a), su = d > 0, onda = y + .5 + .07 * Math.sin(a * 8), fascia = Math.abs(onda) < .07 ? VERDE : Math.abs(onda + .22) < .05 || Math.abs(y - .62 - .05 * Math.sin(a * 8)) < .05 ? ONDA : 0;
            v.push({ guscio: su ? 1 : -1, x, y, z, nx, ny, nz, a, orlo: Math.abs(d) < .05, k: fascia, s: 1.12 });
        });
        palla(Math.round(n * .3)).forEach(([x, y, z]) => v.push({ corpo: 1, x, y: y * (y < 0 ? 1 : .96), z, nx: x, ny: y, nz: z, k: VERDE, s: 1.12 }));
        CORPO.forEach(([[x, y, z], r, k, lu, m]) => palla(m).forEach(([a, b, c]) => v.push({ corpo: 1, x: x + a * r, y: y + b * r * (lu ? .7 : 1.25), z: z + c * r * .5, nx: 0, ny: 0, nz: 0, k, fisso: lu, s: .95 })));
        [-.33, .39].forEach((x) => palla(8).forEach(([a, b, c]) => v.push({ corpo: 1, x: x + a * .02, y: .17 + b * .02, z: 1.0 + c * .01, nx: 0, ny: 0, nz: 0, k: LATTE, fisso: 1, s: .8 })));
        for (let i = 0; i < 130; i++) { const u = Math.sqrt((i + .5) / 130), a = i * oro; v.push({ corpo: 1, x: Math.cos(a) * u * .17, y: -.1 + Math.sin(a) * u * .1, z: .94 + (1 - u) * .27, nx: Math.cos(a) * .6, ny: Math.sin(a) * .8, nz: .5, k: ONDA, s: .95 }); }   // il becco
        [-1, 1].forEach((lato) => palla(Math.round(n * .03)).forEach(([x, y, z]) => v.push({ ala: lato, x: x * .3 + .24, y: y * .17 * (1.1 - x * .35), z: z * .08, nx: x * .4, ny: y, nz: z, k: VERDE, s: 1.05 })));
        while (v.length < n) { const i = v.length, a = sorte(i * 2.3) * GIRO; v.push({ scheggia: 1, a, x: Math.cos(a) * .9, y: crepa(a), z: Math.sin(a) * .9, f: .5 + sorte(i * 7.7), g: 1 + 1.3 * sorte(i * 5.1), k: i % 3 ? 0 : LATTE, s: .6 + .5 * sorte(i * 3.9) }); }
        return v;
    },
    prima: (S, c, t) => {
        const e = c - SCHIUDE, trema = (a, b, f) => Math.sin(Math.PI * tra(c, a, b)) * Math.sin((c - a) * f);
        S.gira = .16 * trema(.8, 1.35, 15) + .2 * trema(1.5, 2.12, 19) + .05 * molla(e, 3, 9); S.cg = Math.cos(S.gira); S.sg = Math.sin(S.gira);
        S.crepa = tra(c, 1.05, 1.95) * Math.PI * 1.1;
        const w = dolce(e / .38), giu = .035 * Math.sin(c * PASSO * 2) * dolce(tra(c, 2.8, 3.3));
        S.su = da(-.22, .36, w) + .22 * molla(e - .16, 4.5, 11) * w + giu; S.r = TESTA * da(.8, 1, w);
        S.guarda = .42 * Math.sin((c - 3.5) * PASSO) * dolce(tra(c, 2.8, 3.5)); S.cv = Math.cos(S.guarda); S.sv = Math.sin(S.guarda);
        // il guscio salta, resta in aria un momento e gli cade in testa, un po' storto
        S.volo = Math.sin(Math.PI * tra(e, 0, .85)) * .24; S.w = w; S.inclina = -.2 * w - .25 * molla(e - .8, 4, 11) - .06 * Math.sin((c - 3.5) * PASSO) * dolce(tra(c, 2.8, 3.5)); S.ci = Math.cos(S.inclina); S.si = Math.sin(S.inclina);
        S.batti = Math.max(0, dolce(tra(e, .45, .75))); S.ombre = [ombra(-S.gira * .5, 0, 1.1, .34)]; S.t = t;
    },
    muovi: (o, q, S, c) => {
        const e = c - SCHIUDE; let x = q.x, y = q.y, z = q.z;
        if (q.scheggia) { const k = Math.max(0, e); o.x = q.x + Math.cos(q.a) * q.f * k * .55; o.y = Y0 + q.y + q.g * k - 2.6 * k * k; o.z = q.z + Math.sin(q.a) * q.f * k * .5; o.s = q.s * lim(e * 14) * (1 - tra(k, .5, .95)); o.subito = c > 1; return; }
        if (q.guscio) {
            o.lx = q.x; o.ly = q.y / 1.2; o.lu = luce(q.nx, q.ny, q.nz);
            const aperta = S.crepa - Math.abs(Math.atan2(Math.sin(q.a - Math.PI / 2), Math.cos(q.a - Math.PI / 2)));   // si parte davanti e si corre fin dietro
            if (q.orlo) o.lime = dolce(aperta * 3) * (1 - dolce(tra(e, .1, .6)));
            if (q.guscio > 0) { y += .035 * dolce(aperta * 3); const r = da(1, .84, S.w), h = y - .06, X = x * r * S.ci - h * r * S.si, H = x * r * S.si + h * r * S.ci; x = X + .05 * S.w; z *= r; y = da(.06, S.su + TESTA * .5, S.w) + H + S.volo; }
        } else {
            let nx = q.nx, nz = q.nz; o.s = q.s * lim(S.w * 6);   // finché è chiuso non si vede: tra una sferetta e l'altra del guscio trasparirebbe
            if (q.ala) {   // le ali: una saluta, l'altra sta sul bordo
                const a = (q.ala > 0 ? .75 + .45 * Math.sin((c - 3.5) * PASSO * 6) : -.1 + .1 * Math.sin((c - 3.5) * PASSO * 2)) * S.batti, l = da(.1, 1, S.batti), X = (q.x * Math.cos(a) - q.y * Math.sin(a)) * l, Y = (q.x * Math.sin(a) + q.y * Math.cos(a)) * l;
                x = q.ala * (.62 * S.r / TESTA + X); y = S.su - .02 + Y; z = q.z * l + .12; nx *= q.ala; o.s = q.s * lim(S.batti * 3);
            } else { x = (q.x * S.cv + q.z * S.sv) * S.r; z = (q.z * S.cv - q.x * S.sv) * S.r; y = S.su + q.y * S.r; const a = nx; nx = a * S.cv + nz * S.sv; nz = nz * S.cv - a * S.sv; }
            o.lu = q.fisso ?? luce(nx, q.ny, nz) + .1;
        }
        const h = y + 1.2; o.x = x * S.cg - h * S.sg; o.y = TERRA + x * S.sg + h * S.cg; o.z = z;
    },
});
