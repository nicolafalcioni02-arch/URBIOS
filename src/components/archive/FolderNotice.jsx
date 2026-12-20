import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom';
import { useArchive } from '../../storage/ArchiveProvider';

const PROBLEMI = {
    manca: ['Non trovo più la tua cartella', 'La cartella Archivio URBIOS è stata spostata, rinominata o cancellata. Finché non la ritrovo non sto salvando. Non chiudere questa finestra.', 'Scegli la cartella'],
    cambiato: ['L’archivio nella cartella è cambiato', 'Qualcuno o qualcosa ha modificato il file. Per non perderlo mi sono fermato. Se tieni quello che hai aperto, l’altro viene messo da parte nella cartella.', 'Tieni quello che ho aperto'],
    permesso: ['Serve il tuo consenso per salvare', 'Il browser chiede conferma prima di scrivere nella cartella. Premi il tasto e scegli "Consenti".', 'Consenti il salvataggio'],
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

    if (a.folderProblem) {
        const [titolo, testo, tasto] = PROBLEMI[a.folderProblem] || PROBLEMI.errore;
        return (
            <Velo titolo={titolo}>
                <p>{testo}</p>
                {msg && <p className="fn-err">{msg}</p>}
                <button type="button" className="fn-si" onClick={() => fai(a.fixFolder)}>{tasto}</button>
            </Velo>
        );
    }
    if (a.folderWelcome) {
        return (
            <Velo titolo="Ora dimenticati dell’archivio">
                <p>Ci pensa URBIOS: salva da solo nella cartella <b>Archivio URBIOS</b> e tiene anche una copia di riserva.</p>
                <ul>
                    <li><b>I file non escono dal tuo computer.</b> {a.encrypted ? 'Con la password nessun altro può leggerli.' : 'Attiva la password nelle Impostazioni perché nessun altro possa leggerli.'}</li>
                    <li><b>Non toccare quella cartella.</b> Non rinominare, spostare o cancellare. Non diamo assistenza: se non sei pratico, lasciala stare.</li>
                </ul>
                <button type="button" className="fn-si" onClick={a.closeFolderWelcome}>Ho capito</button>
            </Velo>
        );
    }
    if (a.folderOffer) {
        return (
            <Velo titolo="Vuoi che al salvataggio ci pensi URBIOS?">
                <p>Nella finestra vai sulla <b>Scrivania</b>, premi <b>Nuova cartella</b>, chiamala <b>Archivio URBIOS</b> e selezionala. Da quel momento salva da solo, con una copia di riserva.</p>
                {msg && <p className="fn-err">{msg}</p>}
                <button type="button" className="fn-si" onClick={() => fai(a.adoptFolder)}>Scegli la cartella</button>
                <button type="button" className="fn-no" onClick={a.dismissFolderOffer}>Non ora</button>
            </Velo>
        );
    }
    return striscia ? ReactDOM.createPortal(<div className="fn-striscia">Il tuo archivio resta su questo computer. Non toccare la cartella Archivio URBIOS.</div>, document.body) : null;
};
