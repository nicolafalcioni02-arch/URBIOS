// La natura delle isole sospese (three.js), tutta calcolata: prato, roccia a strati che pende, alberi con le foglie, erba,
// rampicanti o ghiaccioli dal bordo, cascata, ponticelli di legno e nuvole. Ogni settimana ha il suo mondo.
// Un'isola è una decina di disegni in tutto: quello che si ripete (foglie, erba, sassi) è un disegno solo per isola.
// Con `isola({ dettaglio: 0…0.4 })` si ha quella vista da lontano, per l'universo: stessi mondi, ma solo due forme leggere, { corpo, alberi };
// il corpo ha due gruppi, prato e roccia, che vogliono le `trame`. Più è alto `dettaglio`, più è curata.
// La regia (dove stanno, luci, camera) è in `strada3d.js`, che alla fine libera geometrie e materiali passando la scena.
import {
    BoxGeometry, BufferGeometry, CanvasTexture, Color, DataTexture, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedBufferAttribute,
    InstancedMesh, LatheGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, RepeatWrapping, Sprite, SpriteMaterial, Vector2, Vector3,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// prato [ombra, luce], foglie [scure, medie, chiare], roccia [scura, chiara], muschio sulla roccia in alto, pianta, fiori
export const MONDI = [
    { pianta: 'quercia', prato: ['#4C7F2B', '#93BE45'], foglie: ['#2F5E22', '#5C9632', '#A9D257'], roccia: ['#6B6058', '#DCCDBA'], muschio: '#7E9A4A', terra: '#6A4A33', tronco: '#6E5341', fiori: ['#FFFFFF', '#FFE27A', '#D9C9FF'] },
    { pianta: 'palma', prato: ['#7A9C48', '#CFD784'], foglie: ['#1F6B43', '#3D9A58', '#98CF62'], roccia: ['#96745C', '#F5DDB9'], muschio: '#D9BE8C', terra: '#C6A06E', tronco: '#8E7052', fiori: ['#FF9E8A', '#FFFFFF', '#FFD166'] },
    { pianta: 'ciliegio', prato: ['#5A8A4C', '#A9CC72'], foglie: ['#B4557F', '#EE9CBF', '#FFDCE9'], roccia: ['#6C6478', '#DAD0E0'], muschio: '#8C9C74', terra: '#66493F', tronco: '#54403C', fiori: ['#FFC4DC', '#FFFFFF', '#FFB0CF'] },
    { pianta: 'pino', prato: ['#D3E2F0', '#FFFFFF'], foglie: ['#1C4A3E', '#2F6E59', '#F2F8FD'], roccia: ['#5C6A82', '#CCD9E8'], muschio: '#EEF4FA', terra: '#8E9BB0', tronco: '#5F5049', fiori: ['#FFFFFF', '#DDEEFF', '#C6E2FF'] },
];
const GIRO = Math.PI * 2, ORO = 2.399963;
const stringi = (v, a, b) => Math.max(a, Math.min(b, v)), liscio = (x) => { const t = stringi(x, 0, 1); return t * t * (3 - 2 * t); };
const caos = (x, y = 0, z = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
// rumore morbido 0..1, da una tabella di caso già pronta (niente seni: se ne fanno centinaia di migliaia)
const TAB = new Uint8Array(512), VAL = new Float32Array(256);
for (let i = 0; i < 256; i++) { TAB[i] = TAB[i + 256] = Math.floor(caos(i, 5, 9) * 256); VAL[i] = caos(i, 17, 3); }
const nodo = (i, j, k) => VAL[TAB[TAB[TAB[i & 255] + (j & 255)] + (k & 255)]];
const rumore = (x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w);
    const a = nodo(i, j, k), b = nodo(i, j + 1, k), c = nodo(i, j, k + 1), d = nodo(i, j + 1, k + 1);
    const e = a + (nodo(i + 1, j, k) - a) * u, f = b + (nodo(i + 1, j + 1, k) - b) * u, g = c + (nodo(i + 1, j, k + 1) - c) * u, h = d + (nodo(i + 1, j + 1, k + 1) - d) * u, m = e + (f - e) * v, n = g + (h - g) * v;
    return m + (n - m) * w;
};
const frattale = (x, y, z) => rumore(x, y, z) * .55 + rumore(x * 2.1, y * 2.1, z * 2.1) * .3 + rumore(x * 4.3, y * 4.3, z * 4.3) * .15;
const cresta = (x, y, z) => 1 - Math.abs(rumore(x, y, z) * 2 - 1);   // 1 sugli spigoli, 0 nelle crepe
// lo stesso, ma che si ripete senza giunta: per le immagini a piastrella
const tondo = (x, y, m) => { const i = Math.floor(x), j = Math.floor(y), u = liscio(x - i), v = liscio(y - j), n = (a, b) => VAL[TAB[TAB[((a % m) + m) % m] + ((b % m) + m) % m]]; const a = n(i, j), b = n(i, j + 1), p = a + (n(i + 1, j) - a) * u; return p + (b + (n(i + 1, j + 1) - b) * u - p) * v; };
const piastrella = (lato, f) => {
    const c = document.createElement('canvas'); c.width = c.height = lato; const g = c.getContext('2d'), d = g.createImageData(lato, lato);
    for (let y = 0; y < lato; y++) for (let x = 0; x < lato; x++) { const q = stringi(f(x / lato, y / lato), 0, 1) * 255, k = (y * lato + x) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = q; d.data[k + 3] = 255; }
    g.putImageData(d, 0, 0); const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 4; return t;
};

export const natura = ({ calmo }) => {
    const tempo = { value: 0 }, tinta = new Color(), altra = new Color(), chi = new Object3D(), v = new Vector3(); chi.rotation.order = 'YXZ';
    const misto = (a, b, k) => new Color(a).lerp(altra.set(b), stringi(k, 0, 1));
    // piante: il vento le muove dentro la scheda grafica, e la luce la prende la chioma intera (`verso`) invece della
    // singola foglia: così il verde è morbido e tondo, senza lustrini
    const pianta = (forza) => {
        const m = new MeshStandardMaterial({ envMapIntensity: .35, color: '#FFFFFF', vertexColors: true, roughness: .85, side: DoubleSide });
        m.onBeforeCompile = (s) => {
            s.uniforms.tempo = tempo;
            s.vertexShader = 'uniform float tempo;\nattribute vec3 verso;\n' + s.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n transformedNormal = normalMatrix * verso;')
                .replace('#include <begin_vertex>', `#include <begin_vertex>\n vec3 dv = instanceMatrix[3].xyz; float piega = ${forza.toFixed(3)} * max(0., position.y + .1);\n transformed.x += sin(tempo * 1.6 + dv.x * 1.9 + dv.z * 1.3) * piega; transformed.z += cos(tempo * 1.2 + dv.x * 1.1 + dv.y * 2.) * piega * .7;`);
            s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
        };
        m.customProgramCacheKey = () => 'pianta' + forza; return m;
    };
    const tRoccia = piastrella(256, (u, w) => { const o = tondo(u * 6, w * 6, 6), p = tondo(u * 14, w * 20, 60), q = tondo(u * 40, w * 48, 120), onda = tondo(u * 4, w * 4, 4), crepa = Math.abs(tondo(u * 8 + 3, w * 8, 8) * 2 - 1), strato = Math.abs(((w * 9 + onda * 1.6) % 1) * 2 - 1); return .56 + .2 * o + .2 * p + .16 * q - .3 * Math.max(0, 1 - crepa * 13) * (o + .2) - .07 * Math.max(0, 1 - strato * 7); });
    const tPrato = piastrella(128, (u, w) => .62 + .22 * tondo(u * 10, w * 10, 10) + .2 * tondo(u * 34, w * 34, 34));
    const mTerreno = new MeshStandardMaterial({ envMapIntensity: .3, vertexColors: true, roughness: .97, map: tPrato, bumpMap: tPrato, bumpScale: 1.4 }), mRoccia = new MeshStandardMaterial({ envMapIntensity: .3, vertexColors: true, roughness: .93, map: tRoccia, bumpMap: tRoccia, bumpScale: 3.4 });
    const mLegno = new MeshStandardMaterial({ envMapIntensity: .3, vertexColors: true, roughness: .88 }), mAsse = new MeshStandardMaterial({ envMapIntensity: .3, color: '#FFFFFF', roughness: .8 }), mSasso = new MeshStandardMaterial({ envMapIntensity: .3, color: '#FFFFFF', roughness: .9, flatShading: true }), mNucleo = new MeshStandardMaterial({ envMapIntensity: .15, color: '#FFFFFF', roughness: 1 });
    const mFoglia = pianta(.12), mErba = pianta(.2);

    const geo = (pos, col, ind, nor) => { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); if (col) g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.setIndex(ind); if (nor) g.setAttribute('normal', new Float32BufferAttribute(nor, 3)); else g.computeVertexNormals(); return g; };
    const mesh = (g, m) => { const o = new Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
    // una griglia chiusa in tondo: righe dal centro (o dal bordo) in fuori, con la giunta che non si vede
    const griglia = (G, righe, pos, col, uv) => {
        const ind = [], g = new BufferGeometry(); for (let r = 0; r < righe; r++) for (let j = 0; j < G; j++) { const a = r * (G + 1) + j, b = a + G + 1; ind.push(a, a + 1, b, a + 1, b + 1, b); }
        g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals();
        const n = g.attributes.normal; for (let r = 0; r <= righe; r++) { const a = r * (G + 1), b = a + G; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
        return g;
    };
    // rami, radici, corde e ghiaccioli finiscono tutti in un disegno solo: tubi che si assottigliano
    const fascio = () => { const f = { pos: [], nor: [], col: [], ind: [] }; f.mesh = () => mesh(geo(f.pos, f.col, f.ind, f.nor), mLegno); return f; };
    const tubo = (f, punti, r0, r1, lati, c0, c1 = c0) => {
        const da = f.pos.length / 3, m = punti.length - 1, a = new Color(c0), b = new Color(c1), d = new Vector3(), n1 = new Vector3(), n2 = new Vector3();
        punti.forEach((p, i) => {
            const q = punti[Math.min(m, i + 1)], o = punti[Math.max(0, i - 1)]; d.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(); n1.set(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(); n2.crossVectors(d, n1);
            const r = r0 + (r1 - r0) * i / m; tinta.copy(a).lerp(b, i / m);
            for (let j = 0; j <= lati; j++) { const w = j / lati * GIRO, x = n1.x * Math.cos(w) + n2.x * Math.sin(w), y = n1.y * Math.cos(w) + n2.y * Math.sin(w), z = n1.z * Math.cos(w) + n2.z * Math.sin(w); f.pos.push(p[0] + x * r, p[1] + y * r, p[2] + z * r); f.nor.push(x, y, z); f.col.push(tinta.r, tinta.g, tinta.b); }
            if (i < m) for (let j = 0; j < lati; j++) { const k = da + i * (lati + 1) + j, l = k + lati + 1; f.ind.push(k, k + 1, l, k + 1, l + 1, l); }
        });
    };
    // una forma già pronta aggiunta al fascio; `colora(y)` dà il colore secondo l'altezza (-1..1)
    const aggiungi = (f, g, [x, y, z], s, colora) => {
        const da = f.pos.length / 3, p = g.attributes.position, n = g.attributes.normal, c = colora ? null : g.attributes.color;
        for (let i = 0; i < p.count; i++) { f.pos.push(x + p.getX(i) * s, y + p.getY(i) * s, z + p.getZ(i) * s); f.nor.push(n.getX(i), n.getY(i), n.getZ(i)); if (c) f.col.push(c.getX(i), c.getY(i), c.getZ(i)); else { const q = colora(p.getY(i)); f.col.push(q.r, q.g, q.b); } }
        if (g.index) for (let i = 0; i < g.index.count; i++) f.ind.push(da + g.index.getX(i)); else for (let i = 0; i < p.count; i++) f.ind.push(da + i);
    };
    // tante cose uguali in un disegno solo: {p: posto, s: grandezza, r: giri [x, y, z], c: colore, n: verso della luce}
    const tante = (g, m, lista, ombra = true) => {
        if (!lista.length) return null;
        let gg = g;
        if (lista[0].n) { gg = new BufferGeometry(); for (const k in g.attributes) gg.setAttribute(k, g.attributes[k]); gg.setIndex(g.index); const n = new Float32Array(lista.length * 3); lista.forEach((q, i) => n.set(q.n, i * 3)); gg.setAttribute('verso', new InstancedBufferAttribute(n, 3)); }
        const o = new InstancedMesh(gg, m, lista.length);
        lista.forEach((q, i) => { chi.position.set(q.p[0], q.p[1], q.p[2]); chi.rotation.set(q.r[0], q.r[1], q.r[2]); if (q.s.length) chi.scale.set(q.s[0], q.s[1], q.s[2]); else chi.scale.setScalar(q.s); chi.updateMatrix(); o.setMatrixAt(i, chi.matrix); o.setColorAt(i, q.c.isColor ? q.c : tinta.set(q.c)); });
        o.castShadow = ombra; o.receiveShadow = true; o.frustumCulled = false; if (lista[0].n) o.raycast = () => {};   // il dito tocca l'isola, non le foglie
        return o;
    };
    const unita = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };

    // --- i pezzi che si ripetono
    const ciuffoFoglie = (() => {   // tre foglioline aperte, piegate al centro
        const p = [], c = [], ind = [];
        for (let k = 0; k < 3; k++) { const a = k / 3 * GIRO, ca = Math.cos(a), sa = Math.sin(a), b = p.length / 3, q = [[0, -.05, 0, .72], [.42, .16, -.2, .95], [.42, .16, .2, .95], [.98, .3 + k * .1, 0, 1.12]]; for (const [x, y, z, l] of q) { p.push(x * ca - z * sa, y, x * sa + z * ca); c.push(l, l, l); } ind.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
        return geo(p, c, ind);
    })();
    const ciuffoErba = (() => {
        const p = [], c = [], ind = [];
        for (let k = 0; k < 11; k++) { const a = k * ORO, d = Math.sqrt((k + .5) / 11), x = Math.cos(a) * d * .85, z = Math.sin(a) * d * .85, h = 1 - d * .35 + caos(k, 1) * .3, l = .14, fx = x * 1.55 + (caos(k, 2) - .5) * .5, fz = z * 1.55 + (caos(k, 3) - .5) * .5, b = p.length / 3, t = a * 1.7; p.push(x - Math.cos(t) * l, 0, z - Math.sin(t) * l, x + Math.cos(t) * l, 0, z + Math.sin(t) * l, fx, h, fz); c.push(.82, .82, .82, .82, .82, .82, 1.16, 1.16, 1.1); ind.push(b, b + 1, b + 2); }
        return geo(p, c, ind);
    })();
    // una fronda lungo x, che si piega: larga per la palma, fitta e corta per il pino
    const fronda = (coppie, largo, sale, cade, fine) => {
        const p = [], c = [], ind = [], y = (u) => sale * u - cade * u * u;
        for (let i = 0; i < coppie; i++) for (const s of [-1, 1]) { const u = .06 + i / coppie * .92, b = p.length / 3, l = largo * (fine ? 1 - u * .85 : Math.sin(Math.PI * Math.min(1, u * .86 + .12)) ** .7), w = .55 / coppie, l0 = .74 + .3 * u; p.push(u - w, y(u - w), 0, u + w, y(u + w), 0, u + l * .62, y(u) - l * (fine ? .1 : .34), s * l); c.push(l0, l0, l0, l0, l0, l0, l0 + .22, l0 + .22, l0 + .16); ind.push(b, b + 1, b + 2); }
        return geo(p, c, ind);
    };
    const gPalma = fronda(17, .34, .42, .95, false), gPino = fronda(9, .5, 0, .28, true), gPalma0 = fronda(6, .4, .42, .95, false), gPino0 = fronda(3, .62, 0, .28, true);
    const bozza = (g, a, b, f, d) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(a + b * rumore(v.x * f + d, v.y * f + d, v.z * f + d)); p.setXYZ(i, v.x, v.y, v.z); } return g; };
    const gNucleo = bozza(new IcosahedronGeometry(1, 3), .82, .36, 2.2, 9), gSbuffo = mergeVertices(bozza(new IcosahedronGeometry(1, 1).deleteAttribute('uv').deleteAttribute('normal'), .82, .36, 2.2, 9)), gSasso = mergeVertices(new IcosahedronGeometry(1, 0).deleteAttribute('uv').deleteAttribute('normal')), gPietra = bozza(new IcosahedronGeometry(1, 1), .72, .5, 1.7, 5); gSbuffo.computeVertexNormals(); gSasso.computeVertexNormals();
    const lastre = new Map(), gLastra = (r) => {   // la piazza tonda, con lo spigolo smussato e l'immagine stesa dall'alto, dritta per chi guarda
        if (lastre.has(r)) return lastre.get(r);
        const g = new LatheGeometry([[r * 1.05, -.16], [r * 1.04, .09], [r * 1.015, .125], [r * .985, .14], [r * .5, .142], [0, .142]].map(([x, y]) => new Vector2(x, y)), 64), p = g.attributes.position, u = g.attributes.uv;
        for (let i = 0; i < p.count; i++) u.setXY(i, .5 + p.getX(i) / (r * 2.12), .5 - p.getZ(i) / (r * 2.12)); lastre.set(r, g); return g;
    };

    const isola = ({ raggio = 1, mondo, seme, alberi = 2, piazza = .86, numero, fatta, parte = 0, cascata, lato = 1, dettaglio = 1 }) => {
        const lontana = dettaglio < .5, fine0 = stringi(dettaglio / .4, 0, 1), G = lontana ? Math.round(26 + 26 * fine0) : 84;   // spicchi del giro; `fine0` = quanto è curata quella da lontano
        const g = new Group(), neve = mondo.pianta === 'pino', sabbia = mondo.pianta === 'palma', s0 = (seme * 7.31) % 97, piante = fascio();
        const orlo = Float32Array.from({ length: G + 1 }, (_, j) => { const a = (j % G) / G * GIRO; const q = frattale(Math.cos(a) * 1.4 + s0, Math.sin(a) * 1.4 + 20, s0) - .46; return raggio * (lontana ? Math.max(.95, 1.03 + .4 * q) : .93 + .5 * q); });
        const bordo = (a) => { const q = ((a / GIRO) % 1 + 1) % 1 * G, i = Math.floor(q); return orlo[i] + (orlo[Math.min(G, i + 1)] - orlo[i]) * (q - i); };
        const alto = (x, z) => (lontana ? 0 : .03) + liscio((Math.hypot(x, z) - piazza * 1.02) / .5) * (.05 + .42 * (frattale(x * .9 + s0, z * .9 + 30, 7) - .45));
        // l'acqua scende davanti, dal lato esterno: lì niente erba, rampicanti o sassi
        const aAcqua = Math.PI / 2 - lato * .95, vicinoAcqua = (x, z) => cascata && Math.abs(-Math.sin(aAcqua) * x + Math.cos(aAcqua) * z) < .25 && Math.cos(aAcqua) * x + Math.sin(aAcqua) * z > 0;

        // il prato, che al bordo si arrotonda e scende sulla roccia
        const pos = [], col = [], uv = [], R = lontana ? 4 + Math.round(fine0 * 3) : 17, C3 = lontana ? 2 : 3, luce = new Color(mondo.prato[1]), ombra = new Color(mondo.prato[0]), riva = new Color('#EBD3A0');
        const colorePrato = (x, z, q, out) => { out.copy(ombra).lerp(luce, stringi((frattale(x * 1.5 + s0, z * 1.5 + 11, 2) - .28) * 1.75, 0, 1)); if (sabbia) out.lerp(riva, liscio((q - .74 + frattale(x * 2, z * 2 + 40, 1) * .2) / .16)); return out; };
        for (let r = 0; r <= R; r++) for (let j = 0; j <= G; j++) {
            const a = (j % G) / G * GIRO, giu = Math.max(0, r - R + C3) / C3, q = r <= R - C3 ? r / (R - C3) * .965 : .965 + .06 * Math.sin(giu * Math.PI * .5), l = orlo[j] * q, x = Math.cos(a) * l, z = Math.sin(a) * l;
            pos.push(x, alto(x, z) - giu * giu * (.13 + .1 * rumore(a * 5 + s0, 3, 3) * Math.sin(Math.min(1, j / 3, (G - j) / 3) * 1.57)), z); uv.push(x * .9 + Math.cos(a) * giu * .22, z * .9 + Math.sin(a) * giu * .22);
            colorePrato(x, z, q, tinta).multiplyScalar(1 - giu * .22); col.push(tinta.r, tinta.g, tinta.b);
        }
        const gPrato = griglia(G, R, pos, col, uv); if (!lontana) g.add(mesh(gPrato, mTerreno));

        // sotto: un dito di terra, poi la roccia. Costoloni verticali, strati storti e punte che pendono
        const p2 = [], c2 = [], u2 = [], S = lontana ? 12 + Math.round(fine0 * 12) : 30, fondo = raggio * (1.18 + .3 * caos(seme, 1, 1)), scura = new Color(mondo.roccia[0]), chiara = new Color(mondo.roccia[1]), terra = new Color(mondo.terra), muschio = new Color(mondo.muschio);
        for (let r = 0; r <= S; r++) for (let j = 0; j <= G; j++) {
            const a = (j % G) / G * GIRO, ca = Math.cos(a), sa = Math.sin(a), u = (r / S) ** 1.12, stretto = (1 - u ** 1.75) ** .92, x0 = ca * stretto * orlo[j], z0 = sa * stretto * orlo[j];
            const punte = cresta(x0 * 1.05 + s0, z0 * 1.05 + 50, 3) ** 1.6, h = .1 + fondo * (u ** .95) * (.52 + .78 * punte * liscio(u * 2.2) + .2 * rumore(x0 * 3 + s0, z0 * 3 + 9, 5));
            const costola = cresta(ca * 2.3 + s0, sa * 2.3 + 60, h * .35 + s0), fine = cresta(ca * 5.2 + s0, sa * 5.2 + 70, h * 1.1), passo = h * 3.1 + frattale(ca * 1.6 + s0, sa * 1.6 + 5, h * .7) * 3.4, st = passo - Math.floor(passo), scalino = st < .8 ? 1 - st / .8 : (st - .8) / .2;
            const esce = .74 + .2 * costola + .07 * fine + (lontana ? .085 : .125) * scalino * (1 - u * .5) - .03, l = orlo[j] * (r === 0 ? .985 : Math.min(stretto * esce, .9 + h * .3));
            p2.push(ca * l, .02 + alto(ca * orlo[j], sa * orlo[j]) - h, sa * l); u2.push(j / G * 5, h * .62);
            // dentro le crepe scuro, sugli spigoli chiaro; sotto il prato c'è ombra, in basso meno luce
            const k = (costola - .45) * .75 + (fine - .5) * .35 + scalino * .38 + frattale(ca * 3 + s0, h * 2, sa * 3 + 8) * .5 - .12; tinta.copy(scura).lerp(chiara, stringi(k, 0, 1));
            const verde = liscio((frattale(ca * 2.4 + s0, h * 1.6, sa * 2.4 + 15) - .5 + scalino * .16 - u * .55) * 6); tinta.lerp(muschio, verde * (neve ? .85 : .6)).lerp(terra, u < .15 ? 1 - liscio((h - .12) / .2) : 0).multiplyScalar((.62 + .38 * liscio((h - .06) / .34)) * (1 - .3 * u) * (lontana ? (st > .72 ? .8 : 1.5) * (.85 + .5 * caos(Math.floor(passo), seme, 77)) : 1)); if (lontana && u > .1) tinta.lerp(altra.copy(terra).multiplyScalar(1.7), caos(Math.floor(passo), seme, 78) > .5 ? .5 : .16); c2.push(tinta.r, tinta.g, tinta.b);
        }
        const gRoccia = griglia(G, S, p2, c2, u2); if (!lontana) g.add(mesh(gRoccia, mRoccia));
        const roccia = (a, r) => { const k = (r * (G + 1) + Math.round(((a / GIRO) % 1 + 1) % 1 * G)) * 3; return [p2[k], p2[k + 1], p2[k + 2]]; };

        // la piazza di pietra col numero
        let colora; if (!lontana) {
            const L = 384, C = L / 2, tela = document.createElement('canvas'); tela.width = tela.height = L; const c = tela.getContext('2d'), quadro = new CanvasTexture(tela); quadro.colorSpace = 'srgb'; quadro.anisotropy = 8;
            const css = (a, b, k) => '#' + misto(a, b, k).getHexString();
            const dipingi = (k) => {   // k: 0 = pietra chiara, 1 = lime. Iniziata e non finita: centro nero, numero lime e bordo lime fin dove si è arrivati
                const meta = parte > 0 && !k, fin = Math.max(1, Math.round(parte * 18));
                c.fillStyle = css('#CFC8C4', '#A9CC1E', k); c.fillRect(0, 0, L, L);   // le fughe
                const lastrine = 18, fuga = 3;
                for (let i = 0; i < lastrine; i++) { const a = i / lastrine * GIRO, b = a + GIRO / lastrine, m = caos(i, seme, 3); c.fillStyle = css(m > .5 ? '#EDE8E3' : m > .22 ? '#E3DDD8' : '#D9D3D0', m > .5 ? '#D3F33A' : '#C6E82B', meta && (i + 5) % 18 < fin ? 1 : k); c.beginPath(); c.arc(C, C, C * .955, a + .02, b - .02); c.arc(C, C, C * .755, b - .025, a + .025, true); c.fill(); }
                c.fillStyle = meta ? '#17181B' : css('#F6F3EF', '#DDFB4E', k); c.beginPath(); c.arc(C, C, C * .74 - fuga, 0, 7); c.fill();
                c.fillStyle = 'rgba(70,60,50,.07)'; for (let i = 0; i < 260; i++) { const m = 1 + caos(i, seme, 4) * 4; c.fillRect(caos(i, seme, 1) * L, caos(i, seme, 2) * L, m, m); }
                // visto dall'alto di sbieco il numero si schiaccia: lo si disegna più alto del vero
                if (numero) { c.save(); c.translate(C, C); c.scale(1, 1.55); c.font = `800 ${L * .47}px -apple-system, "SF Pro Display", Arial`; c.textAlign = 'center'; const t = String(numero), h = c.measureText(t).actualBoundingBoxAscent || L * .29; c.fillStyle = meta ? 'transparent' : 'rgba(255,255,255,.75)'; c.fillText(t, 1.5, h / 2 + 2); c.fillStyle = meta ? '#D9FD38' : '#17181B'; c.fillText(t, 0, h / 2); c.restore(); }
                quadro.needsUpdate = true;
            };
            dipingi(fatta ? 1 : 0);
            const lastra = mesh(gLastra(piazza), new MeshStandardMaterial({ envMapIntensity: .3, map: quadro, roughness: .82 })); lastra.rotation.y = -lato * .1; g.add(lastra);   // appena girata verso il centro, dove sta chi guarda
            colora = (k) => { if (k !== g.userData.k) { g.userData.k = k; dipingi(k); } };
        }

        // per la forma leggera tutto finisce in un disegno solo: `foglia` = un triangolo girato a caso, `posa` = una forma già pronta, girata
        const foglia = (p, m, n, [a, b], c) => { const da = piante.pos.length / 3, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); for (const [u, w, l] of [[-.6, -.45, .86], [.6, -.45, .92], [0, .9, 1.16]]) { piante.pos.push(p[0] + (ca * u - sa * sb * w) * m, p[1] + cb * w * m, p[2] + (sa * u + ca * sb * w) * m); piante.nor.push(n[0], n[1], n[2]); piante.col.push(c.r * l, c.g * l, c.b * l); } piante.ind.push(da, da + 1, da + 2); };
        const posa = (g1, p, r1, s1, n, c) => { const da = piante.pos.length / 3, q = g1.attributes.position, k = g1.attributes.color; chi.position.set(...p); chi.rotation.set(...r1); chi.scale.setScalar(s1); chi.updateMatrix(); for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix4(chi.matrix); piante.pos.push(v.x, v.y, v.z); piante.nor.push(n[0], n[1], n[2]); piante.col.push(c.r * k.getX(i), c.g * k.getY(i), c.b * k.getZ(i)); } for (let i = 0; i < g1.index.count; i++) piante.ind.push(da + g1.index.getX(i)); };
        const foglie = [], erba = [], sassi = [], nuclei = [], fronde = [], legni = lontana ? piante : fascio(), colori = mondo.foglie;
        // uno sbuffo di chioma: dentro scuro, fuori foglie; `centro` = centro della chioma intera, per la luce
        const sbuffo = (x, y, z, r, q, centro, fitte = 118) => {
            if (lontana) {   // dentro scuro, fuori foglie larghe: il contorno resta mosso anche da lontano
                aggiungi(piante, fine0 > .2 ? gSbuffo : gSasso, [x, y, z], r * .92, (h) => misto(colori[0], colori[1], .1 + .75 * liscio(h * .5 + .5 + (y - centro[1]))));
                const quante = Math.round(24 + 46 * fine0), larga = 1.5 - .45 * fine0;
                for (let i = 0; i < quante; i++) {
                    const b = 1 - 2 * (i + .5) / quante, l = Math.sqrt(1 - b * b), a = i * ORO + q, d = r * (.84 + .3 * caos(i, q, 2)), px = x + Math.cos(a) * l * d, py = y + b * d * .9, pz = z + Math.sin(a) * l * d;
                    const n = unita((px - centro[0]) * 1.1 + Math.cos(a) * l * r * .8, (py - centro[1]) * 1.1 + b * r * .8 + .06, (pz - centro[2]) * 1.1 + Math.sin(a) * l * r * .8), chiaro = .44 + n[1] * .52 + (caos(i, q, 5) - .5) * .5, m = r * larga * (.24 + .13 * caos(i, q, 6));
                    foglia([px, py, pz], m, n, [caos(i, q, 7) * 6, caos(i, q, 8) * 6], chiaro < .5 ? misto(colori[0], colori[1], chiaro * 2) : misto(colori[1], colori[2], chiaro * 2 - 1));
                }
                return;
            }
            nuclei.push({ p: [x, y, z], s: [r * .9, r * .78, r * .9], r: [q, q * 2, 0], c: misto(colori[0], colori[1], .45) });
            for (let i = 0; i < fitte; i++) {
                const b = 1 - 2 * (i + .5) / fitte, l = Math.sqrt(1 - b * b), a = i * ORO + q, d = r * (.82 + .26 * caos(i, q, 2)), px = x + Math.cos(a) * l * d, py = y + b * d * .88, pz = z + Math.sin(a) * l * d, n = unita((px - centro[0]) * 1.1 + Math.cos(a) * l * r * .8, (py - centro[1]) * 1.1 + b * r * .8 + .06, (pz - centro[2]) * 1.1 + Math.sin(a) * l * r * .8);
                const chiaro = .42 + n[1] * .46 + (caos(i, q, 5) - .5) * .45, m = .066 + .034 * caos(i, q, 6);
                foglie.push({ p: [px, py, pz], s: m, r: [caos(i, q, 7) * 6, caos(i, q, 8) * 6, caos(i, q, 9) * 6], n, c: chiaro < .5 ? misto(colori[0], colori[1], chiaro * 2) : misto(colori[1], colori[2], chiaro * 2 - 1) });
            }
        };
        const albero = (x, z, h, q) => {
            const y = alto(x, z) - .03, via = caos(q, 3, 3) - .5, cort = misto(mondo.tronco, '#2A1D17', .25), chiaro = new Color(mondo.tronco);
            if (neve) {
                tubo(legni, [[x, y, z], [x, y + h * .5, z], [x, y + h * .97, z]], h * .05, h * .008, lontana ? 4 : 7, cort, chiaro);
                if (lontana) {
                    const piani = 5 + Math.round(fine0 * 2);
                    for (let k = 0; k < piani; k++) {
                        const u = k / (piani - 1), lungo = h * .39 * (1 - u * .84), yy = y + h * (.2 + u * .74), m = Math.round((8 + 3 * fine0) - u * 4);
                        for (let i = 0; i < m; i++) { const a = i / m * GIRO + k * 1.7, giu = -.14 - u * .25 + (caos(i, k, q) - .5) * .18, lu = lungo * (.88 + caos(i, k, q + 1) * .26), forma = fine0 > .2 ? gPino : gPino0; posa(forma, [x, yy, z], [0, -a, giu], lu, unita(Math.cos(a) * .9, .6, Math.sin(a) * .9), misto(colori[0], colori[1], caos(i, k, 4) * .7 + u * .4)); if (caos(i, k, q + 5) < .7) posa(gPino0, [x + Math.cos(a) * lu * .08, yy + .03 * h, z + Math.sin(a) * lu * .08], [0, -a, giu], lu * .8, unita(Math.cos(a) * .4, .9, Math.sin(a) * .4), new Color(colori[2])); }
                    }
                    return;
                }
                for (let k = 0; k < 8; k++) { const u = k / 7, lungo = h * .37 * (1 - u * .84), yy = y + h * (.2 + u * .74), m = Math.round(11 - u * 6); for (let i = 0; i < m; i++) { const a = i / m * GIRO + k * 1.7, giu = -.12 - u * .25 + (caos(i, k, q) - .5) * .16, n = unita(Math.cos(a) * .9, .75, Math.sin(a) * .9), lu = lungo * (.88 + caos(i, k, q + 1) * .24); fronde.push({ p: [x, yy, z], s: [lu, lu, lu * .8], r: [0, -a, giu], n, c: misto(colori[0], colori[1], caos(i, k, 4) * .7 + u * .4) }); if (caos(i, k, q + 5) < .8) fronde.push({ p: [x + Math.cos(a) * lu * .1, yy + .018 * h, z + Math.sin(a) * lu * .1], s: [lu * .84, lu * .8, lu * .56], r: [0, -a, giu], n: unita(n[0] * .5, .9, n[2] * .5), c: colori[2] }); } }
                return;
            }
            if (sabbia) {
                const sporge = via > 0 ? .34 : -.34, m = lontana ? 3 : 8, punti = Array.from({ length: m + 1 }, (_, i) => { const u = i / m; return [x + sporge * h * u * u, y + h * .98 * u, z - h * .05 * u]; }), cima = punti[m];
                tubo(legni, punti, h * .058, h * .032, lontana ? 4 : 8, cort, chiaro);
                if (lontana) { for (let k = 0; k < 11; k++) { const a = k * ORO, su = k < 4 ? .42 : k < 8 ? .1 : -.22; posa(fine0 > .2 ? gPalma : gPalma0, cima, [0, -a, su], h * (.64 + .12 * caos(k, q, 1)), unita(Math.cos(a) * .55, 1 - k * .06, Math.sin(a) * .55), misto(colori[k < 5 ? 1 : 0], colori[k < 8 ? 2 : 1], .15 + caos(k, q, 2) * .5)); } return; }
                for (let i = 1; i < 8; i++) { const [a, b, d] = punti[i]; tubo(legni, [[a, b - .012, d], [a, b + .012, d]], h * (.066 - i * .0032), h * (.056 - i * .003), 8, chiaro, cort); }
                for (let k = 0; k < 3; k++) nuclei.push({ p: [cima[0] + Math.cos(k * 2.1) * .05 * h, cima[1] - .05 * h, cima[2] + Math.sin(k * 2.1) * .05 * h], s: .042 * h, r: [0, 0, 0], c: '#7B4F2C' });
                for (let k = 0; k < 13; k++) { const a = k * ORO, su = k < 5 ? .42 : k < 9 ? .1 : -.22, lu = h * (.62 + .12 * caos(k, q, 1)); fronde.push({ p: cima, s: lu, r: [0, -a, su], n: unita(Math.cos(a) * .55, 1 - k * .05, Math.sin(a) * .55), c: misto(colori[k < 6 ? 1 : 0], colori[k < 9 ? 2 : 1], .2 + caos(k, q, 2) * .5) }); }
                return;
            }
            const cil = mondo.pianta === 'ciliegio', cy = y + h * .82, cx = x + via * h * .22, centro = [cx, cy - h * .1, z];
            tubo(legni, [[x, y - .03, z], [x + via * .02, y + h * .06, z], [x + via * h * .05, y + h * .28, z], [cx, y + h * .6, z]], h * .075, h * .04, lontana ? 4 : 8, cort, chiaro);
            if (!lontana) for (let k = 0; k < 3; k++) { const a = k * 2.1 + q + .5; tubo(legni, [[x, y, z], [x + Math.cos(a) * h * .06, y + .012, z + Math.sin(a) * h * .06], [x + Math.cos(a) * h * .14, y - .012, z + Math.sin(a) * h * .14]], h * .04, h * .008, 5, cort); }
            const sbuffi = cil ? [[0, .12, 0, .25], [.33, 0, .06, .22], [-.34, -.02, 0, .22], [.13, .02, .27, .2], [-.14, .04, -.24, .2], [.02, .27, 0, .18], [-.16, .02, .22, .17]] : [[0, .06, 0, .29], [.26, -.02, .06, .24], [-.27, -.03, .02, .24], [.08, -.06, .25, .21], [-.06, .24, -.02, .23], [.1, -.02, -.24, .2]];
            sbuffi.forEach(([a, b, d, r], k) => { if (lontana && k > 3 + Math.round(fine0 * 3)) return; const px = cx + a * h, py = cy + b * h, pz = z + d * h; if (k && k < 5 && !lontana) tubo(legni, [[x + via * h * .1, y + h * .42, z], [(cx + px) / 2, y + h * .58, (z + pz) / 2], [px, py - r * h * .3, pz]], h * .032, h * .012, 5, cort); sbuffo(px, py, pz, r * h, q + k * 3.7, centro); });
        };
        // alberi e cespugli stanno dietro e verso l'esterno: davanti alla piazza resta libero, e il numero dell'isola dietro si vede
        const posti = [[.86, .56, 1], [-.36, .66, .72], [1.42, .66, .54], [.2, .8, .6]];
        for (let k = 0; k < alberi; k++) { const [gira, fuori, grande] = posti[k % 4], a = -Math.PI / 2 + lato * gira + (caos(seme, k, 6) - .5) * .16, d = piazza * 1.05 + (bordo(a) - piazza * 1.05) * fuori; albero(Math.cos(a) * d, Math.sin(a) * d, (lontana ? .82 : Math.min(1.3, raggio * .74)) * grande * (.94 + caos(seme, k, 2) * .14) * (neve ? 1.18 : 1), seme + k * 11); }
        if (lontana) {
            // dal bordo l'erba scende sulla roccia a ciuffi, più lunga qua e là; con la neve sono ghiaccioli, sulla sabbia quasi niente
            const M = Math.round((sabbia ? 30 : 52) + 80 * fine0);
            for (let i = 0; i < M; i++) {
                const a = (i + caos(i, seme, 51) * .9) / M * GIRO, ca = Math.cos(a), sa = Math.sin(a), l = bordo(a) * 1.005, ciocca = liscio(rumore(a * 2.6 + s0, 4, 4) * 2.2 - .6), h = (sabbia ? .05 : .09) + (sabbia ? .07 : .2) * ciocca * caos(i, seme, 52), w = 2.4 / M * (1.1 - .3 * fine0), y = alto(ca * l, sa * l) - .015, x = ca * l, z = sa * l, da = piante.pos.length / 3;
                colorePrato(x, z, sabbia ? .8 : .9, tinta); if (neve) tinta.set('#F4FAFF'); const n = unita(ca * .75, .62, sa * .75);
                for (const [u, g1, f, k] of [[-1, 0, 0, .8], [1, 0, 0, .86], [(caos(i, seme, 53) - .5) * 1.4, 1, .035, neve ? .92 : 1.12]]) { piante.pos.push(x - sa * w * u + ca * f, y - h * g1, z + ca * w * u + sa * f); piante.nor.push(n[0], n[1], n[2]); piante.col.push(tinta.r * k, tinta.g * k, tinta.b * k); }
                piante.ind.push(da, da + 1, da + 2);
            }
            // prato e roccia in una forma sola, a due gruppi: ognuno ha la sua trama
            const corpo = new BufferGeometry(), np = gPrato.attributes.position.count, unisci = (k, d) => { const a = gPrato.attributes[k].array, b = gRoccia.attributes[k].array, q = new Float32Array(a.length + b.length); q.set(a); q.set(b, a.length); corpo.setAttribute(k, new Float32BufferAttribute(q, d)); };
            unisci('position', 3); unisci('normal', 3); unisci('color', 3); unisci('uv', 2); corpo.setIndex([...gPrato.index.array, ...Array.from(gRoccia.index.array, (i) => i + np)]); corpo.addGroup(0, gPrato.index.count, 0); corpo.addGroup(gPrato.index.count, gRoccia.index.count, 1);
            return { corpo, alberi: geo(piante.pos, piante.col, piante.ind, piante.nor) };
        }
        if (!sabbia && !neve) for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + lato * [.3, 1.24, -.8, 2.02][k], d = bordo(a) * .87, r = .13 + .06 * caos(seme, k, 14), x = Math.cos(a) * d, z = Math.sin(a) * d, y = alto(x, z) + r * .45; sbuffo(x, y, z, r, seme + k, [x, y - r * .5, z], 64); }

        // l'erba: ciuffi fitti e corti dello stesso colore del prato, che al bordo pendono in fuori
        const quanta = neve ? 60 : 760, scala = raggio / 1.6;
        for (let i = 0; i < quanta * scala; i++) {
            const a = i * ORO, l = bordo(a), min = piazza * 1.1, q = Math.sqrt((min / l) ** 2 + (1 - (min / l) ** 2) * caos(i, seme, 12)), d = l * q * .995, x = Math.cos(a) * d, z = Math.sin(a) * d; if (vicinoAcqua(x, z)) continue;
            const cad = liscio((q - .9) / .1), h = (.075 + .055 * caos(i, seme, 13)) * (sabbia && q > .8 ? .8 : 1); if (sabbia && q > .84 && i % 3) continue;
            colorePrato(x, z, sabbia ? .5 : q, tinta); if (neve) tinta.lerp(altra.set('#7C9A8E'), .55); else tinta.lerp(luce, .12 + .25 * caos(i, seme, 15));
            erba.push({ p: [x, alto(x, z) - .012 - cad * .035, z], s: [h * 1.05, h * (1 + .3 * cad), h * 1.05], r: [Math.sin(a) * cad * .95, 0, -Math.cos(a) * cad * .95], n: unita(Math.cos(a) * cad * .7, 1, Math.sin(a) * cad * .7), c: tinta.clone() });
        }
        // fiori, sassi e qualche scheggia che resta sospesa sotto
        for (let i = 0; i < 26 * scala; i++) { const a = caos(i, seme, 21) * GIRO, l = bordo(a), d = piazza * 1.14 + (l * .94 - piazza * 1.14) * caos(i, seme, 22), x = Math.cos(a) * d, z = Math.sin(a) * d, s = .017 + .009 * caos(i, 5, seme); if (!vicinoAcqua(x, z)) sassi.push({ p: [x, alto(x, z) + (neve ? .01 : .085), z], s, r: [0, i, 0], c: mondo.fiori[i % 3] }); }
        for (let i = 0; i < 8; i++) { const a = -Math.PI * caos(i, seme, 31) + (i % 4 ? 0 : Math.PI * .5), d = piazza * 1.25 + (bordo(a) * .9 - piazza * 1.25) * caos(i, seme, 32), x = Math.cos(a) * d, z = Math.sin(a) * d, s = .05 + .09 * caos(i, seme, 33) ** 2; if (!vicinoAcqua(x, z)) sassi.push({ p: [x, alto(x, z) + s * .15, z], s: [s * 1.4, s * .85, s], r: [i, i * 2, 0], c: misto(mondo.roccia[0], mondo.roccia[1], .45 + caos(i, seme, 34) * .5) }); }
        for (let i = 0; i < 3; i++) { const a = i * 2.2 + seme, s = .03 + .045 * caos(i, seme, 35), d = raggio * (.12 + .4 * caos(i, seme, 36)); sassi.push({ p: [Math.cos(a) * d, -fondo * (1.32 + .2 * caos(i, seme, 37)) + d * .45, Math.sin(a) * d], s: [s, s * 1.5, s], r: [i, i, .3], c: misto(mondo.roccia[0], mondo.roccia[1], .35) }); }

        // dal bordo pendono radici e rampicanti; con la neve, ghiaccioli
        for (let i = 0; i < (neve ? 26 : 13) * scala; i++) {
            const a = i * ORO + s0, [x, y, z] = roccia(a, 1), ca = Math.cos(a), sa = Math.sin(a), lungo = caos(i, seme, 41); if (vicinoAcqua(x, z)) continue;
            if (neve) { const h = .1 + .26 * lungo * lungo; tubo(legni, [[x + ca * .02, y + .05, z + sa * .02], [x + ca * .022, y - h * .5, z + sa * .022], [x + ca * .02, y - h, z + sa * .02]], .026, .002, 6, '#E6F3FF', '#B5D8F5'); continue; }
            const h = .28 + .62 * lungo, punti = []; for (let k = 0; k <= 7; k++) { const u = k / 7, w = Math.sin(u * 5 + i) * .035 * u; punti.push([x * (1.015 - u * u * .1) + ca * .035 - sa * w, y + .06 - h * u, z * (1.015 - u * u * .1) + sa * .035 + ca * w]); }
            if (sabbia || i % 3 === 0) { tubo(legni, punti, .017, .004, 5, misto(mondo.tronco, '#A98B6B', .3), misto(mondo.tronco, '#CDB08C', .4)); continue; }
            tubo(legni, punti, .008, .004, 4, '#4E6B2C');
            punti.forEach(([px, py, pz], k) => { for (let m = 0; m < 2; m++) foglie.push({ p: [px, py + m * h * .07, pz], s: .062 * (1.1 - k * .07), r: [caos(i, k, m) * 6, caos(i, k, m + 3) * 6, 0], n: unita(ca, .55, sa), c: misto('#3C6B27', '#79AC3F', caos(i, k, m + 6)) }); });
        }
        if (mondo.pianta === 'ciliegio') for (let i = 0; i < 90; i++) { const a = caos(i, seme, 51) * GIRO, d = piazza * 1.1 + (bordo(a) * .95 - piazza * 1.1) * caos(i, seme, 52), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!vicinoAcqua(x, z)) foglie.push({ p: [x, alto(x, z) + .07, z], s: .035, r: [0, i, 0], n: [0, 1, 0], c: misto(colori[1], colori[2], caos(i, seme, 53)) }); }   // petali caduti

        for (const o of [legni.mesh(), tante(gNucleo, mNucleo, nuclei), tante(ciuffoFoglie, mFoglia, foglie), tante(sabbia ? gPalma : gPino, mFoglia, fronde), tante(ciuffoErba, mErba, erba, false), tante(gPietra, mSasso, sassi)]) if (o) g.add(o);
        if (cascata) g.add(acqua(bordo(aAcqua), alto, aAcqua, fondo, piazza));
        return { g, colora };
    };

    // l'acqua: un rivolo nel prato che scavalca il bordo e cade, si allarga e svanisce in una nebbiolina
    const righe = (() => {
        const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.fillStyle = 'rgba(96,180,226,.74)'; g.fillRect(0, 0, 128, 256);
        for (let i = 0; i < 230; i++) { const x = caos(i, 1, 40) * 128, y = caos(i, 2, 40) * 256, h = 40 + caos(i, 3, 40) * 130, l = 1 + caos(i, 5, 40) * 5; for (const k of [0, -256]) { const f = g.createLinearGradient(0, y + k, 0, y + k + h); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(.5, `rgba(255,255,255,${.25 + .5 * caos(i, 4, 40)})`); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(x, y + k, l, h); } }
        const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = 'srgb'; return t;
    })();
    const mAcqua = new MeshBasicMaterial({ map: righe, vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide });
    const acqua = (l, alto, a, fondo, piazza) => {
        const dx = Math.cos(a), dz = Math.sin(a), g = new Group(), p = [], c = [], u = [], ind = [], Q = 34, T = 6, da = piazza * 1.1;
        for (let i = 0; i <= Q; i++) {
            const k = i / Q, piano = Math.min(1, k / .24), cade = Math.max(0, (k - .24) / .76), d = cade ? l * 1.03 + .2 * Math.sqrt(cade) : da + (l * 1.03 - da) * piano, y = cade ? alto(dx * l, dz * l) - .01 - cade ** 1.4 * fondo * 1.35 : alto(dx * d, dz * d) + .035, largo = .1 + .07 * piano + .07 * cade, bianco = liscio((k - .18) / .1), opaco = liscio(k * 14) * liscio((1 - k) * 2.1);
            for (let j = 0; j <= T; j++) { const s = j / T * 2 - 1, gobba = (1 - s * s) * (cade ? .06 : .012); p.push(dx * (d + (cade ? gobba : 0)) - dz * largo * s, y + (cade ? 0 : gobba), dz * (d + (cade ? gobba : 0)) + dx * largo * s); c.push(.88 + .12 * bianco, .96 + .04 * bianco, 1, opaco * (1 - Math.abs(s) ** 4 * .75)); u.push(s * .5 + .5, -k * 1.9); }
            if (i < Q) for (let j = 0; j < T; j++) { const b = i * (T + 1) + j; ind.push(b, b + 1, b + T + 1, b + 1, b + T + 2, b + T + 1); }
        }
        const o = new BufferGeometry(); o.setAttribute('position', new Float32BufferAttribute(p, 3)); o.setAttribute('color', new Float32BufferAttribute(c, 4)); o.setAttribute('uv', new Float32BufferAttribute(u, 2)); o.setIndex(ind); const m = new Mesh(o, mAcqua); m.renderOrder = 1; g.add(m);
        const nebbia = new Sprite(new SpriteMaterial({ map: sbuffi()[1], transparent: true, opacity: .7, depthWrite: false })); nebbia.position.set(dx * (l * 1.03 + .25), alto(dx * l, dz * l) - fondo * 1.02, dz * (l * 1.03 + .25)); nebbia.scale.set(1.3, .8, 1); nebbia.renderOrder = 2; nebbia.raycast = () => {}; g.add(nebbia);
        return g;
    };

    // il ponticello: assi spesse su due travi che pendono appena, paletti e corrimano di corda
    const gAsse = new BoxGeometry(1, 1, 1);
    const ponte = (a, b, largo) => {
        const g = new Group(), dir = new Vector3().subVectors(b, a), piatto = Math.hypot(dir.x, dir.z), nx = dir.x / piatto, nz = dir.z / piatto, da = new Vector3(a.x + nx * largo * .8, a.y + .1, a.z + nz * largo * .8), fino = new Vector3(b.x - nx * largo * .8, b.y + .1, b.z - nz * largo * .8), giro = Math.atan2(nx, nz);
        const lungo = da.distanceTo(fino), punto = (u, s = 0, h = 0) => new Vector3().lerpVectors(da, fino, u).add(new Vector3(nz * s, h - Math.sin(Math.PI * u) * .12, -nx * s)), sale = Math.atan2(fino.y - da.y, piatto), f = fascio(), t = (u, s, h) => punto(u, s, h).toArray();
        const m = Math.max(5, Math.round(lungo / .125)), assi = new InstancedMesh(gAsse, mAsse, m), N = 12; assi.castShadow = assi.receiveShadow = true; assi.frustumCulled = false; for (let i = 0; i < m; i++) assi.setColorAt(i, misto('#8A6240', '#C79A68', caos(i, a.x, 3))); g.add(assi);
        for (const s of [-1, 1]) {
            tubo(f, Array.from({ length: N + 1 }, (_, i) => t(i / N, s * .2, -.045)), .024, .024, 6, '#6B4A31'); tubo(f, Array.from({ length: N + 1 }, (_, i) => t(i / N, s * .3, .27 - Math.sin(Math.PI * i / N) * .07)), .016, .016, 6, '#D8BF97');
            for (const u of [.02, .98]) tubo(f, [t(u, s * .3, -.2), t(u, s * .3, .33)], .04, .034, 8, '#6B4A31', '#94704C');
            for (let i = 1; i < 5; i++) { const u = i / 5; tubo(f, [t(u, s * .29, 0), t(u, s * .3, .27 - Math.sin(Math.PI * u) * .07)], .009, .009, 4, '#CDB186'); }
        }
        const corde = f.mesh(); g.add(corde);
        return { g, stendi: (k) => { if (g.userData.k === k) return; g.userData.k = k; g.visible = k > 0; corde.visible = k > .5; for (let i = 0; i < m; i++) { const u = (i + .5) / m, n = liscio(k * 2 - u); chi.position.copy(punto(u, 0, (1 - n) * .5)); chi.rotation.set(-sale + Math.cos(Math.PI * u) * .1, giro + (caos(i, a.z, 7) - .5) * .07, 0); chi.scale.set(Math.max(.001, (.6 + caos(i, a.z, 8) * .05) * n), .045, Math.max(.001, .104 * n)); chi.updateMatrix(); assi.setMatrixAt(i, chi.matrix); } assi.instanceMatrix.needsUpdate = true; } };
    };

    // le nuvole: sbuffi con la luce dall'alto e un'ombra appena azzurra, che svaniscono prima del bordo dell'immagine
    let fatti = null; const sbuffi = () => fatti || (fatti = [1, 2, 3].map((q) => {
        const W = 256, H = 160, d = new Uint8Array(W * H * 4), den = new Float32Array(W * H), palle = Array.from({ length: 11 }, (_, i) => { const u = (i + .5) / 11, alta = Math.sin(Math.PI * u); return [46 + u * 164, 104 - caos(i, q, 52) * 40 * alta, 17 + (12 + 24 * caos(i, q, 51)) * alta]; });
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (const [a, b, r] of palle) { const e = ((x - a) ** 2 + (y - b) ** 2) / (r * r * 1.9); if (e < 1) s += (1 - e) ** 2; } if (s) s = liscio(s * .8 + (frattale(x / 26 + q * 9, y / 22, q) - .55) * .9 * Math.min(1, s * 2)) ** 1.25; den[y * W + x] = s * liscio(Math.min(x, W - x, y, H - y) / 22); }
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = den[y * W + x], k = (H - 1 - y) * W + x, sopra = den[Math.max(0, y - 13) * W + Math.max(0, x - 7)], o = stringi((sopra - .25) * .5 * (y / H), 0, 1) * .42; d[k * 4] = 255 - 44 * o; d[k * 4 + 1] = 255 - 27 * o; d[k * 4 + 2] = 255 - 6 * o; d[k * 4 + 3] = s * 255; }
        const t = new DataTexture(d, W, H); t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = 'srgb'; t.needsUpdate = true; return t;   // non da una tela: lì il trasparente è nero e lascia un contorno grigio
    }));
    // stanno solo dietro a tutte le isole o davanti e in basso: mai in mezzo, dove la roccia le taglierebbe di netto
    const nuvole = (centro, p) => {
        const g = new Group(), l = [];
        const una = (x, y, z, s, o, k, davanti) => { const n = new Sprite(new SpriteMaterial({ map: sbuffi()[k % 3], transparent: true, opacity: o, depthWrite: false, depthTest: !davanti, fog: false })); n.scale.set(s * 1.6, s, 1); n.position.set(centro + x, y, z); n.renderOrder = davanti ? 5 : -5; n.raycast = () => {}; n.userData = { x: centro + x, y, fase: caos(k, p, 60) * 6 }; g.add(n); l.push(n); };
        for (let k = 0; k < 8; k++) una((k - 3.5) * 2.5 + (caos(k, p, 61) - .5) * 2, -7 - caos(k, p, 62) * 4, -13 - caos(k, p, 63) * 4, 4.6 + caos(k, p, 64) * 2.4, .95, k);
        for (let k = 0; k < 6; k++) una((k % 2 ? 1 : -1) * (3 + caos(k, p, 65) * 5), -2.5 + k * 1.25 + caos(k, p, 66), -14 - caos(k, p, 67) * 7, 2.6 + caos(k, p, 68) * 2.4, .9, k + 9);
        for (let k = 0; k < 4; k++) una((k - 1.5) * 2.9 + (caos(k, p, 70) - .5), -4.6 - caos(k, p, 71) * .7, 4.2, 3 + caos(k, p, 72) * .8, .92, k + 20, true);
        return { g, muovi: (t, resto) => l.forEach((n, i) => { const d = n.userData; n.position.x = d.x + (calmo ? 0 : Math.sin(t * .11 + d.fase) * .7) + (i % 2 ? 1 : -1) * resto * -1.5; n.position.y = d.y + resto * 2.2 + (calmo ? 0 : Math.sin(t * .3 + d.fase) * .08); }) };
    };
    return { isola, ponte, nuvole, sbuffi, trame: { prato: tPrato, roccia: tRoccia }, vento: (t) => { tempo.value = t; righe.offset.y = t * .5; } };
};
