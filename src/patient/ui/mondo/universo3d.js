// L'universo della scheda in 3D (three.js): tutte le isole insieme, un arcipelago per settimana, che sale a serpentina dalla
// prima, in basso, al traguardo in cima. Ogni isola si vede intera: prato, alberi e roccia. Fatto = piazza lime con la spunta
// e fiori; da fare = isola velata dal cielo; URBIOS sta su oggi. Dove va ogni isola lo dice `disposizione` in `../universo.js`;
// le forme vengono da `natura3d.js` in versione leggera e si ripetono con pochi disegni. Scritte e tasti in `../Universo.jsx`.
import {
    BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Fog, Group, HemisphereLight,
    IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, NoToneMapping, Object3D,
    PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SRGBColorSpace, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { disposizione, PENDE, RAGGIO_META } from '../universo.js';
import { pelle } from './forme.js';
import { natura, MONDI } from './natura3d.js';

// sotto la luce calda il lime dell'app vira al giallo: qui parte più verde, così sullo schermo torna lui
const LIME = '#C2F41F', BIANCO = '#FFFFFF', NERO = '#17181B', FESTA = [LIME, '#45BCEB', '#A58CF3', '#6FA8FF'];
const FOV = 20, ORO = 2.399963, NOME = 20, LATO = 14;   // px sotto ogni arcipelago per il nome della settimana, e ai bordi
const PODIO = RAGGIO_META / 1.5, TIRA = 2.2, TUFFO = .7, VICINA = 150;   // secondi per allontanarsi e per tuffarsi; quanto è grande da vicino un'isola, in pixel
const FETTE = 44, FIORI = 10, ASSI = 17, VELO = .1;      // pezzi di un anello, fiori di un'isola, pezzi di un ponticello
const cs = Math.cos(PENDE), sn = Math.sin(PENDE);
const stringi = (v, a, b) => Math.max(a, Math.min(b, v));
const liscia = (x) => { const t = stringi(x, 0, 1); return t * t * (3 - 2 * t); };
const morbida = (x) => { const t = stringi(x, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
const caso = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

// --- il calore, come in `strada3d.js`: scheda grafica, riflessi, trame e programmi restano pronti tra un'apertura e l'altra.
// Si preparano a piccoli passi: da `prepara()` mentre si è in Palestra, o se no dalla scena, con le nuvole ancora chiuse
let caldo = null;
const materia = (c, altro) => new MeshStandardMaterial({ color: c, roughness: .5, envMapIntensity: .4, ...altro });
const illumina = (scene) => {
    scene.fog = new Fog('#E6F1FF', 100, 300); scene.add(new HemisphereLight('#F3F8FF', '#B9AFC9', 1.15));
    const sole = new DirectionalLight('#FFF0D2', 2.75); sole.castShadow = true; sole.shadow.mapSize.set(2048, 2048); sole.shadow.radius = 3; sole.shadow.bias = -.0008; sole.shadow.normalBias = .04; scene.add(sole, sole.target); return sole;
};
// le isole ancora da fare sono velate appena dalla luce del cielo: `velo` è quanto, isola per isola. Le foglie si vedono da
// tutte e due le parti con la luce della chioma intera, non della singola foglia
const velato = (m, foglie) => {
    m.onBeforeCompile = (q) => {
        q.vertexShader = 'attribute float velo;\nvarying float vVelo;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vVelo = velo;');
        q.fragmentShader = 'varying float vVelo;\n' + q.fragmentShader.replace('#include <fog_fragment>', '#include <fog_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.92, .965, 1.), vVelo);');
        if (foglie) q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    m.customProgramCacheKey = () => 'velato' + (foglie ? 1 : 0); return m;
};
// punti estremi di una forma in tante direzioni, più qualcuno sparso: bastano per sapere quanto spazio occupa
const estremi = (g) => {
    const p = g.attributes.position, l = [], ogni = Math.max(1, Math.floor(p.count / 50));
    for (let k = 0; k < 48; k++) { const b = 1 - 2 * (k + .5) / 48, q = Math.sqrt(1 - b * b), a = k * ORO, x = Math.cos(a) * q, z = Math.sin(a) * q; let m = -1e9, j = 0; for (let i = 0; i < p.count; i++) { const d = p.getX(i) * x + p.getY(i) * b + p.getZ(i) * z; if (d > m) { m = d; j = i; } } l.push(j); }
    for (let i = 0; i < p.count; i += ogni) l.push(i); return [...new Set(l)].map((i) => [p.getX(i), p.getY(i), p.getZ(i)]);
};
const accendi = () => {
    const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(8, 8, false); renderer.toneMapping = NoToneMapping;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    const c = { renderer, terra: null, ambiente: null, usato: false, perso: false, attesa: false, tieni: new Set(), passi: [], forme: new Map() };
    renderer.domElement.addEventListener('webglcontextlost', () => { c.perso = true; if (caldo === c) caldo = null; });
    // le forme delle isole si calcolano una volta: chiave = mondo, seme, lato, cura
    c.forma = (m, seme, lato, cura) => { const k = [m, seme, lato, cura].join(); let q = c.forme.get(k); if (!q) { q = c.terra.isola({ mondo: MONDI[m], seme, lato, dettaglio: cura }); q.punti = [estremi(q.corpo), estremi(q.alberi)]; c.forme.set(k, q); } return q; };
    const prova = new Scene(), occhio = new PerspectiveCamera(FOV, 1, 1, 60), pezzi = []; illumina(prova); occhio.position.set(0, 4, 14); occhio.lookAt(0, 0, 0);
    const mostra = (k) => () => { pezzi.forEach((o, i) => { o.visible = i % 3 === k; }); renderer.shadowMap.needsUpdate = true; renderer.render(prova, occhio); };
    c.passi.push(
        () => { c.terra = natura({}); },
        () => { const stanza = new PMREMGenerator(renderer), aula = new RoomEnvironment(); c.ambiente = stanza.fromScene(aula, .04); prova.environment = c.ambiente.texture; stanza.dispose(); },
        () => {
            const { prato, roccia } = c.terra.trame, sotto = { vertexColors: true, envMapIntensity: .3 };
            c.mCorpo = [velato(materia(BIANCO, { ...sotto, roughness: .97, map: prato, bumpMap: prato, bumpScale: 1.2 })), velato(materia(BIANCO, { ...sotto, roughness: .93, map: roccia, bumpMap: roccia, bumpScale: 3 }))];
            c.mAlberi = velato(materia(BIANCO, { ...sotto, roughness: .85, side: DoubleSide }), true);
            [...c.mCorpo, c.mAlberi, prato, roccia].forEach((x) => c.tieni.add(x)); c.sbuffi = c.terra.sbuffi(); c.sbuffi.forEach((x) => c.tieni.add(x)); c.forma(0, 3, 1, 0);
        },
        () => {   // un campione di ogni materiale: finché esiste, il suo programma non si rifà mai più
            const g = c.forma(0, 3, 1, 0), palla = new IcosahedronGeometry(1, 0), base = (altro) => new MeshBasicMaterial({ transparent: true, depthWrite: false, ...altro });
            const tante = (geo, m, tinte = true) => { const o = new InstancedMesh(geo, m, 1); o.setMatrixAt(0, new Object3D().matrix); if (tinte) o.setColorAt(0, new Color(BIANCO)); pezzi.push(o); }, una = (m) => pezzi.push(new Mesh(palla, m));
            tante(g.corpo, c.mCorpo); tante(g.alberi, c.mAlberi); tante(palla, materia(BIANCO)); una(materia(BIANCO)); una(materia(BIANCO, { side: DoubleSide })); una(base()); tante(palla, base({ map: c.sbuffi[0] }), false); tante(palla, base({ map: c.sbuffi[0], fog: false }), false);
            pezzi.forEach((o) => { o.castShadow = o.receiveShadow = !o.material.isMeshBasicMaterial; o.frustumCulled = false; prova.add(o); });
        },
        () => { c.attesa = true; renderer.compileAsync(prova, occhio).catch(() => {}).then(() => { c.attesa = false; }); },
        mostra(0), mostra(1), mostra(2),
    );
    return c;
};
const scalda = (c) => {   // il prossimo pezzo da preparare; falso quando è tutto pronto
    if (c.attesa) return true;
    const p = c.passi.shift(); if (!p) return false;
    const t = performance.now(); try { p(); } catch (e) { console.error(e); } (c.tempi ||= []).push(Math.round(performance.now() - t)); return true;
};
// Da chiamare in Palestra, a cose ferme: poi l'universo si apre subito. Si può chiamare quante volte si vuole.
export const prepara = async (svelto) => {
    const respiro = () => new Promise((ok) => { setTimeout(ok, svelto?.() ? 16 : 120); });
    if (!caldo) { caldo = accendi(); await respiro(); }
    const c = caldo; while (c === caldo && !c.usato && scalda(c)) await respiro();
};

export const universo = (el, { tappe, qui, scelta, finito = false, calmo, spazio, onPronta, onScelta, onVai, onNomi }) => {
    if (!caldo) caldo = accendi();
    const forno = caldo.usato ? accendi() : caldo, { renderer } = forno; forno.usato = true;
    const tela = renderer.domElement; tela.className = 'un-tela'; tela.setAttribute('aria-hidden', 'true');
    Object.assign(tela.style, { position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none' }); el.prepend(tela);
    // dove stanno le scritte le isole svaniscono nel cielo: fogli dello stesso cielo sopra la scena. Il primo copre titolo e
    // riepilogo e resta; il secondo sfuma di più, copre anche nome e tasti e c'è solo durante il volo, quando le isole passano da lì
    // sotto al titolo le isole svaniscono piano. Da vicino la sfumatura scende per 80 punti; sulla veduta intera si ferma prima delle isole
    let cimaFoglio = 0, scende = 0;
    const vela = () => { const p = [[-54, 1], [-30, .94], [-10, .8], [12, .52], [36, .25], [58, .08], [80, 0]].map(([y, a]) => `rgba(0,0,0,${a}) ${Math.max(0, Math.round(cimaFoglio + (y > -30 ? -30 + (y + 30) * (.29 + .71 * scende) : y)))}px`); fogli[0].style.webkitMaskImage = fogli[0].style.maskImage = `linear-gradient(${p})`; };
    const fogli = [0, 1].map(() => { const o = document.createElement('div'); o.setAttribute('aria-hidden', 'true'); Object.assign(o.style, { position: 'absolute', inset: 0, background: 'inherit', pointerEvents: 'none', opacity: 0, transition: 'opacity .35s ease-out' }); tela.after(o); return o; });
    const scene = new Scene(), camera = new PerspectiveCamera(FOV, 1, 1, 600); const sole = illumina(scene);

    const n = tappe.length, oggi = qui >= 0 && qui < n ? qui : -1, settimane = [];
    tappe.forEach((t, i) => { const u = settimane[settimane.length - 1]; if (u && u.w === t.w) u.a = i; else settimane.push({ w: t.w, da: i, a: i }); });
    const inSettimana = tappe.map((t, i) => settimane.findIndex((x) => i <= x.a)), perSettimana = Array(Math.max(0, ...tappe.map((t) => t.w)) + 1).fill(0);
    tappe.forEach((t) => { perSettimana[t.w]++; });

    const chi = new Object3D(), tinta = new Color(), altra = new Color(), v = new Vector3(); chi.rotation.order = 'YXZ';
    const mat = materia;
    const cose = (geo, m, quante, ombra = true, mossa = false) => {   // tante cose uguali in un disegno solo
        const o = new InstancedMesh(geo, m, Math.max(1, quante)); o.count = quante; o.castShadow = ombra; o.receiveShadow = true; o.frustumCulled = false; if (mossa) o.instanceMatrix.setUsage(DynamicDrawUsage); scene.add(o); return o;
    };
    const metti = (o, i, x, y, z, a, b, c, giro = 0, su = 0, storto = 0) => { chi.position.set(x, y, z); chi.rotation.set(su, giro, storto); chi.scale.set(a, b, c); chi.updateMatrix(); o.setMatrixAt(i, chi.matrix); };
    const colora = (o, i, c) => o.setColorAt(i, tinta.set(c));

    // --- le misure: posti delle isole, distanza e centro dell'inquadratura perché tutto stia nella fascia libera
    let W = 1, H = 1, fondi = [], D = null, base = null, rocce = .8, verdi = .9, pend = 0, vediNumeri = true, fiore = 1, tubo = .04, sporca = true; const PIAZZA = .55, fascia = { su: 0, giu: 0 };
    const posto = (i) => (i >= n ? D.traguardo : D.posti[i]);
    const sagome = new Map(), sagomaMeta = [];   // punti estremi delle isole (raggio 1) e del traguardo
    const fuoco = () => H / 2 / Math.tan(FOV * Math.PI / 360);
    const inquadra = () => {
        const p = [], cy = D.traguardo.y / 2, cz = D.traguardo.z / 2, metto = (o, l, a, s) => { for (const [x, y, z] of l) { const y1 = o.y + y * a * s - cy, z1 = o.z + z * s - cz; p.push([o.x + x * s, y1 * cs - z1 * sn, y1 * sn + z1 * cs]); } };
        isole.forEach((o) => { const q = sagome.get(o.m + '|' + o.f), k = o.i === oggi ? 1.2 : 1.1; metto(D.posti[o.i], q[0], rocce, k); metto(D.posti[o.i], q[1], verdi, k); });
        metto(D.traguardo, sagomaMeta, 1, 1); metto(D.traguardo, [[-RAGGIO_META, 0, 0], [RAGGIO_META, 0, 0], [0, 0, RAGGIO_META]], 1, 1);
        const f = fuoco(), lw = Math.max(60, W - LATO * 2), lh = Math.max(60, H - fascia.su - fascia.giu - NOME);
        const cassa = (d) => { let a = 1e9, b = -1e9, c = 1e9, e = -1e9; for (const [x, y, q] of p) { const k = f / (d - q); a = Math.min(a, x * k); b = Math.max(b, x * k); c = Math.min(c, y * k); e = Math.max(e, y * k); } return [a, b, c, e]; };
        let poco = f / 60, tanto = 900; for (let i = 0; i < 24; i++) { const d = (poco + tanto) / 2, [a, b, c, e] = cassa(d); if (b - a > lw || e - c > lh) poco = d; else tanto = d; }
        const [a, b, c, e] = cassa(tanto);
        // sotto a ogni nome non deve passare la roccia: il punto più basso, vicino al centro dell'arcipelago
        const oy = (c + e) / 2 - H / 2 + fascia.su + lh / 2; const quota = (p) => { const y = p.y - cy, z = p.z - cz; return H / 2 + oy - (y * cs - z * sn) * f / (tanto - y * sn - z * cs); };
        fondi = settimane.map((q, j) => { const no = D.nomi[j], y0 = quota(no); let m = 0; for (let i = q.da; i <= q.a; i++) { const o = isole[i], l = D.posti[i], s1 = i === oggi ? 1.2 : 1; for (const [x, y, z] of sagome.get(o.m + '|' + o.f)[0]) { const y1 = l.y + y * rocce * s1 - cy, z1 = l.z + z * s1 - cz, k = f / (tanto - y1 * sn - z1 * cs); if (Math.abs(l.x + x * s1 - D.nomi[j].x) * k < 46) m = Math.max(m, H / 2 + oy - (y1 * cs - z1 * sn) * k + 3 - y0); } } return m; });
        fondi = fondi.map((m, j) => Math.max(...fondi.filter((_, i) => D.nomi[i].riga === D.nomi[j].riga)));   // nomi della stessa fila alla stessa altezza
        return { x: 0, y: cy, z: cz, d: tanto, ox: -(a + b) / 2, oy, giro: 0 };
    };
    const daVicino = (i, giro = 0) => { const o = posto(i); return { x: o.x, y: o.y + .3, z: o.z, d: Math.min(base.d, fuoco() * 2 * (i >= n ? RAGGIO_META : 1) / VICINA), ox: 0, oy: (fascia.su - fascia.giu) / 2, giro }; };

    // --- quel che si costruisce, un pezzo per volta: così nessun fotogramma si blocca
    const parte = (i) => stringi(tappe[i].parte || 0, 0, 1), stato = (i) => tappe[i].stato, pallida = (i) => (stato(i) === 'dafare' || stato(i) === 'saltato' ? 1 : 0);
    const primi = disposizione(perSettimana, 390, 420).posti;   // da che parte sta ogni isola nel suo arcipelago: gli alberi vanno verso fuori
    const isole = tappe.map((t, i) => ({ i, m: settimane[inSettimana[i]].w % MONDI.length, f: primi[i].lato < 0 ? 1 : 0, nata: 1, cresce: 0, alto: .1 }));
    const gruppi = [], lavori = [], tempi = []; let lastre, archi, assi, fiori, erba, ERBA = 0, scia, meta, corpoMeta;
    const CURA = n <= 12 ? .4 : n <= 45 ? .15 : 0;   // poche isole grandi: si curano di più
    const vesti1 = (g, veli) => { const q = new BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(g.index); g.groups.forEach((x) => q.addGroup(x.start, x.count, x.materialIndex)); q.setAttribute('velo', new InstancedBufferAttribute(new Float32Array(veli), 1)); return q; };
    lavori.push(() => { scene.environment = forno.ambiente.texture; });
    for (const m of [...new Set(isole.map((o) => o.m))]) for (const f of [0, 1]) {   // due forme per mondo, ripetute
        const sue = isole.filter((o) => o.m === m && o.f === f); if (!sue.length) continue;
        lavori.push(() => {
            const g = forno.forma(m, m * 17 + f * 7 + 3, f ? -1 : 1, CURA), veli1 = sue.map((o) => pallida(o.i) * VELO); sagome.set(m + '|' + f, g.punti);
            const a = cose(vesti1(g.corpo, veli1), forno.mCorpo, sue.length), b = cose(vesti1(g.alberi, veli1), forno.mAlberi, sue.length);
            sue.forEach((o, k) => { o.corpo = [a, k]; o.alberi = [b, k]; const c = .95 + .1 * caso(o.i, 4); a.setColorAt(k, tinta.setRGB(c, c, c)); b.setColorAt(k, tinta.setRGB(c, 1, c)); }); gruppi.push(a, b);
        });
    }

    // --- piazze coi segni: spunta, numero, numero col bordo tratteggiato
    const segno = (testo, tratti) => {
        const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = g.fillStyle = NERO; g.lineCap = g.lineJoin = 'round';
        if (testo === 'v') { g.lineWidth = 17; g.beginPath(); g.moveTo(31, 66); g.lineTo(55, 94); g.lineTo(98, 32); g.stroke(); }
        else { g.translate(64, 69); g.scale(1, 1.32); g.font = `800 ${testo.length > 1 ? 72 : 96}px -apple-system, "SF Pro Display", Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(testo, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); }
        if (tratti) { g.lineCap = 'butt'; g.lineWidth = 10; g.setLineDash([22.2, 14.1]); g.beginPath(); g.arc(64, 64, 57, 0, 7); g.stroke(); }
        const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    };
    lavori.push(() => {
        lastre = cose(new CylinderGeometry(1, 1.03, .1, 30), mat(BIANCO, { roughness: .55 }), n); tappe.forEach((t, i) => colora(lastre, i, stato(i) === 'fatto' ? LIME : BIANCO));
        const piano = new PlaneGeometry(2, 2); piano.rotateX(-Math.PI / 2);
        const quali = new Map(); isole.forEach((o) => { const s = stato(o.i), k = s === 'fatto' ? 'v' : (s === 'saltato' ? 's' : '') + tappe[o.i].n; if (!quali.has(k)) quali.set(k, []); quali.get(k).push(o); });
        quali.forEach((l, k) => { const m = cose(piano, segno(k.replace('s', ''), k[0] === 's'), l.length, false); m.receiveShadow = false; m.renderOrder = 2; l.forEach((o, j) => { o.segno = [m, j]; }); gruppi.push(m); });
        gruppi.push(lastre);
    });

    // --- anelli a fette (oggi e a metà), ponticelli, fiori
    lavori.push(() => {
        const cubo = new BoxGeometry(1, 1, 1), conArco = isole.filter((o) => o.i === oggi || stato(o.i) === 'meta'), conPonte = isole.filter((o) => o.i && inSettimana[o.i] === inSettimana[o.i - 1] && stato(o.i) !== 'saltato'), fatte = isole.filter((o) => stato(o.i) === 'fatto');
        archi = cose(cubo, mat(BIANCO, { roughness: .35 }), conArco.length * FETTE); conArco.forEach((o, k) => { o.arco = k * FETTE; const q = parte(o.i), tutto = o.i === oggi && !q; for (let j = 0; j < FETTE; j++) colora(archi, o.arco + j, tutto || j < q * FETTE ? LIME : BIANCO); });
        assi = cose(cubo, mat(BIANCO, { roughness: .8 }), conPonte.length * ASSI); conPonte.forEach((o, k) => { o.ponte = k * ASSI; for (let j = 0; j < ASSI; j++) colora(assi, o.ponte + j, j < 7 ? (j % 2 ? '#C9955F' : '#DDB07C') : j < 13 ? '#EBDCC0' : '#94663F'); });
        fiori = cose(new IcosahedronGeometry(1, 0), mat(BIANCO, { roughness: .6 }), fatte.length * FIORI, false); fatte.forEach((o, k) => { o.fiori = k * FIORI; for (let j = 0; j < FIORI; j++) colora(fiori, o.fiori + j, MONDI[o.m].fiori[j % 3]); });
        // ciuffi d'erba attorno alla piazza: due lame incrociate, con la luce del prato
        const lame = new BufferGeometry(), A = [-.045, 0, 0, .045, 0, 0, .02, .15, .02], B = [0, 0, -.045, 0, 0, .045, -.03, .12, 0], gira = ([a, b, c, d, e, f, ...g]) => [d, e, f, a, b, c, ...g]; lame.setAttribute('position', new Float32BufferAttribute([...A, ...gira(A), ...B, ...gira(B)], 3)); lame.setAttribute('normal', new Float32BufferAttribute(Array(12).fill([0, 1, .25]).flat(), 3));
        ERBA = n <= 12 ? 200 : n <= 45 ? 80 : 34; erba = cose(lame, mat(BIANCO, { roughness: .95, envMapIntensity: .2 }), n * ERBA, false);
        isole.forEach((o) => { const [a, b] = MONDI[o.m].prato; for (let j = 0; j < ERBA; j++) erba.setColorAt(o.i * ERBA + j, tinta.set(a).lerp(altra.set(b), .15 + .8 * caso(o.i * 3 + j, 71)).lerp(altra.set('#EAF5FF'), pallida(o.i) * VELO)); });
        gruppi.push(archi, assi, fiori, erba);
    });
    // l'anello sottile sull'isola scelta e le onde su oggi
    const anello = new Mesh(new TorusGeometry(1, 1, 10, 72), mat(LIME, { roughness: .3, emissive: '#A8CC00', emissiveIntensity: .55 })); anello.visible = false; scene.add(anello);
    const cerchia = (o, r, t) => { o.geometry.dispose(); o.geometry = new TorusGeometry(r, t, 10, 72); o.geometry.rotateX(-Math.PI / 2); };
    const onde = calmo || oggi < 0 ? [] : [0, .5].map((sfasa) => { const o = new Mesh(new TorusGeometry(1, .03, 6, 72), new MeshBasicMaterial({ color: '#C9F01F', transparent: true, depthWrite: false })); o.userData.sfasa = sfasa; o.visible = false; scene.add(o); return o; });

    // --- il traguardo: podio e coppa; raggiunto, coppa lime, arcobaleno e coriandoli
    let coppa, mCoppa, coriandoli; const semi = [];
    lavori.push(() => {
        const g = forno.forma(0, 99, 1, CURA); sagomaMeta.push(...g.punti[0].map(([a, b, c]) => [a * RAGGIO_META, b * .85 * RAGGIO_META, c * RAGGIO_META]));
        corpoMeta = new Group(); [[g.corpo, forno.mCorpo], [g.alberi, forno.mAlberi]].forEach(([q, m]) => { const o = new InstancedMesh(vesti1(q, [0]), m, 1); chi.position.set(0, 0, 0); chi.rotation.set(0, 0, 0); chi.scale.setScalar(1); chi.updateMatrix(); o.setMatrixAt(0, chi.matrix); colora(o, 0, BIANCO); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; corpoMeta.add(o); }); scene.add(corpoMeta);
        meta = new Group(); scene.add(meta); const m = (geo, c, y, altro) => { const o = new Mesh(geo, mat(c, altro)); o.position.y = y; o.castShadow = o.receiveShadow = true; meta.add(o); };
        [[.98, '#A58CF3'], [.75, '#6FA8FF'], [.52, '#45C4E6']].forEach(([r, c], k) => { m(new CylinderGeometry(r, r + .03, .18, 44), c, .1 + k * .2); m(new CylinderGeometry(r * .93, r * .93, .03, 44), BIANCO, .2 + k * .2); });
        coppa = new Group(); coppa.position.y = .62; coppa.scale.setScalar(.95); meta.add(coppa); mCoppa = mat(finito ? LIME : BIANCO, { metalness: .12, roughness: .22, envMapIntensity: .7, emissive: finito ? '#5A6C00' : '#8E93A8', emissiveIntensity: finito ? 1 : .18, side: DoubleSide });
        const c = new Mesh(new LatheGeometry([[0, 0], [.42, 0], [.42, .12], [.12, .2], [.09, .5], [.22, .6], [.5, .95], [.56, 1.35], [.48, 1.35], [.4, 1], [0, .8]].map(([a, b]) => new Vector2(a, b)), 32), mCoppa); c.castShadow = true; coppa.add(c);
        for (const s of [-1, 1]) { const q = new Mesh(new TorusGeometry(.22, .05, 8, 20, Math.PI * 1.2), mCoppa); q.position.set(s * .55, 1.05, 0); q.rotation.z = s > 0 ? -Math.PI * .6 : Math.PI * .4; coppa.add(q); }
        const alto = finito ? 2.85 : 1.95; for (const x of [-.65, .65]) sagomaMeta.push([x * PODIO, alto * PODIO, -.6 * PODIO]);
        if (!finito) return;
        const l = []; ['#A58CF3', '#6FA8FF', '#45C4E6', LIME].forEach((k, j) => { const r = 1.15 + j * .13, q = Math.round(r * 34); for (let i = 0; i <= q; i++) { const a = Math.PI * i / q; l.push([Math.cos(a) * r, Math.sin(a) * r * 1.5, -.75, k]); } });
        const arco = new InstancedMesh(new IcosahedronGeometry(1, 1), mat(BIANCO), l.length); arco.frustumCulled = false; l.forEach(([x, y, z, k], i) => { metti(arco, i, x, y, z, .075, .075, .075); colora(arco, i, k); }); meta.add(arco);
        if (calmo) return;
        coriandoli = new InstancedMesh(new BoxGeometry(.11, .02, .07), mat(BIANCO), 60); coriandoli.frustumCulled = false; coriandoli.instanceMatrix.setUsage(DynamicDrawUsage); for (let i = 0; i < 60; i++) { colora(coriandoli, i, FESTA[i % 4]); semi.push([(caso(i, 1) - .5) * 3, caso(i, 2) * 2.6, (caso(i, 3) - .3) * 1.6, .25 + caso(i, 4) * .3, caso(i, 5) * 6]); } meta.add(coriandoli);
    });

    // --- URBIOS, con gli stessi colori che scorrono e la stessa forma viva della Palestra
    const sfera = new Group(), QUANTI = 520, versi = Array.from({ length: QUANTI }, (_, i) => { const b = 1 - 2 * (i + .5) / QUANTI, r = Math.sqrt(1 - b * b), a = i * ORO; return new Vector3(Math.cos(a) * r, b, Math.sin(a) * r); });
    const chicchi = new InstancedMesh(new IcosahedronGeometry(1, n > 12 ? 0 : 1), mat(BIANCO, { roughness: .42 }), QUANTI); chicchi.instanceMatrix.setUsage(DynamicDrawUsage); chicchi.castShadow = true; chicchi.frustumCulled = false; sfera.add(chicchi); scene.add(sfera); sfera.visible = false;
    const colore = [0, 0, 0], visto = new Vector3();
    const vesti = (t) => {
        pelle.passo(t); chi.rotation.set(0, 0, 0);
        versi.forEach((d, i) => {
            chi.position.copy(d).multiplyScalar(pelle.respiro(t, d.x, d.y, d.z)); chi.scale.setScalar(.115); chi.updateMatrix(); chicchi.setMatrixAt(i, chi.matrix);
            visto.copy(d).applyQuaternion(sfera.quaternion); const c = pelle.colore(t, visto.x, visto.y, colore); chicchi.setColorAt(i, tinta.setRGB(c[0], c[1], c[2], SRGBColorSpace));
        });
        chicchi.instanceMatrix.needsUpdate = true; chicchi.instanceColor.needsUpdate = true;
    };

    // --- nuvole e scia
    // gli sbuffi sono quelli della Palestra, a mucchi dietro e sotto agli arcipelaghi: tre disegni
    const mucchi = []; let veli = [];
    lavori.push(() => {
        forno.sbuffi.forEach((map) => { const m = cose(new PlaneGeometry(1.6, 1), new MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, opacity: 0 }), 24, false, true); m.receiveShadow = false; m.renderOrder = 1; mucchi.push(m); });
    });
    // palline che portano da una settimana alla prossima: lime dove la settimana è completa
    lavori.push(() => { scia = cose(new IcosahedronGeometry(1, n > 45 ? 0 : 1), mat(BIANCO, { roughness: .4 }), 400, false, true); scia.receiveShadow = false; });
    const stendi = () => {
        const largo = W * base.d / fuoco() / 2, alto = D.traguardo.y, l = []; let k = 0;
        const una = (x, y, z, s) => l.push([x, y, z, s * (.85 + .3 * caso(k, 63)), k++]);
        una(-largo * .75, alto - .6, D.traguardo.z - 4, largo * .42); una(largo * .7, alto - 1.6, D.traguardo.z - 4, largo * .5);
        D.nomi.forEach((o, i) => { const s = Math.min(o.largo * .34, largo * .5), via = i % 2 ? 1 : -1; una(o.x + via * o.largo * .34, o.y + .75, o.z - 3.2, s); una(o.x - via * o.largo * .42, o.y + 2.1, o.z - 3.4, s * .8); });
        for (let i = 0; i < 5; i++) una((i - 2) * largo * .55, -2.6 - (i % 2) * .5, -3, largo * .6);
        veli = l.sort((a, b) => a[2] - b[2]).slice(0, mucchi.length * 24); mucchi.forEach((m, j) => { m.count = Math.ceil(Math.max(0, veli.length - j) / mucchi.length); });
        const piena = settimane.map((o) => { for (let i = o.da; i <= o.a; i++) if (stato(i) !== 'fatto') return false; return true; }); let q = 0;
        D.scie.forEach((x, i) => x.forEach((o, j) => { if (q >= 400) return; colora(scia, q, piena[i] ? LIME : BIANCO); metti(scia, q++, o.x, o.y, o.z, .085, .085, .085); })); scia.count = q; scia.instanceMatrix.needsUpdate = scia.instanceColor.needsUpdate = true;
    };

    // --- mettere ogni isola al suo posto, con quanto è già salita e quanto è cresciuta
    const grande = (o) => (o.i === oggi ? 1.2 : 1) * (1 + (o.i === oggi ? .03 : .12) * o.cresce);
    const posaIsola = (o) => {
        const { i } = o, p = D.posti[i], nn = o.nata, s = grande(o) * nn, y = p.y - (1 - nn) * 2, giro = (caso(i, 7) - .5) * .4, pp = PIAZZA * s;
        metti(...o.corpo, p.x, y, p.z, s, rocce * s, s, giro); metti(...o.alberi, p.x, y, p.z, s, verdi * s, s, giro);
        const mostra = vediNumeri || stato(i) === 'fatto' || stato(i) === 'saltato' || i === oggi ? 1 : Math.max(.001, o.cresce);   // numeri troppo piccoli da leggere: solo su oggi e sulla scelta; spunte e tratteggi restano
        const su = .05 * s + Math.sin(pend) * pp * .8; o.alto = su + .05 * s;
        metti(lastre, i, p.x, y + su, p.z, pp, s, pp, 0, pend); metti(...o.segno, p.x, y + su + .056 * s * Math.cos(pend), p.z + .056 * s * Math.sin(pend), pp * mostra, 1, pp * mostra, 0, pend);
        if (o.arco !== undefined) { const q = i === oggi ? 1 : parte(i), r = pp + tubo * 2.1; for (let j = 0; j < FETTE; j++) { const a = -Math.PI / 2 + (j + .5) / FETTE * Math.PI * 2, c = j < q * FETTE ? s : 0, x = Math.cos(a) * r, z = Math.sin(a) * r; metti(archi, o.arco + j, p.x + x, y + su - z * Math.sin(pend) + .02 * s, p.z + z * Math.cos(pend), tubo * (i === oggi ? 2.6 : 3.4) * c, tubo * 1.8 * c, r * Math.PI * 2 / FETTE * 1.12 * c, -a); } }
        if (o.fiori !== undefined) for (let j = 0; j < FIORI; j++) { const a = (caso(i, j + 20) * .8 + j) / FIORI * Math.PI * 2, r = (PIAZZA + .1 + (.86 - PIAZZA) * caso(i, j + 40)) * s, g = (.045 + .03 * caso(i, j + 60)) * s * fiore; metti(fiori, o.fiori + j, p.x + Math.cos(a) * r, y + .06 * s, p.z + Math.sin(a) * r, g, g, g); }
        for (let j = 0; j < ERBA; j++) { const k = i * ERBA + j, a = caso(k, 72) * Math.PI * 2, r = (PIAZZA + .05 + (.9 - PIAZZA) * Math.sqrt(caso(k, 73))) * s, g = (.7 + .7 * caso(k, 74)) * s; metti(erba, k, p.x + Math.cos(a) * r, y - .01 * s, p.z + Math.sin(a) * r, g, g, g, caso(k, 75) * 6); }
        if (o.ponte !== undefined) {
            const b = isole[i - 1], q = D.posti[i - 1], c = liscia(Math.min(o.nata, b.nata) * 2 - 1), sa = grande(b) * .93, sb = grande(o) * .93, l = Math.hypot(p.x - q.x, p.z - q.z), nx = (p.x - q.x) / l, nz = (p.z - q.z) / l, a = Math.atan2(-nz, nx), lungo = Math.max(.1, l - sa - sb), largo = .36, erta = Math.atan2(p.y - q.y, l);
            const punto = (u, lato, h) => { const d = sa + lungo * u; return [q.x + nx * d - nz * lato, q.y + (p.y - q.y) * (d / l) + .02 + h - Math.sin(Math.PI * u) * .07, q.z + nz * d + nx * lato]; };
            for (let j = 0; j < 7; j++) metti(assi, o.ponte + j, ...punto((j + .5) / 7, 0, 0), lungo / 7 * .74 * c, .045 * c, largo * c, a, 0, erta);
            for (let j = 0; j < 6; j++) metti(assi, o.ponte + 7 + j, ...punto((j % 3 + .5) / 3, (j < 3 ? -.5 : .5) * largo, .17), lungo / 3 * 1.04 * c, .022 * c, .022 * c, a, 0, erta + (j % 3 - 1) * .13);
            for (let j = 0; j < 4; j++) metti(assi, o.ponte + 13 + j, ...punto(j % 2, (j < 2 ? -.5 : .5) * largo, .09), .05 * c, .26 * c, .05 * c, a);
        }
    };
    let nataMeta = 1, cresceMeta = 0, metaSale = null;
    const posa = () => {   // solo quelle cambiate, e chi ha il ponte attaccato a loro
        isole.forEach((o, i) => { if (sporca || o.mossa || (o.ponte !== undefined && isole[i - 1].mossa)) posaIsola(o); }); isole.forEach((o) => { o.mossa = false; }); gruppi.forEach((g) => { g.instanceMatrix.needsUpdate = true; });
        const p = D.traguardo, s = nataMeta * (1 + cresceMeta * .06), y = p.y - (1 - nataMeta) * 2; corpoMeta.position.set(p.x, y, p.z); corpoMeta.scale.set(RAGGIO_META * s, .85 * RAGGIO_META * s, RAGGIO_META * s); meta.position.set(p.x, y + .02, p.z); meta.scale.setScalar(Math.max(.001, s * PODIO)); corpoMeta.visible = meta.visible = nataMeta > .01;
    };

    // --- la vista: `lente` è quanto si è ingrandito con due dita, `px py` l'angolo della finestra sulla veduta intera
    let scelto = stringi(scelta ?? (qui >= 0 ? qui : 0), 0, n), lente = 1, px = 0, py = 0, torna = null, passato = 0, pronta = false, uscita = null, avvio = null, cerchio = -1, apre = 0, vivo = true;
    const cam = { x: 0, y: 0, z: 0, d: 50, ox: 0, oy: 0, giro: 0 };
    const chiuditi = () => { const k = 1 - 1 / lente; px = stringi(px, 0, W * k); py = stringi(py, fascia.su * k, (H - fascia.giu) * k); };
    const punta = (c, a = 1, x0 = 0, y0 = 0) => {
        camera.position.set(c.x + Math.sin(c.giro) * cs * c.d, c.y + sn * c.d, c.z + Math.cos(c.giro) * cs * c.d); camera.lookAt(c.x, c.y, c.z); camera.near = Math.max(1, c.d * .4); camera.far = c.d + 120;
        camera.setViewOffset(W, H, -c.ox + x0, -c.oy + y0, W / a, H / a); camera.updateMatrixWorld();
    };
    // da una veduta all'altra: la distanza cambia in proporzione, il centro la segue, così l'isola scelta non sbanda
    const passa = (a, b, k) => { const d = a.d * (b.d / a.d) ** k, q = Math.abs(b.d - a.d) > .01 ? (d - a.d) / (b.d - a.d) : k; for (const c of ['x', 'y', 'z', 'ox', 'oy']) cam[c] = a[c] + (b[c] - a[c]) * q; cam.d = d; cam.giro = a.giro + (b.giro - a.giro) * k; };
    const schermo = (i) => { const o = posto(i); v.set(o.x, o.y + (i >= n ? .5 : .1), o.z).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
    let ultimi = '';
    const nomi = () => {   // dove vanno i nomi delle settimane, sotto agli arcipelaghi, sempre sulla veduta finale
        if (!onNomi || !base) return; const f = fuoco();
        const l = D.nomi.map((s, j) => { const y = s.y - base.y, z = s.z - base.z, k = f / (base.d - y * sn - z * cs); return { w: s.w, x: Math.round((W / 2 + base.ox + (s.x - base.x) * k - px) * lente * 2) / 2, y: Math.round((H / 2 + base.oy - (y * cs - z * sn) * k + fondi[j] - py) * lente * 2) / 2, largo: Math.round(s.largo * k * lente) }; }).filter((q) => q.y >= fascia.su - 1 && q.y <= H - fascia.giu - 12);
        const firma = JSON.stringify(l); if (firma !== ultimi) { ultimi = firma; onNomi(l); }
    };

    const misura = () => {
        const w0 = el.clientWidth || 1, h0 = el.clientHeight || 1, q = spazio?.(), su = Math.min(q && q.su >= 0 ? q.su : h0 * .22, h0 * .45), giu = Math.min(q && q.giu >= 0 ? q.giu : h0 * .3, h0 * .55);
        if (lavori.length || (D && w0 === W && h0 === H && Math.abs(su - fascia.su) < 1 && Math.abs(giu - fascia.giu) < 1)) return;
        if (w0 !== W || h0 !== H) { W = w0; H = h0; renderer.setSize(W, H, false); camera.aspect = W / H; }
        fascia.su = su; fascia.giu = giu; D = disposizione(perSettimana, W, H - su - giu);
        rocce = D.roccia; verdi = Math.min(1, rocce + .1); base = inquadra();
        const u = fuoco() / base.d, piccola = stringi((64 - u * 2) / 30, 0, 1); pend = .12 + piccola * .4; tubo = stringi(1.3 / u, .035, .1); fiore = 1 + piccola * .4;
        vediNumeri = PIAZZA * 2 * .71 * Math.sin(PENDE + pend) * u >= 9.5; cerchia(anello, PIAZZA + tubo * 3.4 + .1, tubo * 1.05);
        sfera.userData.r = Math.max(.42, Math.min(12, u * .6) / u);
        const r = Math.hypot(D.traguardo.y / 2 + 3.5, D.traguardo.z / 2 - 3, W / u / 2); sole.position.set(-r * .75, base.y + r * 1.3, base.z + r * .8); sole.target.position.set(0, base.y, base.z); Object.assign(sole.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: .1, far: r * 3.6 }); sole.shadow.camera.updateProjectionMatrix();
        cimaFoglio = su; vela(); fogli[1].style.webkitMaskImage = fogli[1].style.maskImage = `linear-gradient(#000 ${su + 4}px, transparent ${su + 40}px, transparent ${H - giu - 34}px, #000 ${H - giu + 2}px)`;
        stendi(); chiuditi(); nomi(); sporca = true;
    };
    const guarda = new ResizeObserver(() => misura()); guarda.observe(el);

    // --- le dita: tocco = scegli (o vai, se già scelta); scorrere = la scelta segue il dito; due dita = ingrandire
    const dita = new Map(); let gesto = null;
    const punto = (e) => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    const vicina = (x, y, entro) => { let k = -1, m = entro; for (let i = 0; i <= n; i++) { const [a, b] = schermo(i), d = Math.hypot(a - x, b - y) - (i >= n ? 14 : 0); if (d < m) { m = d; k = i; } } return k; };
    const segna = (i, scorre) => { scelto = i; onScelta?.(i, { scorre }); };
    const libero = () => pronta && !uscita && passato > .85;
    const mezzo = () => { const [a, b] = [...dita.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, l: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])) }; };
    const giu = (e) => {
        if (!libero() || e.target.closest?.('button')) return; dita.set(e.pointerId, punto(e)); torna = null;
        if (dita.size === 1) gesto = { tipo: 'forse', da: punto(e), px, py };
        else if (dita.size === 2 && passato > TIRA) { if (gesto?.tipo === 'scorre') onScelta?.(scelto, { scorre: false }); const m = mezzo(); gesto = { tipo: 'due', largo: m.l, lente, fermo: [px + m.x / lente, py + m.y / lente] }; }
    };
    const muovi = (e) => {
        if (!dita.has(e.pointerId)) return; const q = punto(e); dita.set(e.pointerId, q); if (!gesto || uscita) return;
        if (gesto.tipo === 'due') { if (dita.size < 2) return; const m = mezzo(); lente = stringi(gesto.lente * m.l / gesto.largo, 1, 3); px = gesto.fermo[0] - m.x / lente; py = gesto.fermo[1] - m.y / lente; chiuditi(); nomi(); return; }
        if (gesto.tipo === 'forse') { if (Math.hypot(q[0] - gesto.da[0], q[1] - gesto.da[1]) < 9) return; gesto.tipo = lente > 1.08 ? 'sposta' : 'scorre'; el.setPointerCapture?.(e.pointerId); }
        if (gesto.tipo === 'sposta') { px = gesto.px - (q[0] - gesto.da[0]) / lente; py = gesto.py - (q[1] - gesto.da[1]) / lente; chiuditi(); nomi(); return; }
        const i = vicina(q[0], q[1], 90); if (i >= 0 && i !== scelto) segna(i, true);
    };
    const su = (e) => {
        if (!dita.delete(e.pointerId) || !gesto) return; const g = gesto; gesto = null;   // dopo due dita, quella rimasta non fa altro
        if (lente > 1 && lente < 1.08) torna = { k: 0, lente, px, py };
        if (g.tipo === 'scorre') { onScelta?.(scelto, { scorre: false }); return; }
        if (g.tipo !== 'forse' || e.type === 'pointercancel' || uscita) return;
        const i = vicina(...g.da, 44); if (i < 0) return; if (i === scelto) onVai?.(i); else segna(i, false);
    };
    const rotella = (e) => { e.preventDefault(); if (!libero() || passato < TIRA) return; const q = punto(e), f = [px + q[0] / lente, py + q[1] / lente]; if (e.ctrlKey) { lente = stringi(lente * Math.exp(-e.deltaY * .01), 1, 3); px = f[0] - q[0] / lente; py = f[1] - q[1] / lente; } else { px += e.deltaX / lente; py += e.deltaY / lente; } chiuditi(); nomi(); };
    el.addEventListener('pointerdown', giu); el.addEventListener('pointermove', muovi); el.addEventListener('pointerup', su); el.addEventListener('pointercancel', su); el.addEventListener('wheel', rotella, { passive: false });

    // --- un fotogramma
    let coperto = 0, prima = performance.now() / 1000, raf = 0, giri = 0, apparsa = 0;
    const parti = () => {   // tutto costruito: si decide chi è già in vista da vicino e chi sale dopo
        misura(); avvio = daVicino(scelto, -14 * Math.PI / 180); if (calmo) { passato = 99; return; }
        punta(avvio); const s0 = posto(scelto), m = VICINA * .75;
        const l = Array.from({ length: n + 1 }, (_, i) => { const [x, y] = schermo(i), p = posto(i); return { i, vista: x > -m && x < W + m && y > -m && y < H + m, d: Math.hypot(p.x - s0.x, p.y - s0.y, p.z - s0.z) }; }).filter((q) => !q.vista).sort((a, b) => a.d - b.d);
        l.forEach(({ i }, k) => { const t = .5 + (l.length > 1 ? k / (l.length - 1) : 0) * 1.15; if (i === n) { metaSale = t; nataMeta = 0; } else { isole[i].sale = t; isole[i].nata = 0; } });
    };
    const fotogramma = (ms) => {
        raf = requestAnimationFrame(fotogramma);
        const ora = ms / 1000, dt = stringi(ora - prima, 0, .05); prima = ora; giri++;
        if (forno.passi.length || forno.attesa) { const t0 = performance.now(); do scalda(forno); while (forno.passi.length && !forno.attesa && performance.now() - t0 < 28); return; }
        if (lavori.length) { const t0 = performance.now(); do { const q = performance.now(); lavori.shift()(); tempi.push(performance.now() - q); } while (lavori.length && performance.now() - t0 < 28); if (!lavori.length) parti(); return; }
        if (giri % 20 === 0) misura();
        if (pronta) passato += dt;
        const t = calmo ? 0 : ora, eta = passato;

        // la camera: si allontana dall'isola scelta, resta sulla veduta intera, si tuffa su quella dove si va
        if (torna) { torna.k = Math.min(1, torna.k + dt / .3); const k = liscia(torna.k); lente = torna.lente + (1 - torna.lente) * k; px = torna.px * (1 - k); py = torna.py * (1 - k); if (torna.k >= 1) torna = null; nomi(); }
        if (uscita) { uscita.t += dt; passa(uscita.da, uscita.a, liscia(uscita.t / TUFFO)); } else passa(avvio, base, morbida(eta / TIRA));
        const copre = uscita ? 0 : calmo ? 1 : eta < .3 ? 0 : eta < TIRA - .45 ? 3 : 1; if (copre !== coperto) { coperto = copre; fogli[0].style.opacity = copre ? 1 : 0; fogli[1].style.opacity = copre === 3 ? 1 : 0; }   // il volo finisce: resta solo il primo
        const s = Math.round(stringi((lente - 1) / .35, 0, 1) * 10) / 10; if (s !== scende) { scende = s; vela(); }
        punta(cam, lente, px, py); scene.fog.near = cam.d + 4; scene.fog.far = cam.d + 90;

        // le isole salgono, quella scelta cresce
        const passo = calmo ? 1 : 1 - Math.exp(-dt * 9), verso = (a, b) => { const c = a + (b - a) * passo; return Math.abs(b - c) < .004 ? b : c; };
        let muove = sporca;
        for (const o of isole) {
            if (o.sale) { const k = liscia((eta - o.sale) / .5); if (k !== o.nata) { o.nata = k; o.mossa = muove = true; } }
            const c = o.i === scelto ? 1 : 0; if (o.cresce !== c) { o.cresce = verso(o.cresce, c); o.mossa = muove = true; }
        }
        if (metaSale) { const k = liscia((eta - metaSale) / .5); if (k !== nataMeta) { nataMeta = k; muove = true; } }
        const cm = scelto >= n ? 1 : 0; if (cresceMeta !== cm) { cresceMeta = verso(cresceMeta, cm); muove = true; }
        const brilla = calmo ? 0 : Math.sin(Math.PI * stringi((eta - TIRA + .05) / .8, 0, 1)) ** 2; mCoppa.emissiveIntensity = (finito ? 1 : .18) * (1 + brilla * 1.2); coppa.scale.setScalar(.95 * (1 + brilla * .14)); coppa.rotation.y = calmo ? .3 : Math.sin(t * .6) * .4;
        if (coriandoli) { semi.forEach(([a, b, c, vel, f], i) => metti(coriandoli, i, a + Math.sin(t * 1.3 + f) * .15, ((b - t * vel) % 2.6 + 2.6) % 2.6, c, 1, 1, 1, t + f, t * 2 + f, f)); coriandoli.instanceMatrix.needsUpdate = true; }
        if (muove) { posa(); sporca = false; renderer.shadowMap.needsUpdate = true; }

        // URBIOS su oggi, o sul traguardo a scheda finita; nella scheda vecchia non c'è
        const casa = oggi >= 0 ? oggi : qui >= n ? n : -1;
        if (casa >= 0) {
            const p = posto(casa), o = isole[casa], nn = o ? o.nata : nataMeta, r = sfera.userData.r * (o ? 1 : 1.1), dopo = calmo ? 0 : Math.max(0, eta - TIRA + .05), salto = Math.abs(Math.sin(dopo * 2.1)) * .16 * liscia(dopo / 1.2) * r / .5, y = p.y - (1 - nn) * 2;
            sfera.visible = nn > .02; if (o) sfera.position.set(p.x, y + o.alto + (PIAZZA * 1.2 * Math.sin(PENDE + pend) + r) / cs + salto, p.z); else sfera.position.set(p.x + .9, y + .1 + r + salto, p.z + .7);
            sfera.scale.setScalar(Math.max(.001, r * nn)); sfera.rotation.set(.25, calmo ? 0 : t * .25, .3); if (sfera.visible && (giri % 2 || muove || !pronta)) vesti(t);
        }
        onde.forEach((o) => { const p = D.posti[oggi], q = isole[oggi], g = (t * .36 + o.userData.sfasa) % 1, r = (PIAZZA * 1.2 + tubo * 4) * (1 + g * .42); o.visible = q.nata > .9; o.position.set(p.x, p.y + q.alto + .02, p.z); o.rotation.x = -Math.PI / 2 + pend; o.scale.set(r, r, 1); o.material.opacity = (1 - g) ** 1.5 * .8 * liscia(g * 8) * liscia((eta - .9) / .6); });
        // l'anello della scelta: si chiude di là e si riapre di qua; su oggi basta il suo
        if (cerchio !== scelto) { apre -= dt / .1; if (apre <= 0 || calmo) { cerchio = scelto; apre = calmo ? 1 : 0; } } else apre = calmo ? 1 : Math.min(1, apre + dt / .28);
        const p = posto(Math.max(0, cerchio)), q = isole[cerchio], largo = q ? grande(q) * q.nata : RAGGIO_META * 1.02 / (PIAZZA + tubo * 3.4 + .1) * nataMeta; anello.visible = cerchio >= 0 && cerchio !== oggi && apre > .01; anello.position.set(p.x, p.y + (q ? q.alto : .08), p.z); anello.rotation.x = q ? pend : 0; anello.scale.setScalar(Math.max(.001, liscia(apre) * largo));

        const cielo = calmo ? 1 : liscia((eta + .3) / 1.4); scia.visible = calmo || eta > 1.7; scia.material.opacity = 1;
        mucchi.forEach((m) => { m.material.opacity = .85 * cielo; m.instanceMatrix.needsUpdate = true; }); veli.forEach(([x, y, z, s, f], i) => metti(mucchi[i % mucchi.length], Math.floor(i / mucchi.length), x + (calmo ? 0 : Math.sin(t * .11 + f * 1.7) * .5), y, z, s, s, 1, 0, -PENDE));
        const q0 = performance.now(); renderer.render(scene, camera); if (!pronta) tempi.push(performance.now() - q0);
        if (uscita && uscita.t >= TUFFO + .1) uscita.fatto();
        if (!pronta && ++apparsa > 1) { pronta = true; onPronta?.(); }   // il primo fotogramma prepara tutto: si parte dal secondo
    };
    raf = requestAnimationFrame(fotogramma);

    return {
        scegli: (i) => { scelto = stringi(i, 0, n); },
        esci: (i) => {
            if (calmo || !pronta || !vivo) return Promise.resolve();
            if (!uscita) {   // da dove si è adesso, anche ingranditi: la lente diventa distanza
                const da = { ...cam, d: cam.d / lente, ox: (cam.ox - px + W / 2) * lente - W / 2, oy: (cam.oy - py + H / 2) * lente - H / 2 }; lente = 1; px = py = 0; torna = null; dita.clear(); gesto = null; scelto = stringi(i ?? scelto, 0, n);
                uscita = { t: 0, da, a: daVicino(scelto) }; uscita.volo = new Promise((ok) => { uscita.fatto = ok; });
            }
            return uscita.volo;
        },
        chiudi: () => {
            if (!vivo) return; vivo = false; cancelAnimationFrame(raf); guarda.disconnect(); uscita?.fatto(); lavori.length = 0;
            el.removeEventListener('pointerdown', giu); el.removeEventListener('pointermove', muovi); el.removeEventListener('pointerup', su); el.removeEventListener('pointercancel', su); el.removeEventListener('wheel', rotella);
            const via = new Set([sole]);
            scene.traverse((o) => { if (o.geometry) via.add(o.geometry); if (o.isInstancedMesh) via.add(o); for (const m of [o.material].flat()) if (m) { via.add(m); for (const k of ['map', 'bumpMap', 'alphaMap', 'normalMap']) if (m[k]) via.add(m[k]); } });
            via.forEach((x) => { if (!forno.tieni.has(x)) x.dispose(); }); renderer.renderLists.dispose(); tela.remove(); fogli.forEach((o) => o.remove());
            if (forno === caldo) { forno.usato = false; renderer.setSize(8, 8, false); renderer.clear(); }   // il caldo resta per la prossima volta, ma piccolo
            else { const butta = () => { if (forno.attesa) { setTimeout(butta, 500); return; } forno.ambiente?.dispose(); forno.tieni.forEach((x) => x.dispose()); renderer.dispose(); if (!forno.perso) renderer.forceContextLoss(); }; butta(); }
        },
        misure: () => ({ disegni: renderer.info.render.calls, triangoli: renderer.info.render.triangles, isola: base && fuoco() / base.d * 2, tempi: tempi.map(Math.round), calore: forno.tempi }),   // solo per le prove
    };
};
