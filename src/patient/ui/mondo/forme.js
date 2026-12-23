// Le forme del mondo di bollicine. Ogni forma è {punti, vivi?, margine, incl, fermo}:
//  punti  N sferette {x,y,z, c, s} (y in alto, z verso chi guarda, raggio ~1)
//  vivi   sposta o ricolora la sferetta nel tempo (liquido, vapore, battito)
//  margine  aria intorno quando il motore la adatta al palco (di base 1.06)
//  incl   inclinazione della vista · fermo  dondola di fronte invece di girare
import DATA from '../bodyData.js';

export const INK = [0.10, 0.105, 0.125], LIME = [0.82, 0.97, 0.16], LIMA2 = [0.62, 0.80, 0.02], LILLA = [0.68, 0.63, 0.97], CHIARO = [0.93, 0.92, 0.99];

const caso = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const P = (x, y, z, c, s = 1, extra) => ({ x, y, z, c, s, ...extra });
const oro = Math.PI * (3 - Math.sqrt(5));
const fib = (i, n) => { const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * oro; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
// completa (o sfoltisce) fino a N, così ogni sferetta ha sempre una destinazione
const aN = (v, n) => {
    for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; }
    if (v.length >= n) return v.slice(0, n);
    const out = v.slice();
    while (out.length < n) { const a = v[out.length % v.length]; out.push({ ...a, x: a.x + caso(-.008, .008), y: a.y + caso(-.008, .008), s: a.s * .7 }); }
    return out;
};

/* ---- la sfera di URBIOS: nera, con dentro il liquido lime che sale con la giornata ---- */
// `liquido.livello` (0..1) è il bersaglio: il pelo ci arriva piano, così si vede salire.
export const liquido = { livello: .3, ora: .08 };
export const sfera = (n) => {
    const v = [];
    for (let i = 0; i < n; i++) { const [x, y, z] = fib(i, n); v.push(P(x, y, z, INK, caso(.8, 1.15))); }
    return {
        punti: v, margine: 1.22, incl: .08,
        battito: (t, dt) => { liquido.ora += (liquido.livello - liquido.ora) * Math.min(1, .022 * dt); },
        vivi: (t, i, p, o) => {
            const m = 1 + .07 * Math.sin(p.x * 3.1 + t * 1.3) * Math.sin(p.y * 2.7 - t) + .05 * Math.sin(p.z * 4.2 + t * 1.9);
            o.x = p.x * m; o.y = p.y * m; o.z = p.z * m;
            const pelo = liquido.ora * 2 - 1 + .09 * Math.sin(p.x * 3.4 + t * 2.4) + .06 * Math.sin(p.z * 5 - t * 3.1);
            const d = pelo - p.y;
            o.c = d > .025 ? LIME : d > -.025 ? CHIARO : INK;
            o.s = d > -.025 && d < .025 ? p.s * 1.5 : p.s;
        },
    };
};

