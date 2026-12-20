import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildHumanGeometry } from '../../../../views/analisi/sections/humanBody';
import { EXERCISE_CATALOG } from '../data/exerciseCatalog';
import { analyzeWeek, exerciseMuscles } from '../logic/analysis';

// Aspetto Nuovo: l'omino colorato dalle serie della settimana. Clic su un muscolo (sull'omino o in tabella) = esercizi che lo allenano.
export const MUSCLE_NAMES = ['Petto', 'Dorso', 'Spalle', 'Trapezi', 'Bicipiti', 'Tricipiti', 'Avambracci', 'Addome', 'Lombari', 'Glutei', 'Quadricipiti', 'Femorali', 'Adduttori', 'Abduttori', 'Polpacci'];
const EMPTY = '#e2e2e2';
// più serie = più scuro (serie dirette più metà delle indirette, a settimana)
const STEPS = [[0.1, '#b7def7'], [5, '#72b6e6'], [10, '#2f7fc1'], [15, '#0b3f6e']];
const colorOf = (n) => STEPS.reduce((c, [min, col]) => (n >= min ? col : c), EMPTY);

// Ventri muscolari: ovali da un capo all'altro del muscolo [x1, u1, x2, u2, mezza larghezza], con altezza = 1 e x = distanza dal centro.
// F = solo davanti, B = solo dietro, T = da entrambi i lati.
const SHAPES = [
    ['Petto', 'F', 0.006, 0.742, 0.108, 0.754, 0.035],
    ['Spalle', 'T', 0.108, 0.806, 0.162, 0.732, 0.031],
    ['Bicipiti', 'F', 0.147, 0.734, 0.207, 0.66, 0.022],
    ['Tricipiti', 'B', 0.142, 0.742, 0.214, 0.654, 0.025],
    ['Avambracci', 'T', 0.208, 0.668, 0.288, 0.558, 0.022],
    ['Addome', 'F', 0.022, 0.695, 0.022, 0.535, 0.028],
    ['Addome', 'F', 0.06, 0.668, 0.048, 0.56, 0.018],
    ['Trapezi', 'B', 0, 0.85, 0, 0.73, 0.03],
    ['Trapezi', 'B', 0.006, 0.82, 0.092, 0.792, 0.022],
    ['Dorso', 'B', 0.028, 0.652, 0.095, 0.762, 0.034],
    ['Lombari', 'B', 0.022, 0.652, 0.022, 0.556, 0.022],
    ['Glutei', 'B', 0.048, 0.542, 0.064, 0.444, 0.048],
    ['Abduttori', 'T', 0.092, 0.548, 0.11, 0.458, 0.022],
    ['Quadricipiti', 'F', 0.082, 0.468, 0.064, 0.284, 0.036],
    ['Adduttori', 'T', 0.018, 0.462, 0.046, 0.352, 0.018],
    ['Femorali', 'B', 0.068, 0.442, 0.074, 0.29, 0.033],
    ['Polpacci', 'B', 0.09, 0.262, 0.104, 0.142, 0.03],
];

// Muscolo in un punto e quanto pieno è il colore (1 al centro, sfuma verso il bordo)
const muscleAt = (x, u, front) => {
    const ax = Math.abs(x);
    let name = '';
    let alpha = 0;
    for (const [m, face, x1, u1, x2, u2, w] of SHAPES) {
        if (face === (front ? 'B' : 'F')) continue;
        const dx = x2 - x1;
        const du = u2 - u1;
        const half = Math.hypot(dx, du) / 2;
        const px = ax - (x1 + x2) / 2;
        const pu = u - (u1 + u2) / 2;
        const along = (px * dx + pu * du) / (half * 2);
        const across = (pu * dx - px * du) / (half * 2);
        const d = Math.hypot(along / half, across / w);
        const t = Math.min(1, Math.max(0, (1.22 - d) / 0.44));
        const a = t * t * (3 - 2 * t);
        if (a > alpha) {
            alpha = a;
            name = m;
        }
    }
    return { name, alpha };
};

// Le zone si disegnano pixel per pixel (bordi lisci, non legati ai triangoli del modello):
// una mappa |x| x altezza, davanti a destra e dietro a sinistra, letta dallo shader.
const ZW = 512;
const ZH = 1024;
let zoneMap;
const getZoneMap = () => {
    if (zoneMap) return zoneMap;
    const data = new Uint8Array(ZW * 2 * ZH * 4);
    for (let j = 0; j < ZH; j++) {
        for (let i = 0; i < ZW * 2; i++) {
            const m = muscleAt((((i % ZW) + 0.5) / ZW) * 0.5, (j + 0.5) / ZH, i >= ZW);
            data[(j * ZW * 2 + i) * 4] = MUSCLE_NAMES.indexOf(m.name) + 1;
            data[(j * ZW * 2 + i) * 4 + 1] = Math.round(m.alpha * 255);
        }
    }
    zoneMap = new THREE.DataTexture(data, ZW * 2, ZH);
    zoneMap.needsUpdate = true;
    return zoneMap;
};

