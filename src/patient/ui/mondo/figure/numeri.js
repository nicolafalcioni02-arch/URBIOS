// Numeri e parole fatti di URBIOS: palline grandi e ben tonde, allineate al bordo delle lettere, con la sua pelle
// e il lime che ondeggia in basso. Quando il testo cambia (la ghiera del peso) il numero si scioglie nello sciame,
// vola finché si gira e si raccoglie sul valore nuovo. Il valore scritto, sempre leggibile, sta sulla ghiera.
import { pelle, giaArrivata, ordinate, LIME, LIMA2 } from '../forme.js';
import { sorte, lim, tra, dolce, da, GIRO } from './base.js';

const AZZURRO = [.33, .55, .96], VIOLA = [.58, .40, .95], FONDO = [.36, .34, .74], DURA = .6;
const CORPO = 200, FONT = `800 ${CORPO}px -apple-system, "SF Pro Display", "Helvetica Neue", Arial`, SCALA = 1 / 176, ALTA = CORPO;
const GRANA = .0493;   // quanto è grande una sferetta di misura 1 (`motore.js`)
const mescola = (c, d, k) => { for (let j = 0; j < 3; j++) c[j] += (d[j] - c[j]) * k; };
let tela = null;
const penna = () => { tela ||= document.createElement('canvas'); const g = tela.getContext('2d', { willReadFrequently: true }); g.font = FONT; return g; };
// le palline si spingono finché sono tutte alla stessa distanza, senza uscire dal bordo; poi si riempiono i buchi
const distese = ({ punti, fondo }, W, H, passo) => {
    const v = punti.map((p) => [...p]), orlo = passo * .5;
    const dentro = (p) => { for (let k = 0; k < 3; k++) { const f = fondo(p[0], p[1]); if (f >= orlo) return; const gx = fondo(p[0] + 1.5, p[1]) - fondo(p[0] - 1.5, p[1]), gy = fondo(p[0], p[1] + 1.5) - fondo(p[0], p[1] - 1.5), l = Math.hypot(gx, gy); if (l < .3) return; p[0] += gx / l * (orlo - f); p[1] += gy / l * (orlo - f); } };
    const spingi = (volte) => {
        for (let k = 0; k < volte; k++) {
            for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
                const dx = v[j][0] - v[i][0]; if (dx > passo || dx < -passo) continue; const dy = v[j][1] - v[i][1], d = Math.hypot(dx, dy) || .01; if (d >= passo) continue;
                const f = (passo - d) / d * .25; v[i][0] -= dx * f; v[i][1] -= dy * f; v[j][0] += dx * f; v[j][1] += dy * f;
            }
            v.forEach(dentro);
        }
    };
    for (let giro = 0; giro < 3; giro++) {
        spingi(16);
        const vicino = (passo * .73) ** 2, occupato = (x, y) => { for (const p of v) { const dx = p[0] - x, dy = p[1] - y; if (dx * dx + dy * dy < vicino) return true; } return false; };
        for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) if (fondo(x, y) >= orlo * .9 && !occupato(x, y)) v.push([x, y]);
    }
    spingi(20);
    return v;
};
// una lettera o una cifra: i suoi punti, col centro nello zero. Si calcola una volta sola
const fatte = new Map();
const scritta = (testo, passo) => {
    const k = testo + '|' + passo.toFixed(2);
    if (!fatte.has(k)) {
        if (fatte.size > 60) fatte.clear();
        const largo = penna().measureText(testo).width, W = Math.ceil(largo / 2 + 14) * 2, H = ALTA + 80; tela.width = W; tela.height = H;
        const g = penna(); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(testo, W / 2, H / 2 + 8);
        // il tratto si ingrossa quanto basta perché ci stiano due o tre file di palline senza vuoti in mezzo
        const grosso = Math.max(0, passo * (passo < 14.5 ? 2.85 : 1.92) - 26); if (grosso > .5) { g.lineWidth = grosso; g.lineJoin = 'round'; g.strokeText(testo, W / 2, H / 2 + 8); }
        fatte.set(k, distese(ordinate(g, W, H, 1e9, passo), W, H, passo).map(([x, y]) => [x - W / 2, H / 2 - y]));
    }
    return fatte.get(k);
};
// i punti del testo e la distanza tra le palline: più la scritta è larga (e quindi si vede piccola), più sono grandi
const punti = (righe) => {
    const g = penna(), casella = g.measureText('0').width + 6, numero = righe.length === 1 && /^[\d.,]+$/.test(righe[0]);
    const posto = (l) => (numero && /\d/.test(l) ? casella : g.measureText(l).width + (numero ? 6 : 15)), posti = righe.map((r) => [...r].map((l) => [l, posto(l)])), larghe = posti.map((r) => r.reduce((a, [, p]) => a + p, 0));
    const W = Math.max(...larghe) + 12, passo = Math.min(16, Math.max(12, W * .0185)), out = [];
    posti.forEach((r, i) => {
        let x = -larghe[i] / 2; const y = ((righe.length - 1) / 2 - i) * ALTA;
        r.forEach(([l, p]) => { if (l.trim()) scritta(l, passo).forEach(([a, b]) => out.push([(a + x + p / 2) * SCALA, (b + y) * SCALA])); x += p; });
    });
    return { out, mezzo: W / 2 * SCALA, passo: passo * SCALA };
};

