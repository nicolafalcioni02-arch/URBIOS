import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom';
import { useArchive } from '../../storage/ArchiveProvider';
import { SYNC_ON } from '../../storage/sync/useMacSync';
import { CARTELLA } from '../../programma';

const PROBLEMI = {
    manca: ['Non trovo più la tua cartella', `La cartella ${CARTELLA} è stata spostata, rinominata o cancellata. Finché non la ritrovo non sto salvando. Non chiudere questa finestra.`, 'Scegli la cartella'],
    cambiato: ['L’archivio nella cartella è cambiato', 'Qualcuno o qualcosa ha modificato il file. Per non perderlo mi sono fermato. Se tieni quello che hai aperto, l’altro viene messo da parte nella cartella.', 'Tieni quello che ho aperto'],
    permesso: ['Serve il tuo consenso per salvare', 'Il browser chiede conferma prima di scrivere nella cartella. Premi il tasto e scegli "Consenti".', 'Consenti il salvataggio'],
    illeggibile: ['L’archivio non si legge ancora', 'Di solito è iCloud che lo sta scaricando. Non lo tocco: riprovo da solo, oppure premi qui.', 'Riprova'],
    chiave: ['L’archivio ha un’altra chiave', 'Sull’altro dispositivo la password è stata attivata, tolta o rifatta da capo. Non lo sovrascrivo. Metti da parte il tuo lavoro (finisce nella cartella Storico e si apre con la password di prima), poi riapri la cartella con quella nuova.', 'Riprova'],
    versione: ['L’altro dispositivo è più aggiornato', 'L’archivio è stato salvato con una versione più nuova di URBIOS. Non lo tocco: aggiorna URBIOS su questo Mac.', 'Riprova'],
    altro: ['In cartella c’è un altro archivio', 'Il file nella cartella non è quello che hai aperto. Non lo sovrascrivo: rimetti al suo posto quello giusto.', 'Riprova'],
    errore: ['Salvataggio non riuscito', 'Non riesco a scrivere nella cartella. Controlla che ci sia spazio sul computer e riprova.', 'Riprova'],
};

const Velo = ({ titolo, children }) => ReactDOM.createPortal(
    <div className="fn-velo">
        <div className="fn-box" role="alertdialog" aria-modal="true" aria-label={titolo}>
            <h2>{titolo}</h2>
            {children}
        </div>
    </div>,
    document.body
);

export const FolderNotice = () => {
    const a = useArchive();
    const [msg, setMsg] = useState('');
    const [striscia, setStriscia] = useState(false);
    useEffect(() => {
        if (!a.syncNews) return undefined;
        const t = setTimeout(a.closeSyncNews, 8000);
        return () => clearTimeout(t);
    }, [a.syncNews, a.closeSyncNews]);
    useEffect(() => {
        if (!a.folderActive) return undefined;
        setStriscia(true);
        const t = setTimeout(() => setStriscia(false), 7000);
        return () => clearTimeout(t);
    }, [a.folderActive]);

    const fai = async (fn) => {
        setMsg('');
        try {
            await fn();
        } catch (e) {
            if (e.name !== 'AbortError') setMsg(e.code === 'ALTRO_ARCHIVIO' ? 'In quella cartella c’è un altro archivio. Scegline una diversa.' : 'Non è andata: riprova.');
        }
    };

    if (a.syncNotice.length) {
        return (
            <Velo titolo="Un file non si può unire">
                <p>Nella cartella c’è {a.syncNotice.join(', ')}: è di un altro archivio, ha un’altra password o è incompleto. L’ho lasciato dov’è, senza toccarlo.</p>
                <button type="button" className="fn-si" onClick={a.closeSyncNotice}>Ho capito</button>
            </Velo>
        );
    }
    if (a.folderProblem) {
        const [titolo, testo, tasto] = PROBLEMI[a.folderProblem] || PROBLEMI.errore;
        return (
            <Velo titolo={titolo}>
                <p>{testo}</p>
                {msg && <p className="fn-err">{msg}</p>}
                <button type="button" className="fn-si" onClick={() => fai(a.fixFolder)}>{tasto}</button>
                {['chiave', 'versione', 'altro'].includes(a.folderProblem) && <button type="button" className="fn-no" onClick={() => fai(a.setAsideAndExit)}>Metti da parte il mio lavoro ed esci</button>}
            </Velo>
        );
    }
    if (a.folderWelcome) {
        return (
            <Velo titolo="Ora dimenticati dell’archivio">
                <p>Ci pensa URBIOS: salva da solo nella cartella <b>{CARTELLA}</b> e tiene anche una copia di riserva.</p>
                <ul>
                    <li><b>URBIOS non manda i file a nessuno.</b> {SYNC_ON ? 'Se la cartella è in iCloud Drive, Apple li copia sui tuoi dispositivi. ' : ''}{a.encrypted ? 'Con la password nessun altro può leggerli.' : 'Attiva la password nelle Impostazioni perché nessun altro possa leggerli.'}</li>
                    <li><b>Non toccare quella cartella.</b> Non rinominare, spostare o cancellare. Non diamo assistenza: se non sei pratico, lasciala stare.</li>
                </ul>
                <button type="button" className="fn-si" onClick={a.closeFolderWelcome}>Ho capito</button>
            </Velo>
        );
    }
    if (a.folderOffer) {
        return (
            <Velo titolo="Vuoi che al salvataggio ci pensi URBIOS?">
                <p>Nella finestra vai {SYNC_ON ? <>su <b>iCloud Drive</b> (per lavorare anche da iPhone)</> : <>sulla <b>Scrivania</b></>}, premi <b>Nuova cartella</b>, chiamala <b>{CARTELLA}</b> e selezionala. Da quel momento salva da solo, con una copia di riserva.</p>
                {msg && <p className="fn-err">{msg}</p>}
                <button type="button" className="fn-si" onClick={() => fai(a.adoptFolder)}>Scegli la cartella</button>
                <button type="button" className="fn-no" onClick={a.dismissFolderOffer}>Non ora</button>
            </Velo>
        );
    }
    const riga = a.syncNews || (striscia && `Il tuo archivio resta su questo dispositivo. Non toccare la cartella ${CARTELLA}.`);
    return riga ? ReactDOM.createPortal(<div className="fn-striscia" role="status">{riga}</div>, document.body) : null;
};
