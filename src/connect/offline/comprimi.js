// Compressione deflate con un tetto alla dimensione aperta (SEC-18): un messaggio piccolo non può gonfiarsi senza limite.
const passa = async (bytes, flusso, max = Infinity) => {
    const lettore = new Blob([bytes]).stream().pipeThrough(flusso).getReader();
    const pezzi = [];
    let n = 0;
    for (;;) {
        const { done, value } = await lettore.read();
        if (done) break;
        if ((n += value.length) > max) { await lettore.cancel(); throw new Error('PIANO_TROPPO_GRANDE'); }
        pezzi.push(value);
    }
    const out = new Uint8Array(n);
    pezzi.reduce((i, p) => (out.set(p, i), i + p.length), 0);
    return out;
};

export const comprimi = (bytes) => passa(bytes, new CompressionStream('deflate-raw'));
export const espandi = (bytes, max) => passa(bytes, new DecompressionStream('deflate-raw'), max);
