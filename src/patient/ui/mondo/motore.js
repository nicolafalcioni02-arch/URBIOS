// Il mondo di bollicine: N sferette lucide (WebGL, punti con ombreggiatura sferica) che inseguono la forma corrente.
// La forma viene centrata e adattata dentro il rettangolo del «palco» della schermata (letto a ogni fotogramma).
const VS = `attribute vec3 p; attribute vec3 c; attribute float s; varying vec3 vc; varying float vf; varying float vg;
void main(){ vg = s; gl_Position = vec4(p.xy, -p.z*.3, 1.); gl_PointSize = s; vc = c; vf = clamp(-p.z*.55, 0., .5); }`;
const FS = `precision mediump float; varying vec3 vc; varying float vf; varying float vg; uniform float liscio; uniform float ombra;
void main(){ if (ombra > 0.) { float d = dot(vc.xy, vc.xy); float a = vc.z * exp(-d * 3.2) * smoothstep(1., .55, d); gl_FragColor = vec4(vec3(.40, .38, .72) * a, a); return; }
  vec2 q = gl_PointCoord*2.-1.; q.y = -q.y; float r = dot(q,q); if (r > 1.) discard;
  float orlo = clamp((1. - sqrt(r)) * vg * .5 + .15, 0., 1.);   // il bordo sfuma in un pixel: tonde, non seghettate
  vec3 n = vec3(q, sqrt(1.-r)); vec3 l = normalize(vec3(-.45,.65,.6));
  float d = max(dot(n,l),0.); float sp = pow(max(reflect(-l,n).z,0.), 22.); float bordo = pow(1.-n.z, 2.);
  vec3 col = vc*(.62+.55*d) + sp*.75 + bordo*vec3(.28,.25,.45);
  col = mix(col, vc*(.80+.27*d) + sp*.30 + bordo*vec3(.07,.07,.14), liscio);
  gl_FragColor = vec4(mix(col, vec3(.90,.89,.99), vf*(1.-liscio*.55)), orlo); }`;

export const N = 7200, GRANA = .058 * Math.sqrt(5200 / N);   // quante sono, e quanto è grande una di misura 1 (di più = più fitte e più piccole)

