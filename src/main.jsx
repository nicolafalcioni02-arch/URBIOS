import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css'; // Importiamo Tailwind e stili custom
import './stile/stile.css'; // stile dell'app (esclusi Laboratorio e Centro stampa)

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
