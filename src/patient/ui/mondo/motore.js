// Il mondo di bollicine: N sferette lucide (WebGL, punti con ombreggiatura sferica) che inseguono la forma corrente.
// La forma viene centrata e adattata dentro il rettangolo del «palco» della schermata (letto a ogni fotogramma).
const VS = `attribute vec3 p; attribute vec3 c; attribute float s; varying vec3 vc; varying float vf;
void main(){ gl_Position = vec4(p.xy, -p.z*.3, 1.); gl_PointSize = s; vc = c; vf = clamp(-p.z*.55, 0., .5); }`;
const FS = `precision mediump float; varying vec3 vc; varying float vf;
void main(){ vec2 q = gl_PointCoord*2.-1.; q.y = -q.y; float r = dot(q,q); if (r > 1.) discard;
  vec3 n = vec3(q, sqrt(1.-r)); vec3 l = normalize(vec3(-.45,.65,.6));
  float d = max(dot(n,l),0.); float sp = pow(max(reflect(-l,n).z,0.), 22.); float bordo = pow(1.-n.z, 2.);
  vec3 col = vc*(.62+.55*d) + sp*.75 + bordo*vec3(.28,.25,.45);
  gl_FragColor = vec4(mix(col, vec3(.90,.89,.99), vf), 1.); }`;

export const N = 5200;

