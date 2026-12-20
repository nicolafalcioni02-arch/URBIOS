import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import Installa from './ui/Installa.jsx';
import './patient.css';

// Da computer (mouse e finestra larga) l'app sta dentro un iPhone: un iframe di sé stessa, largo come il telefono,
// così misure, fogli e barre fisse si comportano come sul vero.
const daComputer = window.top === window && window.innerWidth > 700 && window.matchMedia('(pointer: fine)').matches;

function inTelefono() {
  document.documentElement.classList.add('pt-sim');
  const tel = document.createElement('div');
  tel.className = 'pt-iphone';
  const app = document.createElement('iframe');
  app.src = window.location.href;
  app.title = 'App paziente URBIOS';
  app.allow = 'camera; clipboard-read; clipboard-write; screen-wake-lock';
  tel.append(app);
  document.getElementById('root').append(tel);
}

if (window.top !== window) document.documentElement.classList.add('pt-nel-tel');

if (daComputer) inTelefono();
else ReactDOM.createRoot(document.getElementById('root')).render(<><App /><Installa /></>);

// Shell in cache per usare l'app senza rete (solo nella versione pubblicata).
if (import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