// `calmo` (riduzione del movimento): le forme compaiono al loro posto, senza pioggia, vortici, scoppi né rotazioni.
export const motore = (canvas, { calmo = false } = {}) => {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) return null;
    let uLiscio = null, uOmbra = null, liscio = 0;
    const prepara = () => {
        const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
        const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
        uLiscio = gl.getUniformLocation(pr, 'liscio'); uOmbra = gl.getUniformLocation(pr, 'ombra');
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        [['p', 3, 0], ['c', 3, 3], ['s', 1, 6]].forEach(([nome, n, off]) => { const a = gl.getAttribLocation(pr, nome); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 28, off * 4); });
        gl.enable(gl.DEPTH_TEST);
    };
    prepara();
    const buf = new Float32Array(N * 7), quad = new Float32Array(28);
    const q = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, c: [.68, .63, .97], s: 1, k: .006 + Math.random() * .009, attesa: 0, ox: 0, oy: 0, oz: 0, da: [0, 0, 0], sl: [0, 0, 0], mx: 0, my: 0, mz: 0 }));
    // le sferette piovono da fuori campo
    const pioggia = () => q.forEach((p) => { p.x = (Math.random() - .5) * 5; p.y = 2 + Math.random() * 6; p.z = (Math.random() - .5) * 3; p.vx = p.vy = p.vz = 0; p.attesa = Math.random() * .9; });
    pioggia();

    const stato = { forma: null, meta: null, box: null, yaw: 0, urto: null, carica: 0, dito: null, incl: 0, colpi: [], mano: { giu: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, tiene: 0, inizio: false, fine: false } };
    let W = 0, H = 0, dpr = 1, raf = 0, acceso = false, cx = null, cy = 0, R = 0, t0 = performance.now(), prima = t0;

    // quanto spazio occupa a video la forma (inclinazione e prospettiva comprese): [mezza larghezza, mezza altezza, centro in y]
    const ingombro = (f) => {
        const ci = Math.cos(f.incl || 0), si = Math.sin(f.incl || 0), o = {};
        let largo = 0, giu = 0, su = 0;
        f.punti.forEach((p, i) => {
            o.x = p.x; o.y = p.y; o.z = p.z; o.c = p.c; o.s = p.s; (f.misura || f.vivi)?.(0, i, p, o);   // `misura`: la grandezza piena, anche se ora è più piccola
            const pr = 4 / (4 - (o.z * ci + o.y * si)), x = Math.abs(o.x * pr), y = (o.y * ci - o.z * si) * pr;
            if (x > largo) largo = x; if (y > su) su = y; if (y < giu) giu = y;
        });
        const k = f.margine || 1.06;
        return [largo * k, (su - giu) / 2 * k, (su + giu) / 2];
    };

    // URBIOS arriva come uno sciame: sparso tutto intorno, già in giro, poi si raduna
    const stormo = () => q.forEach((p) => {
        const a = Math.random() * Math.PI * 2, r = 1.8 + Math.random() * 1.8;
        p.x = Math.cos(a) * r; p.y = Math.sin(a) * r * 1.15; p.z = (Math.random() - .5) * 2;
        p.vx = -Math.sin(a) * .07; p.vy = Math.cos(a) * .07; p.vz = 0;
    });

    // nuova forma: le sferette si assegnano dall'alto in basso, con un vortice durante il passaggio
    const vai = (forma, vortice = 1) => {
        if (forma.sciame && !stato.forma && !calmo) stormo();
        // nello sciame ognuna va al posto più vicino al suo (stessa altezza, stesso lato): lei resta lei.
        // A fasce di ugual numero, per altezza, e dentro la fascia per angolo: così il lato non cambia mai.
        const aFasce = (v, dove) => {
            v.sort((a, b) => dove(a).y - dove(b).y);
            const G = Math.ceil(v.length / 24), angolo = (e) => Math.atan2(dove(e).z, dove(e).x);
            for (let i = 0; i < v.length; i += G) v.splice(i, G, ...v.slice(i, i + G).sort((a, b) => angolo(a) - angolo(b)));
        };
        const meta = new Array(N), chi = q.map((_, i) => i), dove = forma.punti.slice();
        if (forma.sciame) { aFasce(chi, (i) => q[i]); aFasce(dove, (p) => p); }
        else { chi.sort((a, b) => (q[a].y - q[b].y) + (Math.random() - .5) * .5); dove.sort((a, b) => (a.y - b.y) + (Math.random() - .5) * .25); }
        chi.forEach((i, k) => { meta[i] = dove[k]; });
        forma.prima = !stato.forma;
        forma.mezzo ||= ingombro(forma);
        stato.meta = meta; stato.forma = forma; stato.colpi.length = 0; Object.assign(stato.mano, { giu: false, vx: 0, vy: 0, tiene: 0, inizio: false, fine: false });
        stato.nata = (performance.now() - t0) / 1000; q.forEach((p) => { p.da = [p.x, p.y, p.z]; p.sl = [p.mx, Math.max(-4, Math.min(4, p.my)), p.mz]; p.ox = p.oy = p.oz = 0; });
        const v = calmo ? 0 : vortice;
        if (forma.figura) q.forEach((p) => { p.vx = p.vy = p.vz = 0; p.attesa = 0; });   // la corsa la riprende lei (`sl`)
        else q.forEach((p) => { p.attesa = calmo || forma.guida ? 0 : Math.random() * (forma.sciame ? .4 : v < .5 ? .06 : .28); p.vx += -p.z * .035 * v + (Math.random() - .5) * .03 * v; p.vz += p.x * .035 * v; p.vy += (Math.random() - .5) * .03 * v; });
    };
    const scoppio = (f = 1) => { if (!calmo) q.forEach((p) => { const d = Math.hypot(p.x, p.y, p.z) || 1, v = (.07 + Math.random() * .09) * f; p.vx += p.x / d * v; p.vy += p.y / d * v + .02; p.vz += p.z / d * v; p.attesa = .25 + Math.random() * .3; }); };

    // tocco: le sferette intorno al dito schizzano via, poi tornano al loro posto
    const schizzo = (x, y) => { if (stato.forma?.mani) stato.colpi.push([x, y]); else if (!calmo) stato.urto = { x, y }; };

    const o = {};
    const passo = (ora) => {
        raf = requestAnimationFrame(passo);
        const dt = Math.min(2.5, (ora - prima) / 16.67); prima = ora;
        const { meta, forma, box } = stato;
        if (!meta || !box || !box.isConnected) return;
        const velo = document.querySelector('.pt-ov > .pt-ov-back');   // sotto a un foglio tutto bianco non la vede nessuno: non si disegna
        if (velo) { const c = getComputedStyle(velo); if (c.opacity === '1' && c.backgroundImage === 'none' && c.backgroundColor.startsWith('rgb(') && !velo.getAnimations().length) return; }
        const t = calmo && !forma.mani ? 0 : (ora - t0) / 1000;
        if (W !== canvas.clientWidth || H !== canvas.clientHeight || !canvas.width) { dpr = Math.min(window.devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; gl.viewport(0, 0, canvas.width, canvas.height); }
        // la forma sta dentro il palco, comunque sia lo schermo (e anche con la tastiera aperta)
        const r = box.getBoundingClientRect(), [mw, mh, mc] = forma.mezzo;
        const rT = Math.max(20, Math.min(r.width / 2 / mw, r.height / 2 / mh)), cxT = r.left + r.width / 2, cyT = r.top + r.height / 2 + mc * rT;
        const k = cx === null || calmo ? 1 : 1 - Math.pow(document.documentElement.hasAttribute('data-kb') ? .72 : .9, dt); // con la tastiera la forma sta al passo col resto
        cx = cx === null ? cxT : cx + (cxT - cx) * k; cy = cy + (cyT - cy) * k; R = R + (rT - R) * k;
        // la forma dondola di fronte, o gira piano se può; il dito non la ruota
        if (forma.fermo || calmo) stato.yaw += (Math.round(stato.yaw / (Math.PI * 2)) * Math.PI * 2 + (calmo ? 0 : Math.sin(t * .6) * (forma.dondolo ?? .38)) - stato.yaw) * .025 * dt;
        else stato.yaw += .004 * dt;
        const urto = forma.mani ? null : stato.urto, raggio = Math.max(90, R * .85); stato.urto = null;
        // palco «dentro»: le sferette escono solo dai lati. In cima allo schermo (sopra al titolo ci passano) e in basso rimbalzano prima del bordo, ognuna a modo suo (fermandosi farebbero una riga dritta)
        const dentro = box.hasAttribute('data-dentro') && !(forma.prima && t - stato.nata < 3), su = Math.min(10, r.top + 6), giu = r.bottom > H * .7 ? r.bottom : H - 16, campo = (giu - su) * .38;
        const ca = Math.cos(stato.yaw), sa = Math.sin(stato.yaw);
        const stringi = 1 - stato.carica * .5, trema = calmo ? 0 : stato.carica * .012;
        // la vista si inclina quando serve guardare dentro (ciotola, tazza)
        stato.incl += ((forma.incl || 0) - stato.incl) * .06 * dt;
        const ci = Math.cos(stato.incl), si = Math.sin(stato.incl);
        forma.eta = calmo && !forma.mani ? undefined : t - stato.nata;
        const vista = { ca, sa, destra: (W - cx) / R, cx, cy, R };
        if (forma.mani) {   // un momento: il dito glielo diamo nelle sue misure, e la spinta la decide lui
            const verso = (sx, sy) => { const x = (sx - cx) / R; return [x * ca, (cy - sy) / R, x * sa]; }, m = stato.mano, d = stato.dito, era = m.giu, sec = Math.max(.001, dt / 60);
            m.giu = !!d; m.inizio = m.giu && !era; m.fine = !m.giu && era;
            if (d) { const [x, y, z] = verso(d.x, d.y); if (era) { m.vx += ((x - m.x) / sec - m.vx) * .5; m.vy += ((y - m.y) / sec - m.vy) * .5; } else m.vx = m.vy = 0; m.x = x; m.y = y; m.z = z; m.tiene = era ? m.tiene + sec : 0; }
            vista.dito = m; vista.colpi = stato.colpi.splice(0).map(([x, y]) => verso(x, y)); vista.calmo = calmo;
        }
        forma.battito?.(t, dt, stato.yaw, vista);
        liscio += ((forma.liscio || 0) - liscio) * Math.min(1, .08 * dt); gl.uniform1f(uLiscio, liscio);
        const at = Math.pow(.86, dt);
        for (let i = 0; i < N; i++) {
            const p = q[i], m = meta[i], ax = p.x, ay = p.y, az = p.z;
            o.x = m.x; o.y = m.y; o.z = m.z; o.c = m.c; o.s = m.s; o.scatto = false;
            if (forma.guida) {
                // la forma dice dov'è ognuna, istante per istante; il tocco del dito la sposta e lei ci torna
                forma.guida(t, i, p, m, o, vista);
                // dopo un colpo di dito la molla aspetta un attimo, come nelle altre forme: volano libere e poi tornano
                const tira = p.attesa > 0 ? 0 : p.k * 3 * dt; if (p.attesa > 0) p.attesa -= dt / 60;
                p.vx = (p.vx - p.ox * tira) * at; p.vy = (p.vy - p.oy * tira) * at; p.vz = (p.vz - p.oz * tira) * at;
                p.ox += p.vx * dt; p.oy += p.vy * dt; p.oz += p.vz * dt;
                p.x = o.x + p.ox; p.y = o.y + p.oy; p.z = o.z + p.oz;
            } else {
                forma.vivi?.(t, i, m, o);
                o.x *= stringi; o.y *= stringi; o.z *= stringi;
                if (p.attesa > 0) p.attesa -= dt / 60;
                else if (o.scatto || calmo) { p.x = o.x; p.y = o.y; p.z = o.z; p.vx = p.vy = p.vz = 0; }
                else {
                    p.vx += (o.x - p.x) * p.k * 3 * dt; p.vy += (o.y - p.y) * p.k * 3 * dt; p.vz += (o.z - p.z) * p.k * 3 * dt;
                }
                p.vx *= at; p.vy *= at; p.vz *= at;
                p.x += p.vx * dt + (trema ? (Math.random() - .5) * trema : 0); p.y += p.vy * dt + (trema ? (Math.random() - .5) * trema : 0); p.z += p.vz * dt;
            }
            // la velocità (al secondo): chi cambia forma in corsa non si ferma di colpo
            if (dt > .1) { const f = 60 / dt; p.mx = (p.x - ax) * f; p.my = (p.y - ay) * f; p.mz = (p.z - az) * f; }
            // una volta raccolta, il colore di `guida` è quello del punto in cui sta: va seguito da vicino o le trascina dietro
            const vira = forma.guida && forma.eta > .5 ? .45 : .12;
            p.c[0] += (o.c[0] - p.c[0]) * vira; p.c[1] += (o.c[1] - p.c[1]) * vira; p.c[2] += (o.c[2] - p.c[2]) * vira;
            p.s += (o.s - p.s) * .2;
            const rx = p.x * ca + p.z * sa, z0 = p.z * ca - p.x * sa, ry = p.y * ci - z0 * si, rz = z0 * ci + p.y * si, pr2 = 4 / (4 - rz);
            const sx = cx + rx * R * pr2; let sy = cy - ry * R * pr2;
            if (dentro) {
                const h = (i * .7548777) % 1, g = p.s * R * .025 * pr2 + 4 + 64 * h * (sy < H / 2 ? 1 : h), e = .2 + .75 * ((i * .5698403) % 1);
                if (sy < su + g) sy = su + g + campo * Math.tanh((su + g - sy) * e / campo);
                else if (sy > giu - g) sy = giu - g - campo * Math.tanh((sy - giu + g) * e / campo);
            }
            if (urto) {
                const dx = sx - urto.x, dy = sy - urto.y, d = Math.hypot(dx, dy) || 1;
                if (d < raggio) {
                    // spinta nel piano dello schermo e verso chi guarda, riportata nelle coordinate della forma
                    const f = (1 - d / raggio) * (.11 + Math.random() * .1), vx = dx / d * f, vy = -dy / d * f + .01, vz = f * (Math.random() * .9);
                    const uy = vy * ci + vz * si, u0 = vz * ci - vy * si;
                    p.vx += vx * ca - u0 * sa; p.vz += u0 * ca + vx * sa; p.vy += uy; p.attesa = .1 + Math.random() * .25;
                }
            }
            if (stato.dito && !forma.mani) { const dx = sx - stato.dito.x, dy = sy - stato.dito.y, d2 = dx * dx + dy * dy; if (d2 < 4900) { const d = Math.sqrt(d2) || 1, spinta = (1 - d / 70) * .016; p.vx += dx / d * spinta * ca; p.vz += dx / d * spinta * sa; p.vy -= dy / d * spinta; p.vz += spinta * .6 * ca; } }
            const j = i * 7;
            buf[j] = sx / W * 2 - 1; buf[j + 1] = 1 - sy / H * 2; buf[j + 2] = rz;
            buf[j + 3] = p.c[0]; buf[j + 4] = p.c[1]; buf[j + 5] = p.c[2];
            buf[j + 6] = Math.max(0, p.s * R * GRANA * pr2 * dpr);
        }
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        // le ombre morbide a terra, se la forma ne ha: [{x, y, r, a}] nelle sue misure
        if (forma.ombre?.length) {
            gl.uniform1f(uOmbra, 1); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.BLEND); gl.depthMask(false);
            for (const m of forma.ombre) {
                if (!(m.a > .004)) continue;
                [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([u, v], k) => { quad.set([(cx + (m.x + u * m.r) * R) / W * 2 - 1, 1 - (cy - (m.y + v * m.r * .2) * R) / H * 2, -3, u, v, m.a, 1], k * 7); });
                gl.bufferData(gl.ARRAY_BUFFER, quad, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            }
            gl.uniform1f(uOmbra, 0); gl.disable(gl.BLEND); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.depthMask(true);
        }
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