/* ---- tazza con vapore (colazione) ---- */
export const tazza = (n) => {
    const v = [];
    const r = (y) => .56 + .12 * ((y + .7) / 1.05);
    for (let i = 0, M = Math.round(n * .46); i < M; i++) { const a = i * oro, y = -.7 + 1.05 * (i + .5) / M; v.push(P(Math.cos(a) * r(y), y, Math.sin(a) * r(y), y > .24 ? LIME : INK, 1.08)); }
    for (let i = 0; i < n * .09; i++) { const a = caso(Math.PI * 2), d = Math.sqrt(Math.random()) * .64; v.push(P(Math.cos(a) * d, .26, Math.sin(a) * d, LIMA2, 1.2, { onda: 1 })); }
    for (let i = 0; i < n * .09; i++) { const a = caso(-1.6, 1.6), b = caso(Math.PI * 2); v.push(P(.64 + Math.cos(a) * (.32 + Math.cos(b) * .065), -.18 + Math.sin(a) * (.32 + Math.cos(b) * .065), Math.sin(b) * .065, INK)); }
    for (let i = 0, M = Math.round(n * .2); i < M; i++) { const a = i * oro, d = Math.sqrt(.36 + (i + .5) / M * .96); v.push(P(Math.cos(a) * d, -.8 + (d - .6) * .12, Math.sin(a) * d, d > 1.08 ? INK : LILLA)); }
    for (let i = 0; i < n * .2; i++) { const col = i % 3; v.push(P((col - 1) * .26, caso(1.05), 0, LILLA, caso(.5, 1.1), { vapore: col, fase: Math.random() })); }
    return {
        punti: aN(v, n), incl: .24, fermo: true,
        vivi: (t, i, p, o) => {
            if (p.onda) o.y = p.y + .025 * Math.sin(Math.hypot(p.x, p.z) * 16 - t * 4);
            else if (p.vapore !== undefined) {
                const h = (p.fase + t * .22) % 1;
                o.x = p.x + Math.sin(h * 7 + p.vapore * 2 + t) * .13 * h + Math.cos(i) * .06 * h;
                o.y = .34 + h * 1.05; o.z = Math.cos(h * 6 + p.vapore + t) * .13 * h + Math.sin(i) * .05;
                o.s = p.s * Math.sin(h * Math.PI) * 1.25; o.c = h > .55 ? CHIARO : LILLA; o.scatto = h < .06;
            }
        },
    };
};

/* ---- ciotola piena (pranzo) ---- */
export const ciotola = (n) => {
    const v = [];
    for (let i = 0, M = Math.round(n * .46); i < M; i++) { const [x, y, z] = fib(M + i, M * 2); v.push(P(x * 1.08, y * .85 - .02, z * 1.08, INK, 1.12)); }
    for (let i = 0; i < n * .08; i++) { const a = caso(Math.PI * 2), d = caso(1.06, 1.14); v.push(P(Math.cos(a) * d, caso(-.03, .04), Math.sin(a) * d, LIME, 1.15)); }
    const mucchi = [[-.45, .05, .2, .5, LIME], [.42, .08, .18, .46, LILLA], [.02, .14, -.42, .52, CHIARO], [.04, .02, .5, .34, LIMA2]];
    const tot = mucchi.reduce((a, m) => a + m[3], 0);
    mucchi.forEach(([cx, cy, cz, r, c], k) => { for (let i = 0; i < n * .47 * r / tot; i++) { const [x, y, z] = fib(Math.floor(caso(n)), n); v.push(P(cx + x * r, cy + Math.abs(y) * r * .72, cz + z * r, c, caso(.9, 1.5), { cibo: k })); } });
    return { punti: aN(v, n), incl: .55, fermo: true, vivi: (t, i, p, o) => { if (p.cibo !== undefined) o.y = p.y + Math.max(0, Math.sin(t * 1.8 - p.cibo * 1.6)) * .09; } };
};

/* ---- mela (spuntino) ---- */
export const mela = (n) => {
    const v = [];
    for (let i = 0; i < n * .9; i++) {
        const [x, y, z] = fib(i, Math.ceil(n * .9));
        const k = 1 + .1 * (1 - Math.abs(y)) - .24 * Math.pow(Math.abs(y), 6);
        v.push(P(x * k, y * .92 * k - .1, z * k, x * .6 + y * .8 > .55 ? CHIARO : LIME, caso(.85, 1.15)));
    }
    for (let i = 0; i < n * .03; i++) { const h = Math.random(); v.push(P(h * h * .16 + caso(-.02, .02), .6 + h * .42, caso(-.02, .02), INK, 1.3)); }
    for (let i = 0; i < n * .07; i++) { const a = caso(Math.PI * 2), d = Math.sqrt(Math.random()), x = d * Math.cos(a) * .3, y = d * Math.sin(a) * .13; v.push(P(.38 + x * .87 - y * .5, .9 + x * .5 + y * .87, x * .35, LILLA)); }
    return { punti: aN(v, n), incl: .15, fermo: true, vivi: (t, i, p, o) => { const b = 1 + .02 * Math.sin(t * 2.2); o.x = p.x * b; o.y = p.y * b; o.z = p.z * b; } };
};

