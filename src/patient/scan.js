// Lettura del QR con la fotocamera (jsQR, tutto sul dispositivo: nessuna immagine esce). Ritorna una funzione stop().
// `onRead(testo, byte)` a ogni QR diverso da quello appena letto; se restituisce true la fotocamera si spegne.
import jsQR from 'jsqr';

export const startScan = async (video, onRead) => {
    // i QR stampati col piano sono fitti: serve più risoluzione di quella di serie
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false });
    try {
        video.srcObject = stream;
        video.setAttribute('playsinline', 'true');
        await video.play();
    } catch (e) { stream.getTracks().forEach((t) => t.stop()); throw e; }   // mai lasciare la fotocamera accesa
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
    let stopped = false, timer = null, visto = null;
    const stop = () => { stopped = true; clearTimeout(timer); stream.getTracks().forEach((t) => t.stop()); video.srcObject = null; };
    const tick = () => {
        if (stopped) return;
        if (video.videoWidth) {
            const k = Math.min(1, 960 / Math.max(video.videoWidth, video.videoHeight)), w = Math.round(video.videoWidth * k), h = Math.round(video.videoHeight * k);
            canvas.width = w; canvas.height = h;
            ctx.drawImage(video, 0, 0, w, h);
            const code = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'attemptBoth' });
            const chiave = code && String(code.binaryData);
            if (chiave && chiave !== visto) {
                visto = chiave;
                if (onRead(code.data, Uint8Array.from(code.binaryData))) { stop(); return; }
            }
        }
        timer = setTimeout(tick, 150);
    };
    tick();
    return stop;
};
