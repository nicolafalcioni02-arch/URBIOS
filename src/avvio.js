// Avvio comune ai due programmi (main.jsx e lab/main.jsx): stili, tastiera del telefono, uso senza internet.
import { isIos } from './install'; // subito: l'evento di installazione arriva presto
import '@phosphor-icons/web/regular'; // icone: prima dei nostri stili, che le ritoccano
import '@phosphor-icons/web/thin';
import '@phosphor-icons/web/bold';
import '@phosphor-icons/web/fill';
import './index.css'; // Importiamo Tailwind e stili custom
import './looks/vetro.css'; // aspetto "Vetro": attivo solo con <html data-look="vetro">
import './looks/vetro-liquid.css'; // controlli Liquid Glass dell'aspetto "Vetro"
import './stile/stile.css'; // aspetto "Nuovo": attivo solo con <html data-look="nuovo">
import './looks/retro.css'; // aspetto "Retrò": attivo solo con <html data-look="retro">
import './looks/orizzontale.css'; // telefono coricato: per ultimo, vale per tutti gli aspetti

// Su iPhone «maximum-scale=1» ferma lo zoom che scatta toccando un campo con caratteri sotto i 16px (le due dita zoomano lo stesso).
// viewport-fit=cover sempre: i margini per la tacca li dà looks/orizzontale.css.
if (isIos()) document.querySelector('meta[name="viewport"]')?.setAttribute('content', 'width=device-width, initial-scale=1.0, viewport-fit=cover, maximum-scale=1');

// Toccando un numero lo si seleziona tutto: su iPhone il cursore finiva all'inizio e scrivendo 8 su 70 g usciva 870.
document.addEventListener('focusin', (e) => {
    const el = e.target;
    if (!el.matches?.('input[inputmode="decimal"], input[inputmode="numeric"], input[type="number"]')) return;
    // dopo il tocco, altrimenti iOS rimette il cursore dov'era il dito
    setTimeout(() => {
        if (document.activeElement === el) el.select();
    }, 50);
});

// Dal sito, dopo la prima apertura si apre anche senza internet (sw-programma.js). Il file unico aperto dal computer non ne ha bisogno.
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}
