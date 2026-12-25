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

// Le sferette dentro un disegno (canvas), a nido d'ape; quelle di bordo si mettono in fila lungo il contorno, tutte alla
// stessa distanza: così lettere e curve hanno l'orlo liscio. Al massimo `massimo`, mai più fitte di `minimo` pixel
export const ordinate = (g, W, H, massimo, minimo = 0) => {
    const px = g.getImageData(0, 0, W, H).data, d = new Float32Array(W * H), D = Math.SQRT2; let pieni = 0;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const k = y * W + x, v = px[k * 4 + 3] / 255; if (v > .5) { pieni++; d[k] = Math.min(d[k - 1] + 1, d[k - W] + 1, d[k - W - 1] + D, d[k - W + 1] + D, 1e4); } else d[k] = 0; }
    for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const k = y * W + x; if (d[k]) d[k] = Math.min(d[k], d[k + 1] + 1, d[k + W] + 1, d[k + W + 1] + D, d[k + W - 1] + D); }
    const a = (x, y) => { const i = Math.min(W - 2, Math.max(0, Math.floor(x))), j = Math.min(H - 2, Math.max(0, Math.floor(y))), u = x - i, v = y - j, k = j * W + i; return (d[k] * (1 - u) + d[k + 1] * u) * (1 - v) + (d[k + W] * (1 - u) + d[k + W + 1] * u) * v; };
    const passo = Math.max(minimo, Math.sqrt(pieni / massimo * 1.155)), punti = [], griglia = new Map(), orlo = passo * .52, lato = passo * .74;
    const libero = (x, y) => { const i = Math.floor(x / lato), j = Math.floor(y / lato); for (let m = -1; m <= 1; m++) for (let n = -1; n <= 1; n++) { const q = griglia.get((j + m) * 9999 + i + n); if (q && Math.hypot(q[0] - x, q[1] - y) < lato) return false; } griglia.set(j * 9999 + i, [x, y]); return true; };
    const interni = [];
    for (let y = 0, k = 0; y < H; y += passo * .866, k++) for (let x = (k % 2) * passo / 2; x < W; x += passo) {
        let q = [x, y], v = a(x, y); if (v < .3) continue;
        if (v > passo * 1.05) { interni.push(q); continue; }
        for (let n = 0; n < 4; n++) { const gx = a(q[0] + 1.5, q[1]) - a(q[0] - 1.5, q[1]), gy = a(q[0], q[1] + 1.5) - a(q[0], q[1] - 1.5), l = Math.hypot(gx, gy); if (l < .4) break; q = [q[0] + gx / l * (orlo - v), q[1] + gy / l * (orlo - v)]; v = a(q[0], q[1]); }
        if (libero(q[0], q[1])) punti.push(q);
    }
    interni.forEach((q) => { if (libero(q[0], q[1])) punti.push(q); });
    return { punti, passo, fondo: a };   // `fondo(x, y)`: quanto si è lontani dal bordo
};

