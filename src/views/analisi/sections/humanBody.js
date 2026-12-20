import * as THREE from 'three';
import objM from '../../../assets/body_m.obj?raw';
import objF from '../../../assets/body_f.obj?raw';

// Corpo umano di base: mesh "body" di MakeHuman (CC0), in versione maschile e femminile (target caucasian-young). Qui lo si legge una volta e lo si deforma
// in base alle misure del paziente: circonferenze per fascia d'altezza (fianchi, vita, torace, collo,
// coscia, polpaccio, braccio). Le coordinate sono normalizzate: altezza totale = 1.

const TWO_PI = Math.PI * 2;
const LEVELS = 100;

const parse = (objText) => {
    const pos = [];
    const idx = [];
    objText.split('\n').forEach((l) => {
        if (l.startsWith('v ')) {
            const p = l.split(' ');
            pos.push(+p[1], +p[2], +p[3]);
        } else if (l.startsWith('f ')) {
            const t = l.trim().split(/\s+/).slice(1).map((n) => +n.split('/')[0] - 1);
            for (let i = 1; i < t.length - 1; i++) idx.push(t[0], t[i], t[i + 1]);
        }
    });
    let ymin = Infinity;
    let ymax = -Infinity;
    for (let i = 1; i < pos.length; i += 3) {
        ymin = Math.min(ymin, pos[i]);
        ymax = Math.max(ymax, pos[i]);
    }
    const HM = ymax - ymin;
    const P = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i += 3) {
        P[i] = pos[i] / HM;
        P[i + 1] = (pos[i + 1] - ymin) / HM;
        P[i + 2] = pos[i + 2] / HM;
    }
    return { P, idx: new Uint32Array(idx) };
};

const cache = {};
let base = null;
let tables = null;
const XC = 2.1 / 16.66; // semilarghezza del tronco: oltre è braccio
const CROTCH_U = 0.455; // sopra questa altezza le gambe sono unite al bacino

const buildTables = () => {
    const { P } = base;
    const bands = Array.from({ length: LEVELS + 1 }, () => ({ L: [], R: [], C: [] }));
    for (let i = 0; i < P.length; i += 3) {
        const x = P[i];
        const u = P[i + 1];
        const z = P[i + 2];
        const k = Math.round(u * LEVELS);
        const b = bands[k];
        if (u < CROTCH_U) (x < 0 ? b.L : b.R).push([x, z]);
        else if (Math.abs(x) < XC) b.C.push([x, z]);
    }
    const stat = (pts) => {
        if (pts.length < 3) return null;
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        pts.forEach(([x, z]) => {
            x0 = Math.min(x0, x); x1 = Math.max(x1, x);
            z0 = Math.min(z0, z); z1 = Math.max(z1, z);
        });
        const a = (x1 - x0) / 2;
        const b = (z1 - z0) / 2;
        return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, circ: TWO_PI * Math.sqrt((a * a + b * b) / 2) };
    };
    tables = bands.map((b) => ({ L: stat(b.L), R: stat(b.R), C: stat(b.C) }));
};

const init = (sex) => {
    if (!cache[sex]) {
        base = parse(sex === 'F' ? objF : objM);
        buildTables();
        cache[sex] = { base, tables };
    }
    ({ base, tables } = cache[sex]);
};

// valore dalla tabella, cercando il livello valido più vicino
const at = (u, key) => {
    const k0 = Math.max(0, Math.min(LEVELS, Math.round(u * LEVELS)));
    for (let d = 0; d <= LEVELS; d++) {
        const a = tables[k0 + d]?.[key];
        if (a) return a;
        const b = tables[k0 - d]?.[key];
        if (b) return b;
    }
    return null;
};

// interpolazione lineare tra chiavi [u, valore], costante fuori intervallo
const interp = (keys, u) => {
    if (u <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
        if (u <= keys[i][0]) {
            const t = (u - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
            return keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * t;
        }
    }
    return keys[keys.length - 1][1];
};
const smooth = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};