// Davanti/dietro: la normale "lisciata" sui vicini, così il confine sui fianchi è una curva pulita
const smoothSide = (geo) => {
    const idx = geo.index.array;
    const nor = geo.attributes.normal;
    let side = Float32Array.from({ length: nor.count }, (_, i) => nor.getZ(i));
    for (let it = 0; it < 30; it++) {
        const sum = Float32Array.from(side);
        const n = new Float32Array(side.length).fill(1);
        for (let t = 0; t < idx.length; t += 3) {
            for (let k = 0; k < 3; k++) {
                const a = idx[t + k];
                const b = idx[t + ((k + 1) % 3)];
                sum[a] += side[b];
                n[a] += 1;
                sum[b] += side[a];
                n[b] += 1;
            }
        }
        side = sum.map((v, i) => v / n[i]);
    }
    geo.setAttribute('side', new THREE.BufferAttribute(side, 1));
};

const zoneMaterial = (uniforms) => {
    const mat = new THREE.MeshLambertMaterial();
    mat.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, uniforms);
        sh.vertexShader = 'attribute float side;\nvarying vec3 vBody;\nvarying float vFace;\n' + sh.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nvBody = position / 1.75;\nvFace = side;'
        );
        sh.fragmentShader = `varying vec3 vBody;
varying float vFace;
uniform sampler2D zones;
uniform vec3 pal[${MUSCLE_NAMES.length + 1}];
vec3 zoneColor(vec3 p, float face) {
    float u = (min(abs(p.x), 0.499) * 2.0 + step(0.0, face)) * 0.5;
    vec4 z = texture2D(zones, vec2(u, p.y));
    return mix(pal[0], pal[int(z.r * 255.0 + 0.5)], z.g);
}
` + sh.fragmentShader.replace(
            '#include <color_fragment>',
            `vec3 sum = vec3(0.0);
for (int a = 0; a < 4; a++) {
    for (int b = 0; b < 4; b++) {
        vec2 o = (vec2(float(a), float(b)) + 0.5) / 4.0 - 0.5;
        sum += zoneColor(vBody + dFdx(vBody) * o.x + dFdy(vBody) * o.y, vFace + dFdx(vFace) * o.x + dFdy(vFace) * o.y);
    }
}
diffuseColor.rgb = sum / 16.0;`
        );
    };
    return mat;
};

const Figure = ({ sex, values, selected, onPick }) => {
    const host = useRef(null);
    const api = useRef(null);
    const pick = useRef(onPick);
    pick.current = onPick;

    useEffect(() => {
        const el = host.current;
        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        } catch {
            return undefined; // senza WebGL resta la tabella
        }
        const W = el.clientWidth;
        const H = el.clientHeight;
        renderer.setPixelRatio(Math.max(window.devicePixelRatio || 1, 2));
        renderer.setSize(W, H);
        el.appendChild(renderer.domElement);
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(24, W / H, 0.1, 50);
        camera.position.set(0, 0.9, 4.6);
        const { geo } = buildHumanGeometry({ sesso: sex, altezza: 175 });
        smoothSide(geo);
        const uniforms = { zones: { value: getZoneMap() }, pal: { value: Array.from({ length: MUSCLE_NAMES.length + 1 }, () => new THREE.Color(EMPTY)) } };
        const mesh = new THREE.Mesh(geo, zoneMaterial(uniforms));
        scene.add(mesh);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x9a9a9a, 2.4));
        const light = new THREE.DirectionalLight(0xffffff, 1.1);
        light.position.set(1.5, 2, 3);
        camera.add(light);
        scene.add(camera);
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.target.set(0, 0.88, 0);
        controls.enableZoom = false;
        controls.enablePan = false;
        controls.minPolarAngle = controls.maxPolarAngle = Math.PI / 2;
        controls.update();
        const render = () => renderer.render(scene, camera);
        controls.addEventListener('change', render);

        let down = null;
        const onDown = (e) => (down = [e.clientX, e.clientY]);
        const onUp = (e) => {
            if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; // era una rotazione
            const r = renderer.domElement.getBoundingClientRect();
            const ray = new THREE.Raycaster();
            ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
            const hit = ray.intersectObject(mesh)[0];
            const m = hit && muscleAt(hit.point.x / 1.75, hit.point.y / 1.75, geo.attributes.side.getX(hit.face.a) >= 0);
            if (m && m.alpha > 0.25) pick.current(m.name);
        };
        renderer.domElement.addEventListener('pointerdown', onDown);
        renderer.domElement.addEventListener('pointerup', onUp);
        api.current = {
            paint: (vals, sel) => {
                MUSCLE_NAMES.forEach((m, i) => uniforms.pal.value[i + 1].set(m === sel ? '#111820' : colorOf(vals[m] || 0)));
                render();
            },
            turn: (back) => {
                camera.position.set(0, 0.88, back ? -4.6 : 4.6);
                controls.update();
                render();
            },
        };
        return () => {
            api.current = null;
            controls.dispose();
            geo.dispose();
            mesh.material.dispose();
            renderer.dispose();
            renderer.domElement.remove();
        };
    }, [sex]);

    useEffect(() => {
        api.current?.paint(values, selected);
    });

    return (
        <>
            <div ref={host} className="nv-figure" role="img" aria-label="Figura con i muscoli allenati. Trascina per ruotare, clicca un muscolo." />
            <div className="nv-turn">
                <button type="button" onClick={() => api.current?.turn(false)}>Davanti</button>
                <button type="button" onClick={() => api.current?.turn(true)}>Dietro</button>
            </div>
        </>
    );
};

