import React, { useState } from 'react';

// Proposta di installazione sul telefono, alla prima apertura: va fatta PRIMA di collegarsi,
// perché su iPhone l'app installata ha un archivio separato da quello di Safari.
let prompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; });

const serve = () => window.top === window && window.innerWidth <= 700 && location.protocol.startsWith('http')
  && !/demo\.html$/.test(location.pathname)
  && !window.matchMedia('(display-mode: standalone)').matches && !navigator.standalone
  && !localStorage.getItem('urbios_pt_installa');

export default function Installa() {
  const [aperto, setAperto] = useState(serve);
  const [passi, setPassi] = useState(false);
  if (!aperto) return null;

  const chiudi = () => { localStorage.setItem('urbios_pt_installa', '1'); setAperto(false); };
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const installa = async () => {
    if (passi) return chiudi();
    if (!prompt) return setPassi(true);
    const p = prompt;
    prompt = null;
    await p.prompt();
    chiudi();
  };

  return (
    <div className="pt-inst" role="dialog" aria-modal="true" aria-labelledby="pt-inst-t">
      <div>
        <img src="./icon-192.png" alt="" width="88" height="88" />
        <h2 id="pt-inst-t">Installa URBIOS</h2>
        {passi ? (
          <ol>
            {iphone ? (
              <>
                <li><span>Tocca <b>Condividi</b>, il quadrato con la freccia. Se non c'è, apri il menu accanto all'indirizzo</span></li>
                <li><span>Scegli <b>Aggiungi alla schermata Home</b>. Se non c'è, tocca <b>Visualizza altro</b></span></li>
                <li><span>Tocca <b>Aggiungi</b> e apri URBIOS dalla sua icona</span></li>
              </>
            ) : (
              <>
                <li><span>Tocca i <b>tre puntini</b> in alto</span></li>
                <li><span>Scegli <b>Installa app</b> o <b>Aggiungi a schermata Home</b></span></li>
                <li><span>Apri URBIOS dalla sua icona</span></li>
              </>
            )}
          </ol>
        ) : (
          <p>La tua dieta e i tuoi allenamenti, sempre a un tocco.</p>
        )}
        <button type="button" className="si" onClick={installa}>{passi ? 'Ho capito' : 'Installa'}</button>
        <button type="button" className="no" onClick={chiudi}>Più tardi</button>
      </div>
    </div>
  );
}
