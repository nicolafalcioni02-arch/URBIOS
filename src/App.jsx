import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { StartScreen } from './views/start/StartScreen';
import { WelcomeView } from './views/WelcomeView';
import { ProfessionalSuite } from './views/ProfessionalSuite';
import { ModeSelect } from './views/ModeSelect';
import { ProfileSetup, needsProfile } from './views/ProfileSetup';
import { Lab } from './lab/Lab';
import { ArchiveProvider, useArchive } from './storage/ArchiveProvider';
import { RecoveryCodeModal } from './components/archive/RecoveryCodeModal';
import { ExitDialog } from './components/archive/ExitDialog';
import { SaveReminder } from './components/archive/SaveReminder';
import { FolderNotice } from './components/archive/FolderNotice';
import { PhoneSync } from './components/archive/PhoneSync';
import { ArchiveStatusChip } from './components/archive/ArchiveStatusChip';
import { useKeyboardInset } from './hooks/useKeyboardInset';
import { useLook } from './looks/useLook';
import { applyColore, coloreOf } from './stile/colore';
import { lookOf } from './looks/looks';
import { Rotta } from './rotta/Rotta';
import { Terminale } from './terminale/Terminale';
import { RetroDesk } from './looks/RetroDesk';

// Il database NON è più salvato in chiaro nel browser: vive in memoria e nel file archivio dell'utente
// (vedi src/storage/). Qui si decide solo quale schermata mostrare.
const AppShell = () => {
    const a = useArchive();
    useKeyboardInset();
    useLook(a.db, a.status === 'open');
    const colore = coloreOf(a.status === 'open' ? a.db : null);
    useEffect(() => { applyColore(colore); }, [colore]);
    const [welcomeDone, setWelcomeDone] = useState(false);
    const [mode, setMode] = useState(null); // null = scelta area | 'lab' | 'sport'
    const finishWelcome = useCallback(() => setWelcomeDone(true), []);

    // il Laboratorio resta fuori dall'aspetto Nuovo
    useEffect(() => {
        if (mode === 'lab') document.documentElement.dataset.area = 'lab';
        else delete document.documentElement.dataset.area;
    }, [mode]);

    // l'ultima area scelta si ricorda: riaprendo, dopo il saluto, si entra lì senza scelta
    useLayoutEffect(() => {
        if (a.status !== 'open') { setWelcomeDone(false); setMode(null); return; }
        const area = localStorage.getItem('urbios_area');
        if (area === 'lab' || area === 'sport') setMode(area);
    }, [a.status]);
    const scegliArea = useCallback((id) => { localStorage.setItem('urbios_area', id); setMode(id); }, []);

    let content = null;
    if (!a.ready) content = <div className="h-screen" style={{ background: "var(--paper)" }} />;
    else if (a.status !== 'open') content = <StartScreen />;
    else if (needsProfile(a.db)) content = <ProfileSetup data={a.db} onUpdateDb={a.setDb} />;
    else if (!welcomeDone) content = <WelcomeView data={a.db} onComplete={finishWelcome} />;
    else if (!mode) content = <ModeSelect data={a.db} onSelect={scegliArea} onExit={a.openExitDialog} />;
    else if (mode === 'lab')
        content = (
            <div className="h-screen overflow-hidden">
                <Lab db={a.db} onUpdateDb={a.setDb} onBack={() => setMode(null)} />
            </div>
        );
    else if (mode !== 'rotta' && lookOf(a.db) === 'terminale') content = <Terminale db={a.db} onUpdateDb={a.setDb} onSwitchArea={() => setMode(null)} onExit={a.openExitDialog} />;
    else if (lookOf(a.db) === 'rotta') content = <Rotta db={a.db} onUpdateDb={a.setDb} onSwitchArea={() => setMode(null)} onExit={a.openExitDialog} />;
    else
        content = (
            <div className="h-screen overflow-hidden">
                <ProfessionalSuite data={a.db} onUpdateDb={a.setDb} onSwitchArea={() => setMode(null)} />
            </div>
        );

    return (
        <>
            <React.Fragment key={a.mergeEpoch}>{content}</React.Fragment>
            {a.pendingRecoveryCode && <RecoveryCodeModal code={a.pendingRecoveryCode} onConfirm={a.acknowledgeRecoveryCode} />}
            {a.status === 'open' && <FolderNotice />}
            {a.status === 'open' && a.phone.screen && <PhoneSync />}
            {a.exitDialogOpen && a.status === 'open' && <ExitDialog />}
            {/* Hacker mode ha il suo "salva" in testata: la pastiglia coprirebbe la riga dei comandi */}
            {a.status === 'open' && welcomeDone && mode !== 'lab' && !(mode && mode !== 'rotta' && lookOf(a.db) === 'terminale') && <ArchiveStatusChip />}
            {a.status === 'open' && <SaveReminder />}
            {a.status === 'open' && welcomeDone && mode !== 'rotta' && lookOf(a.db) === 'retro' && <RetroDesk db={a.db} onUpdateDb={a.setDb} />}
        </>
    );
};

const App = () => (
    <ArchiveProvider>
        <AppShell />
    </ArchiveProvider>
);

export default App;
