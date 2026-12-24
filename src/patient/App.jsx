import React, { useEffect, useReducer, useRef, useState } from 'react';
import { idbKv } from '../connect/persist/kv.js';
import { hasVault, createPatientVault, unlockPatientVault, startPatient } from './runtime.js';
import { Benvenuto } from './ui/Benvenuto.jsx';
import { Consent } from './ui/Consent.jsx';
import { Passphrase } from './ui/Passphrase.jsx';
import { Pair } from './ui/Pair.jsx';
import { Shell } from './ui/Shell.jsx';
import { Mondo } from './ui/mondo/Mondo.jsx';
import { createDemoRuntime } from './demo.js';
import { Note, Backdrop } from './ui/bits.jsx';
import { setNome } from './ui/nome.js';
import { useKeyboardInset } from '../hooks/useKeyboardInset.js';

const kv = idbKv('urbios-patient');
// Anteprima temporanea: con ?prova l'app si apre subito con dati finti (in memoria, nulla viene salvato né inviato)
const PROVA = typeof location !== 'undefined' && (/[?&]prova\b/.test(location.search) || /demo\.html$/.test(location.pathname));
const IDLE_MS = 5 * 60 * 1000;

// Blocco per inattività: si azzera SOLO con azioni dell'utente (non con sincronizzazioni o timer) e si ricontrolla al ritorno in primo piano.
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

    useEffect(() => { if (PROVA) { setRt(createDemoRuntime({ onChange: bump })); setView({ name: 'home' }); setStage('demo'); return; } hasVault(kv).then((v) => setStage(v ? 'unlock' : 'welcome')).catch(() => setStage('consent')); }, []);
    const open = async (master, c) => {
        const r = await startPatient({ master, kv, consent: c, onChange: bump });
        rtRef.current = r; setRt(r);
        setView({ name: r.status().linked || r.docs.list().length ? 'home' : 'pair' });   // senza piani si parte da «Inquadra il piano»
        setStage('main');
        r.sync();
    };
    const lock = () => { if (stage === 'demo') { setRt(null); setStage('welcome'); return; } if (rtRef.current) rtRef.current.stop(); rtRef.current = null; setRt(null); setStage('unlock'); };
    useIdleLock(stage === 'main', lock);
    // tornando sull'app si controlla subito, senza aspettare il giro dei 30 secondi
    useEffect(() => {
        if (stage !== 'main' || !rt) return undefined;
        const vis = () => { if (document.visibilityState === 'visible') rt.sync().then(bump); };
        document.addEventListener('visibilitychange', vis);
        return () => document.removeEventListener('visibilitychange', vis);
    }, [stage, rt]);

    if (stage === 'boot') return <div className="pt-app pt-boot" />;
    // l'arrivo del piano è una schermata di accesso anche quando la cassaforte è già aperta: sfondo chiaro come le altre
    const pairing = stage === 'main' && !!rt && view.name === 'pair';
    return (
        <main className="pt-app">
            <Backdrop light={pairing || (stage !== 'main' && stage !== 'demo')} />
            <Mondo>
            {stage === 'demo' && rt && <><Shell rt={rt} onRefresh={() => {}} onReconnect={() => {}} onLock={lock} onForget={lock} /></>}
            {stage === 'welcome' && <Benvenuto onStart={() => setStage('consent')} />}
            {stage === 'consent' && <Consent onContinue={(c) => { setConsent(c); setStage('setup'); }} />}
            {stage === 'setup' && <Passphrase mode="setup" onSubmit={async (p) => { const v = await createPatientVault(kv, p, consent); await open(v.master, v.consent); }} />}
            {stage === 'unlock' && <Passphrase mode="unlock" onSubmit={async (p) => open(await unlockPatientVault(kv, p))}
                onForgot={() => setView({ name: 'forgot' })} />}
            {stage === 'unlock' && view.name === 'forgot' && (
                <Note tone="warn">Senza la passphrase i dati non si possono recuperare. Puoi cancellare questa app e riprendere il piano dal foglio con i QR o dal messaggio del professionista.
                    <div className="pt-btns"><button type="button" className="pt-btn danger" onClick={async () => { resume.current = null; for (const k of ['vault', 'identity', 'state', 'anchor']) await kv.delete(k); setNome(''); setView({ name: 'home' }); setStage('welcome'); }}>Cancella e ricomincia</button></div></Note>
            )}
            {stage === 'main' && rt && (pairing ? <Pair rt={rt} onDone={() => { setView({ name: 'home' }); bump(); }} onCancel={rt.status().linked || rt.docs.list().length ? () => setView({ name: 'home' }) : null} /> : (
                <Shell rt={rt} initial={resume.current} onWhere={(x) => { resume.current = x; }} onRefresh={() => rt.sync().then(bump)} onReconnect={() => setView({ name: 'pair' })} onLock={lock} onForget={async () => { resume.current = null; await rt.forgetAll(); setNome(''); rtRef.current = null; setRt(null); setStage('welcome'); }} />
            ))}
            </Mondo>
        </main>
    );
}
