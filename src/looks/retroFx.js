// Effetti di Retrò: scintille dove si tocca e "bip" da vecchio computer. Nessuna libreria, nessun file audio.
const COLORS = ['#FF2DB8', '#2B2BD6', '#FFE81F', '#45E6EC', '#7BE04A'];

export const sparkle = (x, y) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < 8; i++) {
        const el = document.createElement('i');
        const a = (Math.PI * 2 * i) / 8;
        const d = 22 + Math.random() * 16;
        el.className = 'rd-spark';
        el.style.cssText = `left:${x}px;top:${y}px;background:${COLORS[i % COLORS.length]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px`;
        el.onanimationend = () => el.remove();
        document.body.appendChild(el);
    }
};

let ctx;
export const blip = () => {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = ctx || new Audio();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.setValueAtTime(780, t + 0.04);
    vol.gain.setValueAtTime(0.035, t);
    vol.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(vol).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
};
