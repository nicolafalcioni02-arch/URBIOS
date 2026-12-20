import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { buildHumanGeometry } from '../../../views/analisi/sections/humanBody';
import { createPortal } from 'react-dom';
import { getComposition } from '../../../views/analisi/logic/composition';

// "Mostra al paziente": schermo intero da guardare insieme. Numeri grandi, parole semplici, nessun giudizio
// (un valore che sale o scende può essere un bene o un male: lo spiega il professionista).
const num = (v) => parseFloat(String(v ?? '').replace(',', '.')) || 0;
const METRICS = [
    ['peso', 'Peso', 'kg', (c) => num(c.visitData.peso)],
    ['vita', 'Vita', 'cm', (c) => num(c.visitData.cm_vita_min)],
    ['fianchi', 'Fianchi', 'cm', (c) => num(c.visitData.cm_fianchi_max)],
    ['grasso', 'Massa grassa', 'kg', (c) => c.comp.fmKg],
    ['magra', 'Massa magra', 'kg', (c) => c.comp.ffmKg],
    ['braccio', 'Braccio', 'cm', (c) => num(c.visitData.circ_braccio_dx)],
    ['coscia', 'Coscia', 'cm', (c) => num(c.visitData.circ_coscia_dx)],
    ['torace', 'Torace', 'cm', (c) => num(c.visitData.cm_torace)],
];
const fmt = (n) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 });
const day = (d, long) => new Date(d).toLocaleDateString('it-IT', { day: 'numeric', month: long ? 'long' : 'short', year: 'numeric' });
const diff = (now, then, unit) => {
    const d = Math.round((now - then) * 10) / 10;
    return d === 0 ? 'invariato' : `${fmt(Math.abs(d))} ${unit} in ${d < 0 ? 'meno' : 'più'}`;
};

const measuresOf = (r) => {
    const d = r.visitData;
    return {
        sesso: r.sesso, altezza: num(d.altezza) || 170, peso: num(d.peso), collo: num(d.cm_collo), torace: num(d.cm_torace), vita: num(d.cm_vita_min),
        fianchi: num(d.cm_fianchi_max), braccio: num(d.circ_braccio_dx), coscia: num(d.circ_coscia_dx), polpaccio: num(d.circ_polpaccio_dx),
    };
};

// i due corpi costruiti dalle misure, prima e adesso: trascinando girano insieme
const Bodies = ({ before, after }) => {
    const box = useRef(null);
    const key = JSON.stringify([before, after]);
    useEffect(() => {
        const el = box.current;
        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        } catch {
            return undefined; // senza WebGL restano numeri e grafico
        }
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
        camera.position.set(0, 0.9, 4.6);
        camera.lookAt(0, 0.88, 0);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x9a9a9a, 2.4));
        const light = new THREE.DirectionalLight(0xffffff, 1);
        light.position.set(1.5, 2, 3);
        scene.add(light);
        const meshes = [[before, '#d5d9de', -0.62], [after, '#8ecbf2', 0.62]].map(([m, color, x]) => {
            const mesh = new THREE.Mesh(buildHumanGeometry(m).geo, new THREE.MeshStandardMaterial({ color, roughness: 0.75 }));
            mesh.position.x = x;
            scene.add(mesh);
            return mesh;
        });
        el.appendChild(renderer.domElement);
        const draw = () => renderer.render(scene, camera);
        const size = () => {
            const w = el.clientWidth;
            const h = el.clientHeight;
            if (!w || !h) return;
            renderer.setPixelRatio(window.devicePixelRatio || 1);
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            // nei riquadri stretti ci si allontana, così i due corpi ci stanno sempre
            camera.position.z = Math.max(4.6, 5.7 / camera.aspect);
            camera.updateProjectionMatrix();
            draw();
        };
        const watch = new ResizeObserver(size);
        watch.observe(el);
        let from = null;
        const down = (e) => { from = e.clientX; el.setPointerCapture(e.pointerId); };
        const move = (e) => {
            if (from === null) return;
            meshes.forEach((m) => (m.rotation.y += (e.clientX - from) * 0.01));
            from = e.clientX;
            draw();
        };
        const up = () => (from = null);
        el.addEventListener('pointerdown', down);
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up);
        return () => {
            watch.disconnect();
            el.removeEventListener('pointerdown', down);
            el.removeEventListener('pointermove', move);
            el.removeEventListener('pointerup', up);
            meshes.forEach((m) => { m.geometry.dispose(); m.material.dispose(); });
            renderer.dispose();
            renderer.domElement.remove();
        };
    }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
    return <div className="stage" ref={box} role="img" aria-label="Figura del corpo prima e adesso, costruita dalle misure" />;
};

