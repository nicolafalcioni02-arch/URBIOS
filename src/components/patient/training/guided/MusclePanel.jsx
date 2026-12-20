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

// Zona del corpo di un vertice (coordinate con altezza = 1; davanti = normale verso +z)
const muscleAt = (x, u, front) => {
    const ax = Math.abs(x);
    if (u > 0.3 && u < 0.82 && ax > 0.145) {
        const along = (ax - 0.174) * 0.58 + (u - 0.75) * -0.815; // distanza dalla spalla lungo il braccio
        if (along < 0.045) return 'Spalle';
        if (along < 0.165) return front ? 'Bicipiti' : 'Tricipiti';
        return along < 0.3 ? 'Avambracci' : '';
    }
    if (u >= 0.86) return '';
    if (u >= 0.745 && ax > 0.095) return 'Spalle';
    if (u >= 0.775) return front ? '' : 'Trapezi';
    if (u >= 0.69) return front ? 'Petto' : 'Dorso';
    if (u >= 0.62) return front ? 'Addome' : 'Dorso';
    if (u >= 0.545) return front ? 'Addome' : 'Lombari';
    if (u >= 0.455) {
        if (ax > 0.082 && u < 0.53) return 'Abduttori';
        if (!front) return 'Glutei';
        return u > 0.5 ? 'Addome' : 'Quadricipiti';
    }
    if (u >= 0.27) {
        if (ax < 0.032 && u > 0.33) return 'Adduttori';
        if (front) return 'Quadricipiti';
        return u > 0.425 ? 'Glutei' : 'Femorali';
    }
    return !front && u > 0.08 && u < 0.255 ? 'Polpacci' : '';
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
        renderer.setPixelRatio(window.devicePixelRatio || 1);
        renderer.setSize(W, H);
        el.appendChild(renderer.domElement);
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(24, W / H, 0.1, 50);
        camera.position.set(0, 0.9, 4.6);
        const { geo } = buildHumanGeometry({ sesso: sex, altezza: 175 });
        geo.scale(1 / 1.75, 1 / 1.75, 1 / 1.75);
        const pos = geo.attributes.position;
        const nor = geo.attributes.normal;
        const zone = Array.from({ length: pos.count }, (_, i) => muscleAt(pos.getX(i), pos.getY(i), nor.getZ(i) >= 0));
        geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3));
        geo.scale(1.75, 1.75, 1.75);
        const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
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
            if (hit && zone[hit.face.a]) pick.current(zone[hit.face.a]);
        };
        renderer.domElement.addEventListener('pointerdown', onDown);
        renderer.domElement.addEventListener('pointerup', onUp);
        api.current = {
            paint: (vals, sel) => {
                const col = geo.attributes.color;
                const c = new THREE.Color();
                zone.forEach((m, i) => {
                    c.set(sel && m === sel ? '#111820' : colorOf(vals[m] || 0));
                    col.setXYZ(i, c.r, c.g, c.b);
                });
                col.needsUpdate = true;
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