export const MusclePanel = ({ weeks, analysisCtx, exerciseDB, sex, dayTitle, onAdd }) => {
    const [wi, setWi] = useState(0);
    const [sel, setSel] = useState('');
    const week = weeks[Math.min(wi, weeks.length - 1)];
    const muscles = useMemo(() => (week ? analyzeWeek(week, analysisCtx || {}).muscles : {}), [week, analysisCtx]);
    const values = Object.fromEntries(Object.entries(muscles).map(([m, v]) => [m, v.weighted]));
    const exercises = useMemo(() => {
        const seen = new Set();
        return [...(Array.isArray(exerciseDB) ? exerciseDB : []), ...EXERCISE_CATALOG].filter((e) => {
            const k = String(e.name || '').trim().toLowerCase();
            if (!k || seen.has(k)) return false;
            seen.add(k);
            return true;
        });
    }, [exerciseDB]);
    const found = sel ? exercises.filter((e) => exerciseMuscles(e).p.includes(sel)).sort((a, b) => a.name.localeCompare(b.name)) : [];
    const f = (x) => (x ? String(Math.round(x * 10) / 10).replace('.', ',') : '');
    const toggle = (m) => setSel((c) => (c === m ? '' : m));

    return (
        <aside className="nv-muscle" aria-label="Muscoli allenati">
            <select value={wi} onChange={(e) => setWi(Number(e.target.value))} aria-label="Settimana mostrata">
                {weeks.map((w, i) => (
                    <option key={w.id} value={i}>{w.title || `Settimana ${i + 1}`}</option>
                ))}
            </select>
            <Figure sex={sex} values={values} selected={sel} onPick={toggle} />
            <p className="nv-legend">
                Serie a settimana:
                {[[EMPTY, '0'], [STEPS[0][1], '1-4'], [STEPS[1][1], '5-9'], [STEPS[2][1], '10-14'], [STEPS[3][1], '15 o più']].map(([c, t]) => (
                    <span key={t}><i style={{ background: c }}></i>{t}</span>
                ))}
            </p>
            {sel ? (
                <table className="nv-grid">
                    <thead>
                        <tr>
                            <th>Esercizi: {sel}</th>
                            <th><button type="button" onClick={() => setSel('')} aria-label="Chiudi"><i className="ph ph-x"></i></button></th>
                        </tr>
                    </thead>
                    <tbody>
                        {found.map((e) => (
                            <tr key={e.name}>
                                <td>{e.name}</td>
                                <td><button type="button" title={`Aggiungi a ${dayTitle}`} aria-label={`Aggiungi ${e.name} a ${dayTitle}`} onClick={() => onAdd(e.name)}>+</button></td>
                            </tr>
                        ))}
                        {!found.length && <tr><td colSpan={2}>Nessun esercizio nel database.</td></tr>}
                    </tbody>
                </table>
            ) : (
                <table className="nv-grid">
                    <thead><tr><th>Muscolo</th><th>Serie</th></tr></thead>
                    <tbody>
                        {MUSCLE_NAMES.map((m) => (
                            <tr key={m}>
                                <td><button type="button" className="nv-link" onClick={() => toggle(m)}>{m}</button></td>
                                <td>{f(values[m])}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </aside>
    );
};
