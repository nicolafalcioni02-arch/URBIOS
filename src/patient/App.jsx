import React, { useEffect, useReducer, useRef, useState } from 'react';
import { idbKv } from '../connect/persist/kv.js';
import { hasVault, createPatientVault, apriTelefono, unlockPatientVault, startPatient, scordaTelefono } from './runtime.js';
import { Benvenuto } from './ui/Benvenuto.jsx';
import { Galleria } from './ui/mondo/figure/Galleria.jsx';
import { GalleriaMomenti } from './ui/GalleriaMomenti.jsx';
import { Consent } from './ui/Consent.jsx';
import { Passphrase, Dimenticata } from './ui/Passphrase.jsx';
import { Shell } from './ui/Shell.jsx';
import { Riparo, Guasto } from './ui/Riparo.jsx';
import { leggiPasso, segnaPasso } from './ui/ingresso.js';
import { Mondo } from './ui/mondo/Mondo.jsx';
import { createDemoRuntime } from './demo.js';
import { Backdrop } from './ui/bits.jsx';
import { useKeyboardInset } from '../hooks/useKeyboardInset.js';

const kv = idbKv('urbios-patient');
// Anteprima temporanea: con ?prova l'app si apre subito con dati finti (in memoria, nulla viene salvato né inviato)
const PROVA = typeof location !== 'undefined' && (/[?&]prova\b/.test(location.search) || /demo\.html$/.test(location.pathname));
const LONTANO = 5 * 60 * 1000;

// L'app aperta dall'icona (o una scheda lasciata aperta) resta in memoria per giorni senza ricaricarsi: restava la versione
// vecchia. Si guarda se il sito ne ha una nuova solo quando ricaricare non costa nulla: appena aperta, prima che la si tocchi,
// e tornandoci dopo più di 5 minuti. `chiudi()` salva e fa posto; se risponde false (allenamento in corso) si lascia stare.
const useVersioneNuova = (chiudi) => {
    const fn = useRef(null); fn.current = chiudi;
    useEffect(() => {
        if (!import.meta.env.PROD) return undefined;
        let via = Date.now(), toccata = false;
        const tocco = () => { toccata = true; };
        const controlla = async () => {
            if (!navigator.onLine) return;
            const mio = document.querySelector('script[type="module"][src]')?.getAttribute('src');
            if (!mio) return;
            toccata = false;
            try {
                const pagina = await (await fetch(window.location.pathname, { cache: 'no-cache' })).text();
                // una volta sola per versione: se qualcosa va storto non si ricarica all'infinito
                const nuovo = pagina.match(/src="([^"]*assets\/main-[^"]+\.js)"/)?.[1];
                if (!nuovo || nuovo === mio || sessionStorage.getItem('urbios_pt_nuova') === nuovo) return;
                if (toccata || document.visibilityState !== 'visible' || (await fn.current()) === false) return;
                sessionStorage.setItem('urbios_pt_nuova', nuovo);
                window.location.reload();
            } catch { /* senza rete si tiene quella che c'è */ }
        };
        const vista = () => { if (document.visibilityState !== 'visible') via = Date.now(); else if (Date.now() - via >= LONTANO) controlla(); };
        controlla();
        window.addEventListener('pointerdown', tocco, { passive: true });
        document.addEventListener('visibilitychange', vista);
        return () => { window.removeEventListener('pointerdown', tocco); document.removeEventListener('visibilitychange', vista); };
    }, []);
};

