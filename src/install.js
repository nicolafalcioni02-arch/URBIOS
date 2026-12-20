// Installazione sul computer. Chrome ed Edge danno l'evento presto: va catturato subito, prima che React sia pronto.
// La scheda dell'app si collega da qui (e non in index.html) perché la build a file unico non la incorpori.
let prompt = null;
const listeners = new Set();
if (location.protocol.startsWith('http')) {
    document.head.insertAdjacentHTML('beforeend', '<link rel="manifest" href="./app.webmanifest">');
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; listeners.forEach((f) => f()); });
}

export const canInstall = () => location.protocol.startsWith('http') && !window.matchMedia('(display-mode: standalone)').matches;
export const onInstallReady = (f) => { listeners.add(f); return () => listeners.delete(f); };

// true = si è aperta la finestra del browser; false = servono le istruzioni a mano
export const install = async () => {
    if (!prompt) return false;
    const p = prompt;
    prompt = null;
    await p.prompt();
    return true;
};

export const howTo = () => {
    const ua = navigator.userAgent;
    if (/Edg\//.test(ua)) return 'Apri il menù con i tre puntini in alto a destra, poi App, poi "Installa questo sito come app".';
    if (/Chrome\//.test(ua)) return 'Premi l’icona con lo schermo e la freccia a destra dell’indirizzo. Se non c’è: tre puntini, "Trasmetti, salva e condividi", "Installa pagina come app".';
    if (/Safari\//.test(ua)) return 'Nella barra in alto del Mac apri File, poi "Aggiungi al Dock".';
    return 'Questo browser non installa i siti: apri URBIOS con Chrome, Edge o Safari.';
};