/* ---- falce di luna con stelle (cena) ---- */
export const luna = (n) => {
    const v = [];
    while (v.length < n * .9) {
        const x = caso(-1, 1), y = caso(-1, 1);
        if (x * x + y * y > 1 || (x - .46) ** 2 + (y - .2) ** 2 < .7) continue;
        const spess = .34 * Math.sqrt(Math.max(0, 1 - (x * x + y * y))) + .03;
        const cratere = Math.hypot(x + .62, y - .1) < .13 || Math.hypot(x + .3, y + .62) < .1;
        v.push(P(x, y, (v.length % 2 ? 1 : -1) * spess * caso(.85, 1), cratere ? INK : LILLA));
    }
    const stelle = [[.55, .7, .1], [.78, .05, -.3], [.35, -.55, .4], [.9, -.6, 0], [.2, .35, -.5]];
    let k = 0;
    while (v.length < n) { const s = stelle[k % stelle.length], braccio = k % 4, d = caso(.13); v.push(P(s[0] + [d, -d, 0, 0][braccio], s[1] + [0, 0, d, -d][braccio], s[2], LIMA2, 1.3 - d * 5, { stella: k % stelle.length })); k++; }
    return { punti: aN(v, n), incl: 0, fermo: true, vivi: (t, i, p, o) => { if (p.stella !== undefined) o.s = p.s * (.5 + Math.abs(Math.sin(t * 1.7 + p.stella * 1.9))); } };
};

/* ---- il corpo, davanti e dietro, con i muscoli del giorno accesi ---- */
const KEY = { chest: 'chest', abs: 'abs', obliques: 'abs', biceps: 'biceps', triceps: 'triceps', forearm: 'forearms', deltoids: 'shoulders', trapezius: 'traps', 'upper-back': 'lats', 'lower-back': 'lower', gluteal: 'glutes', hamstring: 'hams', quadriceps: 'quads', adductors: 'quads', calves: 'calves', tibialis: 'calves' };

