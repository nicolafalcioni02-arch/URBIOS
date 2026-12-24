import React, { useEffect, useReducer, useRef, useState } from 'react';
import { idbKv } from '../connect/persist/kv.js';
import { hasVault, createPatientVault, unlockPatientVault, startPatient } from './runtime.js';
import { Benvenuto } from './ui/Benvenuto.jsx';
import { Consent } from './ui/Consent.jsx';
import { Passphrase } from './ui/Passphrase.jsx';
import { Pair } from './ui/Pair.jsx';
import { Recupero } from './ui/Recupero.jsx';
import { Shell } from './ui/Shell.jsx';
import { Riparo } from './ui/Riparo.jsx';
import { Mondo } from './ui/mondo/Mondo.jsx';
import { createDemoRuntime } from './demo.js';
import { Note, Backdrop } from './ui/bits.jsx';
import { setNome } from './ui/nome.js';
import { useKeyboardInset } from '../hooks/useKeyboardInset.js';

const kv = idbKv('urbios-patient');
// Anteprima temporanea: con ?prova l'app si apre subito con dati finti (in memoria, nulla viene salvato né inviato)
const PROVA = typeof location !== 'undefined' && (/[?&]prova\b/.test(location.search) || /demo\.html$/.test(location.pathname));
const IDLE_MS = 5 * 60 * 1000;

// Blocco per inattività: si azzera SOLO con azioni dell'utente (non con i timer) e si ricontrolla al ritorno in primo piano.
const useIdleLock = (active, onLock) => {
    useEffect(() => {
        if (!active) return undefined;
        let last = Date.now();
        const bump = () => { last = Date.now(); };
        const check = () => { if (Date.now() - last >= IDLE_MS) onLock(); };
        const evs = ['pointerdown', 'keydown', 'touchstart'];
        evs.forEach((e) => window.addEventListener(e, bump, { passive: true }));
        const iv = setInterval(check, 5000);
        const vis = () => { if (document.visibilityState === 'visible') check(); };
        document.addEventListener('visibilitychange', vis);
        return () => { evs.forEach((e) => window.removeEventListener(e, bump)); clearInterval(iv); document.removeEventListener('visibilitychange', vis); };
    }, [active]);
};

export default function App() {
    const [stage, setStage] = useState('boot'); // boot | consent | setup | unlock | main | forgotten
    const [view, setView] = useState({ name: 'home' });
    const [rt, setRt] = useState(null);
    const [consent, setConsent] = useState(null);
    const [, bump] = useReducer((x) => x + 1, 0);
    useKeyboardInset();   // con la tastiera aperta i fogli si restringono a quello che si vede (app.css)
    const rtRef = useRef(null), resume = useRef(null);   // dove eri (solo in memoria, mai salvato): serve a rientrare in Live dopo il blocco

    useEffect(() => { if (PROVA) { setRt(createDemoRuntime({ onChange: bump })); setView({ name: 'home' }); setStage('demo'); return; } hasVault(kv).then((v) => setStage(v ? 'unlock' : 'welcome')).catch(() => setStage('errore')); }, []);
    // si chiude DOPO che le schermate si sono smontate: le bozze aperte (una nota) fanno in tempo a salvarsi
    useEffect(() => (rt?.stop ? () => { Promise.resolve(rt.stop()).catch(() => {}); } : undefined), [rt]);
    const casa = () => { setView({ name: 'home' }); bump(); };
    const open = async (master, c, passphrase) => {
        const r = await startPatient({ master, kv, consent: c, onChange: bump });
        // la chiave per riavere il diario si ricava ora, con la passphrase sotto mano (non si salva mai): non si aspetta,
        // ma un piano letto nel frattempo entra solo dopo, così le due scritture non si pestano
        const chiave = r.scambio.impostaRipristino(passphrase).catch(() => {}), importa = r.importa;
        r.importa = async (...a) => { await chiave; return importa(...a); };
        rtRef.current = r; setRt(r);
        // un diario lasciato da recuperare si ripropone; senza piani si parte da «Inquadra il piano»
        setView({ name: r.scambio.stato().ripristinoInAttesa ? 'recupero' : r.docs.list().length ? 'home' : 'pair' });
        setStage('main');
    };
    const lock = () => { if (stage === 'demo') { setRt(null); setStage('welcome'); return; } rtRef.current = null; setRt(null); setStage('unlock'); };
    useIdleLock(stage === 'main', lock);

    if (stage === 'boot') return <div className="pt-app pt-boot" />;
    // l'arrivo del piano è una schermata di accesso anche quando la cassaforte è già aperta: sfondo chiaro come le altre
    const inMano = (stage === 'main' || stage === 'demo') && !!rt;
    const pairing = inMano && (view.name === 'pair' || view.name === 'recupero');
    return (
        <main className="pt-app">
            <Backdrop light={pairing || (stage !== 'main' && stage !== 'demo')} />
            <Mondo>
            {stage === 'errore' && <Note tone="warn">Non riesco a leggere i dati di questa app. Chiudila del tutto e riaprila.
                <div className="pt-btns"><button type="button" className="pt-btn" onClick={() => window.location.reload()}>Riprova</button></div></Note>}
            {stage === 'welcome' && <Benvenuto onStart={() => setStage('consent')} />}
            {stage === 'consent' && <Consent onContinue={(c) => { setConsent(c); setStage('setup'); }} />}
            {stage === 'setup' && <Passphrase mode="setup" onSubmit={async (p) => { const v = await createPatientVault(kv, p, consent); await open(v.master, v.consent, p); }} />}
            {stage === 'unlock' && <Passphrase mode="unlock" onSubmit={async (p) => open(await unlockPatientVault(kv, p), undefined, p)}
                onForgot={() => setView({ name: 'forgot' })} />}
            {stage === 'unlock' && view.name === 'forgot' && (
                <Note tone="warn">Senza la passphrase i dati non si possono recuperare. Puoi cancellare questa app e riprendere il piano dal foglio con i QR o dal messaggio del professionista.
                    <div className="pt-btns"><button type="button" className="pt-btn danger" onClick={async () => { resume.current = null; for (const k of ['vault', 'identity', 'state', 'anchor']) await kv.delete(k); setNome(''); setView({ name: 'home' }); setStage('welcome'); }}>Cancella e ricomincia</button></div></Note>
            )}
            {inMano && <Riparo key={view.name} onTogli={rt.togliPiani ? async () => { await rt.togliPiani(); resume.current = null; setView({ name: 'pair' }); bump(); } : null}>{view.name === 'recupero' ? <Recupero rt={rt} onDone={casa} />
                : view.name === 'pair' ? <Pair rt={rt} subito={view.subito} onDone={casa} onCancel={rt.docs.list().length ? casa : null} />
                    : <Shell rt={rt} initial={resume.current} onWhere={(x) => { resume.current = x; }} onAggiungi={() => setView({ name: 'pair', subito: true })} onRecupera={() => setView({ name: 'recupero' })} onLock={lock}
                        onForget={stage === 'demo' ? lock : async () => { resume.current = null; await rt.forgetAll(); setNome(''); rtRef.current = null; setRt(null); setStage('welcome'); }} />}</Riparo>}
            </Mondo>
        </main>
    );
}