const Chart = ({ points, unit }) => {
    const W = 800;
    const H = 380;
    const values = points.map((p) => p.v);
    const pad = (Math.max(...values) - Math.min(...values)) * 0.25 || 2;
    const min = Math.min(...values) - pad;
    const max = Math.max(...values) + pad;
    const x = (i) => (points.length === 1 ? W / 2 : 60 + (i * (W - 120)) / (points.length - 1));
    const y = (v) => 40 + ((max - v) / (max - min)) * (H - 100);
    // con tante visite si scrive solo la prima, l'ultima e qualcuna in mezzo
    const every = Math.ceil(points.length / 7);
    const labelled = (i) => i === points.length - 1 || (i % every === 0 && points.length - 1 - i >= every);
    return (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={points.map((p) => `${day(p.date)}: ${fmt(p.v)} ${unit}`).join('; ')}>
            <line x1="20" x2={W - 20} y1={H - 50} y2={H - 50} className="axis" />
            <polygon points={`${x(0)},${H - 50} ${points.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')} ${x(points.length - 1)},${H - 50}`} />
            <polyline points={points.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')} />
            {points.map((p, i) => (
                <g key={i}>
                    <circle cx={x(i)} cy={y(p.v)} r={i === points.length - 1 ? 9 : 6} className={i === points.length - 1 ? 'last' : ''} />
                    {labelled(i) && (
                        <>
                            <text x={x(i)} y={y(p.v) - 18} className="value">{fmt(p.v)}</text>
                            <text x={x(i)} y={H - 24}>{day(p.date)}</text>
                        </>
                    )}
                </g>
            ))}
        </svg>
    );
};

export const PatientShow = ({ patient, visits, visitCtx, onClose }) => {
    const [sel, setSel] = useState('');
    const [since, setSince] = useState('first'); // confronto con la prima visita o con la precedente

    useEffect(() => {
        const esc = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', esc);
        return () => window.removeEventListener('keydown', esc);
    }, [onClose]);

    const rows = [...visits]
        .sort((a, b) => new Date(a.data) - new Date(b.data))
        .map((v) => {
            const c = visitCtx(v);
            return { ...c, date: v.data, comp: getComposition(c.visitData, v.dettagli?.report, c.sesso, c.eta) };
        });
    const metrics = METRICS.map(([id, label, unit, read]) => ({ id, label, unit, points: rows.map((r) => ({ date: r.date, v: read(r) })).filter((p) => p.v > 0) })).filter((m) => m.points.length);
    const metric = metrics.find((m) => m.id === sel) || metrics[0];
    const base = (m) => m.points[since === 'first' ? 0 : Math.max(0, m.points.length - 2)];
    const now = (m) => m.points[m.points.length - 1];
    const change = (m) => (m.points.length > 1 ? diff(now(m).v, base(m).v, m.unit) : 'prima misura');

    return createPortal(
        <div className="nv-show" role="dialog" aria-modal="true" aria-label={`Progressi di ${patient.nome}`}>
            <header>
                <h2>{patient.nome}, ecco come sta andando</h2>
                {rows.length > 1 && (
                    <div role="group" aria-label="Confronto">
                        <button type="button" className={since === 'first' ? 'on' : ''} aria-pressed={since === 'first'} onClick={() => setSince('first')}>Dall’inizio</button>
                        <button type="button" className={since === 'last' ? 'on' : ''} aria-pressed={since === 'last'} onClick={() => setSince('last')}>Dall’ultima visita</button>
                    </div>
                )}
                <button type="button" className="close" onClick={onClose}>Chiudi</button>
            </header>
            {metric ? (
                <>
                    <nav>
                        {metrics.map((m) => (
                            <button key={m.id} type="button" className={m.id === metric.id ? 'on' : ''} aria-pressed={m.id === metric.id} onClick={() => setSel(m.id)}>
                                <span>{m.label}</span>
                                <b>{fmt(now(m).v)} <small>{m.unit}</small></b>
                                <em>{change(m)}</em>
                            </button>
                        ))}
                    </nav>
                    <main>
                        <h3>{metric.label}: {change(metric)}</h3>
                        <div className="cards">
                            {metric.points.length > 1 && (
                                <div>
                                    <span>{since === 'first' ? 'All’inizio' : 'La volta scorsa'}</span>
                                    <b>{fmt(base(metric).v)} <small>{metric.unit}</small></b>
                                    <em>{day(base(metric).date, true)}</em>
                                </div>
                            )}
                            <div className="now">
                                <span>Adesso</span>
                                <b>{fmt(now(metric).v)} <small>{metric.unit}</small></b>
                                <em>{day(now(metric).date, true)}</em>
                            </div>
                        </div>
                        <div className="views">
                            {rows.length > 1 && (
                                <figure>
                                    <Bodies before={measuresOf(rows[since === 'first' ? 0 : rows.length - 2])} after={measuresOf(rows[rows.length - 1])} />
                                    <figcaption><span>Prima</span><span>Adesso</span></figcaption>
                                </figure>
                            )}
                            <Chart points={metric.points} unit={metric.unit} />
                        </div>
                    </main>
                </>
            ) : (
                <main><p><b>Ancora nessuna misura da mostrare.</b></p></main>
            )}
        </div>,
        document.body
    );
};