// dalla figura SVG ai punti: per ognuno si ricorda il muscolo. Si calcola una volta sola per figura.
const gia = new Map();
const campiona = (fig, verso) => {
    if (gia.has(fig)) return gia.get(fig);
    const [vx, vy, vw, vh] = fig.vb.split(/\s+/).map(Number), H = 420, k = H / vh, W = Math.ceil(vw * k);
    const tela = document.createElement('canvas'); tela.width = W; tela.height = H;
    const g = tela.getContext('2d', { willReadFrequently: true });
    g.setTransform(k, 0, 0, k, -vx * k, -vy * k);
    g.fillStyle = '#000'; g.fill(new Path2D(fig.outline)); fig.parts.forEach((p) => p.d.forEach((d) => g.fill(new Path2D(d))));
    const zone = fig.parts.filter((p) => KEY[p.slug]).flatMap((p) => p.d.map((d) => [KEY[p.slug], new Path2D(d)]));
    // di che muscolo è il punto: si prova anche poco intorno, così le fessure tra i fasci non restano nere
    const muscolo = (x, y) => { for (const [ox, oy] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const z = zone.find(([, path]) => g.isPointInPath(path, x + ox, y + oy)); if (z) return z[0]; } return undefined; };
    const px = g.getImageData(0, 0, W, H).data, dentro = (x, y) => x >= 0 && y >= 0 && x < W && y < H && px[(y * W + x) * 4 + 3] > 120;
    // distanza dal bordo (due passate): dà il volume al corpo
    const dist = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dentro(x, y)) dist[y * W + x] = Math.min((dist[y * W + x - 1] || 0), (dist[(y - 1) * W + x] || 0)) + 1;
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) if (dentro(x, y)) dist[y * W + x] = Math.min(dist[y * W + x], (dist[y * W + x + 1] || 0) + 1, (dist[(y + 1) * W + x] || 0) + 1);
    const out = [];
    for (let y = 0; y < H; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < W; x += 4) {
        if (!dentro(x, y)) continue;
        const s = 2.75 / H, z = Math.min(.17, Math.sqrt(dist[y * W + x] * 2 * s * .1)) * verso;
        out.push({ x: (x - W / 2) * s * verso, y: (H / 2 - y) * s, z, m: muscolo(x, y) });
    }
    gia.set(fig, out);
    return out;
};
// `serie` = serie per muscolo del giorno: pieno = principali, lime scuro = di supporto, nero = a riposo
export const corpo = (n, serie = {}, donna = false) => {
    const max = Math.max(1, ...Object.values(serie));
    const quanto = (m) => { const v = (m && serie[m]) || 0; return !v ? 0 : v / max >= .45 ? 1 : .5; };
    const v = [...campiona(DATA[donna ? 'ff' : 'mf'], 1), ...campiona(DATA[donna ? 'fb' : 'mb'], -1)].map((p) => {
        const q = quanto(p.m);
        return P(p.x, p.y, p.z, q === 1 ? LIME : q ? LIMA2 : INK, q ? 1.05 : .82, { oggi: q });
    });
    return {
        punti: aN(v, n), incl: .08, fermo: true,
        vivi: (t, i, p, o) => {
            if (!p.oggi) return;
            const onda = Math.pow(Math.max(0, Math.sin(t * 2.6 + p.y * 3.2)), 8) * p.oggi;
            o.z = p.z + Math.sign(p.z || 1) * onda * .09; o.s = p.s * (1 + onda * .7); o.c = onda > .6 ? CHIARO : p.c;
        },
    };
};

/* ---- scritte e numeri: lettere piene, con lo spessore lime ---- */
export const scritta = (n, testo) => {
    const righe = String(testo).split('\n').filter(Boolean);   // il nome completo sta su due righe
    const W = 640, H = righe.length > 1 ? 420 : 260, tela = document.createElement('canvas'); tela.width = W; tela.height = H;
    const g = tela.getContext('2d', { willReadFrequently: true });
    const font = (s) => `800 ${s}px -apple-system, "SF Pro Display", "Helvetica Neue", Arial`;
    g.font = font(196);
    const size = Math.min(196, 196 * 580 / Math.max(1, ...righe.map((r) => g.measureText(r).width)));
    g.font = font(size); g.textAlign = 'center'; g.textBaseline = 'middle';
    righe.forEach((r, i) => g.fillText(r, W / 2, H / 2 + 8 + (i - (righe.length - 1) / 2) * size * 1.02));
    const px = g.getImageData(0, 0, W, H).data, pieni = [], passo = size < 140 ? 4 : 5;
    for (let y = 0; y < H; y += passo) for (let x = 0; x < W; x += passo) if (px[(y * W + x) * 4 + 3] > 120) pieni.push([(x - W / 2) / 178, (H / 2 - y) / 178]);
    if (!pieni.length) return sfera(n);
    const v = [], strati = pieni.length * 3 > n * 1.15 ? [0.08, -0.08] : [.14, 0, -.14];
    pieni.forEach(([x, y]) => strati.forEach((z, k) => v.push(P(x, y, z, k ? LIME : INK, k ? .95 : 1))));
    return { punti: aN(v, n), margine: 1.1, incl: .08, fermo: true, vivi: (t, i, p, o) => { o.y = p.y + Math.sin(t * 2 + p.x * 3) * .025; } };
};

export const chiaveCorpo = (serie, donna) => 'corpo:' + (donna ? 'f' : 'm') + Object.entries(serie).map((x) => x.join()).join();
