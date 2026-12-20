// Sagome dei muscoli sull'omino. Coordinate con altezza del corpo = 1: [x = distanza dal centro, u = altezza da terra].
// Ogni sagoma vale a destra e a sinistra. F = davanti, B = dietro, T = entrambi.

// punto lungo il braccio: t = distanza dalla spalla, s = di traverso (positivo verso l'esterno)
const arm = (t, s) => [0.13 + 0.64 * t + 0.77 * s, 0.757 - 0.77 * t + 0.64 * s];
// ventre di un muscolo del braccio, a fuso
const belly = (from, to, w) => {
    const l = to - from;
    return [arm(from, 0), arm(from + l * 0.25, w * 0.85), arm(from + l * 0.55, w), arm(to - l * 0.15, w * 0.6), arm(to, 0),
        arm(to - l * 0.15, -w * 0.6), arm(from + l * 0.55, -w), arm(from + l * 0.25, -w * 0.85)];
};

export const MUSCLE_NAMES = ['Petto', 'Dorso', 'Spalle', 'Trapezi', 'Bicipiti', 'Tricipiti', 'Avambracci', 'Addome', 'Lombari', 'Glutei', 'Quadricipiti', 'Femorali', 'Adduttori', 'Abduttori', 'Polpacci'];

export const SHAPES = [
    ['Spalle', 'T', [[0.094, 0.812], [0.126, 0.81], [0.156, 0.787], [0.172, 0.752], [0.17, 0.722], [0.147, 0.738], [0.122, 0.758], [0.108, 0.788]]],
    ['Bicipiti', 'F', belly(0.052, 0.148, 0.022)],
    ['Tricipiti', 'B', belly(0.045, 0.148, 0.025)],
    ['Avambracci', 'T', belly(0.16, 0.262, 0.022)],
    ['Trapezi', 'F', [[0.028, 0.838], [0.05, 0.822], [0.088, 0.81], [0.06, 0.806], [0.03, 0.81]]],
    ['Petto', 'F', [[0.005, 0.778], [0.04, 0.792], [0.09, 0.787], [0.112, 0.768], [0.116, 0.745], [0.094, 0.724], [0.055, 0.713], [0.012, 0.718], [0.004, 0.745]]],
    ['Addome', 'F', [[0.004, 0.696], [0.034, 0.698], [0.036, 0.666], [0.004, 0.664]]],
    ['Addome', 'F', [[0.004, 0.656], [0.036, 0.657], [0.036, 0.625], [0.004, 0.624]]],
    ['Addome', 'F', [[0.004, 0.616], [0.036, 0.616], [0.034, 0.584], [0.004, 0.583]]],
    ['Addome', 'F', [[0.004, 0.575], [0.033, 0.575], [0.024, 0.528], [0.004, 0.505]]],
    ['Addome', 'F', [[0.043, 0.698], [0.07, 0.704], [0.068, 0.668], [0.06, 0.63], [0.062, 0.59], [0.07, 0.562], [0.046, 0.53], [0.043, 0.6]]],
    ['Abduttori', 'F', [[0.082, 0.545], [0.104, 0.532], [0.114, 0.49], [0.11, 0.455], [0.096, 0.47], [0.088, 0.51]]],
    ['Quadricipiti', 'F', [[0.06, 0.462], [0.086, 0.476], [0.103, 0.445], [0.11, 0.395], [0.104, 0.34], [0.094, 0.298], [0.082, 0.306], [0.07, 0.286], [0.054, 0.296], [0.05, 0.335], [0.05, 0.39], [0.054, 0.435]]],
    ['Adduttori', 'F', [[0.008, 0.462], [0.047, 0.462], [0.044, 0.42], [0.042, 0.37], [0.033, 0.35], [0.018, 0.4]]],
    ['Trapezi', 'B', [[0.002, 0.862], [0.022, 0.838], [0.05, 0.82], [0.096, 0.806], [0.07, 0.792], [0.04, 0.772], [0.02, 0.735], [0.002, 0.7]]],
    ['Dorso', 'B', [[0.03, 0.752], [0.052, 0.776], [0.085, 0.778], [0.11, 0.758], [0.103, 0.72], [0.078, 0.672], [0.05, 0.622], [0.04, 0.652], [0.012, 0.69], [0.028, 0.725]]],
    ['Lombari', 'B', [[0.004, 0.676], [0.026, 0.648], [0.042, 0.6], [0.038, 0.566], [0.018, 0.55], [0.004, 0.556]]],
    ['Abduttori', 'B', [[0.044, 0.56], [0.07, 0.576], [0.096, 0.564], [0.108, 0.525], [0.088, 0.54], [0.064, 0.545]]],
    ['Glutei', 'B', [[0.004, 0.53], [0.028, 0.544], [0.066, 0.536], [0.098, 0.515], [0.11, 0.478], [0.096, 0.448], [0.062, 0.434], [0.02, 0.44], [0.004, 0.475]]],
    ['Femorali', 'B', [[0.03, 0.422], [0.064, 0.418], [0.102, 0.428], [0.108, 0.39], [0.102, 0.33], [0.092, 0.29], [0.081, 0.322], [0.067, 0.29], [0.052, 0.305], [0.04, 0.36]]],
    ['Adduttori', 'B', [[0.006, 0.426], [0.022, 0.42], [0.03, 0.38], [0.044, 0.33], [0.028, 0.345], [0.012, 0.39]]],
    ['Polpacci', 'B', [[0.07, 0.258], [0.084, 0.27], [0.094, 0.25], [0.108, 0.262], [0.124, 0.238], [0.126, 0.205], [0.114, 0.158], [0.102, 0.132], [0.094, 0.165], [0.074, 0.198], [0.066, 0.228]]],
];

// curva morbida chiusa che passa per i punti (Catmull-Rom)
const smooth = (pts, steps = 8) => pts.flatMap((p1, i) => {
    const at = (k) => pts[(i + k + pts.length) % pts.length];
    const [p0, p2, p3] = [at(-1), at(1), at(2)];
    return Array.from({ length: steps }, (_, j) => {
        const t = j / steps;
        return [0, 1].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t));
    });
});

// Mappa piatta: a sinistra il dietro, a destra il davanti; ogni pixel vale indice del muscolo + 1 (0 = nessuno)
export const rasterZones = (names, w, h, maxX) => {
    const map = new Uint8Array(w * 2 * h);
    SHAPES.forEach(([name, face, pts]) => {
        const poly = smooth(pts).map(([x, u]) => [(x / maxX) * w, u * h]);
        const id = names.indexOf(name) + 1;
        for (let j = 0; j < h; j++) {
            const y = j + 0.5;
            const cross = [];
            poly.forEach(([x1, y1], i) => {
                const [x2, y2] = poly[(i + 1) % poly.length];
                if (y1 > y !== y2 > y) cross.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
            });
            cross.sort((a, b) => a - b);
            for (let k = 0; k + 1 < cross.length; k += 2) {
                for (let i = Math.max(0, Math.round(cross[k])); i < Math.min(w, Math.round(cross[k + 1])); i++) {
                    if (face !== 'F') map[j * w * 2 + i] = id;
                    if (face !== 'B') map[j * w * 2 + w + i] = id;
                }
            }
        }
    });
    return map;
};
