// Le isole dell'allenamento in 3D (three.js): in scena c'è UNA settimana, un'isola sospesa per ogni allenamento, unite da
// ponticelli di legno. URBIOS sta su quella di oggi; di lato si vola alla settimana dopo, in fondo c'è il traguardo.
// Terreno, piante e nuvole stanno in `natura3d.js`. Sulla scena non ci sono riquadri: nome e tasto stanno sotto, in
// `Palestra.jsx`. Qui si dice solo dove sono le isole, per i pulsanti invisibili. Caricata solo in Palestra.
import {
    BoxGeometry, CylinderGeometry, DirectionalLight, DoubleSide, DynamicDrawUsage, ExtrudeGeometry, Fog, Group, HemisphereLight,
    InstancedMesh, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, NoToneMapping, Object3D, PCFSoftShadowMap,
    PerspectiveCamera, PMREMGenerator, Raycaster, Scene, Shape, SphereGeometry, SRGBColorSpace, Color, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { pelle } from './forme.js';
import { natura, MONDI } from './natura3d.js';

const LIME = '#D9FD38', BIANCO = '#FFFFFF', LARGO = 1.62, PAGINA = 15.5, ORO = 2.399963;
const FOV = 26, PENDE = .56, ALZA = .6;   // la camera guarda dall'alto di 32 gradi; ALZA = quanto URBIOS resta sospeso sopra al numero
// dove stanno le isole di una settimana, secondo quante sono: [di lato, quanto indietro]. Un sentiero che gira, mai in fila
const FORME = {
    1: [[0, 0]], 2: [[-.56, 0], [.56, .7]], 3: [[-.72, 0], [.62, .35], [-.3, 1.45]], 4: [[-.98, .1], [.08, 0], [1, .55], [-.2, 1.45]],
    5: [[-1, .1], [.02, 0], [1.02, .4], [.5, 1.5], [-.6, 1.45]], 6: [[-1, .1], [.02, 0], [1.02, .3], [1, 1.5], [0, 1.4], [-1, 1.6]], 7: [[-1, .1], [.02, 0], [1.02, .3], [.6, 1.4], [-.5, 1.3], [-.85, 2.45], [.3, 2.65]],
};
const FESTA = [LIME, '#45BCEB', '#A58CF3', '#6FA8FF', BIANCO];
const stringi = (v, a, b) => Math.max(a, Math.min(b, v));
const liscio = (x) => { const t = stringi(x, 0, 1); return t * t * (3 - 2 * t); };
const molla = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-6 * x) * Math.cos(x * 9));   // arriva, passa un poco e torna
const sale1 = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-7.5 * x) * Math.cos(x * 7.5));   // lo stesso, ma quasi senza passare: le isole non toccano il titolo

