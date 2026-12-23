// Hacker mode — ciò che tocca il computer su richiesta di un comando: appunti, file scaricati, schermo intero.

// l'ultima risposta (o tutto lo schermo) come testo
export const testoDelloSchermo = (log, tutto) => (tutto ? log : log.slice(log.map((x) => x.tono).lastIndexOf('eco') + 1))
    .map((x) => (x.tono === 'eco' ? `> ${x.t}` : x.t)).filter(Boolean).join('\n');

export const scarica = ({ nome, tipo, fai }) => {
    const url = URL.createObjectURL(new Blob([fai()], { type: tipo }));
    Object.assign(document.createElement('a'), { href: url, download: nome }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const schermoIntero = (intero) => (intero ? document.documentElement.requestFullscreen?.() : document.fullscreenElement && document.exitFullscreen?.());