/* ---- quando URBIOS parla: lei resta, e una parte delle sue sferette esce a scrivere la frase ---- */
// i punti della scritta, centrati nello zero, radi quanto le sferette della sfera: {punti: [x, y, ordine di lettura 0..1], alto}
const lettere = (testo, massimo) => {
    const righe = [];   // si va a capo spesso: parole grandi, che si leggono anche fatte di palline
    for (const p of String(testo).replace(/-/g, '- ').split(/\s+/).filter(Boolean)) {
        const u = righe[righe.length - 1];
        if (u && (u + ' ' + p).length <= 9) righe[righe.length - 1] = u + ' ' + p; else righe.push(p);
    }
    const tela = document.createElement('canvas'), g = tela.getContext('2d', { willReadFrequently: true });
    const font = (s) => `700 ${s}px -apple-system, "SF Pro Display", "Helvetica Neue", Arial`;
    g.font = font(170);
    // lettere staccate, una per una (`letterSpacing` del canvas su iPhone non c'è): se no «iii!!!» si impasta
    const aria = .085, larga = (r, s) => [...r].reduce((t, l) => t + g.measureText(l).width, 0) + ([...r].length - 1) * s * aria;
    // mai più grandi di «Come va??», anche le frasi corte
    const size = Math.min(170, 170 * 610 / Math.max(...[...righe, 'Come va??'].map((r) => larga(r, 170))));
    const W = 640, H = Math.ceil(righe.length * size * 1.06 + size * .3); tela.width = W; tela.height = H;
    g.font = font(size); g.textBaseline = 'middle';
    righe.forEach((r, i) => {
        let x = W / 2 - larga(r, size) / 2;
        for (const l of r) { g.fillText(l, x, H / 2 + (i - (righe.length - 1) / 2) * size * 1.06); x += g.measureText(l).width + size * aria; }
    });
    const { punti: dentro, passo } = ordinate(g, W, H, massimo, 3.5), riga = (y) => Math.min(righe.length - 1, Math.max(0, Math.round((y - H / 2) / (size * 1.06) + (righe.length - 1) / 2)));
    const punti = dentro.map(([x, y]) => [(x - W / 2) / 188, (H / 2 - y) / 188, (riga(y) + Math.min(1, Math.max(0, x / W))) / righe.length]);
    return { punti, alto: H / 188, righe: righe.length, grana: passo / 188 };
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

/* ---- la sfera della Home: quella ufficiale (components/visuals/ShaderCanvas.jsx), rifatta con le bollicine ---- */
// Ogni bollicina prende il colore che la sfera ufficiale ha in quel punto: stesso calcolo, fatto su una
// griglia piccola, mezza a ogni fotogramma (una riga sì e una no: la differenza non si vede, il telefono fatica la metà). Il liquido lime in basso resta: dice quanto è piena la giornata.
const L = 44, TELA = new Float32Array(L * L);   // solo il rosso: di quel colore serve la luce
let righe = 0, dipinta = Infinity;
const liscia = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const ufficiale = (t) => {
    const ca = Math.cos(t * .4), sa = Math.sin(t * .4), cb = Math.cos(t * .3), sb = Math.sin(t * .3), o = Math.sin(t * .7);
    const mappa = (x, y, z) => {
        const x1 = ca * x - sa * z, z1 = sa * x + ca * z, x2 = cb * x1 - sb * y, y2 = sb * x1 + cb * y;
        const dx = x2 + o, dy = y2 + o, dz = z1 + o;
        return Math.sqrt(dx * dx + dy * dy + dz * dz) * Math.log(Math.sqrt(x2 * x2 + y2 * y2 + z1 * z1) + 1)
            + Math.sin(x2 * 2 + t + Math.sin(z1 * 2 + t + Math.sin(y2 * 2 + t))) * .5 - 1;
    };
    const salto = Math.abs(t - dipinta) > .3 ? 1 : 2; dipinta = t; righe ^= 1;   // la prima volta, o dopo una pausa, tutte
    for (let j = salto === 1 ? 0 : righe; j < L; j += salto) for (let i = 0; i < L; i++) {
        const u = (i / (L - 1) * 2 - 1) * .6, v = (j / (L - 1) * 2 - 1) * .6, n = Math.sqrt(u * u + v * v + 1);
        let d = 2.5, r = 0;
        for (let k = 0; k <= 5; k++) {
            const x = u / n * d, y = v / n * d, z = 5 - d / n, rz = mappa(x, y, z);
            const f = Math.min(1, Math.max(-.1, (rz - mappa(x + .1, y + .1, z + .1)) * .5));
            const perla = liscia(.4, 1, f * f), vicino = liscia(2.5, 0, rz) * .7;
            r = (r + vicino) * (.9 + (.8 + .2 * Math.sin(f * 3 + t)) * f * 1.2 + perla);
            d += Math.min(rz, 1);
        }
        const fondo = 1 - liscia(.8, .5, Math.sqrt(u * u + v * v)) * .8;
        TELA[j * L + i] = Math.min(1, Math.max(0, r) + fondo);
    }
};
const punto = (x, y, c) => {
    const i = Math.min(L - 1.001, Math.max(0, (x * .5 + .5) * (L - 1))), j = Math.min(L - 1.001, Math.max(0, (y * .5 + .5) * (L - 1)));
    const a = Math.floor(i), b = Math.floor(j), fx = i - a, fy = j - b, q = b * L + a, su = q + L;
    c[0] = (TELA[q] * (1 - fx) + TELA[q + 1] * fx) * (1 - fy) + (TELA[su] * (1 - fx) + TELA[su + 1] * fx) * fy;
    return c;
};
// Quattro colori girano a un quarto di giro l'uno dall'altro e si mescolano come liquidi: davanti ce ne
// sono sempre diversi, la sfera non è mai di una tinta sola. Il chiaroscuro dell'originale fa da ombra, mai nera.
const TINTE = [[.38, .72, 1], [.96, .97, 1], [.5, .9, .97], [.75, .55, 1]], OMBRA = [.56, .56, .86];
const centri = new Float32Array(8);
const muovi = (t) => {
    for (let k = 0; k < 4; k++) {
        const a = t * .75 + k * Math.PI / 2 + .45 * Math.sin(t * .6 + k * 2.1), r = .68 + .2 * Math.sin(t * .85 + k * 1.7);
        centri[k * 2] = r * Math.cos(a); centri[k * 2 + 1] = r * Math.sin(a);
    }
};
// in `c[0]` arriva la luce dell'originale in quel punto, esce quello della bollicina
const colora = (t, x, y, c) => {
    const luce = .5 + .5 * Math.min(1, Math.max(0, (c[0] - .2) / .8));
    const wx = x + .26 * Math.sin(2.4 * y + t * 1.5) + .12 * Math.sin(4.1 * y - t * 1.1);
    const wy = y + .26 * Math.sin(2.2 * x - t * 1.2) + .12 * Math.sin(3.6 * x + t * 1.6);
    let r = 0, g = 0, b = 0, somma = 0;
    for (let k = 0; k < 4; k++) {
        const dx = wx - centri[k * 2], dy = wy - centri[k * 2 + 1], d = dx * dx + dy * dy + .07, peso = 1 / (d * d);
        r += peso * TINTE[k][0]; g += peso * TINTE[k][1]; b += peso * TINTE[k][2]; somma += peso;
    }
    c[0] = OMBRA[0] + (r / somma - OMBRA[0]) * luce; c[1] = OMBRA[1] + (g / somma - OMBRA[1]) * luce; c[2] = OMBRA[2] + (b / somma - OMBRA[2]) * luce;
    return c;
};
// il fremito di sempre, più un'onda che le attraversa e la deforma: di quanto si allontana dal centro il punto (x,y,z)
const respiro = (t, x, y, z) => (1 + .07 * Math.sin(x * 3.1 + t * 1.3) * Math.sin(y * 2.7 - t) + .05 * Math.sin(z * 4.2 + t * 1.9))
    * (1 + .09 * Math.sin(2.1 * x + 1.7 * y + t * 2.2) * Math.sin(1.9 * z - 1.4 * y + t * 1.5));
// la stessa pelle per chi non usa il mondo di bollicine (la sfera che cammina sulla strada, strada3d.js)
export const pelle = {
    respiro,
    passo: (t) => { ufficiale(t * 2); muovi(t); },   // una volta a fotogramma, prima di chiedere i colori
    colore: (t, x, y, c) => colora(t, x, y, punto(x, y, c)),   // (x,y) come la vede chi guarda, raggio 1
};
/* ---- URBIOS: una forma sola. Ogni sferetta ha un posto sulla sua pelle; quelle di una frase lo lasciano,
   scivolano verso il basso, colano da lei come un filo d'inchiostro e scrivono da sinistra a destra. Per tornare risalgono da lì. Il colore è del punto in cui si trovano,
   non della sferetta: così scorre sempre e non salta mai. ---- */
const dolce = (u) => liscia(0, 1, u);
const sorte = (x) => { const v = Math.sin(x) * 43758.5453; return v - Math.floor(v); };
const curva = (a, b, c, d, u) => { const v = 1 - u; return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d; };
const tieni = (v) => (Math.abs(v) <= .8 ? v : Math.sign(v) * (.8 + .2 * Math.tanh((Math.abs(v) - .8) * 3)));
let venuta = 0;   // 1 se prima di lei c'era una figura: allora si ricompone girando
export const daUnaFigura = () => { venuta = 1; };
let lei = 1;   // quanto è grande adesso: passa da una forma all'altra senza scatti
export let arrivata = false;   // l'ingresso in scena si vede una volta per apertura
export const giaArrivata = () => { arrivata = true; };   // è già entrata in un altro modo (lo show del primo avvio)
const ARRIVO = 4.2;   // secondi: tutto l'ingresso
// L'ingresso in scena: un vortice. Partono da fuori schermo, tutto intorno (oltre gli angoli), a due bracci, e girando nello stesso verso
// arrivano al loro posto. Nessun limite in alto e in basso: passano anche sotto le scritte. `u` = 0..1, il tempo dell'ingresso
export const vortice = (i, u, x, y, z, vista) => {
    const h = sorte(i * 7.31), h1 = sorte(i * 12.9898) - .5, h2 = sorte(i * 39.425) - .5, da = (i % 2) * Math.PI + (h1 + h2) * .7;   // il braccio
    const s = Math.min(1, Math.max(0, (u + .05 - h * .45) / .6)), manca = Math.pow(1 - s, 1.7), nastro = Math.sin(Math.PI * s), posto = Math.pow(1 - manca, 4);   // al suo posto ci pensa solo alla fine: prima segue il braccio
    const fuori = Math.hypot(vista.destra, Math.max(vista.cy, window.innerHeight - vista.cy) / vista.R) * 1.2 * manca + h2 * .22 * nastro;
    const px = x * posto + Math.cos(da) * fuori, py = y * posto + Math.sin(da) * fuori, c = Math.cos(manca * 7), g = Math.sin(manca * 7);
    return [px * c + py * g, py * c - px * g, z * posto + h1 * .7 * nastro];
};
// il colore di chi è fuori da lei (scritte e sciami): un'onda lenta tra azzurro e viola, mai uno scatto
const AZZURRO = [.36, .63, .97], VIOLA = [.65, .47, .97], FONDO = [.36, .34, .74];
const urbios = (n, scritto, fiato = false) => {
    const m = scritto ? Math.min(scritto.punti.length, Math.round(n * .5)) : 0;
    // le sferette uscite sono parte di lei: rimpicciolisce di quanto le mancano, e torna grande quando rientrano
    const piccola = Math.sqrt((n - m) / n), giu = scritto ? -(.98 * piccola + .13 + scritto.alto / 2) : 0, punti = [];
    // due pelli, ognuna regolare: quella che resta e quella che partirà. Sfoltirne una sola lascerebbe righe vuote
    const pelleDi = (i, quante) => { const [x, y, z] = fib(i, quante); return P(x, y, z, INK, caso(.8, 1.15), { tinta: [0, 0, 0] }); };
    for (let i = 0; i < n - m; i++) punti.push(pelleDi(i, n - m));
    for (let i = 0; i < m; i++) {
        const [lx, ly, ordine] = scritto.punti[i % scritto.punti.length];
        punti.push(Object.assign(pelleDi(i, m), { voce: true, ordine, lx, ly: ly + giu, lz: caso(-.012, .012) }));
    }
    // quanto dura la scrittura: chi scrive ha un passo suo, più righe più tempo
    const SCRIVE = scritto ? .55 + .4 * scritto.righe : 0, CADE = .8, grana = scritto ? scritto.grana * 34 : 1;
    let punta = 0, cola = 0;   // dove sta scrivendo (la goccia segue la penna) e quanto si allunga
    let r = lei, daR = lei, prima = Infinity, raggio = lei, lontane = 0;
    const durata = () => (forma.entrata ? ARRIVO : forma.prima ? 1.5 : .75);   // quanto ci mette a raccogliersi
    const forma = {
        punti, margine: m ? 1.06 : 1.2, incl: 0, fermo: true, sciame: true, dondolo: m ? .08 : .38,
        liscio: .65,   // più piatto che pieno: poche ombre scure, le bollicine tengono un po' di rilievo
        // l'inquadratura è sempre larga quanto «Come va??», se no le frasi corte verrebbero ingrandite
        misura: (t, i, q, o) => {
            if (q.voce) { o.x = q.lx < 0 ? -1.64 : 1.64; o.y = q.ly; o.z = 0; return; }
            const k = respiro(t, q.x, q.y, q.z) * piccola;
            o.x = q.x * k; o.y = q.y * k; o.z = q.z * k;
        },
        battito: (t, dt) => {
            liquido.ora += (liquido.livello - liquido.ora) * Math.min(1, .022 * dt);
            ufficiale(t * 2); muovi(t);
            const e = forma.eta;
            if (e === undefined) { r = raggio = piccola; return; }
            if (e < prima) { daR = lei; lontane = venuta ? 1 : 0; venuta = 0; forma.entrata = !arrivata; arrivata = true; }   // la forma è appena entrata in scena
            prima = e;
            const a = durata();
            const c = (e - a) % 10, meta = fiato ? .62 : 1;
            if (e < a) r = daR + (meta - daR) * dolce(e / a);
            else if (fiato) r = .62 + .38 * (c < 4 ? liscia(0, 4, c) : 1 - liscia(4, 10, c));
            else r = 1 - (1 - piccola) * dolce((e - a) / .9);
            lei = r;
            const w = (e - a - .05) / (SCRIVE || 1), riga = w * (scritto ? scritto.righe : 1);
            cola += ((m && w > -.12 && w < 1.12 ? 1 : 0) - cola) * Math.min(1, .16 * dt);
            punta += ((w > 0 && w < 1 ? (riga % 1) * 2 - 1 : 0) - punta) * Math.min(1, .14 * dt);
            raggio = r;
            const botto = e - a + .15;   // finito l'ingresso: un respiro di assestamento
            if (forma.entrata && botto > 0 && botto < 1.6) raggio *= 1 + .09 * Math.exp(-botto * 3) * Math.sin(botto * 11);
        },
        guida: (t, i, p, q, o, vista) => {
            const e = forma.eta, a = durata(), k = respiro(t, q.x, q.y, q.z) * raggio;
            let x = q.x * k, y = q.y * k, z = q.z * k;
            o.s = q.s * 1.1;
            // mentre scrive il fianco basso si tende verso la penna, come una goccia che sta per cadere
            const giuX = punta * .42, sotto = Math.max(0, -q.y * .94 + q.x * giuX * .5), s2 = sotto * sotto, tesa = cola * s2 * s2 * sotto;
            x += giuX * tesa * .3 * raggio; y -= tesa * .2 * raggio;
            let staccata = 0, tinta = 0, liquida = 0;   // (`liquida` = quanto è ancora lime) quanto ha già lasciato la pelle, e quanto ha preso il colore delle scritte
            if (q.voce) {
                const h1 = sorte(i * 12.9898) - .5, h2 = sorte(i * 39.425) - .5, h3 = sorte(i * 4.577), parte = a + .05 + q.ordine * SCRIVE + h3 * .16;
                const u = e === undefined ? 1 : (e - parte) / (CADE + .22 * h2);
                staccata = u > 0 ? 1 : 0; tinta = u > 0 ? 1 : 0; liquida = 1 - liscia(.2, 1, u);   // esce del colore che ha lì sotto e sfuma scendendo
                if (u >= 1) {   // è una lettera: si posa con un rimbalzino, poi respira con le altre
                    const k = (u - 1) * CADE, urto = e === undefined ? 0 : Math.exp(-k * 7) * Math.cos(k * 20);
                    x = q.lx; y = q.ly + Math.sin(t * 2.2 + q.lx * 2.6) * .014 - urto * .035; z = q.lz + urto * .06; o.s = q.s * 0 + grana * (1 + .3 * urto);
                } else if (u > -.45) {
                    // prima scivola sulla pelle fino alla punta della goccia, poi cola: un filo che si apre appena e si posa sulla lettera
                    const px0 = q.lx * .2 + h1 * .16, l0 = Math.hypot(px0, 1), bx = px0 / l0 * raggio * 1.02, by = -raggio * (1.02 + .16 * cola) / l0, bz = h2 * .2;
                    if (u <= 0) {
                        const v = dolce(1 + u / .45), dx = q.x + (bx / raggio - q.x) * v, dy = q.y + (-1 - q.y) * v, dz = q.z + (bz - q.z) * v, l = k / (Math.hypot(dx, dy, dz) || 1);
                        const f = v * v * v; x = dx * l + (bx - dx * l) * f; y = dy * l + (by - dy * l) * f; z = dz * l + (bz - dz * l) * f;
                    } else {
                        const s1 = u * u * (2.2 - 1.2 * u), dy = q.ly - by, onda = Math.sin(Math.PI * u) * (Math.sin(u * 7 - t * 5 + q.ordine * 9) * .07 + h1 * .2);
                        x = curva(bx, bx + h1 * .1, q.lx - .2, q.lx, s1) + onda; y = curva(by, by + dy * .55 - .06, q.ly + .2 + .12 * h3, q.ly, s1) + onda * .35;
                        z = bz + (q.lz - bz) * s1 + Math.sin(Math.PI * u) * (.16 + h2 * .4);
                    }
                    o.s = q.s * 1.1 + (grana - q.s * 1.1) * liscia(0, .9, u);
                }
            }
            if (forma.entrata && e < a) {
                let [qx, qy, qz] = vortice(i, e / a, x, y, z, vista);
                if (!forma.prima) { const b = dolce(e / .6); qx = p.da[0] + (qx - p.da[0]) * b; qy = p.da[1] + (qy - p.da[1]) * b; qz = p.da[2] + (qz - p.da[2]) * b; }
                x = qx; y = qy; z = qz;
            } else if (e !== undefined && e < a) {   // si raccoglie: chi era fuori rientra in lei
                const h = sorte(i * 7.31), ax = p.da[0], ay = p.da[1], az = p.da[2];
                if (!forma.prima && ay < -daR * 1.02) {
                    // la frase di prima risale a filo e rientra da sotto, da dove era uscita
                    const s1 = dolce((e - h * a * .35) / (a * .65)), bx = ax * .16, by = -raggio * 1.1, giro = Math.sin(Math.PI * s1) * (h - .5) * .3;
                    x = curva(ax, ax * .75, bx, x, s1) + giro; y = curva(ay, ay * .75 + by * .25, by, y, s1); z = curva(az, az + .2, .25, z, s1); liquida = liscia(.1, .6, s1);
                } else {
                    const s1 = dolce((e - h * a * .4) / (a * .6)), giro = Math.sin(Math.PI * s1) * (forma.prima ? .45 : .06 + .5 * lontane * sorte(i * 3.17));
                    const dx = ax + (x - ax) * s1 - (y - ay) * giro, dy = ay + (y - ay) * s1 + (x - ax) * giro;
                    x = dx; y = dy; z = az + (z - az) * s1;
                }
            }
            o.x = x; o.y = y; o.z = z;
            const u = tieni((x * vista.ca + z * vista.sa) / raggio), v = tieni(y / raggio), c = colora(t, u, v, punto(u, v, q.tinta));
            const lontana = Math.sqrt(x * x + y * y + z * z) / raggio;
            // chi parte lascia anche il liquido: niente lime sullo sciame né sulle parole
            const fuori = Math.max(liscia(1.25, 1.5, lontana), staccata * liscia(1, 1.12, lontana));
            const d = liquido.ora * 2 - 1 + .09 * Math.sin(q.x * 3.4 + t * 2.4) + .06 * Math.sin(q.z * 5 - t * 3.1) - y / raggio;
            if (d > -.025 && fuori < 1) { const L2 = d > .025 ? LIME : CHIARO; for (let j = 0; j < 3; j++) c[j] += (L2[j] - c[j]) * (1 - fuori); }
            // il volume: luce da in alto a sinistra, ombra viola di lato e sotto (verde sul liquido)
            const nz = (z * vista.ca - x * vista.sa) / raggio, buio = Math.max(0, .7 - .74 * (.72 + .34 * (-.42 * u + .66 * v + .62 * nz))) * (1 - fuori);
            if (buio > 0) { const O = d > .025 ? LIMA2 : FONDO, forza = d > .025 ? Math.min(1, buio * 1.5) : buio * .8; for (let j = 0; j < 3; j++) c[j] += (O[j] - c[j]) * forza; }
            // fuori da lei il colore è calmo e continuo: preso dal punto, là in basso, lampeggerebbe
            const via = Math.max(tinta, liscia(1.2, 1.75, lontana));
            if (via > 0) { const onda = .5 + .5 * Math.sin(x * 1.1 + y * .7 - t * .75); for (let j = 0; j < 3; j++) c[j] += (AZZURRO[j] + (VIOLA[j] - AZZURRO[j]) * onda - c[j]) * via; }
            if (liquida > 0 && (via > 0 || q.voce) && liquido.ora > .05) { const f = liquida * Math.max(via, staccata); for (let j = 0; j < 3; j++) c[j] += (LIME[j] - c[j]) * f; }
            o.c = c;
        },
    };
    return forma;
};
export const sferaGiorno = (n, testo) => urbios(n, testo ? lettere(testo, n * .44) : null);
// il minuto di respiro: nessuna frase, è lei che si gonfia (4 s) e si sgonfia (6 s)
export const sferaRespiro = (n) => urbios(n, null, true);

// lei sciolta in sciame, che gira attorno a una frase (primo avvio): i colori di quando scrive.
// Il giro è largo quanto lo schermo (`vista.destra`), così il mezzo resta libero per le parole
export const sciame = (n) => {
    const angoli = new Float32Array(n); let prima = Infinity, nuova = false;
    const forma = {
    punti: Array.from({ length: n }, (_, i) => {
        const a = sorte(i * 12.9898) * Math.PI * 2, r = 1 + .3 * sorte(i * 78.233) ** 1.6;
        return P(Math.cos(a) * r, Math.sin(a) * r * 1.4, (sorte(i * 4.577) - .5) * .5, INK, .5 + .75 * sorte(i * 3.31) ** 2, { a, r, h: sorte(i * 7.31), v: sorte(i * 39.425) - .5, tinta: [0, 0, 0] });
    }),
    margine: .8, incl: 0, fermo: true, dondolo: 0, liscio: .5,
    battito: (t) => { ufficiale(t * 2); muovi(t); nuova = forma.eta !== undefined && forma.eta < prima; prima = forma.eta ?? Infinity; },
    guida: (t, i, p, q, o, vista) => {
        // le correnti: una piega che corre lungo il giro, lo stringe, lo allarga e lo torce come un nastro
        const w = forma.eta === undefined ? 1 : dolce((forma.eta - q.h * .5) / 1.1), passo = 1.55 - q.r * .8, calma = forma.eta === undefined;
        // l'angolo è quello che aveva: così da lei allo stormo si apre a spirale, senza che le sferette si incrocino
        if (nuova) angoli[i] = Math.atan2(p.da[1], p.da[0]) + (q.h - .5) * .5 - t * passo;
        const g = (calma ? q.a : angoli[i]) + t * passo, piega = Math.sin(g * 2 - t * 1.1), stretta = .62 + .38 * Math.sin(g * 3 + t * .9), torce = g * 1.5 + t * .8;
        const largo = (q.r - 1.09) * 2.1 * stretta, r = vista.destra * (.99 + largo * Math.cos(torce) * .55 + q.v * .1 + .035 * piega);
        const x = Math.cos(g) * r, y = Math.sin(g) * r * 1.12, z = largo * Math.sin(torce) * 1.1 + q.v * .22;
        if (w < 1) { const d0 = Math.hypot(p.da[0], p.da[1]), k = (d0 + (Math.hypot(x, y) - d0) * w) / (Math.hypot(x, y) || 1), m = Math.min(1, forma.eta / .35); o.x = p.da[0] + (x * k - p.da[0]) * m; o.y = p.da[1] + (y * k - p.da[1]) * m; o.z = p.da[2] + (z - p.da[2]) * w; } else { o.x = x; o.y = y; o.z = z; } o.s = q.s;
        const u = Math.cos(g) * .82, v = Math.sin(g) * .82;
        o.c = q.h > .86 ? LIME : colora(t, u, v, punto(u, v, q.tinta));
    },
    };
    return forma;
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
export const campiona = (fig, verso) => {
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
