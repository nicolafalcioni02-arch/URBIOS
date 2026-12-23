// La strada dell'allenamento in 3D (three.js): isole sospese (una per settimana) unite da ponti, tappe da toccare,
// la sfera di URBIOS che ci rotola sopra e il traguardo in fondo. Si scorre col dito; le scritte restano HTML
// (grandi e leggibili) e qui si calcola solo dove metterle. Caricata solo quando si apre la Palestra.
import {
    BoxGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry, CylinderGeometry,
    DirectionalLight, DoubleSide, DynamicDrawUsage, ExtrudeGeometry, Float32BufferAttribute, Fog, Group, BufferGeometry,
    HemisphereLight, IcosahedronGeometry, InstancedMesh, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial,
    NoToneMapping, Object3D, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Raycaster, Scene, Shape,
    SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const NERO = '#17181B', LIME = '#D9FD38', VERDE = '#9DC400', CHIARO = '#D3D7DD', ARDESIA = '#4B4C57', BIANCO = '#FFFFFF';
const PASSO = 6, PONTE = 9, SPIAZZO = 4;       // distanza tra le tappe, tratto in più tra le settimane, terreno in più dove poggia l'arco
const stringi = (v, a, b) => Math.max(a, Math.min(b, v));
const liscio = (x) => { const t = stringi(x, 0, 1); return t * t * (3 - 2 * t); };
const rimbalzo = (x) => {
    let t = stringi(x, 0, 1); const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) { t -= 1.5 / d; return n * t * t + .75; }
    if (t < 2.5 / d) { t -= 2.25 / d; return n * t * t + .9375; }
    t -= 2.625 / d; return n * t * t + .984375;
};

