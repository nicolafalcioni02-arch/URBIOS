import React, { useCallback, useEffect, useState } from 'react';
import { StartScreen } from '../views/start/StartScreen';
import { WelcomeView } from '../views/WelcomeView';
import { ProfileSetup, needsProfile } from '../views/ProfileSetup';
import { ArchiveProvider, useArchive } from '../storage/ArchiveProvider';
import { RecoveryCodeModal } from '../components/archive/RecoveryCodeModal';
import { ExitDialog } from '../components/archive/ExitDialog';
import { SaveReminder } from '../components/archive/SaveReminder';
import { FolderNotice } from '../components/archive/FolderNotice';
import { PhoneSync } from '../components/archive/PhoneSync';
import { useKeyboardInset } from '../hooks/useKeyboardInset';
import { useLook } from '../looks/useLook';
import { Lab } from './Lab';

// Il Laboratorio è un programma a sé (laboratorio.html): stesso avvio e stesso archivio cifrabile di URBIOS, ma cartella e file suoi (src/programma.js).
const Guscio = () => {
    const a = useArchive();
    const aperto = a.status === 'open';
    useKeyboardInset();
    useLook(a.db, aperto);
    const [salutato, setSalutato] = useState(false);
    const finito = useCallback(() => setSalutato(true), []);
    useEffect(() => { if (!aperto) setSalutato(false); }, [aperto]);
    const dentro = aperto && salutato && !needsProfile(a.db);

    // il Laboratorio resta fuori dall'aspetto Nuovo
    useEffect(() => {
        if (dentro) document.documentElement.dataset.area = 'lab';
        else delete document.documentElement.dataset.area;
    }, [dentro]);

    let content;
    if (!a.ready) content = <div className="h-screen" style={{ background: 'var(--paper)' }} />;
    else if (!aperto) content = <StartScreen />;
    else if (needsProfile(a.db)) content = <ProfileSetup data={a.db} onUpdateDb={a.setDb} />;
    else if (!salutato) content = <WelcomeView data={a.db} onComplete={finito} />;
    else content = <div className="h-screen overflow-hidden"><Lab db={a.db} onUpdateDb={a.setDb} onBack={a.openExitDialog} /></div>;

    return (
        <>
            <React.Fragment key={a.mergeEpoch}>{content}</React.Fragment>
            {a.pendingRecoveryCode && <RecoveryCodeModal code={a.pendingRecoveryCode} onConfirm={a.acknowledgeRecoveryCode} />}
            {aperto && <FolderNotice />}
            {aperto && a.phone.screen && <PhoneSync />}
            {a.exitDialogOpen && aperto && <ExitDialog />}
            {aperto && <SaveReminder />}
        </>
    );
};

export const LabApp = () => (
    <ArchiveProvider>
        <Guscio />
    </ArchiveProvider>
);