// `calmo` (riduzione del movimento): le forme compaiono al loro posto, senza pioggia, vortici, scoppi né rotazioni.
export const motore = (canvas, { calmo = false } = {}) => {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false });
    if (!gl) return null;
    const prepara = () => {
        const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
        const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        [['p', 3, 0], ['c', 3, 3], ['s', 1, 6]].forEach(([nome, n, off]) => { const a = gl.getAttribLocation(pr, nome); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 28, off * 4); });
        gl.enable(gl.DEPTH_TEST);
    };
    prepara();
    const buf = new Float32Array(N * 7);
    const q = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, c: [.68, .63, .97], s: 1, k: .006 + Math.random() * .009, attesa: 0 }));
    // le sferette piovono da fuori campo
    const pioggia = () => q.forEach((p) => { p.x = (Math.random() - .5) * 5; p.y = 2 + Math.random() * 6; p.z = (Math.random() - .5) * 3; p.vx = p.vy = p.vz = 0; p.attesa = Math.random() * .9; });
    pioggia();

    const stato = { forma: null, meta: null, box: null, yaw: 0, urto: null, carica: 0, dito: null, incl: 0 };
    let W = 0, H = 0, dpr = 1, raf = 0, acceso = false, cx = null, cy = 0, R = 0, t0 = performance.now(), prima = t0;

    // quanto spazio occupa a video la forma (inclinazione e prospettiva comprese): [mezza larghezza, mezza altezza, centro in y]
    const ingombro = (f) => {
        const ci = Math.cos(f.incl || 0), si = Math.sin(f.incl || 0), o = {};
        let largo = 0, giu = 0, su = 0;
        f.punti.forEach((p, i) => {
            o.x = p.x; o.y = p.y; o.z = p.z; o.c = p.c; o.s = p.s; f.vivi?.(0, i, p, o);
            const pr = 4 / (4 - (o.z * ci + o.y * si)), x = Math.abs(o.x * pr), y = (o.y * ci - o.z * si) * pr;
            if (x > largo) largo = x; if (y > su) su = y; if (y < giu) giu = y;
        });
        const k = f.margine || 1.06;
        return [largo * k, (su - giu) / 2 * k, (su + giu) / 2];
    };

    // nuova forma: le sferette si assegnano dall'alto in basso, con un vortice durante il passaggio
    const vai = (forma, vortice = 1) => {
        const ordine = q.map((_, i) => i).sort((a, b) => (q[a].y - q[b].y) + (Math.random() - .5) * .5);
        const punti = forma.punti.slice().sort((a, b) => (a.y - b.y) + (Math.random() - .5) * .25);
        const meta = new Array(N); ordine.forEach((i, k) => { meta[i] = punti[k]; });
        forma.mezzo ||= ingombro(forma);
        stato.meta = meta; stato.forma = forma;
        const v = calmo ? 0 : vortice;
        q.forEach((p) => { p.attesa = calmo ? 0 : Math.random() * (v < .5 ? .06 : .28); p.vx += -p.z * .035 * v + (Math.random() - .5) * .03 * v; p.vz += p.x * .035 * v; p.vy += (Math.random() - .5) * .03 * v; });
    };
    const scoppio = (f = 1) => { if (!calmo) q.forEach((p) => { const d = Math.hypot(p.x, p.y, p.z) || 1, v = (.07 + Math.random() * .09) * f; p.vx += p.x / d * v; p.vy += p.y / d * v + .02; p.vz += p.z / d * v; p.attesa = .25 + Math.random() * .3; }); };

    // tocco: le sferette intorno al dito schizzano via, poi tornano al loro posto
    const schizzo = (x, y) => { if (!calmo) stato.urto = { x, y }; };

    const o = {};
    const passo = (ora) => {
        raf = requestAnimationFrame(passo);
        const dt = Math.min(2.5, (ora - prima) / 16.67); prima = ora;
        const { meta, forma, box } = stato;
        if (!meta || !box || !box.isConnected) return;
        const t = calmo ? 0 : (ora - t0) / 1000;
        if (W !== canvas.clientWidth || H !== canvas.clientHeight || !canvas.width) { dpr = Math.min(window.devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; gl.viewport(0, 0, canvas.width, canvas.height); }
        // la forma sta dentro il palco, comunque sia lo schermo (e anche con la tastiera aperta)
        const r = box.getBoundingClientRect(), [mw, mh, mc] = forma.mezzo;
        const rT = Math.max(20, Math.min(r.width / 2 / mw, r.height / 2 / mh)), cxT = r.left + r.width / 2, cyT = r.top + r.height / 2 + mc * rT;
        const k = cx === null || calmo ? 1 : 1 - Math.pow(document.documentElement.hasAttribute('data-kb') ? .72 : .9, dt); // con la tastiera la forma sta al passo col resto
        cx = cx === null ? cxT : cx + (cxT - cx) * k; cy = cy + (cyT - cy) * k; R = R + (rT - R) * k;
        // la forma dondola di fronte, o gira piano se può; il dito non la ruota
        if (forma.fermo || calmo) stato.yaw += (Math.round(stato.yaw / (Math.PI * 2)) * Math.PI * 2 + (calmo ? 0 : Math.sin(t * .6) * .38) - stato.yaw) * .025 * dt;
        else stato.yaw += .004 * dt;
        const urto = stato.urto, raggio = Math.max(90, R * .85); stato.urto = null;
        const ca = Math.cos(stato.yaw), sa = Math.sin(stato.yaw);
        const stringi = 1 - stato.carica * .5, trema = calmo ? 0 : stato.carica * .012;
        // la vista si inclina quando serve guardare dentro (ciotola, tazza)
        stato.incl += ((forma.incl || 0) - stato.incl) * .06 * dt;
        const ci = Math.cos(stato.incl), si = Math.sin(stato.incl);
        forma.battito?.(t, dt);
        for (let i = 0; i < N; i++) {
            const p = q[i], m = meta[i];
            o.x = m.x; o.y = m.y; o.z = m.z; o.c = m.c; o.s = m.s; o.scatto = false;
            forma.vivi?.(t, i, m, o);
            o.x *= stringi; o.y *= stringi; o.z *= stringi;
            if (p.attesa > 0) p.attesa -= dt / 60;
            else if (o.scatto || calmo) { p.x = o.x; p.y = o.y; p.z = o.z; p.vx = p.vy = p.vz = 0; }
            else { p.vx += (o.x - p.x) * p.k * 3 * dt; p.vy += (o.y - p.y) * p.k * 3 * dt; p.vz += (o.z - p.z) * p.k * 3 * dt; }
            const at = Math.pow(.86, dt); p.vx *= at; p.vy *= at; p.vz *= at;
            p.x += p.vx * dt + (trema ? (Math.random() - .5) * trema : 0); p.y += p.vy * dt + (trema ? (Math.random() - .5) * trema : 0); p.z += p.vz * dt;
            p.c[0] += (o.c[0] - p.c[0]) * .12; p.c[1] += (o.c[1] - p.c[1]) * .12; p.c[2] += (o.c[2] - p.c[2]) * .12;
            p.s += (o.s - p.s) * .2;
            const rx = p.x * ca + p.z * sa, z0 = p.z * ca - p.x * sa, ry = p.y * ci - z0 * si, rz = z0 * ci + p.y * si, pr2 = 4 / (4 - rz);
            const sx = cx + rx * R * pr2, sy = cy - ry * R * pr2;
            if (urto) {
                const dx = sx - urto.x, dy = sy - urto.y, d = Math.hypot(dx, dy) || 1;
                if (d < raggio) {
                    // spinta nel piano dello schermo e verso chi guarda, riportata nelle coordinate della forma
                    const f = (1 - d / raggio) * (.11 + Math.random() * .1), vx = dx / d * f, vy = -dy / d * f + .01, vz = f * (Math.random() * .9);
                    const uy = vy * ci + vz * si, u0 = vz * ci - vy * si;
                    p.vx += vx * ca - u0 * sa; p.vz += u0 * ca + vx * sa; p.vy += uy; p.attesa = .1 + Math.random() * .25;
                }
            }
            if (stato.dito) { const dx = sx - stato.dito.x, dy = sy - stato.dito.y, d2 = dx * dx + dy * dy; if (d2 < 4900) { const d = Math.sqrt(d2) || 1, spinta = (1 - d / 70) * .016; p.vx += dx / d * spinta * ca; p.vz += dx / d * spinta * sa; p.vy -= dy / d * spinta; p.vz += spinta * .6 * ca; } }
            const j = i * 7;
            buf[j] = sx / W * 2 - 1; buf[j + 1] = 1 - sy / H * 2; buf[j + 2] = rz;
            buf[j + 3] = p.c[0]; buf[j + 4] = p.c[1]; buf[j + 5] = p.c[2];
            buf[j + 6] = Math.max(0, p.s * R * .05 * pr2 * dpr);
        }
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.bufferData(gl.ARRAY_BUFFER, buf, gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.POINTS, 0, N);
    };
    const attivo = (si) => {
        acceso = si;
        cancelAnimationFrame(raf); raf = 0;
        if (si) { prima = performance.now(); raf = requestAnimationFrame(passo); }
    };
    // iOS può togliere il contesto grafico quando l'app va in secondo piano: si ricrea
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; });
    canvas.addEventListener('webglcontextrestored', () => { prepara(); attivo(acceso); });
    return { stato, vai, scoppio, schizzo, pioggia: () => { if (!calmo) pioggia(); }, attivo };
};