// sezione della mesh con un piano (punto o, normale n): un elemento per ogni giro chiuso, con il suo centro
const section = (P, idx, o, n) => {
    const dist = (i) => (P[i * 3] - o[0]) * n[0] + (P[i * 3 + 1] - o[1]) * n[1] + (P[i * 3 + 2] - o[2]) * n[2];
    const parent = new Map();
    const point = new Map();
    const find = (k) => { while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); } return k; };
    const cut = (i, j, di, dj) => {
        const k = i < j ? `${i}_${j}` : `${j}_${i}`;
        if (!point.has(k)) {
            const t = di / (di - dj);
            point.set(k, [0, 1, 2].map((c) => P[i * 3 + c] + (P[j * 3 + c] - P[i * 3 + c]) * t));
            parent.set(k, k);
        }
        return k;
    };
    for (let f = 0; f < idx.length; f += 3) {
        const v = [idx[f], idx[f + 1], idx[f + 2]];
        const d = v.map(dist);
        const keys = [];
        for (let e = 0; e < 3; e++) {
            const g = (e + 1) % 3;
            if (d[e] < 0 !== d[g] < 0) keys.push(cut(v[e], v[g], d[e], d[g]));
        }
        if (keys.length === 2) parent.set(find(keys[0]), find(keys[1]));
    }
    const groups = new Map();
    point.forEach((p, k) => { const r = find(k); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(p); });
    return [...groups.values()].filter((pts) => pts.length > 7).map((pts) => ({ pts, c: [0, 1, 2].map((i) => pts.reduce((t, p) => t + p[i], 0) / pts.length) }));
};

// il metro a nastro: inviluppo convesso del giro (salta gli incavi, come quello vero), ripreso in 96 punti regolari
const tape = (pts, eu, ev) => {
    const dot = (p, e) => p[0] * e[0] + p[1] * e[1] + p[2] * e[2];
    const q = pts.map((p) => ({ a: dot(p, eu), b: dot(p, ev), p })).sort((m, n) => m.a - n.a || m.b - n.b);
    const cross = (o, m, n) => (m.a - o.a) * (n.b - o.b) - (m.b - o.b) * (n.a - o.a);
    const half = (list) => {
        const h = [];
        list.forEach((x) => { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], x) <= 0) h.pop(); h.push(x); });
        h.pop();
        return h;
    };
    const hull = [...half(q), ...half([...q].reverse())].map((x) => new THREE.Vector3(...x.p));
    const mid = hull.reduce((t, p) => t.add(p), new THREE.Vector3()).divideScalar(hull.length);
    hull.forEach((p) => p.sub(mid).multiplyScalar(1.015).add(mid)); // appena fuori dalla pelle
    const path = new THREE.CurvePath();
    hull.forEach((p, i) => path.add(new THREE.LineCurve3(p, hull[(i + 1) % hull.length])));
    return path.getSpacedPoints(96).slice(0, 96);
};