// --- il calore: scheda grafica, riflessi, trame e materiali restano pronti tra un'apertura e l'altra. La prima volta si
// preparano a piccoli passi: da `prepara()` mentre si è ancora in Home, o se no dalla scena, con le nuvole già in movimento
let caldo = null;
const illumina = (scene) => {
    scene.fog = new Fog('#EDF6FF', 24, 62); scene.add(new HemisphereLight('#F3F8FF', '#B9AFC9', 1.15));
    const sole = new DirectionalLight('#FFF3DC', 2.7); sole.castShadow = true; sole.shadow.mapSize.set(2048, 2048);
    Object.assign(sole.shadow.camera, { left: -8, right: 8, top: 10, bottom: -8, near: 1, far: 45 }); sole.shadow.radius = 4; sole.shadow.bias = -.0006; sole.shadow.normalBias = .03;
    scene.add(sole, sole.target); return sole;
};
const roba = (o, l) => {   // tutto quello che occupa la scheda grafica
    if (o.geometry) l.add(o.geometry); if (o.isInstancedMesh) l.add(o);
    for (const m of [o.material].flat()) if (m) { l.add(m); for (const k of ['map', 'bumpMap', 'alphaMap', 'normalMap', 'roughnessMap']) if (m[k]) l.add(m[k]); }
};
const accendi = () => {
    const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(8, 8, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap; renderer.toneMapping = NoToneMapping;
    const c = { renderer, terra: natura({}), ambiente: null, usato: false, perso: false, attesa: false, tieni: new Set(), passi: [] };
    renderer.domElement.addEventListener('webglcontextlost', () => { c.perso = true; if (caldo === c) caldo = null; });
    // un campione di ogni materiale, con le ombre: finché esiste, i suoi programmi non si rifanno mai più
    const prova = new Scene(), occhio = new PerspectiveCamera(40, 1, 1, 60), pezzi = []; illumina(prova); occhio.position.set(0, 6, 22); occhio.lookAt(0, 0, 0);
    const mostra = (l) => () => { pezzi.forEach((o) => { o.visible = l.includes(o); }); renderer.render(prova, occhio); };
    c.passi.push(
        () => { const stanza = new PMREMGenerator(renderer), aula = new RoomEnvironment(); c.ambiente = stanza.fromScene(aula, .04); prova.environment = c.ambiente.texture; stanza.dispose(); },
        () => {
            const g = new Group(); g.add(c.terra.isola({ raggio: LARGO, mondo: MONDI[0], seme: 3, alberi: 2, piazza: .8, numero: 1, cascata: true, lato: 1 }).g);
            const ponte = c.terra.ponte(new Vector3(-3, 0, 0), new Vector3(3, 0, 0), LARGO); ponte.stendi(1); g.add(ponte.g, c.terra.nuvole(0, 0).g);
            const liscia = (altro) => new MeshStandardMaterial({ roughness: .4, envMapIntensity: .4, ...altro }), tonda = new SphereGeometry(1, 6, 4), tante = new InstancedMesh(tonda, liscia(), 1); tante.setColorAt(0, new Color(LIME)); tante.setMatrixAt(0, new Object3D().matrix);
            const velo = new Mesh(tonda, new MeshBasicMaterial({ transparent: true, depthWrite: false })); g.add(new Mesh(tonda, liscia()), new Mesh(tonda, liscia({ side: DoubleSide })), tante, velo);
            g.children.slice(-4, -1).forEach((o) => { o.castShadow = o.receiveShadow = true; }); prova.add(g);
            g.traverse((o) => { if (o.material) { o.frustumCulled = false; pezzi.push(o); roba(o, c.tieni); } });
        },
        () => { c.attesa = true; renderer.compileAsync(prova, occhio).catch(() => {}).then(() => { c.attesa = false; }); },
        ...[0, 1, 2, 3].map((k) => () => mostra(pezzi.filter((_, i) => i % 4 === k))()),
    );
    return c;
};
const passo = (c) => {   // il prossimo pezzo da preparare; falso quando è tutto pronto
    if (c.attesa) return true;
    const p = c.passi.shift(); if (!p) return false;
    try { p(); } catch (e) { console.error(e); } return true;
};
// Da chiamare in Home, a cose ferme: poi la Palestra si apre subito. Si può chiamare quante volte si vuole.
export const prepara = async () => {
    const respiro = () => new Promise((ok) => { setTimeout(ok, 120); });
    if (!caldo) { caldo = accendi(); await respiro(); }
    const c = caldo; while (c === caldo && !c.usato && passo(c)) await respiro();
};

// `finito` = tappa appena completata (-1 se si sta solo guardando): la si vede diventare fatta e URBIOS passa avanti.
// `spazio()` dice quanti pixel sono coperti in alto e in basso dalle scritte: le isole stanno intere in quel che resta.
// `daUniverso` = si arriva dalla panoramica: niente ingresso, solo la fine del volo verso l'isola `scelta`.
export const strada = (el, { tappe, qui, finito = -1, scelta, calmo, daUniverso = false, spazio, onPosizioni, onPagina, onTocco }) => {
    if (!caldo) caldo = accendi();
    const forno = caldo.usato ? accendi() : caldo, { renderer, terra } = forno; forno.usato = true;
    const tela = renderer.domElement; tela.className = 'v3-tela'; tela.style.cssText = ''; tela.setAttribute('aria-hidden', 'true'); el.prepend(tela);
    const scene = new Scene(), sole = illumina(scene);
    const camera = new PerspectiveCamera(FOV, 1, 1, 220);
    const mats = new Map(), mat = (c, altro) => { const k = c + JSON.stringify(altro || {}); if (!mats.has(k)) mats.set(k, new MeshStandardMaterial({ color: c, roughness: .4, envMapIntensity: .4, ...altro })); return mats.get(k); };
    const palla = new SphereGeometry(1, 16, 12), fantasma = new Object3D(), tinta = new Color();
    const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };

    // --- le settimane: ognuna è una pagina di isole, a zig-zag verso l'alto e verso il fondo
    const n = tappe.length, settimane = [];
    tappe.forEach((t, i) => { const u = settimane[settimane.length - 1]; if (u && u.w === t.w) u.a = i; else settimane.push({ w: t.w, da: i, a: i }); });
    const FINE = settimane.length, posti = [], paginaDi = (i) => (i >= n ? FINE : settimane.findIndex((x) => i <= x.a));

    // --- l'inquadratura: `fascia` è la parte di schermo libera tra titolo e nome; la distanza e lo spostamento si calcolano
    // dai punti estremi delle isole, così stanno sempre tutte intere lì dentro
    let W = 1, H = 1; const fascia = { su: 0, giu: 0 }, MARGINE = 12;
    const leggi = () => { const q = spazio?.(), su = q && q.su >= 0 ? q.su : H * .24, giu = q && q.giu >= 0 ? q.giu : H * .4; fascia.su = Math.min(su, H * .45); fascia.giu = Math.min(giu, H * .55); };
    W = el.clientWidth || 1; H = el.clientHeight || 1; leggi();
    // sagoma di un'isola: a ogni altezza, quanto è larga (all'inizio una stima, poi quella vera)
    const STIMA = [[-2.5, .3], [-1.4, 1], [-.5, 1.5], [0, 1.75], [1, 1.6], [2.1, .9]], STIMA_FINE = [[-3.6, .5], [-1.8, 1.9], [0, 2.9], [2.5, 2.7], [4.9, .5]];
    const cs = Math.cos(PENDE), sn = Math.sin(PENDE);
    const inquadra = (isole) => {   // [{ x, y, z, sagoma }] → { d, ox, oy, y, z }
        const m = isole.length, cy = isole.reduce((q, o) => q + o.y, 0) / m, cz = isole.reduce((q, o) => q + o.z, 0) / m, p = [];
        for (const o of isole) for (const [h, r] of o.sagoma) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const y = o.y + h - cy, z = o.z + b - cz; p.push([o.x + a, y * cs - z * sn, y * sn + z * cs]); }
        const f = H / 2 / Math.tan(FOV * Math.PI / 360), lw = Math.max(80, W - MARGINE * 2), lh = Math.max(80, H - fascia.su - fascia.giu - MARGINE);
        const cassa = (d) => { let a = 1e9, b = -1e9, c = 1e9, e = -1e9; for (const [x, y, q] of p) { const k = f / (d - q); a = Math.min(a, x * k); b = Math.max(b, x * k); c = Math.min(c, y * k); e = Math.max(e, y * k); } return [a, b, c, e]; };
        let poco = 9, tanto = 140; for (let i = 0; i < 22; i++) { const d = (poco + tanto) / 2, [a, b, c, e] = cassa(d); if (b - a > lw || e - c > lh) poco = d; else tanto = d; }
        const [a, b, c, e] = cassa(tanto); return { d: tanto, ox: -(a + b) / 2, oy: (c + e) / 2 - H / 2 + (fascia.su + H - fascia.giu) / 2, y: cy, z: cz };
    };
    // quanto distanziarle in profondità: quel che riempie meglio la fascia senza rimpicciolirle
    const disponi = (m) => {
        const forma = FORME[m] || Array.from({ length: m }, (_, k) => { const riga = Math.floor(k / 3), c = k % 3 - 1; return [(riga % 2 ? -c : c), riga * 1.35 + (k % 3 === 1 ? 0 : .12)]; });
        let meglio = null; for (let k = .8; k < 1.75; k += .1) { const l = forma.map(([x, q]) => new Vector3(x * 3.42, q * .85 * k, -q * 2.75 * k)), v0 = k ** .45 / inquadra(l.map((o) => ({ x: o.x, y: o.y, z: o.z, sagoma: STIMA }))).d; if (!meglio || v0 > meglio.v0) meglio = { v0, l }; }
        return meglio.l;
    };
    const centroDi = (p) => p * PAGINA;
    settimane.forEach((st, p) => disponi(st.a - st.da + 1).forEach((o) => { o.x += centroDi(p); posti.push(o); }));
    posti.push(new Vector3(centroDi(FINE), 0, 0));

    // --- le pagine si costruiscono un pezzo per volta, così nessun fotogramma si blocca
    const pagine = [];
    const sagomaDi = (g) => {   // dai punti veri: per fasce di altezza, la distanza massima dal centro (con mezza foglia in più)
        const l = new Map(), v1 = new Vector3(), segna = (x, y, z) => { const k = Math.round(y / .35), q = Math.hypot(x, z); if (!(l.get(k) >= q)) l.set(k, q); };
        g.children.forEach((o) => {
            if (o.isInstancedMesh) { const a = o.instanceMatrix.array; for (let i = 0; i < o.count; i += 3) { const j = i * 16, y = a[j + 13]; if (y > .3) segna(Math.hypot(a[j + 12], a[j + 14]) + .5 * Math.hypot(a[j + 4], a[j + 5], a[j + 6]), y, 0); } return; }
            const p = o.geometry?.attributes.position; if (!p || o.material.transparent) return; o.updateMatrix();
            for (let i = 0; i < p.count; i += 7) { v1.fromBufferAttribute(p, i).applyMatrix4(o.matrix); segna(v1.x, v1.y, v1.z); }
        });
        return [...l].map(([k, q]) => [k * .35, q]);
    };
    const pagina = (p) => {
        if (p < 0 || p > FINE) return null; if (pagine[p]) return pagine[p];
        const g = new Group(), o = { g, isole: [], ponti: [], cielo: null, pronta: false, nuova: 0, meta: null, lavori: [] }; g.visible = false; scene.add(g); pagine[p] = o;
        o.lavori.push(() => { o.cielo = terra.nuvole(centroDi(p), p); g.add(o.cielo.g); });
        if (p === FINE) o.lavori.push(() => { const f = terra.isola({ raggio: 2.7, mondo: MONDI[0], seme: 99, alberi: 3, piazza: 1.75 }); f.g.position.copy(posti[n]); f.sagoma = [...sagomaDi(f.g).filter(([h]) => h < 0), ...STIMA_FINE.filter(([h]) => h >= 0)]; f.g.add(traguardo); g.add(f.g); o.isole.push(f); });
        else {
            const st = settimane[p], mondo = MONDI[st.w % MONDI.length];
            for (let i = st.da; i <= st.a; i++) {
                const t = tappe[i], fatta = t.state === 'done' && i !== finito;
                o.lavori.push(() => { const f = terra.isola({ raggio: LARGO * (i % 3 === 1 ? .96 : 1), mondo, seme: i * 7 + 3, alberi: 2 + (i % 2), piazza: .8, numero: t.n, fatta, parte: t.state === 'part' ? t.parte : 0, cascata: i - st.da === 1, lato: Math.sign(posti[i].x - centroDi(p)) || 1 }); f.g.position.copy(posti[i]); f.i = i; f.sagoma = sagomaDi(f.g); g.add(f.g); o.isole.push(f); });
                if (i > st.da) o.lavori.push(() => { const b = terra.ponte(posti[i - 1], posti[i], LARGO); b.i = i; g.add(b.g); o.ponti.push(b); });
            }
        }
        return o;
    };
    const lavora = (p) => {   // un pezzo della pagina; vero se c'era qualcosa da fare
        const o = pagina(p); if (!o || o.pronta) return false;
        o.lavori.shift()(); o.pronta = !o.lavori.length; o.nuova = 2;
        return true;
    };
    const mete = (p) => {   // l'inquadratura di una pagina, rifatta solo se cambia lo spazio o la sagoma
        const o = pagina(p), firma = W + '|' + H + '|' + Math.round(fascia.su) + '|' + Math.round(fascia.giu) + '|' + o.pronta;
        if (o.firma !== firma) {
            o.firma = firma; const da = p === FINE ? n : settimane[p].da, a = p === FINE ? n : settimane[p].a, l = [];
            for (let i = da; i <= a; i++) { const f = o.pronta && o.isole.find((x) => (x.i ?? n) === i); l.push({ x: posti[i].x - centroDi(p), y: posti[i].y, z: posti[i].z, sagoma: f ? f.sagoma : p === FINE ? STIMA_FINE : STIMA }); }
            o.meta = inquadra(l);
        }
        return o.meta;
    };

    // --- il traguardo: podio, coppa, stella e arcobaleno; fuochi e coriandoli quando ci si arriva
    const traguardo = new Group(); traguardo.position.y = .1;
    [[1.5, '#A58CF3'], [1.14, '#6FA8FF'], [.8, '#45C4E6']].forEach(([r, c], k) => traguardo.add(mesh(new CylinderGeometry(r, r + .04, .26, 56), mat(c), 0, .13 + k * .28, 0), mesh(new CylinderGeometry(r * .94, r * .94, .04, 56), mat(BIANCO), 0, .275 + k * .28, 0)));
    const coppa = new Group(); coppa.position.y = .86; coppa.scale.setScalar(1.25); traguardo.add(coppa);
    const oro = mat(LIME, { metalness: .15, roughness: .2, emissive: '#4C5C00', side: DoubleSide });
    coppa.add(mesh(new LatheGeometry([[0, 0], [.42, 0], [.42, .12], [.12, .2], [.09, .5], [.22, .6], [.5, .95], [.56, 1.35], [.48, 1.35], [.4, 1.0], [0, .8]].map(([a, b]) => new Vector2(a, b)), 40), oro));
    for (const lato of [-1, 1]) { const m = mesh(new TorusGeometry(.22, .045, 10, 24, Math.PI * 1.2), oro, lato * .55, 1.05, 0); m.rotation.z = lato > 0 ? -Math.PI * .6 : Math.PI * .4; coppa.add(m); }
    const punte = new Shape();
    for (let k = 0; k <= 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? .2 : .46; if (k) punte.lineTo(Math.cos(a) * r, Math.sin(a) * r); else punte.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const stella = mesh(new ExtrudeGeometry(punte, { depth: .12, bevelEnabled: true, bevelThickness: .07, bevelSize: .05, bevelSegments: 3 }), mat(LIME, { roughness: .25, emissive: '#7A8F10' }), 0, 4.3, 0); traguardo.add(stella);
    const iride = []; ['#A58CF3', '#6FA8FF', '#45C4E6', LIME].forEach((c, k) => { const r = 1.95 + k * .2, q = Math.round(r * 34); for (let i = 0; i <= q; i++) { const a = Math.PI * i / q; iride.push([Math.cos(a) * r, Math.sin(a) * r * 1.3 - .1, -1.1, c]); } });
    const arco = new InstancedMesh(palla, mat(BIANCO), iride.length); arco.frustumCulled = false; iride.forEach(([x, y, z, c], i) => { fantasma.position.set(x, y, z); fantasma.scale.setScalar(.115); fantasma.updateMatrix(); arco.setMatrixAt(i, fantasma.matrix); arco.setColorAt(i, tinta.set(c)); }); traguardo.add(arco);
    const SCOPPI = 3, RAZZI = 46, fuochi = new InstancedMesh(palla, mat(BIANCO, { emissive: '#333333' }), SCOPPI * RAZZI), dove = [[-1.9, 4, -2.4], [2, 4.5, -2.8], [.2, 5.1, -3.4]];
    const versoRazzo = Array.from({ length: RAZZI }, (_, i) => { const b = 1 - 2 * (i + .5) / RAZZI, r = Math.sqrt(1 - b * b), a = i * ORO; return [Math.cos(a) * r, b, Math.sin(a) * r * .4]; });
    for (let k = 0; k < SCOPPI * RAZZI; k++) fuochi.setColorAt(k, tinta.set(FESTA[(Math.floor(k / RAZZI) + (k % 7 ? 0 : 1)) % 4]));
    const PEZZI = 90, coriandoli = new InstancedMesh(new BoxGeometry(.11, .02, .07), mat(BIANCO), PEZZI);
    const semi = Array.from({ length: PEZZI }, (_, i) => { coriandoli.setColorAt(i, tinta.set(FESTA[i % 4])); return [(Math.random() - .5) * 5, Math.random() * 6, -3 + Math.random() * 5, .5 + Math.random() * .6, Math.random() * 6]; });
    for (const x of [fuochi, coriandoli]) { x.instanceMatrix.setUsage(DynamicDrawUsage); x.frustumCulled = false; x.visible = false; traguardo.add(x); }
    const festeggia = (t, vicino) => {
        stella.rotation.y = t * .9; coppa.rotation.y = Math.sin(t * .7) * .45; fuochi.visible = coriandoli.visible = vicino && !calmo; if (!fuochi.visible) return;
        fantasma.rotation.set(0, 0, 0);
        for (let q = 0; q < SCOPPI; q++) { const giro = (t / 2.6 + q / SCOPPI) % 1, largo = 1.3 * (1 - (1 - giro) ** 3), cala = giro * giro * .9, [cx, cy, cz] = dove[q]; versoRazzo.forEach(([a, b, c], i) => { const giu = i % 3 === 0 ? .6 : 1; fantasma.position.set(cx + a * largo * giu, cy + b * largo * giu - cala, cz + c * largo); fantasma.scale.setScalar(.07 * Math.max(0, 1 - giro) * liscio(giro * 8)); fantasma.updateMatrix(); fuochi.setMatrixAt(q * RAZZI + i, fantasma.matrix); }); }
        semi.forEach(([a, b, c, v, fase], i) => { fantasma.position.set(a + Math.sin(t * 1.3 + fase) * .25, ((b - t * v) % 6 + 6) % 6, c); fantasma.rotation.set(t * 2 + fase, t + fase, fase); fantasma.scale.setScalar(1); fantasma.updateMatrix(); coriandoli.setMatrixAt(i, fantasma.matrix); });
        fuochi.instanceMatrix.needsUpdate = coriandoli.instanceMatrix.needsUpdate = true;
    };

    // --- URBIOS, con gli stessi colori che scorrono e la stessa forma viva della Home
    const sfera = new Group(), QUANTI = 1100, GROSSA = .5, corpo = new InstancedMesh(new SphereGeometry(1, 10, 8), mat(BIANCO, { roughness: .42 }), QUANTI);
    const versi = Array.from({ length: QUANTI }, (_, i) => { const b = 1 - 2 * (i + .5) / QUANTI, r = Math.sqrt(1 - b * b), a = i * ORO; return new Vector3(Math.cos(a) * r, b, Math.sin(a) * r); });
    corpo.instanceMatrix.setUsage(DynamicDrawUsage); corpo.castShadow = true; corpo.frustumCulled = false; sfera.add(corpo); scene.add(sfera);
    const colore = [0, 0, 0], visto = new Vector3();
    const vesti = (t) => {
        pelle.passo(t); fantasma.rotation.set(0, 0, 0);
        versi.forEach((d, i) => {
            fantasma.position.copy(d).multiplyScalar(GROSSA * pelle.respiro(t, d.x, d.y, d.z)); fantasma.scale.setScalar(GROSSA * .081); fantasma.updateMatrix(); corpo.setMatrixAt(i, fantasma.matrix);
            visto.copy(d).applyQuaternion(sfera.quaternion);   // il disegno resta rivolto a chi guarda, mentre le perline rotolano
            const c = pelle.colore(t, visto.x, visto.y, colore); corpo.setColorAt(i, tinta.setRGB(c[0], c[1], c[2], SRGBColorSpace));
        });
        corpo.instanceMatrix.needsUpdate = true; corpo.instanceColor.needsUpdate = true;
    };
    // l'anello sull'isola scelta e le onde che dicono «tocca qui»
    const anello = new Mesh(new TorusGeometry(.95, .045, 12, 80), new MeshStandardMaterial({ color: LIME, emissive: '#A8CC00', emissiveIntensity: .55, roughness: .3 })); anello.rotation.x = -Math.PI / 2; scene.add(anello);
    const onde = calmo ? [] : [0, .5].map((sfasa) => { const o = new Mesh(new TorusGeometry(1, .028, 8, 72), new MeshBasicMaterial({ color: '#D3FA2C', transparent: true, depthWrite: false })); o.rotation.x = -Math.PI / 2; o.userData.sfasa = sfasa; scene.add(o); return o; });

    // --- schizzo di colore quando si apre o si finisce una tappa
    const schegge = new InstancedMesh(palla, mat(BIANCO), 90); schegge.instanceMatrix.setUsage(DynamicDrawUsage); schegge.frustumCulled = false; schegge.visible = false; scene.add(schegge);
    let lancio = null;
    const scoppia = (i) => {
        if (calmo || !posti[i]) return;
        lancio = { da: performance.now() / 1000, p: posti[i], v: Array.from({ length: 90 }, (_, k) => { const a = Math.random() * Math.PI * 2, f = 1 + Math.random() * 2.6; schegge.setColorAt(k, tinta.set(FESTA[k % 5])); return [Math.cos(a) * f, 2.6 + Math.random() * 4, Math.sin(a) * f, .04 + Math.random() * .08]; }) };
        schegge.instanceColor.needsUpdate = true; schegge.visible = true;
    };

    // --- di lato si cambia settimana: `pag` è la pagina che si guarda (con i decimali)
    const oggi = stringi(qui, 0, n), pq = paginaDi(oggi), sceltaPrima = finito >= 0 ? finito : stringi(scelta ?? qui, 0, n), inizio = paginaDi(sceltaPrima), volo = daUniverso && !calmo && finito < 0, DURATA = calmo || finito >= 0 ? 0 : volo ? 1.2 : 1.5;
    let scelto = sceltaPrima, pag = inizio, verso = inizio, vel = 0, corre = 0, presa = null, trascinato = false, vista = inizio, passato = 0, uscita = null, scoppiato = false, avanti = finito >= 0;
    let presto = null, colto = false;   // il tocco dato prima che le isole siano arrivate (vale appena ci sono) · il tocco già servito
    const vai = (p) => { presto = null; verso = stringi(Math.round(p), 0, FINE); vel = 0; if (finito < 0 || verso !== pq) avanti = false; };
    // un tocco vale appena le isole si vedono, anche mentre stanno salendo; di lato si scorre solo a ingresso quasi finito
    const giu = (e) => { if (uscita || e.isPrimary === false) return; colto = false; presto = null; if (!avviata) { presto = { x: e.clientX, y: e.clientY }; return; } presa = { x: e.clientX, y: e.clientY, ultimo: e.clientX, t: e.timeStamp, id: e.pointerId }; trascinato = false; vel = 0; };
    const muovi = (e) => {
        if (presto && Math.hypot(e.clientX - presto.x, e.clientY - presto.y) > 9) presto = null;
        if (!presa) return;
        if (!trascinato && Math.hypot(e.clientX - presa.x, e.clientY - presa.y) < 9) return;
        if (passato < DURATA * .7) { presa = null; return; }
        if (!trascinato) { trascinato = true; avanti = false; el.setPointerCapture?.(presa.id); }
        const d = -(e.clientX - presa.ultimo) / W * .9, dt = Math.max(8, e.timeStamp - presa.t), fuori = pag < 0 || pag > FINE ? .3 : 1;
        pag = stringi(pag + d * fuori, -.25, FINE + .25); verso = pag; corre = 0; vel = .6 * vel + .4 * (d / dt * 16); presa.ultimo = e.clientX; presa.t = e.timeStamp;
    };
    const raggio = new Raycaster(), dito = new Vector2();
    const su = (e) => {
        if (!presa) return;
        if (trascinato) { const base = vista, tira = pag - base; if (e.timeStamp - presa.t > 90) vel = 0; const lancia = stringi(vel * 60, -4, 4); vai(Math.abs(tira) > .2 || Math.abs(vel) > .008 ? base + Math.sign(Math.abs(vel) > .008 ? vel : tira) : base); corre = lancia; }
        else if (!e.target.closest?.('button') && pagine[vista]) {
            const r = el.getBoundingClientRect(); dito.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); raggio.setFromCamera(dito, camera);
            const isole = pagine[vista]?.isole || [], colpi = isole.map((o) => raggio.intersectObject(o.g, true)[0]?.distance ?? 1e9), k = colpi.indexOf(Math.min(...colpi));
            if (colpi[k] < 1e9 && isole[k].i !== undefined) { colto = true; onTocco(isole[k].i); } else if (passato < DURATA) presto = { x: e.clientX, y: e.clientY };
        }
        presa = null;
    };
    const annulla = () => { if (presa) { presa = null; vai(Math.round(pag)); } };
    const clic = (e) => { if (trascinato || colto) { colto = false; e.preventDefault(); e.stopPropagation(); trascinato = false; } };
    let fermo = 0;
    const rotella = (e) => { e.preventDefault(); const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (uscita || Math.abs(d) < 12 || e.timeStamp - fermo < 700) return; fermo = e.timeStamp; vai(vista + Math.sign(d)); };
    el.addEventListener('pointerdown', giu); el.addEventListener('pointermove', muovi); el.addEventListener('pointerup', su); el.addEventListener('pointercancel', annulla);
    el.addEventListener('click', clic, true); el.addEventListener('wheel', rotella, { passive: false });

    const misura = () => { W = el.clientWidth || 1; H = el.clientHeight || 1; leggi(); renderer.setSize(W, H, false); camera.aspect = W / H; };
    const guarda = new ResizeObserver(misura); guarda.observe(el); misura();

    // --- un fotogramma
    const mira = new Vector3(), v = new Vector3(), w = new Vector3(), fuoco = new Vector3(), quadro = { d: 30, ox: 0, oy: 0, y: 0, z: 0 }, CAMPI = Object.keys(quadro), posizioni = Array.from({ length: n }, () => ({ x: 0, y: 0, k: 1, o: 0 }));
    const da = finito >= 0 ? posti[finito] : null, stessa = finito >= 0 && pq === inizio && qui < n, parte = volo ? -9 : finito >= 0 ? (stessa ? 1.5 : 2.1) : DURATA - .8, dura = finito >= 0 && !stessa ? 2.4 : finito >= 0 ? 1.7 : 1.25;
    let prima = performance.now() / 1000, raf = 0, giri = 0, chiusa = false, avviata = false, cerchio = scelto, apre = 0, chiude = 1;
    const fotogramma = (ms) => {
        raf = requestAnimationFrame(fotogramma);
        const ora = ms / 1000, dt = stringi(ora - prima, 0, .05); prima = ora; giri++;
        if (giri % 20 === 0) leggi();
        // prima si prepara tutto, un passo per fotogramma, con le nuvole già in cielo; poi parte il tempo, e niente più si ferma.
        // Quando non c'è l'ingresso (fine allenamento, ritorno dall'universo) la tela aspetta trasparente
        if (!avviata) {
            const t0 = performance.now(), nubi = DURATA && !volo;
            if (nubi && !pagina(vista).cielo) lavora(vista); else if (!passo(forno)) { while (lavora(vista) && performance.now() - t0 < 10); avviata = pagina(vista).pronta; }
            if (avviata || nubi) tela.style.animationPlayState = ''; else { tela.style.animationPlayState = 'paused'; return; }
        } else passato += dt;
        scene.environment = forno.ambiente?.texture || null;
        const eta = calmo ? 99 : passato, t = calmo ? 0 : ora;
        const qp = stringi(Math.round(pag), 0, FINE), mosso = Math.abs(pag - qp) > .02;
        if (mosso) lavora(presa ? qp : stringi(Math.round(verso), 0, FINE)) || lavora(pag > qp ? qp + 1 : qp - 1) || lavora(qp);
        else if (finito >= 0 && !pagina(pq).pronta) lavora(pq); else if (avviata && eta > DURATA + 1.6 && giri % 5 === 0) lavora(qp + 1) || lavora(qp - 1);

        // finito l'allenamento, si segue lei fino al prossimo: se vola alla settimana dopo, la camera va al suo passo
        const passo1 = liscio((eta - parte) / dura), insieme = avanti && !stessa && !calmo && pagina(pq).pronta;
        if (insieme) { pag = inizio + (pq - inizio) * passo1; if (passo1 > .5) { verso = pq; scelto = oggi; } if (passo1 >= 1) avanti = false; }
        else if (avanti && eta > parte + dura * .55) { avanti = false; verso = pq; scelto = oggi; }
        if (insieme) corre = 0; else if (calmo && !presa) pag = verso;
        else if (!presa || !trascinato) { const k = finito >= 0 && passato < parte + dura ? 9 : 130; corre += ((verso - pag) * k - corre * 2 * Math.sqrt(k)) * dt; pag += corre * dt; if (Math.abs(verso - pag) < .0004 && Math.abs(corre) < .002) { pag = verso; corre = 0; } }

        const e = DURATA ? liscio(eta / DURATA) : 1, resto = (1 - e) ** 2, centro = pag * PAGINA, p0 = stringi(Math.floor(pag), 0, FINE), p1 = Math.min(FINE, p0 + 1), m0 = mete(p0), m1 = mete(p1), kp = stringi(pag - p0, 0, 1);
        if (uscita) uscita.k = Math.min(1, uscita.k + dt / .7);
        const esce = uscita ? uscita.k * uscita.k * (2 - uscita.k) : 0, aria = resto + esce, lontana = volo ? 1.7 : .42;
        const svelto = giri < 3 || calmo || !DURATA && passato < .1 ? 1 : 1 - Math.exp(-dt * (kp > .001 && kp < .999 ? 30 : 12));   // lo spazio può cambiare con le scritte: ci si adegua senza scatti
        for (const c of CAMPI) quadro[c] += (m0[c] + (m1[c] - m0[c]) * kp - quadro[c]) * svelto;
        // un piccolo passo verso l'isola scelta
        const f = posti[scelto], dentro = paginaDi(scelto) === Math.round(pag) && Math.abs(pag - Math.round(pag)) < .3 ? 1 : 0;
        w.set((f.x - centroDi(paginaDi(scelto))) * dentro, (f.y - quadro.y) * dentro, (f.z - quadro.z) * dentro); fuoco.lerp(w, calmo ? 1 : 1 - Math.exp(-dt * 3.4));
        mira.set(centro + fuoco.x * .045, quadro.y + fuoco.y * .045 - (volo ? 0 : resto * 1.2), quadro.z + fuoco.z * .045);
        const lungo = quadro.d * (1 + resto * lontana + esce * 1.7), giro = (calmo ? 0 : Math.sin(t * .22) * .03) + (volo ? .25 : .55) * resto - esce * .2, sale = PENDE + (volo ? .55 : .2) * resto + esce * .55;
        camera.position.set(mira.x + Math.sin(giro) * Math.cos(sale) * lungo, mira.y + Math.sin(sale) * lungo, mira.z + Math.cos(giro) * Math.cos(sale) * lungo); camera.lookAt(mira);
        camera.setViewOffset(W, H, -quadro.ox, -quadro.oy, W, H); camera.updateMatrixWorld();
        scene.fog.near = lungo + 6; scene.fog.far = lungo + 44;
        sole.position.set(centro - 7, 14, quadro.z + 8); sole.target.position.set(centro, 0, quadro.z);

        // le isole spuntano dalle nuvole una dopo l'altra, poi si stendono i ponti; quella scelta cresce un poco
        pagine.forEach((g, p) => {
            if (!g) return;
            const vicina = Math.abs(p - pag) < .98; g.g.visible = vicina || g.nuova > 0;   // appena pronta si disegna un attimo fuori campo, così scorrendo non si ferma
            if (g.cielo) g.cielo.g.visible = vicina; if (!g.g.visible) return;
            if (g.nuova > 0) g.nuova--;
            if (!vicina) { g.isole.forEach((o, k) => { o.g.visible = k === g.isole.length - 1; }); g.ponti.forEach((b, k) => { b.stendi(1); b.g.visible = k === g.ponti.length - 1; }); return; }   // solo l'ultimo pezzo, uno per volta
            g.ponti.forEach((b) => { b.g.visible = true; });
            const nasce = p === inizio && DURATA && !volo;
            g.isole.forEach((o) => {
                const i = o.i ?? n, k = i - (p === FINE ? n : settimane[p].da), nata = nasce ? sale1((eta - k * .07) / .95) : 1;
                o.cresce = (o.cresce ?? 0) + ((i === scelto && i < n && (volo || eta > DURATA - .2) ? 1 : 0) - (o.cresce ?? 0)) * (calmo ? 1 : 1 - Math.exp(-dt * 7));
                o.g.position.y = posti[i].y - (1 - nata) * 8 + (calmo ? 0 : Math.sin(t * .7 + k * 1.3) * .02); o.g.visible = nata > .001 || !avviata; o.g.scale.setScalar(nata > .001 ? (.35 + .65 * nata) * (1 + o.cresce * .05) : .0001);   // prima di nascere è già lì, invisibile: così è tutta in memoria
            });
            g.ponti.forEach((b) => b.stendi(nasce ? liscio((eta - .7 - (b.i - settimane[p].da) * .07) / .45) : 1));
            // le nuvole della settimana accanto sfumano: niente comparse di colpo ai bordi
            if (g.cielo && vicina) { g.cielo.muovi(t, aria); const vela = 1 - liscio((Math.abs(p - pag) - .5) / .45); g.cielo.g.children.forEach((q) => { q.material.opacity = (q.userData.o ?? 1) * vela; }); }
        });
        terra.vento(t);

        // URBIOS entra di lato con un balzo; a fine allenamento rotola sul ponte, o vola alla settimana dopo. Arrivato, si
        // solleva piano sopra al numero e resta lì a galleggiare: ogni fase parte da dove finisce quella prima
        const b = posti[oggi], c = stringi((eta - parte) / dura, 0, 1), arriva = passo1, dopo = Math.max(0, eta - parte - dura), su1 = calmo ? 1 : liscio(dopo / 1.1), aLato = qui >= n ? 1.25 : 0;
        if (!da) {
            const mezza = quadro.d * Math.tan(FOV * Math.PI / 360) * W / H + 2.2, strada1 = 1 - (1 - c) ** 1.7;
            w.set(centroDi(pq) - mezza + (b.x + aLato - centroDi(pq) + mezza) * strada1, b.y + (c < .56 ? 2.4 * (1 - (c / .56) ** 2) : Math.abs(Math.sin((c - .56) / .44 * Math.PI * 2)) * 1.2 * (1 - c)), b.z + aLato * strada1);
            sfera.rotation.set(.25, dopo * .3, .35 + (1 - strada1) * 8);
        } else {
            const stacca = 1 - liscio((eta - parte + .55) / .5);   // prima di partire torna a toccare terra
            v.set(b.x + aLato, b.y, b.z + aLato); w.lerpVectors(da, v, arriva); w.y += (stessa ? Math.abs(Math.sin(arriva * Math.PI * 3)) * .5 * (1 - arriva * .5) : Math.sin(Math.PI * arriva) * 1.5) + ALZA * stacca;
            const rotta = Math.atan2(v.x - da.x, v.z - da.z); sfera.rotation.set((arriva - 1) * 7 * Math.cos(rotta) + .25, dopo * .3, (1 - arriva) * 7 * Math.sin(rotta) + .35);
        }
        sfera.position.set(w.x, w.y + .15 + GROSSA * .98 + (ALZA + (calmo ? 0 : Math.sin(dopo * 1.7) * .05)) * su1, w.z);
        sfera.visible = Math.abs(sfera.position.x - centro) < PAGINA * .75 && (da || c > 0); if (sfera.visible) vesti(t);

        // l'anello sta sull'isola scelta: quando si cambia si chiude lì e si riapre di là. Le onde solo su quella di oggi
        if (cerchio !== scelto) { chiude -= dt / .13; if (chiude <= 0 || calmo || apre < .02) { cerchio = scelto; apre = 0; chiude = 1; } } else chiude = 1;
        const accesa = cerchio < n && eta > (finito >= 0 ? .4 : volo ? .5 : DURATA - .3); apre = accesa ? (calmo ? 1 : Math.min(1, apre + dt / .55)) : 0;
        const s = posti[cerchio], ampio = molla(apre) * liscio(chiude); anello.visible = ampio > .01; anello.position.set(s.x, s.y + .17 + (calmo ? 0 : Math.sin(t * .7) * .015), s.z); anello.scale.setScalar(Math.max(.001, ampio * 1.03));
        onde.forEach((o) => { const g = (t * .36 + o.userData.sfasa) % 1; o.visible = ampio > .01 && cerchio === qui; o.position.copy(anello.position); o.scale.setScalar(.95 + g * .55); o.material.opacity = (1 - g) ** 1.5 * .65 * liscio(g * 8) * liscio(dopo / .6) * Math.min(1, ampio); });
        if (finito >= 0) {
            const o = pagine[inizio].isole.find((x) => x.i === finito); o.colora(stringi((eta - .55) / .5, 0, 1));
            if (!scoppiato && eta > .8) { scoppiato = true; scoppia(finito); }
            if (qui >= n && dopo > .1 && !o.festa) { o.festa = true; scoppia(n); }
        }
        if (lancio) {
            const q = ora - lancio.da; fantasma.rotation.set(0, 0, 0);
            lancio.v.forEach(([vx, vy, vz, r], i) => { fantasma.position.set(lancio.p.x + vx * q, lancio.p.y + .5 + vy * q - 6 * q * q, lancio.p.z + vz * q); fantasma.scale.setScalar(r * Math.max(0, 1 - q) * liscio(q * 12)); fantasma.updateMatrix(); schegge.setMatrixAt(i, fantasma.matrix); });
            schegge.instanceMatrix.needsUpdate = true; if (q > 1) { lancio = null; schegge.visible = false; }
        }
        if (pagine[FINE]?.g.visible) festeggia(t, qui >= n && dopo > 0);   // la festa solo se ci si è arrivati
        renderer.render(scene, camera);
        // dove sono le isole, per i pulsanti invisibili
        const lente = H / 2 / Math.tan(FOV * Math.PI / 360) * 2.7 / 160;
        posizioni.forEach((q, i) => { if (Math.abs(paginaDi(i) - pag) > .3 || e < 1 || uscita) { q.o = 0; return; } v.copy(posti[i]); q.k = lente / v.distanceTo(camera.position); v.project(camera); q.x = (v.x + 1) / 2 * W; q.y = (1 - v.y) / 2 * H; q.o = 1; });
        onPosizioni(posizioni);
        if (presto && e >= 1) { const r = el.getBoundingClientRect(), x = presto.x - r.left, y = presto.y - r.top, i = posizioni.findIndex((q) => q.o && Math.hypot((x - q.x) / 80, (y - q.y) / 55) < q.k); presto = null; if (i >= 0) onTocco(i); }
        const nuova = stringi(Math.round(verso), 0, FINE);
        if (!presa && nuova !== vista) { vista = nuova; onPagina(nuova); }
        if (uscita) { tela.style.opacity = 1 - liscio((uscita.k - .35) / .65); if (uscita.k >= 1) uscita.fatto(); }
    };
    raf = requestAnimationFrame(fotogramma);

    return {
        vai, scoppia, scegli: (i) => { scelto = stringi(i, 0, n); if (scelto !== oggi) avanti = false; },
        // si sale tra le nuvole verso la panoramica; la promessa si chiude a volo finito
        esci: () => { if (calmo || !avviata) return Promise.resolve(); if (!uscita) { uscita = { k: 0 }; presa = null; uscita.volo = new Promise((ok) => { uscita.fatto = ok; }); } return uscita.volo; },
        chiudi: () => {
            if (chiusa) return; chiusa = true;
            cancelAnimationFrame(raf); guarda.disconnect(); uscita?.fatto();
            el.removeEventListener('pointerdown', giu); el.removeEventListener('pointermove', muovi); el.removeEventListener('pointerup', su); el.removeEventListener('pointercancel', annulla);
            el.removeEventListener('click', clic, true); el.removeEventListener('wheel', rotella);
            const via = new Set(); scene.traverse((o) => roba(o, via)); traguardo.traverse((o) => roba(o, via)); via.add(sole);   // anche le pagine nascoste e il traguardo mai visto
            via.forEach((x) => { if (!forno.tieni.has(x)) x.dispose(); }); tela.remove();
            if (forno === caldo) { forno.usato = false; renderer.setSize(8, 8, false); renderer.clear(); }   // il caldo resta per la prossima volta, ma piccolo
            else { forno.ambiente?.dispose(); forno.tieni.forEach((x) => x.dispose()); renderer.dispose(); if (!forno.perso) renderer.forceContextLoss(); }
        },
    };
};