export default function App() {
    const [stage, setStage] = useState('boot'); // boot | welcome | consent | unlock (accessi di prima, con la passphrase) | main | demo | errore
    const [view, setView] = useState({ name: 'home' });
    const [rt, setRt] = useState(null);
    const [presenta, setPresenta] = useState(() => PROVA && /[?&]presenta\b/.test(window.location.search));   // `demo.html?presenta`: rivede il primo avvio
    const figure = PROVA && /[?&]figure\b/.test(window.location.search);   // `demo.html?figure`: le figure animate, una per una
    const momenti = PROVA && /[?&]momenti\b/.test(window.location.search);   // `demo.html?momenti`: i giochi di URBIOS
    const [, bump] = useReducer((x) => x + 1, 0);
    useKeyboardInset({ fermo: true });   // con la tastiera aperta le schermate si restringono a quello che si vede (app.css)
    const rtRef = useRef(null), inLive = useRef(false), chiusura = useRef(null);

    const open = async (master, c, passphrase) => {
        const r = await startPatient({ master, kv, consent: c, onChange: bump });
        // chi arriva da quando c'era la passphrase la scrive un'ultima volta: se ne ricava la chiave per riavere il diario già
        // mandato (non si salva mai la passphrase). Un piano letto nel frattempo entra solo dopo: le due scritture non si pestano
        if (passphrase) { const chiave = r.scambio.impostaRipristino(passphrase).catch(() => {}), importa = r.importa; r.importa = async (...a) => { await chiave; return importa(...a); }; }
        rtRef.current = r; setRt(r);
        // si entra sempre in Home: piano, messaggi e diario da recuperare si aprono da lì
        setView({ name: 'home' });
        setStage('main');
    };
    const avvio = useRef(false);
    useEffect(() => {
        if (avvio.current) return;
        avvio.current = true;
        if (PROVA) { setRt(createDemoRuntime({ onChange: bump })); setView({ name: 'home' }); setStage('demo'); return; }
        (async () => {
            if (!await hasVault(kv)) { setStage(leggiPasso() === 'consenso' ? 'consent' : 'welcome'); return; }
            const m = await apriTelefono(kv);
            if (m) await open(m); else setStage('unlock');
        })().catch(() => setStage('errore'));
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    // si chiude DOPO che le schermate si sono smontate: le bozze aperte (una nota) fanno in tempo a salvarsi
    useEffect(() => (rt?.stop ? () => { chiusura.current = Promise.resolve(rt.stop()).catch(() => {}); } : undefined), [rt]);
    useVersioneNuova(async () => {
        if (inLive.current || rtRef.current?.status().nonSalvato) return false;   // ciò che è solo in memoria andrebbe perso
        if (!rtRef.current) return true;
        setStage('boot'); setRt(null);
        await new Promise((r) => setTimeout(r, 100));
        await chiusura.current;
        return true;
    });
    const comincia = async (c) => { try { const v = await createPatientVault(kv, c); segnaPasso(''); await open(v.master, v.consent); } catch { setStage('errore'); } };

    if (stage === 'boot') return <div className="pt-app pt-boot" />;
    const inMano = (stage === 'main' || stage === 'demo') && !!rt;
    return (
        <main className="pt-app">
            <Backdrop light={presenta || figure || momenti || (stage !== 'main' && stage !== 'demo')} />
            <Mondo>
            {stage === 'errore' && <Guasto testo="Non riesco a leggere i dati. Riprova. Se non basta, chiudi l’app e riaprila." onRiprova={() => window.location.reload()} />}
            {/* chi chiude a metà riprende da dove era (il consenso però si richiede) */}
            {stage === 'welcome' && <Benvenuto da={PROVA ? '' : leggiPasso()} onPasso={PROVA ? undefined : segnaPasso} onStart={() => { if (!PROVA) segnaPasso('consenso'); setStage('consent'); }} />}
            {stage === 'consent' && <Consent onContinue={comincia} />}
            {stage === 'unlock' && view.name !== 'forgot' && <Passphrase onSubmit={async (p, congedo) => { const m = await unlockPatientVault(kv, p); await congedo(); await open(m, undefined, p); }}
                onForgot={() => setView({ name: 'forgot' })} />}
            {stage === 'unlock' && view.name === 'forgot' && <Dimenticata onRiprova={() => setView({ name: 'home' })}
                onCancella={async () => { for (const k of ['vault', 'identity', 'state', 'anchor']) await kv.delete(k); scordaTelefono(); setView({ name: 'home' }); setStage('welcome'); }} />}
            {inMano && figure && <Galleria />}
            {inMano && momenti && <GalleriaMomenti />}
            {inMano && !figure && !momenti && presenta && <Benvenuto onStart={() => setPresenta(false)} />}
            {inMano && !figure && !momenti && !presenta && <Riparo key={view.name} onTogli={rt.togliPiani ? async () => { await rt.togliPiani(); setView({ name: 'home' }); bump(); } : null}>
                <Shell rt={rt} onLive={(x) => { inLive.current = x; }}
                    onForget={stage === 'demo' ? () => { setRt(null); setStage('welcome'); } : async () => { await rt.forgetAll(); scordaTelefono(); rtRef.current = null; setRt(null); setStage('welcome'); }} />
            </Riparo>}
            </Mondo>
            {inMano && rt.status().nonSalvato && <p className="in-nonsalvato" role="alert">Non riesco a salvare. Libera un po’ di spazio sul telefono. <button type="button" onClick={() => rt.log.update(() => {})}>Riprova</button></p>}
        </main>
    );
}
