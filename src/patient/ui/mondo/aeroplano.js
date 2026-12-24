// Le forme dell'invio al professionista: l'aeroplanino di carta con la sua scia, e la spunta di «Fatto!».
// Stesso formato di forme.js.
import { INK, LIME, LIMA2, LILLA, CHIARO } from './forme.js';

const P = (x, y, z, c, s = 1, extra) => ({ x, y, z, c, s, ...extra });
const piu = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// Il volo: `u` sono i secondi passati dal via. Li conta la schermata, solo mentre si vede (se si passa a WhatsApp, aspetta).
export const volo = { u: 0 };

// come è messo l'aereo: piegato su un fianco (si vede il dorso), punta in alto a destra e un poco lontano
const FIANCO = .92, VIA = .34, SALITA = .62;
const gira = ([x, y, z]) => {
    const y1 = y * Math.cos(FIANCO) - z * Math.sin(FIANCO), z1 = y * Math.sin(FIANCO) + z * Math.cos(FIANCO);
    const x2 = x * Math.cos(VIA) + z1 * Math.sin(VIA), z2 = z1 * Math.cos(VIA) - x * Math.sin(VIA);
    return [x2 * Math.cos(SALITA) - y1 * Math.sin(SALITA), x2 * Math.sin(SALITA) + y1 * Math.cos(SALITA), z2];
};
const AVANTI = gira([1, 0, 0]);

// un foglio triangolare di biglie ben in fila (a nido d'ape, come la tazza), appena bombato così prende la luce.
// Il bordo da A a B è una fila a parte, con il suo colore: è quello che disegna la sagoma.
const PASSO = .076;
const lembo = (v, A, B, C, colore, bordo, { gonfio = 0, sotto = 0 } = {}) => {
    const meno = (p, q) => p.map((x, k) => x - q[k]), lun = (p) => Math.hypot(...p), dentro = (p, q) => p.reduce((t, x, k) => t + x * q[k], 0);
    const u = meno(B, A), lu = lun(u), eu = u.map((x) => x / lu), ac = meno(C, A), avanti = dentro(ac, eu), su = lun(piu(ac, eu, -avanti));
    const metti = (b, c, colo, s) => {
        const a = 1 - b - c, q = [0, 1, 2].map((k) => A[k] * a + B[k] * b + C[k] * c);
        q[1] += gonfio * (b * c + a * b + a * c);
        const [x, y, z] = gira(q);
        v.push(P(x, y, z, colo, s * (.94 + Math.random() * .12), { aereo: 1 }));
        if (sotto) { const [x1, y1, z1] = gira([q[0], q[1] - sotto, q[2]]); v.push(P(x1, y1, z1, colo, s, { aereo: 1 })); }
    };
    for (let r = 1; r * PASSO * .866 <= su; r++) {
        const c = r * PASSO * .866 / su;
        for (let x = avanti * c + (r % 2) * PASSO / 2; x <= avanti * c + lu * (1 - c) + .01; x += PASSO) metti((x - avanti * c) / lu, c, colore, 1.45);
    }
    const passi = Math.round(lu / (PASSO * .85));
    for (let i = 0; i <= passi; i++) metti(i / passi, 0, bordo, 1.7);
};

const PUNTA = [1.35, 0, 0];