// m = { sesso, altezza(cm), peso(kg), collo, torace, vita, fianchi, braccio, coscia, polpaccio (cm) }
export const buildHumanGeometry = (m) => {
    init(m.sesso === 'F' ? 'F' : 'M');
    const H = (m.altezza || 175) / 100;
    const bmi = m.peso && m.altezza ? m.peso / (H * H) : 22;
    const g = Math.max(0.85, Math.min(1.5, Math.sqrt(bmi / 21.5))); // forma generale quando manca una misura

    // rapporto misura / mesh in un punto (circonferenza reale in m / circonferenza della mesh scalata a H)
    const ratio = (cm, u, key) => {
        const s = at(u, key);
        if (!cm || cm <= 0 || !s) return g;
        return Math.max(0.5, Math.min(2.2, cm / 100 / (s.circ * H)));
    };
    const rHip = ratio(m.fianchi, 0.5, 'C');
    const rWaist = ratio(m.vita, 0.6, 'C');
    const rChest = ratio(m.torace, 0.7, 'C');
    const rNeck = ratio(m.collo, 0.855, 'C');
    const rThigh = ratio(m.coscia, 0.38, 'R');
    const rCalf = ratio(m.polpaccio, 0.2, 'R');
    const arm = m.braccio > 0 ? Math.max(0.6, Math.min(2.2, m.braccio / 29)) : g; // braccio di base ~29 cm

    const torsoKeys = [[0.455, rHip], [0.5, rHip], [0.6, rWaist], [0.7, rChest], [0.79, rChest], [0.84, rNeck], [0.86, rNeck]];
    const legKeys = [[0.0, 1 + (rCalf - 1) * 0.5], [0.12, rCalf], [0.22, rCalf], [0.3, (rCalf + rThigh) / 2], [0.39, rThigh], [0.455, rHip]];

    const src = base.P;
    const out = new Float32Array(src.length);
    const armPts = [];
    const sh = { x: 2.9 / 16.66, y: (4.33 + 8.1676) / 16.66 }; // spalla (u = (y+8.1676)/16.66)
    const hand = { x: 4.7 / 16.66, y: (1.8 + 8.1676) / 16.66 };
    const rShoulder = interp(torsoKeys, 0.75);
    const dir = new THREE.Vector2(hand.x - sh.x, hand.y - sh.y).normalize();

    for (let i = 0; i < src.length; i += 3) {
        let x = src[i];
        const u = src[i + 1];
        let z = src[i + 2];
        const ax = Math.abs(x);
        const sgn = x < 0 ? -1 : 1;

        // braccia: vengono prima di tutto, anche le dita sotto il livello del bacino
        const isArm = u > 0.3 && u < 0.82 ? smooth(XC * 0.95, XC * 1.25, ax) : 0;
        if (isArm > 0) {
            const c = at(Math.max(u, 0.5), 'C');
            const cz = c ? c.cz : 0;
            const rT = interp(torsoKeys, u);
            const tx = x * rT;
            const tz = cz + (z - cz) * rT;
            // ancora alla spalla spostata, scala sul piano perpendicolare all'asse del braccio
            const dx = ax - sh.x;
            const dy = u - sh.y;
            const along = dx * dir.x + dy * dir.y;
            const px = dx - along * dir.x;
            const py = dy - along * dir.y;
            const nx = sh.x * rShoulder + along * dir.x + px * arm;
            const ny = sh.y + along * dir.y + py * arm;
            const az = cz + (z - cz) * (arm + rShoulder) * 0.5;
            out[i] = sgn * (isArm * nx + (1 - isArm) * Math.abs(tx));
            out[i + 1] = isArm * ny + (1 - isArm) * u;
            out[i + 2] = isArm * az + (1 - isArm) * tz;
            if (sgn > 0 && isArm > 0.99 && along > 0.025 && along < 0.055) armPts.push([out[i], out[i + 1], out[i + 2]]);
            continue;
        }

        if (u < CROTCH_U + 0.02) {
            // gambe: scala attorno all'asse di ciascuna gamba
            const s = at(u, sgn < 0 ? 'L' : 'R');
            const r = interp(legKeys, u);
            const mix = smooth(CROTCH_U - 0.03, CROTCH_U + 0.02, u); // verso il centro del bacino
            const cx = s ? s.cx * (1 - mix) : 0;
            const cz = s ? s.cz : 0;
            x = cx + (x - cx) * r;
            z = cz + (z - cz) * r;
        } else if (u < 0.9) {
            // tronco
            const c = at(u, 'C');
            const cz = c ? c.cz : 0;
            const rT = u < 0.86 ? interp(torsoKeys, u) : 1 + (rNeck - 1) * (1 - smooth(0.86, 0.9, u)); // sopra il collo la testa resta com'è
            x = x * rT;
            z = cz + (z - cz) * rT;
        }
        out[i] = x;
        out[i + 1] = u;
        out[i + 2] = z;
    }

    // scala all'altezza reale
    for (let i = 0; i < out.length; i++) out[i] *= H;

    // punti di misura: si taglia la pelle vera con un piano e si prende il giro giusto (tronco, gamba destra, braccio destro)
    const armC = armPts.length ? armPts.reduce((acc, p) => [acc[0] + p[0] / armPts.length, acc[1] + p[1] / armPts.length, acc[2] + p[2] / armPts.length], [0, 0, 0]).map((v) => v * H) : null;
    const box = (u, key) => {
        const loops = section(out, base.idx, [0, u * H, 0], [0, 1, 0]);
        // tronco: il giro attorno all'asse del corpo; gamba destra del paziente: quello più vicino all'asse tra i giri a x < 0
        const l = loops.filter((q) => key === 'C' || q.c[0] < -0.01).sort((p, q) => Math.abs(p.c[0]) - Math.abs(q.c[0]))[0];
        if (!l) return null;
        const xs = l.pts.map((p) => p[0]);
        const zs = l.pts.map((p) => p[2]);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
        return { y: u * H, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, a: (x1 - x0) / 2, b: (z1 - z0) / 2, ring: tape(l.pts, [1, 0, 0], [0, 0, 1]) };
    };
    let armSite = null;
    if (armC) {
        // braccio destro (lato -x): taglio perpendicolare all'asse del braccio
        const c = [-armC[0], armC[1], armC[2]];
        const n = new THREE.Vector3(-dir.x, dir.y, 0).normalize();
        const d2 = (q) => (q.c[0] - c[0]) ** 2 + (q.c[1] - c[1]) ** 2 + (q.c[2] - c[2]) ** 2;
        const l = section(out, base.idx, c, n.toArray()).sort((p, q) => d2(p) - d2(q))[0];
        const v = new THREE.Vector3().crossVectors(n, new THREE.Vector3(0, 0, 1)).normalize();
        if (l) armSite = { c: l.c, ring: tape(l.pts, [0, 0, 1], v.toArray()) };
    }
    const sites = {
        collo: box(0.855, 'C'),
        torace: box(0.72, 'C'),
        vita: box(0.615, 'C'),
        fianchi: box(0.505, 'C'),
        coscia: box(0.41, 'L'),
        polpaccio: box(0.2, 'L'),
        at: box,
        arm: armSite,
    };

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(out, 3));
    geo.setIndex(new THREE.BufferAttribute(base.idx, 1));
    geo.computeVertexNormals();
    return { geo, sites };
};