// `finito` = tappa appena completata (-1 se si sta solo guardando): la si vede diventare fatta e la sfera passa avanti.
export const strada = (el, { tappe, qui, finito = -1, calmo, sopra, onPosizioni, onVista, onTocco }) => {
    const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap; renderer.toneMapping = NoToneMapping;
    const tela = renderer.domElement; tela.className = 'v3-tela'; tela.setAttribute('aria-hidden', 'true'); el.prepend(tela);
    const scene = new Scene(); scene.fog = new Fog('#FAFBFC', 24, 84);
    const camera = new PerspectiveCamera(46, 1, 1, 160);
    const stanza = new PMREMGenerator(renderer), ambiente = stanza.fromScene(new RoomEnvironment(), .04);
    scene.environment = ambiente.texture;
    scene.add(new HemisphereLight('#ffffff', '#E4E8F0', .5));
    const sole = new DirectionalLight('#ffffff', 1.7); sole.castShadow = true; sole.shadow.mapSize.set(1024, 1024);
    Object.assign(sole.shadow.camera, { left: -9, right: 9, top: 16, bottom: -12, near: 1, far: 50 }); sole.shadow.radius = 4; sole.shadow.bias = -.0006;
    scene.add(sole, sole.target);

    // materiali e forme condivisi
    const mats = new Map(), mat = (c, altro) => {
        const k = c + JSON.stringify(altro || {});
        if (!mats.has(k)) mats.set(k, new MeshStandardMaterial({ color: c, roughness: .34, metalness: .02, envMapIntensity: .35, ...altro }));
        return mats.get(k);
    };
    const palla = new SphereGeometry(1, 16, 12);
    let seme = 7; const caso = () => { seme = (seme * 16807) % 2147483647; return (seme - 1) / 2147483646; };
    const mesh = (geo, m, x = 0, y = 0, z = 0, ombra = true) => { const o = new Mesh(geo, m); o.position.set(x, y, z); o.castShadow = ombra; return o; };
    const perla = (r, c, x, y, z) => { const o = mesh(palla, mat(c), x, y, z); o.scale.setScalar(r); return o; };
    const fantasma = new Object3D(), tinta = new Color();
    const perline = (lista, ombra = true) => {   // tante sferette in un solo disegno
        const m = new InstancedMesh(palla, mat(BIANCO), lista.length);
        lista.forEach((p, i) => { fantasma.position.set(...p.p); fantasma.scale.setScalar(p.r); fantasma.rotation.set(0, 0, 0); fantasma.updateMatrix(); m.setMatrixAt(i, fantasma.matrix); m.setColorAt(i, tinta.set(p.c)); });
        m.castShadow = ombra; m.frustumCulled = false;
        return m;
    };
    const cartello = (w, h, disegna) => {   // scritta disegnata su una piccola tela
        const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); disegna(g, w, h);
        const t = new CanvasTexture(c); t.colorSpace = 'srgb'; t.anisotropy = 4;
        return t;
    };
    const numero = (testo) => {   // una cifra normale, dipinta sul piano del disco (un poco allungata, come le scritte sull'asfalto)
        const t = cartello(256, 256, (c) => { c.fillStyle = NERO; c.font = '800 200px -apple-system, "SF Pro Display", Arial'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(testo, 128, 200); });
        const piano = new Mesh(new PlaneGeometry(1.35, 1.7), new MeshBasicMaterial({ map: t, transparent: true }));
        piano.rotation.x = -Math.PI / 2; piano.position.y = .468;
        const perno = new Group(); perno.add(piano);
        return perno;
    };
    // grandezza del numero: 0 = non c'è
    const posa = (g, grande = 1) => { g.scale.setScalar(Math.max(grande, .001)); g.visible = grande > .02; };

    // --- dove stanno le tappe: a zig-zag in profondità, con un tratto in più tra le settimane
    const n = tappe.length, posti = [];
    let z = 0;
    tappe.forEach((t, i) => { if (i && t.w !== tappe[i - 1].w) z -= PONTE; posti.push(new Vector3((i % 2 ? 1 : -1) * 1.15, 0, z)); z -= PASSO; });
    const meta = new Vector3(0, 0, z - 2.5); posti.push(meta);
    const punti = [new Vector3(0, 0, PASSO * 1.3), ...posti, new Vector3(0, 0, meta.z - PASSO)];
    const curva = new CatmullRomCurve3(punti, false, 'catmullrom', .5);
    const tDi = (s) => (stringi(s, -1, n) + 1) / (punti.length - 1);
    const suStrada = (s, su = 0, out = new Vector3()) => { curva.getPoint(tDi(s), out); out.y += su; return out; };

    const settimane = [];
    tappe.forEach((t, i) => { const u = settimane[settimane.length - 1]; if (u && u.w === t.w) u.a = i; else settimane.push({ w: t.w, da: i, a: i }); });

    // le parti ferme di un gruppo diventano un pezzo solo per materiale (quelle in `vive` si muovono e restano com'erano)
    const unisci = (gruppo, vive = []) => {
        gruppo.updateMatrixWorld(true);
        const base = gruppo.matrixWorld.clone().invert(), mucchi = new Map();
        const cerca = (o) => {
            if (vive.includes(o)) return;
            if (o.isMesh && !o.isInstancedMesh) {
                const k = `${o.material.uuid}${o.castShadow}${o.receiveShadow}`;
                if (!mucchi.has(k)) mucchi.set(k, []);
                mucchi.get(k).push(o);
            }
            o.children.forEach(cerca);
        };
        cerca(gruppo);
        mucchi.forEach((lista) => {
            if (lista.length < 2) return;
            const pezzi = lista.map((o) => (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(base.clone().multiply(o.matrixWorld)));
            const tutto = mergeGeometries(pezzi);
            pezzi.forEach((x) => x.dispose());
            if (!tutto) return;
            const unico = new Mesh(tutto, lista[0].material); unico.castShadow = lista[0].castShadow; unico.receiveShadow = lista[0].receiveShadow;
            lista.forEach((o) => o.removeFromParent());
            gruppo.add(unico);
        });
    };

    // --- isole: piano arrotondato, roccia sotto, alberi, sassi, pesi che galleggiano
    const giranti = [], dondolanti = [];
    const via = curva.getPoints(600);
    const xStrada = (zz) => { let i = 0; while (i < via.length - 1 && via[i].z > zz) i++; return via[i].x; };
    const esagono = new CylinderGeometry(1, 1, 1, 6);
    const piastrelle = (z0, z1, toni) => {
        const l = [];
        for (let zz = z0 - .7; zz > z1 + .7; zz -= .36) for (let k = 0; k < 2; k++) {
            const x = (caso() - .5) * 4.4, qz = zz + (caso() - .5) * .3, r = .13 + caso() * .24;
            if (Math.abs(x - xStrada(qz)) > 1.16 + r) l.push({ x, z: qz, r, c: toni[Math.floor(caso() * toni.length)], h: .02 + caso() * .07 });
        }
        const m = new InstancedMesh(esagono, mat(BIANCO, { roughness: .62, flatShading: true }), l.length);
        l.forEach((q, i) => { fantasma.position.set(q.x, q.h / 2, q.z); fantasma.scale.set(q.r, q.h, q.r); fantasma.rotation.set(0, caso() * 3, 0); fantasma.updateMatrix(); m.setMatrixAt(i, fantasma.matrix); m.setColorAt(i, tinta.set(q.c)); });
        m.receiveShadow = true; m.castShadow = true; m.frustumCulled = false;
        return m;
    };
    const isola = (z0, z1, colore, bordo, toni, testa = .72) => {
        const g = new Group(), passi = Math.max(3, Math.round((z0 - z1) / 2.2)), sx = [], dx = [];
        for (let k = 0; k <= passi; k++) {
            const zz = z0 - (z0 - z1) * k / passi, punta = k === 0 ? testa : k === passi ? .72 : 1;
            sx.push(new Vector2(-(2.4 + caso() * .55) * punta, -zz)); dx.push(new Vector2((2.4 + caso() * .55) * punta, -zz));
        }
        const contorno = [...sx, new Vector2(0, -z1 + 1.1), ...dx.reverse(), new Vector2(0, -z0 - 1.1)];
        const s = new Shape(); s.moveTo(contorno[0].x, contorno[0].y); s.splineThru([...contorno.slice(1), contorno[0]]);
        const strato = (spesso, giu, m, scala) => {
            const geo = new ExtrudeGeometry(s, { depth: spesso, bevelEnabled: true, bevelThickness: .2, bevelSize: .2, bevelSegments: 3, curveSegments: 10 });
            geo.rotateX(-Math.PI / 2); geo.translate(0, -(spesso + .2) - giu, 0);
            const o = new Mesh(geo, m); o.receiveShadow = true; o.scale.x = scala; g.add(o);
        };
        strato(.3, 0, mat(colore, { roughness: .6 }), 1);
        strato(.04, .46, mat(BIANCO, { roughness: .5 }), .975);   // filo chiaro che stacca il piano dal fianco
        strato(.35, .66, mat(bordo, { roughness: .7 }), .93);
        g.add(piastrelle(z0, z1, toni));
        // roccia che pende sotto
        for (let zz = z0 - .8; zz > z1 + .4; zz -= 1.7) {
            const h = 1.4 + caso() * 2.4, cono = mesh(new ConeGeometry(1.2 + caso() * 1.1, h, 6), mat(caso() > .66 ? ARDESIA : caso() > .5 ? CHIARO : '#E9ECEF', { flatShading: true, roughness: .8 }), (caso() - .5) * 2.4, -1.35 - h / 2, zz, false);
            cono.rotation.set(Math.PI, caso() * 3, 0); g.add(cono);
        }
        scene.add(g);
        return g;
    };
    const albero = (x, z, c) => {
        const a = new Group(); a.position.set(x, 0, z);
        a.add(mesh(new CylinderGeometry(.06, .09, .55, 8), mat(ARDESIA), 0, .27, 0));
        a.add(perla(.36, c, 0, .82, 0), perla(.25, c, .2, 1.1, .05), perla(.2, BIANCO, -.22, 1.02, .12));
        a.userData.fase = caso() * 6; dondolanti.push(a);
        return a;
    };
    const manubrio = (x, y, z, s) => {
        const m = new Group(); m.position.set(x, y, z); m.scale.setScalar(s);
        const barra = mesh(new CylinderGeometry(.09, .09, 1.5, 12), mat(ARDESIA, { metalness: .5, roughness: .25 }), 0, 0, 0); barra.rotation.z = Math.PI / 2; m.add(barra);
        for (const lato of [-1, 1]) for (const [d, r, c] of [[.45, .42, NERO], [.68, .32, LIME]]) {
            const disco = mesh(new CylinderGeometry(r, r, .2, 24), mat(c), lato * d, 0, 0); disco.rotation.z = Math.PI / 2; m.add(disco);
        }
        m.userData = { fase: caso() * 6, y, giro: (caso() - .5) * .8 }; giranti.push(m);
        return m;
    };
    const kettlebell = (x, y, z) => {
        const k = new Group(); k.position.set(x, y, z); k.add(perla(.4, NERO, 0, 0, 0));
        k.add(mesh(new TorusGeometry(.25, .08, 10, 24), mat(NERO), 0, .42, 0));
        k.userData = { fase: caso() * 6, y, giro: .4 }; giranti.push(k);
        return k;
    };
    const arreda = (g, z0, z1, fatta) => {
        for (let zz = z0 - 1.2, k = 0; zz > z1 + 1; zz -= 2.3, k++) {
            const lato = k % 2 ? 1 : -1, x = lato * (2.05 + caso() * .4);
            if (caso() < .62) g.add(albero(x, zz, fatta ? LIME : caso() < .3 ? LIME : VERDE));
            else for (let i = 0; i < 3; i++) { const sasso = mesh(new IcosahedronGeometry(.18 + caso() * .22, 0), mat(i ? CHIARO : BIANCO, { flatShading: true }), x + (caso() - .5) * .7, .12, zz + (caso() - .5) * .7); sasso.rotation.set(caso() * 3, caso() * 3, 0); g.add(sasso); }
            // pesi in volo, alti e di fianco, così si vedono contro il cielo. Stessi sorteggi di sempre: alberi e sassi non si spostano
            if (caso() < .45) g.add(caso() < .65 ? manubrio(-lato * (3.5 + caso()), 2.4 + caso() * 1.4, zz - 1, .7 + caso() * .4) : kettlebell(-lato * (3.5 + caso()), 2.5 + caso(), zz - 1));
        }
        const ciuffi = [];
        for (let i = 0; i < (z0 - z1) * 2.4; i++) { const lato = caso() < .5 ? -1 : 1; ciuffi.push({ p: [lato * (1.8 + caso() * .65), .03, z0 - caso() * (z0 - z1)], r: .03 + caso() * .05, c: fatta ? (caso() < .5 ? VERDE : BIANCO) : (caso() < .5 ? ARDESIA : LIME) }); }
        g.add(perline(ciuffi, false));
    };
    settimane.forEach((s, k) => {
        const z0 = posti[s.da].z + 3 + (k ? SPIAZZO : 0), z1 = posti[s.a].z - 3, fatta = tappe.slice(s.da, s.a + 1).every((t) => t.state === 'done'), adesso = qui >= s.da && qui <= s.a;
        const g = isola(z0, z1, fatta ? '#E6F69C' : adesso ? '#FBFCFF' : '#F6F8FC', fatta ? '#A9CC14' : adesso ? '#B9DC22' : '#6B6E7A',
            fatta ? ['#F1FBC0', '#D9F070', '#CBE650'] : adesso ? ['#FFFFFF', '#EAF7B0', '#E3E7EA', '#F3FBD3'] : ['#FFFFFF', '#E9ECEF', '#DCE0E5'], k ? .95 : .72);
        arreda(g, posti[s.da].z + 3, z1, fatta);   // lo spiazzo dell'arco resta sgombro
        [...giranti, ...dondolanti].forEach((o) => { if (o.parent === g) unisci(o); });
        unisci(g, [...giranti, ...dondolanti]);
    });

    // isola del traguardo: arco di perle, bandiera a scacchi che sventola e coppa
    const fine = isola(meta.z + 2.6, meta.z - 4.4, '#F6F7F9', '#6B6E7A', ['#FFFFFF', '#E9ECEF', '#EAF7B0']);
    const arco = (zz, r, colori, quante, raggio) => {
        const l = [];
        for (let i = 0; i <= quante; i++) { const a = Math.PI * i / quante; l.push({ p: [Math.cos(a) * r, Math.sin(a) * r * 1.25, zz], r: raggio, c: colori[i % colori.length] }); }
        return perline(l);
    };
    fine.add(arco(meta.z + .4, 2.15, [NERO, NERO, LIME], 42, .2));
    const telo = new PlaneGeometry(1.9, 1.15, 16, 8), base = Float32Array.from(telo.attributes.position.array);
    const scacchi = cartello(192, 112, (g) => { for (let x = 0; x < 6; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? NERO : BIANCO; g.fillRect(x * 32, y * 28, 32, 28); } });
    const bandiera = mesh(telo, new MeshStandardMaterial({ map: scacchi, side: DoubleSide, roughness: .7 }), .98, 3.8, meta.z - 2);
    fine.add(bandiera, mesh(new CylinderGeometry(.07, .07, 4.4, 10), mat(ARDESIA), 0, 2.2, meta.z - 2), perla(.14, LIME, 0, 4.45, meta.z - 2));
    const coppa = new Group(); coppa.position.set(0, 0, meta.z - .9);
    const profilo = [[0, 0], [.42, 0], [.42, .12], [.12, .2], [.09, .5], [.22, .6], [.5, .95], [.56, 1.35], [.48, 1.35], [.4, 1.0], [0, .8]].map(([x, y]) => new Vector2(x, y));
    const oro = mat(LIME, { metalness: .45, roughness: .18, side: DoubleSide });
    coppa.add(mesh(new LatheGeometry(profilo, 36), oro));
    for (const lato of [-1, 1]) { const m = mesh(new TorusGeometry(.22, .045, 10, 24, Math.PI * 1.2), oro, lato * .55, 1.05, 0); m.rotation.z = lato > 0 ? -Math.PI * .6 : Math.PI * .4; coppa.add(m); }
    fine.add(coppa);
    unisci(coppa); unisci(fine, [coppa, bandiera]);

    // l'insegna in cima alla porta: una tavola chiara con spessore, bordo lilla sotto e il numero nel tondo lime
    const tavola = (w, h, r) => {
        const f = new Shape(), x = w / 2, y = h / 2;
        f.moveTo(r - x, -y); f.lineTo(x - r, -y); f.quadraticCurveTo(x, -y, x, r - y); f.lineTo(x, y - r); f.quadraticCurveTo(x, y, x - r, y);
        f.lineTo(r - x, y); f.quadraticCurveTo(-x, y, -x, y - r); f.lineTo(-x, r - y); f.quadraticCurveTo(-x, -y, r - x, -y);
        return new ExtrudeGeometry(f, { depth: .18, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 4, curveSegments: 12 });
    };
    const insegna = (quale) => {
        const tutta = new Group(); tutta.position.set(0, 2.04, .24); tutta.scale.setScalar(.62);
        tutta.add(mesh(tavola(2.5, .76, .3), mat(BIANCO, { roughness: .45 })), mesh(tavola(2.5, .76, .3), mat(NERO, { roughness: .5 }), 0, -.11, -.05));
        const t = cartello(512, 156, (c) => {
            c.font = '800 70px -apple-system, "SF Pro Display", Arial'; c.textBaseline = 'middle'; c.textAlign = 'left';
            const largo = c.measureText('Settimana').width, x = (512 - largo - 128) / 2;
            c.fillStyle = NERO; c.fillText('Settimana', x, 82);
            c.fillStyle = LIME; c.beginPath(); c.arc(x + largo + 76, 78, 54, 0, Math.PI * 2); c.fill();
            c.fillStyle = NERO; c.textAlign = 'center'; c.fillText(String(quale), x + largo + 76, 82);
        });
        const scritta = new Mesh(new PlaneGeometry(2.46, .75), new MeshBasicMaterial({ map: t, transparent: true }));
        scritta.position.z = .247; tutta.add(scritta);
        return tutta;
    };

    // --- ponti e porte tra le settimane
    const ponti = new Group(), porte = []; scene.add(ponti);
    settimane.forEach((s, k) => {
        if (!k) return;
        const ponte = new Group(); ponti.add(ponte);
        const zz = posti[s.da].z + SPIAZZO + 1.5;   // l'arco poggia sull'isola, non sul vuoto
        const porta = arco(0, 1.5, [LIME, LIME, BIANCO], 30, .14), g = new Group(), p = new Vector3();
        p.x = xStrada(zz);
        g.position.set(p.x, 0, zz); g.add(porta);
        g.add(insegna(s.w + 1)); ponte.add(g); porte.push({ da: s.da, x: p.x, z: zz });
        const da = posti[settimane[k - 1].a].z - 3, a = posti[s.da].z + 3 + SPIAZZO, corrimano = [[], []];
        for (let zp = da - .3, i = 0; zp > a + .2; zp -= .42, i++) {
            p.x = xStrada(zp);
            const asse = mesh(new BoxGeometry(2, .14, .32), mat(i % 2 ? CHIARO : BIANCO), p.x, -.06, zp); ponte.add(asse);
            [-1, 1].forEach((lato, j) => {
                const q = new Vector3(p.x + lato * 1.02, .46 - Math.sin(Math.PI * stringi((da - zp) / (da - a), 0, 1)) * .14, zp); corrimano[j].push(q);
                if (i % 4 === 0) ponte.add(mesh(new CylinderGeometry(.05, .05, q.y, 8), mat(ARDESIA), q.x, q.y / 2, q.z));
            });
        }
        corrimano.forEach((l) => { if (l.length > 1) ponte.add(mesh(new TubeGeometry(new CatmullRomCurve3(l), l.length * 3, .055, 8, false), mat(ARDESIA))); });
        unisci(ponte);
    });

    // --- la strada: asfalto, due righe di bordo e la mezzeria tratteggiata (lime dove si è già passati)
    curva.arcLengthDivisions = 1200;
    const campioni = (punti.length - 1) * 36, lungo = curva.getLength(), tQui = tDi(qui), p = new Vector3(), tang = new Vector3();
    const vuota = () => ({ vert: [], facce: [] });
    // aggiunge una striscia piatta che segue la curva tra le frazioni u0 e u1 della lunghezza, spostata di `fuori` dal centro
    const striscia = (dove, u0, u1, tratti, fuori, largo, y) => {
        const primo = dove.vert.length / 3;
        for (let i = 0; i <= tratti; i++) {
            const u = u0 + (u1 - u0) * i / tratti; curva.getPointAt(u, p); curva.getTangentAt(u, tang);
            const l = Math.hypot(tang.x, tang.z) || 1, nx = -tang.z / l, nz = tang.x / l;
            for (const d of [fuori - largo / 2, fuori + largo / 2]) dove.vert.push(p.x + nx * d, y, p.z + nz * d);
            if (i < tratti) { const a = primo + i * 2; dove.facce.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        }
    };
    const stendi = (dove, m) => {
        if (!dove.facce.length) return;
        const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(dove.vert, 3)); g.setIndex(dove.facce); g.computeVertexNormals();
        const o = new Mesh(g, m); o.receiveShadow = true; scene.add(o);
    };
    const asfalto = vuota(), bordi = vuota(), fatte = vuota(), davanti = vuota(), cordolo = vuota(), tacche = vuota();
    for (const lato of [-1, 1]) {
        striscia(cordolo, 0, 1, campioni, lato * .88, .2, .045);
        for (let d = 0; d < lungo - .4; d += .72) striscia(tacche, d / lungo, (d + .36) / lungo, 4, lato * .88, .2, .052);
    }
    striscia(asfalto, 0, 1, campioni, 0, 1.56, .025);
    for (const lato of [-1, 1]) striscia(bordi, 0, 1, campioni, lato * .64, .07, .033);
    for (let d = .2; d < lungo - .6; d += 1.1) striscia(curva.getUtoTmapping((d + .3) / lungo) <= tQui ? fatte : davanti, d / lungo, (d + .6) / lungo, 5, 0, .1, .034);
    stendi(asfalto, mat('#4B4C57', { roughness: .85, side: DoubleSide }));
    stendi(cordolo, mat(BIANCO, { roughness: .5, side: DoubleSide }));
    stendi(tacche, mat(NERO, { roughness: .5, side: DoubleSide }));
    stendi(bordi, mat(BIANCO, { roughness: .6, side: DoubleSide, emissive: '#55535F' }));
    stendi(davanti, mat(BIANCO, { roughness: .6, side: DoubleSide, emissive: '#55535F' }));
    stendi(fatte, mat(LIME, { roughness: .6, side: DoubleSide, emissive: '#4A5214' }));

    // --- le tappe: un disco bombato col numero dipinto sopra; fatta = lime, oggi = nera con l'anello lime
    const disco = new LatheGeometry([[0, 0], [.84, 0], [.95, .1], [.95, .3], [.87, .42], [.72, .46], [0, .46]].map(([x, y]) => new Vector2(x, y)), 48);
    const DISCO = { fatta: [LIME, VERDE], oggi: [NERO, LIME], dopo: [BIANCO, CHIARO] };
    const stazioni = tappe.map((t, i) => {
        const g = new Group(), corpo = new Group(), tipo = i === finito ? 'oggi' : t.state === 'done' ? 'fatta' : i === qui && finito < 0 ? 'oggi' : 'dopo';
        const cambia = finito >= 0 && (i === finito || i === qui);   // queste cambiano colore davanti agli occhi
        const [c1, c2] = DISCO[tipo], m1 = cambia ? mat(c1).clone() : mat(c1), m2 = cambia ? mat(c2).clone() : mat(c2);
        g.position.copy(posti[i]);
        corpo.add(mesh(disco, m1));
        const anello = mesh(new TorusGeometry(1.14, .07, 10, 64), m2, 0, .08, 0); anello.rotation.x = Math.PI / 2; corpo.add(anello);
        const num = numero(String(t.n)); corpo.add(num);
        posa(num, tipo === 'oggi' ? 0 : 1);   // sotto la sfera il numero non c'è
        if (t.state === 'part') { const q = mesh(new TorusGeometry(.72, .06, 10, 48, Math.PI * 2 * t.parte), mat(VERDE), 0, .48, 0); q.rotation.x = -Math.PI / 2; corpo.add(q); }
        g.add(corpo); scene.add(g);
        return { g, corpo, num, m1, m2, urto: -9 };
    });
    const tra = (m, da, a, k) => m.color.set(da).lerp(tinta.set(a), stringi(k, 0, 1));

    // --- il viandante: la sfera di URBIOS, fatta di perline
    const sfera = new Group(), grani = [], QUANTI = 420;
    for (let i = 0; i < QUANTI; i++) {
        const y = 1 - 2 * (i + .5) / QUANTI, r = Math.sqrt(1 - y * y), a = i * 2.399963;
        grani.push({ p: [Math.cos(a) * r * .55, y * .55, Math.sin(a) * r * .55], r: .068, c: y > -.12 && y < .2 ? LIME : y > -.24 && y < .32 ? BIANCO : '#22242B' });
    }
    sfera.add(perline(grani)); scene.add(sfera);

    // --- nuvole all'orizzonte, schizzo quando si tocca una tappa
    const nuvole = [];
    // [x, altezza, distanza dalla macchina]: stanno sempre in fondo, ai lati, mai addosso alla strada
    for (const [x, y, dietro] of [[-9, -5, 54], [9.5, -7, 60], [-11, -3.5, 70], [10.5, -2.5, 68]]) {
        const c = new Group(); c.position.set(x, y, -dietro);
        for (let i = 0; i < 6; i++) { const b = perla(.4 + caso() * .45, BIANCO, (i - 2.5) * .55, caso() * .5, (caso() - .5) * .9); b.castShadow = false; c.add(b); }
        c.userData = { x, dietro, fase: caso() * 6 }; scene.add(c); nuvole.push(c);
    }
    const schegge = new InstancedMesh(palla, mat(BIANCO), 90); schegge.instanceMatrix.setUsage(DynamicDrawUsage); schegge.frustumCulled = false; schegge.visible = false; scene.add(schegge);
    let lancio = null;
    const scoppia = (i) => {
        if (calmo || !posti[i]) return;
        const adesso = performance.now() / 1000; if (stazioni[i]) stazioni[i].urto = adesso;
        lancio = { da: adesso, p: posti[i], v: Array.from({ length: 90 }, (_, k) => { const a = caso() * Math.PI * 2, f = 1.5 + caso() * 3.5; schegge.setColorAt(k, tinta.set([LIME, LIME, NERO, CHIARO, BIANCO][k % 5])); return [Math.cos(a) * f, 3 + caso() * 5, Math.sin(a) * f, .05 + caso() * .1]; }) };
        schegge.instanceColor.needsUpdate = true; schegge.visible = true;
    };

    // --- scorrimento: `s` è la tappa che si sta guardando (con i decimali)
    const inizio = stringi(finito >= 0 ? finito : qui, 0, n);
    let segue = finito >= 0, scoppiato = false;   // alla fine di un allenamento la visuale accompagna la sfera, se non la si tocca
    let s = inizio, verso = inizio, vel = 0, presa = null, trascinato = false, vista = -1, W = 1, H = 1;
    // l'ingresso è un'unica ripresa: dal fondo della strada giù fino a oggi. Intanto il dito non comanda
    const DURATA = calmo || finito >= 0 ? 0 : 3.2;
    let partenza = inizio;   // il volo parte da poco più avanti: mai oltre una ventina di passi di strada
    while (partenza < n && posti[inizio].z - posti[partenza + 1].z <= 20) partenza++;
    let passato = 0;   // secondi di animazione: se un fotogramma tarda, il volo rallenta invece di saltare
    const vai = (i) => { verso = stringi(i, 0, n); vel = 0; };
    const giu = (e) => { if (passato < DURATA) return; segue = false; presa = { x: e.clientX, y: e.clientY, ultimo: e.clientY, t: e.timeStamp, id: e.pointerId }; trascinato = false; vel = 0; };
    const muovi = (e) => {
        if (!presa) return;
        if (!trascinato && Math.hypot(e.clientX - presa.x, e.clientY - presa.y) < 9) return;
        if (!trascinato) { trascinato = true; el.setPointerCapture?.(presa.id); }
        const ds = (e.clientY - presa.ultimo) / (H * .27), dt = Math.max(8, e.timeStamp - presa.t);
        s = stringi(s + ds, -.4, n + .4); verso = s; vel = .6 * vel + .4 * (ds / dt * 16); presa.ultimo = e.clientY; presa.t = e.timeStamp;
    };
    const raggio = new Raycaster(), dito = new Vector2();
    const su = (e) => {
        if (!presa) return;
        if (trascinato) vai(Math.round(s + (e.timeStamp - presa.t > 90 ? 0 : stringi(vel * 6, -1, 1))));
        else if (!e.target.closest?.('button')) {
            const r = el.getBoundingClientRect(); dito.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); raggio.setFromCamera(dito, camera);
            const i = stazioni.findIndex((st) => raggio.intersectObject(st.corpo, true).length);
            if (i >= 0) onTocco(i);
        }
        presa = null;
    };
    const annulla = () => { if (presa) { presa = null; vai(Math.round(s)); } };
    const clic = (e) => { if (trascinato) { e.preventDefault(); e.stopPropagation(); trascinato = false; } };
    const rotella = (e) => { e.preventDefault(); if (passato < DURATA) return; segue = false; s = stringi(s - e.deltaY / 500, 0, n); verso = Math.round(s); };
    el.addEventListener('pointerdown', giu); el.addEventListener('pointermove', muovi); el.addEventListener('pointerup', su); el.addEventListener('pointercancel', annulla);
    el.addEventListener('click', clic, true); el.addEventListener('wheel', rotella, { passive: false });

    let focale = 46;
    const misura = () => { W = el.clientWidth || 1; H = el.clientHeight || 1; renderer.setSize(W, H, false); camera.aspect = W / H; focale = camera.fov = W / H > 1 ? 34 : 46; camera.updateProjectionMatrix(); };
    const guarda = new ResizeObserver(misura); guarda.observe(el); misura();

    // --- un fotogramma
    const occhio = new Vector3(), mira = new Vector3(), v = new Vector3(), w = new Vector3(), posizioni = Array.from({ length: n }, () => ({ x: 0, y: 0, k: 1, o: 0 }));
    let prima = performance.now() / 1000, raf = 0;
    const fotogramma = (ms) => {
        raf = requestAnimationFrame(fotogramma);
        const ora = ms / 1000, dt = stringi(ora - prima, 0, .05); prima = ora;
        // `eta` = secondi dall'apertura
        passato += dt;
        const eta = calmo ? 99 : passato, t = calmo ? 0 : ora;
        if (segue) { s = verso = inizio + (stringi(qui, 0, n) - inizio) * liscio((eta - 2.3) / 1.4); if (eta > 3.7) segue = false; }
        if (!presa || !trascinato) s += (verso - s) * (calmo ? 1 : Math.min(1, dt * 4.5));
        // volo: parte di lato guardando lontano, si alza a metà, plana sulla tappa di oggi mentre la foschia si apre
        const k = DURATA ? stringi(eta / DURATA, 0, 1) : 1, e = k * k * k * (k * (6 * k - 15) + 10), resto = 1 - e, arco = Math.sin(Math.PI * e);
        if (k < 1) s = verso = partenza + (inizio - partenza) * e;
        suStrada(s, 0, v); const zz = v.z, x = v.x * .22, giro = resto * .55, distanza = 18.2 - resto * 3;
        mira.set(x, resto * 1.2, zz - 5.2 * e);
        occhio.set(x + Math.sin(giro) * distanza, 7 + arco * 4 + resto * .8, mira.z + Math.cos(giro) * distanza);
        if (camera.fov !== focale + arco * 9) { camera.fov = focale + arco * 9; camera.updateProjectionMatrix(); }
        const nebbia = DURATA ? liscio(eta / 1.5) : 1; scene.fog.near = 9 + 15 * nebbia; scene.fog.far = 28 + 56 * nebbia;
        camera.position.copy(occhio); camera.lookAt(mira); camera.updateMatrixWorld();
        sole.position.set(x - 6, 13, zz + 5); sole.target.position.set(x, 0, zz - 5);
        stazioni.forEach((st, i) => {
            const botta = ora - st.urto, schiaccia = botta < 1.2 ? Math.sin(botta * 16) * Math.exp(-botta * 5) * .45 : 0;
            st.corpo.position.y = i === qui && !calmo ? Math.sin(t * 2.2) * .03 : 0;
            st.corpo.scale.set(1 + schiaccia * .5, 1 - schiaccia, 1 + schiaccia * .5);
        });
        if (finito >= 0) {
            // tappa finita: il numero ricompare sul piano e il disco diventa lime
            const st = stazioni[finito], colora = (eta - 2.1) / .3;
            posa(st.num, rimbalzo((eta - 1.5) / .6));
            tra(st.m1, NERO, LIME, colora); tra(st.m2, LIME, VERDE, colora);
            if (!scoppiato && eta > 2.2) { scoppiato = true; scoppia(finito); }
            // tappa nuova: diventa nera mentre la sfera arriva e copre il numero
            const nuova = stazioni[qui];
            if (nuova) { tra(nuova.m1, BIANCO, NERO, (eta - 2.5) / .4); tra(nuova.m2, CHIARO, LIME, (eta - 2.5) / .4); posa(nuova.num, 1 - liscio((eta - 2.45) / .35)); }
            else if (scoppiato && eta > 2.8 && !st.traguardo) { st.traguardo = true; scoppia(n); }   // era l'ultimo: festa al traguardo
        }
        // la sfera arriva rotolando dalla tappa di prima (o da quella appena finita) e poi saltella. Saltello e giro
        // partono da zero nell'istante dell'arrivo, così non c'è nessuno scatto tra le due fasi
        const da = finito >= 0 ? finito : stringi(qui, 0, n) - 1, a1 = qui < n ? qui : n - .2, parte = finito >= 0 ? 1 : DURATA - 1.2, dura = finito >= 0 ? 1.8 : 1.5;
        const arriva = liscio((eta - parte) / dura), dopo = Math.max(0, eta - parte - dura), sq = da + (a1 - da) * arriva;
        const fase = (dopo * 1.5) % 1, salto = arriva < 1 ? Math.abs(Math.sin(arriva * Math.PI * 3)) * .9 * (1 - arriva * .6) : calmo ? 0 : 4 * fase * (1 - fase) * .55;
        const tocco = arriva < 1 || calmo ? 0 : Math.max(0, 1 - Math.min(fase, 1 - fase) * 9) * .2 * liscio(dopo / .15);
        suStrada(sq, 0, w);
        // rotola appoggiata alla strada e sale sui dischi delle tappe
        const suDisco = (i) => (i >= 0 && i < n ? liscio((2.2 - Math.hypot(w.x - posti[i].x, w.z - posti[i].z)) / .6) : 0);
        const quota = .65 + .41 * Math.max(suDisco(qui), suDisco(da));
        sfera.position.set(w.x, quota - tocco * .5 + salto, w.z); sfera.scale.set(1 + tocco * .6, 1 - tocco, 1 + tocco * .6);
        sfera.rotation.set((1 - arriva) * 11 * (a1 - da) + .25, dopo * .6, .35); 
        giranti.forEach((g) => { g.position.y = g.userData.y + Math.sin(t * 1.1 + g.userData.fase) * .25; g.rotation.set(Math.sin(t * .7 + g.userData.fase) * .25, t * g.userData.giro + g.userData.fase, .35); });
        dondolanti.forEach((a) => { a.rotation.z = Math.sin(t * 1.4 + a.userData.fase) * .05; });
        nuvole.forEach((c) => { c.position.x = c.userData.x + Math.sin(t * .18 + c.userData.fase) * 1.3; c.position.z = camera.position.z - c.userData.dietro; });
        if (lancio) {
            const da = ora - lancio.da;
            lancio.v.forEach(([vx, vy, vz, r], i) => { fantasma.position.set(lancio.p.x + vx * da, .6 + vy * da - 7 * da * da, lancio.p.z + vz * da); fantasma.scale.setScalar(r * Math.max(0, 1 - da)); fantasma.updateMatrix(); schegge.setMatrixAt(i, fantasma.matrix); });
            schegge.instanceMatrix.needsUpdate = true;
            if (da > 1) { lancio = null; schegge.visible = false; }
        }
        // bandiera e coppa
        const pos = telo.attributes.position;
        for (let i = 0; i < pos.count; i++) { const bx = base[i * 3], f = (bx + .95) / 1.9; pos.setZ(i, Math.sin(bx * 4 - t * 6) * .16 * f); pos.setY(i, base[i * 3 + 1] + Math.sin(bx * 3 - t * 5) * .05 * f); }
        pos.needsUpdate = true; telo.computeVertexNormals();
        coppa.rotation.y = t * .9;
        renderer.render(scene, camera);
        // dove vanno le scritte: accanto alla tappa, dal lato libero
        const alto = sopra ? sopra() : 0;
        const vicina = sfera.position.distanceTo(camera.position);
        v.copy(sfera.position).project(camera);
        const palla3 = sfera.visible ? { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, r: .66 * H / (2 * Math.tan(camera.fov * Math.PI / 360) * vicina) } : null;
        posti.slice(0, n).forEach((posto, i) => {
            const q = posizioni[i], rel = i - s;
            v.set(posto.x, .35, posto.z); const lontano = v.distanceTo(camera.position);
            q.dietro = lontano > vicina + 1.5;
            v.project(camera); w.set(posto.x + (posto.x > 0 ? -1.2 : 1.2), .35, posto.z).project(camera);
            q.x = (w.x + 1) / 2 * W; q.y = (1 - w.y) / 2 * H; q.sinistra = posto.x > 0;
            q.k = stringi(15.5 / lontano, .66, 1);
            // niente scritte sotto il cartello in alto
            q.o = liscio((eta - (finito >= 0 ? 3.4 : parte + dura - .05)) / .35) * stringi(rel < 0 ? (rel + .9) / .5 : (2.6 - rel) / .5, 0, 1) * liscio((q.y - alto) / 30);
        });
        // dove si vedono le insegne: le etichette delle tappe oltre la porta non ci devono finire sopra
        const insegne = [];
        for (const porta of porte) {
            v.set(porta.x, 2.34, porta.z).project(camera); w.set(porta.x + .78, 1.74, porta.z).project(camera);
            if (v.z > 1) continue;
            const cx = (v.x + 1) / 2 * W, mezza = Math.abs((w.x + 1) / 2 * W - cx);
            insegne.push({ da: porta.da, x0: cx - mezza, x1: cx + mezza, alto: (1 - v.y) / 2 * H });
        }
        onPosizioni(posizioni, palla3, insegne);
        const nuova = stringi(Math.round(s), 0, n);
        if (k >= 1 && nuova !== vista) { vista = nuova; onVista(nuova); }
    };
    raf = requestAnimationFrame(fotogramma);

    return {
        vai, scoppia,
        chiudi: () => {
            cancelAnimationFrame(raf); guarda.disconnect();
            el.removeEventListener('pointerdown', giu); el.removeEventListener('pointermove', muovi); el.removeEventListener('pointerup', su); el.removeEventListener('pointercancel', annulla);
            el.removeEventListener('click', clic, true); el.removeEventListener('wheel', rotella);
            const via = new Set();
            scene.traverse((o) => { if (o.geometry) via.add(o.geometry); if (o.material) { via.add(o.material); if (o.material.map) via.add(o.material.map); } });
            via.forEach((x) => x.dispose()); ambiente.dispose(); stanza.dispose(); renderer.dispose(); renderer.forceContextLoss(); tela.remove();
        },
    };
};