export const aeroplano = (n) => {
    const v = [];
    // ala lontana lime, ala vicina scura con il bordo lime, in mezzo la piega lilla aperta a V: tre piani che si leggono subito
    lembo(v, PUNTA, [-1.08, .2, -1.02], [-.68, 0, -.2], LIME, LIMA2, { gonfio: .22, sotto: .07 });
    lembo(v, PUNTA, [-1.08, .2, 1.02], [-.68, 0, .2], INK, LIME, { gonfio: .22, sotto: .07 });
    lembo(v, PUNTA, [-.64, -.34, 0], [-.7, 0, -.2], LILLA, CHIARO);
    lembo(v, PUNTA, [-.64, -.34, 0], [-.7, 0, .2], LILLA, LILLA);
    // la scia: una fila di bollicine sempre più piccole, con un giro su se stessa, che scorre all'indietro.
    // Ognuna è fatta di tante sferette nello stesso punto: se ne vede una sola, grande e liscia.
    const coda = gira([-.86, -.14, 0]), BOLLE = 15, ognuna = Math.max(1, Math.floor((n - v.length) / BOLLE));
    // il posto di una bollicina lungo la scia (h da 0, alla coda, a 1, in fondo)
    const lungo = (h) => {
        const g = Math.max(0, Math.min(1, (h - .2) / .6)) * Math.PI * 2;
        return [coda[0] - .86 * h + .25 * Math.sin(g), coda[1] - .72 * h - .2 * (1 - Math.cos(g)), coda[2]];
    };
    const grande = (h) => 3 * (1 - h * .7);
    for (let k = 0; k < BOLLE; k++) for (let i = 0; i < ognuna; i++) {
        const h = k / BOLLE, [x, y, z] = lungo(h);
        v.push(P(x, y, z, k % 4 === 2 ? LIME : k % 2 ? CHIARO : LILLA, grande(h), { bolla: h }));
    }
    const pieni = v.length;
    while (v.length < n) v.push({ ...v[v.length % pieni] });
    return {
        punti: v.slice(0, n), margine: 1.1, incl: .1, fermo: true,
        vivi: (t, i, p, o) => {
            // il volo: una piccola rincorsa all'indietro, poi parte e si allontana
            const u = volo.u, rincorsa = u > 0 && u < .34 ? -.22 * Math.sin(u / .34 * Math.PI) : 0, spinta = Math.max(0, (u - .3) / .95);
            const via = rincorsa + 8 * spinta ** 2.4, dy = Math.sin(t * 1.7) * .055;
            if (p.bolla !== undefined) {
                const h = (p.bolla + t * .05) % 1, q = lungo(h), k = 1 - h;   // in testa la scia segue l'aereo, in fondo resta
                o.x = q[0] + AVANTI[0] * via * k * k; o.y = q[1] + AVANTI[1] * via * k * k + dy * k; o.z = q[2];
                o.s = grande(h) * Math.min(1, h * 9) * Math.max(0, 1 - spinta); o.scatto = h < .03;
            } else {
                o.x = p.x + AVANTI[0] * via; o.y = p.y + AVANTI[1] * via + dy; o.z = p.z + AVANTI[2] * via * .55;
                o.s = p.s * Math.max(0, 1 - spinta * spinta * .6);
            }
            if (u > 0) o.scatto = true;
        },
    };
};

// «Fatto!»: la spunta dentro un anello, piena e tonda; un'onda gira sull'anello
export const spunta = (n) => {
    const v = [], oro = Math.PI * (3 - Math.sqrt(5));
    const anello = Math.round(n * .46), R = 1.16;
    for (let i = 0; i < anello; i++) {
        const a = (i + .5) / anello * Math.PI * 2, b = i * oro, r = .095;
        v.push(P(Math.cos(a) * (R + Math.cos(b) * r), Math.sin(a) * (R + Math.cos(b) * r), Math.sin(b) * r, INK, 1.05, { giro: a }));
    }
    // il segno: due tratti a tubo, con le estremità tonde
    const tratti = [[[-.6, .03, 0], [-.16, -.42, 0]], [[-.16, -.42, 0], [.66, .46, 0]]];
    const lunghi = tratti.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1])), tot = lunghi[0] + lunghi[1], resto = n - anello;
    tratti.forEach(([a, b], k) => {
        const m = k ? resto - Math.round(resto * lunghi[0] / tot) : Math.round(resto * lunghi[0] / tot), r = .19;
        const d = [(b[0] - a[0]) / lunghi[k], (b[1] - a[1]) / lunghi[k], 0], lato = [-d[1], d[0], 0];
        for (let i = 0; i < m; i++) {
            const h = (i + .5) / m, f = i * oro;
            const lungo = -r + h * (lunghi[k] + 2 * r), fuori = lungo < 0 ? -lungo : lungo > lunghi[k] ? lungo - lunghi[k] : 0;
            const rr = Math.sqrt(Math.max(.001, r * r - fuori * fuori));
            const q = piu(piu(a, d, lungo), lato, Math.cos(f) * rr);
            v.push(P(q[0], q[1], Math.sin(f) * rr, Math.cos(f) * lato[1] < -.45 ? LIMA2 : LIME, 1.08, { segno: 1 }));
        }
    });
    return {
        punti: v.slice(0, n), margine: 1.08, incl: .06, fermo: true,
        vivi: (t, i, p, o) => {
            if (p.giro !== undefined) {
                const onda = Math.pow(Math.max(0, Math.cos(p.giro + t * 2.2)), 14);
                o.s = p.s * (1 + onda * .7); o.c = onda > .45 ? LIME : p.c;
            } else o.z = p.z + Math.sin(t * 2.4 - p.x * 2.5) * .05;
        },
    };
};
