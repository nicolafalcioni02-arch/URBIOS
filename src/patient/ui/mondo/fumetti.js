// La forma dei «Messaggi»: due fumetti di biglie, quello che arriva (scuro) e quello che parte (lime). Stesso formato di forme.js.
import { INK, LIME, LIMA2, LILLA, CHIARO } from './forme.js';

const P = (x, y, z, c, s = 1, extra) => ({ x, y, z, c, s, ...extra });
const PASSO = .078;

// un fumetto: cuscino di biglie a nido d'ape, il bordo a filo con il suo colore e la codina in basso
const fumetto = (v, { cx, cy, lx, ly, r, z, colore, bordo, coda, chi }) => {
    const dentro = (x, y) => Math.hypot(Math.max(Math.abs(x) - (lx - r), 0), Math.max(Math.abs(y) - (ly - r), 0)) <= r;
    const gonfio = (x, y) => z + .2 * Math.sqrt(Math.max(0, 1 - (x / lx) ** 2)) * Math.sqrt(Math.max(0, 1 - (y / ly) ** 2));
    const metti = (x, y, c, s, zz = gonfio(x, y)) => v.push(P(cx + x, cy + y, zz, c, s * (.94 + Math.random() * .12), { chi }));
    for (let riga = 0, y = -ly; y <= ly; riga++, y += PASSO * .866) {
        for (let x = -lx + (riga % 2) * PASSO / 2; x <= lx; x += PASSO) if (dentro(x, y)) metti(x, y, colore, 1.42);
    }
    // il bordo: quattro lati dritti e quattro angoli, a passo costante
    const ax = lx - r, ay = ly - r, punti = (n, f) => { for (let i = 0; i < n; i++) metti(...f(i / n), bordo, 1.75, z); };
    const lato = (lungo) => Math.max(2, Math.round(lungo / (PASSO * .85)));
    punti(lato(2 * ax), (h) => [-ax + 2 * ax * h, ly]);
    punti(lato(2 * ax), (h) => [ax - 2 * ax * h, -ly]);
    punti(lato(2 * ay), (h) => [lx, ay - 2 * ay * h]);
    punti(lato(2 * ay), (h) => [-lx, -ay + 2 * ay * h]);
    [[ax, ay, 0], [-ax, ay, 1], [-ax, -ay, 2], [ax, -ay, 3]].forEach(([x, y, q]) => punti(lato(r * Math.PI / 2), (h) => [x + r * Math.cos((q + h) * Math.PI / 2), y + r * Math.sin((q + h) * Math.PI / 2)]));
    // la codina: un triangolo che si stringe verso il basso, dalla parte di chi parla
    for (let k = 1; k <= 5; k++) {
        const h = k / 5, mezzo = coda * (lx - r - .05 + h * .2), largo = .16 * (1 - h);
        for (let x = -largo; x <= largo + .001; x += PASSO) metti(mezzo + x, -ly - h * .3, colore, 1.5 - h * .5, z);
    }
};

export const fumetti = (n) => {
    const v = [];
    fumetto(v, { cx: -.3, cy: .42, lx: .9, ly: .48, r: .3, z: -.12, colore: INK, bordo: LIME, coda: -1, chi: 1 });
    fumetto(v, { cx: .36, cy: -.46, lx: .82, ly: .42, r: .3, z: .16, colore: LIME, bordo: LIMA2, coda: 1, chi: 2 });
    // i tre puntini di chi sta scrivendo: tante sferette nello stesso posto, se ne vede una grande e liscia
    const ognuno = Math.max(1, Math.floor((n - v.length) / 6));
    [[-.3, .42, .14, CHIARO, 1], [.36, -.46, .42, LILLA, 2]].forEach(([cx, cy, z, c, chi]) => {
        for (let k = 0; k < 3; k++) for (let i = 0; i < ognuno; i++) v.push(P(cx + (k - 1) * .3, cy, z + .16, chi === 2 ? INK : c, 3.1, { chi, dito: k }));
    });
    const pieni = v.length;
    while (v.length < n) v.push({ ...v[v.length % pieni] });
    return {
        punti: v.slice(0, n), margine: 1.12, incl: .1, fermo: true,
        vivi: (t, i, p, o) => {
            // i due fumetti galleggiano in controtempo; i puntini saltano uno dopo l'altro, prima uno poi l'altro
            const su = Math.sin(t * 1.5 + (p.chi === 2 ? Math.PI : 0)) * .045;
            o.x = p.x; o.y = p.y + su; o.z = p.z;
            if (p.dito !== undefined) {
                const turno = (t * .55 + (p.chi === 2 ? .5 : 0)) % 1, salto = turno < .5 ? Math.max(0, Math.sin(turno * 2 * Math.PI * 2 - p.dito * .8)) : 0;
                o.y += salto * .09; o.s = p.s * (1 + salto * .12);
            }
        },
    };
};
