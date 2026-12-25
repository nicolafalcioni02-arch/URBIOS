import React, { useState } from 'react';
import { InstallaIphone } from '../../views/InstallaIphone.jsx';
import { Sfondo } from '../../views/ProfileSetupPhone.jsx';
import { AuthShell } from './bits.jsx';
import { browser } from './ingresso.js';

// Proposta di installazione sul telefono, alla prima apertura: va fatta PRIMA di aggiungere il piano,
// perché su iPhone l'app installata ha un archivio separato da quello di Safari.
let prompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; });

// '1' = si usa da qui, non si chiede più · 'attesa' = su iPhone la guida è finita e si aspetta che apra l'icona:
// riaprendo Safari si ritrova quella schermata, mai «Iniziamo» (comincerebbe un diario che l'app nella Home non vede)
const K = 'urbios_pt_installa';
const segna = (v) => { try { localStorage.setItem(K, v); } catch { /* lo richiederà */ } };
const letto = () => { try { return localStorage.getItem(K); } catch { return null; } };
const serve = () => window.top === window && window.innerWidth <= 700 && location.protocol.startsWith('http')
  && !/demo\.html$/.test(location.pathname)
  && !window.matchMedia('(display-mode: standalone)').matches && !navigator.standalone
  && letto() !== '1';

const Icona = () => <img className="in-icona" src="./icon-192.png" alt="" width="132" height="132" />;
const Velo = ({ titolo, children }) => (
  <div className="in-velo" role="dialog" aria-modal="true" aria-label={titolo}>
    <Sfondo step={0} />
    <AuthShell title={titolo} arte={<Icona />}><div className="in-f">{children}</div></AuthShell>
  </div>
);

export default function Installa() {
  const [aperto, setAperto] = useState(serve);
  const { iphone, interno } = browser(navigator.userAgent), prima = interno ? 'interno' : 'guida';
  const [vista, setVista] = useState(() => (!interno && iphone && letto() === 'attesa' ? 'attesa' : prima)); // interno | guida | passi | attesa | resto
  const [copiato, setCopiato] = useState(null);
  if (!aperto) return null;

  const chiudi = () => { segna('1'); setAperto(false); window.dispatchEvent(new Event('urbios:installa-chiusa')); };
  const attendi = () => { segna(iphone ? 'attesa' : '1'); setVista('attesa'); };
  const indirizzo = location.origin + location.pathname;
  const copia = async () => { try { await navigator.clipboard.writeText(indirizzo); setCopiato(true); } catch { setCopiato(false); } };

  if (vista === 'interno') return (
    <Velo titolo={`Apri questa pagina in ${iphone ? 'Safari' : 'Chrome'}`}>
      <p className="in-aiuto is-lungo" role="status">{copiato === null ? 'Da qui non si riesce a metterla nella schermata Home.'
        : copiato ? `Copiato! Ora incollalo in ${iphone ? 'Safari' : 'Chrome'}.` : <>Scrivi questo indirizzo: <b className="in-link">{indirizzo}</b></>}</p>
      <button type="button" className="pt-cta" onClick={copia}>Copia l’indirizzo</button>
      <button type="button" className="in-altro" onClick={() => setVista('resto')}>Non ci riesco</button>
    </Velo>
  );
  if (vista === 'attesa') return (
    <Velo titolo="Ora apri URBIOS dalla sua icona">
      <p className="in-aiuto is-lungo">È nella schermata Home del telefono.</p>
      {iphone ? (<>
        <button type="button" className="in-altro" onClick={() => setVista('guida')}>Fammi rivedere come</button>
        <button type="button" className="in-altro" onClick={() => setVista('resto')}>Non ci riesco</button>
      </>) : <button type="button" className="in-altro" onClick={chiudi}>Continuo qui</button>}
    </Velo>
  );
  // chi non riesce a installare può usarla da qui, sapendo cosa cambia (Safari svuota i siti che non si aprono da giorni)
  if (vista === 'resto') return (
    <Velo titolo="Vuoi usarla da qui?">
      <p className="in-aiuto is-lungo">Funziona, ma quello che scrivi resta in questa pagina. Se poi la metti nella schermata Home, lì si <b>ricomincia da capo</b>. E se non apri la pagina per giorni, il telefono può cancellare tutto.</p>
      <button type="button" className="pt-cta" onClick={() => setVista(prima)}>Riprovo a installarla</button>
      <button type="button" className="in-altro" onClick={chiudi}>Sì, la uso da qui</button>
    </Velo>
  );
  // la guida è la stessa del professionista e chiama `onClose` in due casi: da «Continua nel browser» arriva il clic, da «Ho capito» niente
  if (iphone) return <InstallaIphone onClose={(e) => (e?.type === 'click' ? setVista('resto') : attendi())} />;

  const passi = vista === 'passi';
  const installa = async () => {
    if (passi) return attendi();
    if (!prompt) return setVista('passi');
    const p = prompt;
    prompt = null;
    try {
      await p.prompt();
      const { outcome } = await p.userChoice;
      if (outcome === 'accepted') attendi(); else chiudi();
    } catch { setVista('passi'); }   // il browser non la apre: si fa a mano
  };

  return (
    <Velo titolo="Portami nella schermata Home">
      {passi ? (
        <ol className="in-passi">
          <li><span>Apri il <b>menù</b> del browser: tre puntini o tre righe</span></li>
          <li><span>Scegli <b>Installa app</b> o <b>Aggiungi a schermata Home</b></span></li>
          <li><span>Apri URBIOS dalla sua icona</span></li>
        </ol>
      ) : <p className="in-aiuto is-lungo">La tua dieta e i tuoi allenamenti, sempre a un tocco.</p>}
      <button type="button" className="pt-cta" onClick={installa}>{passi ? 'Ho capito' : 'Installa'}</button>
      <button type="button" className="in-altro" onClick={chiudi}>Più tardi</button>
    </Velo>
  );
}
