import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import Installa from './ui/Installa.jsx';
import { Verticale } from './ui/Verticale.jsx';
import { Riparo } from './ui/Riparo.jsx';
import './patient.css';
import './retro.css'; // aspetto "Retrò": attivo solo con <html data-look="retro">
import './app.css'; // benvenuto, dieta e scheda nel dettaglio, tastiera
import './ui/mondo/mondo.css'; // le schermate a bollicine
import './ui/scambio.css'; // scambio col professionista: richiamo, invio, note, cambio
import './ui/casa.css'; // «Gira il telefono»
import './ui/ingresso.css'; // ingresso: frase segreta, informativa, installazione, guasti, cornice da computer
import { applySavedLook } from './aspetto.js';

// Da computer (mouse e finestra larga) l'app sta dentro un iPhone: un iframe di sé stessa, largo come il telefono,
// così misure, fogli e barre fisse si comportano come sul vero.
const daComputer = window.top === window && window.innerWidth > 700 && window.matchMedia('(pointer: fine)').matches;

function inTelefono() {
  document.documentElement.classList.add('pt-sim');
  const tel = document.createElement('div');
  tel.className = 'pt-iphone';
  const app = document.createElement('iframe');
  app.src = new URL('demo.html' + (/demo\.html$/.test(window.location.pathname) ? window.location.search : ''), window.location.href).href; // da computer si parte sempre dalla prova (con `?presenta` o `?figure`, se ci sono)
  app.title = 'App paziente URBIOS';
  app.allow = 'camera; clipboard-read; clipboard-write; screen-wake-lock';
  tel.append(app);

  // accanto al telefono: guardare com'è fatta (dati finti) oppure usarla davvero
  const scelta = document.createElement('nav');
  scelta.className = 'pt-scelta';
  const voci = [
    ['demo.html', 'Voglio solo vedere com’è fatta', 'Dati finti, niente viene salvato'],
    ['patient.html', 'Voglio usare davvero l’app', 'Inquadri il piano del tuo professionista'],
  ].map(([pagina, titolo, sotto]) => {
    const b = document.createElement('button');
    b.type = 'button';
    const t = document.createElement('b');
    t.textContent = titolo;
    const d = document.createElement('span');
    d.textContent = sotto;
    b.append(t, d);
    b.setAttribute('aria-pressed', String(pagina === 'demo.html'));
    b.onclick = () => {
      voci.forEach((v) => v.setAttribute('aria-pressed', String(v === b)));
      app.src = new URL(pagina, window.location.href).href;
    };
    return b;
  });
  const sito = document.createElement('a');
  sito.className = 'pt-al-sito';
  sito.href = import.meta.env.DEV ? 'http://localhost:5300/per-i-pazienti.html' : '../per-i-pazienti.html';
  sito.textContent = 'Torna al sito';
  scelta.append(...voci, sito);
  document.getElementById('root').append(scelta, tel);
}

// `demo.html?tocca=Pasti|Spesa`, solo nella prova e solo dentro il sito: apre l'app già su una schermata, toccando quei tasti in fila, poi avvisa la pagina
const passi = window.top !== window && /demo\.html$/.test(window.location.pathname) && new URLSearchParams(window.location.search).get('tocca');
if (passi || (window.top !== window && window.screen.width > 700)) document.documentElement.classList.add('pt-nel-tel');
if (!daComputer) applySavedLook();   // la cornice del computer resta com'è: l'aspetto vale dentro il telefono

if (daComputer) inTelefono();
else ReactDOM.createRoot(document.getElementById('root')).render(<><Riparo tutta><App /><Installa /></Riparo><Verticale /></>);
if (passi) import('./apriSu.js').then((m) => m.apriSu(passi));

// Shell in cache per usare l'app senza rete (solo nella versione pubblicata).
if (import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
