import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './install'; // subito: l'evento di installazione arriva presto
import './index.css'; // Importiamo Tailwind e stili custom
import './looks/vetro.css'; // aspetto "Vetro": attivo solo con <html data-look="vetro">
import './looks/vetro-liquid.css'; // controlli Liquid Glass dell'aspetto "Vetro"
import './stile/stile.css'; // aspetto "Nuovo": attivo solo con <html data-look="nuovo">
import './looks/retro.css'; // aspetto "Retrò": attivo solo con <html data-look="retro">

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