const ultime = [];               // dov'è il posto di ogni sferetta nel numero di adesso
let visto = -9, cambio = -9;     // quando si è visto un numero, e quando è cambiato, l'ultima volta
let sciolto = 0;                 // 0 = numero, 1 = sciame
export const parole = (testo) => ({
    chiave: 'parole:' + testo, etichetta: testo, vortice: 0,
    crea: (n) => {
        const righe = String(testo).split('\n').filter(Boolean), { out, mezzo, passo } = punti(righe), pieni = out.length ? out : [[0, 0]], v = [];
        const largo = Math.max(...pieni.map(([x]) => Math.abs(x)), .1), alto = Math.max(...pieni.map(([, y]) => Math.abs(y)), .1), doppio = righe.length > 1, misura = passo * 1.12 / GRANA;
        [passo * .8, 0, -passo * .8].forEach((z, k) => pieni.forEach(([x, y]) => { if (v.length < n) v.push({ x, y, z, k, s: misura }); }));
        const quanti = v.length; while (v.length < n) v.push({ ...v[(v.length * 7) % quanti], s: 0 });   // chi avanza sta nascosta, ed esce con lo sciame
        v.forEach((q, j) => { q.h = sorte(j * 7.31); });
        let daNumero = false, prima = Infinity; const c = [0, 0, 0], ampio = Math.min(1.15, mezzo * .9);
        const forma = {
            punti: v, margine: 1, incl: .06, fermo: true, sciame: true, figura: true, dondolo: .16, liscio: .55,
            misura: (t, i, q, o) => { const a = Math.max(.62, alto + .12), l = Math.max(1.05, mezzo * 1.09 + .06); o.x = i % 2 ? l : -l; o.y = i % 4 < 2 ? a : -a; o.z = 0; },
            battito: (t, dt) => {
                pelle.passo(t); giaArrivata(); const e = forma.eta;
                if (e === undefined) { sciolto = 0; return; }
                if (e < prima) { daNumero = t - visto < .15 && ultime.length >= n; if (daNumero) cambio = t; else { sciolto = 0; cambio = -9; } }
                prima = e; visto = t;
                sciolto = t - cambio < .45 ? Math.min(1, sciolto + dt / 60 / .4) : Math.max(0, sciolto - dt / 60 / .95);
            },
            guida: (t, i, p, q, o) => {
                const e = forma.eta, m = ultime[i] ||= { x: q.x, y: q.y, z: q.z, s: q.s };
                if (e === undefined || !daNumero) { m.x = q.x; m.y = q.y; m.z = q.z; m.s = q.s; }
                else { const k = Math.min(1, .02 + e * e * .5); m.x += (q.x - m.x) * k; m.y += (q.y - m.y) * k; m.z += (q.z - m.z) * k; m.s += (q.s - m.s) * k; }   // il posto nuovo, preso mentre vola
                o.x = m.x; o.y = m.y + .02 * Math.sin(t * 2 + m.x * 2.6); o.z = m.z + .03 * Math.sin(t * 1.6 - m.x * 2); o.s = m.s;
                if (sciolto > 0) {   // lo stormo: gira in tondo, si allunga e ondeggia
                    const w = dolce((sciolto * 1.35 - q.h * .35)), h2 = sorte(i * 3.17), h3 = sorte(i * 5.71), a = h2 * GIRO + t * 1.7 + .7 * Math.sin(t * .9 + h3 * 3), r = .3 + .7 * Math.sqrt(h3);
                    const x = Math.cos(a) * r * ampio, z = Math.sin(a) * r * .75, y = .4 * Math.sin(a * 2 + t * .8) * r + .16 * Math.sin(t * 2.3 + x * 2.6) + (sorte(i * 8.3) - .5) * .34;
                    o.x = da(o.x, x, w); o.y = da(o.y, y, w); o.z = da(o.z, z, w); o.s = da(o.s, 1.05 + .35 * h2, w);
                }
                if (e !== undefined && e < DURA && !daNumero) {
                    const w = 1 - (1 - tra(e, q.h * .1, DURA)) ** 3, dx = o.x - p.da[0], dy = o.y - p.da[1], arco = Math.sin(Math.PI * w) * Math.min(.3, Math.hypot(dx, dy)) * (q.h - .3);
                    o.x = p.da[0] + dx * w; o.y = p.da[1] + dy * w; o.z = p.da[2] + (o.z - p.da[2]) * w + arco;
                }
                const u = Math.max(-1, Math.min(1, o.x / largo)), w = Math.max(-1, Math.min(1, o.y / alto));
                // la sua pelle ha zone quasi bianche: sulle lettere si tengono più colorate, se no non si leggono
                pelle.colore(t, u * .85, w * .85, c);
                const f = .5 + .5 * Math.sin(u * 2.4 + w * .9 - t * .9); for (let j = 0; j < 3; j++) c[j] += (AZZURRO[j] + (VIOLA[j] - AZZURRO[j]) * f - c[j]) * .62;
                if (w < (doppio ? -.82 : -.56) + .1 * Math.sin(o.x * 3.2 + t * 2.2) + .05 * Math.sin(o.x * 6 - t * 3)) { c[0] = LIME[0]; c[1] = LIME[1]; c[2] = LIME[2]; if (q.k) mescola(c, LIMA2, .8); } else if (q.k) mescola(c, FONDO, q.k * .34 * (1 - sciolto * .6));
                o.c = c; o.s *= 1 + .05 * lim(Math.sin(t * 1.3 + o.x * 2) * 3 - 2);
            },
        };
        return forma;
    },
});
