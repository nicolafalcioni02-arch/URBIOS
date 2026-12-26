import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { StartScreen } from './views/start/StartScreen';
import { WelcomeView } from './views/WelcomeView';
import { ProfessionalSuite } from './views/ProfessionalSuite';
import { ProfileSetup, needsProfile } from './views/ProfileSetup';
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
// (vedi src/storage/). Qui si decide solo quale schermata mostrare. Il Laboratorio è un programma a parte: src/lab/LabApp.jsx.
const AppShell = () => {
    const a = useArchive();
    useKeyboardInset();
    useLook(a.db, a.status === 'open');
    const colore = coloreOf(a.status === 'open' ? a.db : null);
    useEffect(() => { applyColore(colore); }, [colore]);
    const [welcomeDone, setWelcomeDone] = useState(false);
    const finishWelcome = useCallback(() => setWelcomeDone(true), []);

    useLayoutEffect(() => { if (a.status !== 'open') setWelcomeDone(false); }, [a.status]);

    let content = null;
    if (!a.ready) content = <div className="h-screen" style={{ background: "var(--paper)" }} />;
    else if (a.status !== 'open') content = <StartScreen />;
    else if (needsProfile(a.db)) content = <ProfileSetup data={a.db} onUpdateDb={a.setDb} />;
    else if (!welcomeDone) content = <WelcomeView data={a.db} onComplete={finishWelcome} />;
    else if (lookOf(a.db) === 'terminale') content = <Terminale db={a.db} onUpdateDb={a.setDb} onExit={a.openExitDialog} />;
    else if (lookOf(a.db) === 'rotta') content = <Rotta db={a.db} onUpdateDb={a.setDb} onExit={a.openExitDialog} />;
    else
        content = (
            <div className="h-screen overflow-hidden">
                <ProfessionalSuite data={a.db} onUpdateDb={a.setDb} />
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
            {a.status === 'open' && welcomeDone && lookOf(a.db) !== 'terminale' && <ArchiveStatusChip />}
            {a.status === 'open' && <SaveReminder />}
            {a.status === 'open' && welcomeDone && lookOf(a.db) === 'retro' && <RetroDesk db={a.db} onUpdateDb={a.setDb} />}
        </>
    );
};

const App = () => (
    <ArchiveProvider>
        <AppShell />
    </ArchiveProvider>
);

export default App;
