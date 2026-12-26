// iPhone ⇄ Mac: un tasto per mandare, uno per prendere. L'animazione dice da che parte vanno i dati.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useArchive } from '../../storage/ArchiveProvider';
import { downloadBlob } from '../../storage/fileIO';
import './phoneSync.css';
import { CARTELLA, ARCHIVIO } from '../../programma';

const Svg = ({ children, size = 30, ...p }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>{children}</svg>
);
const Mac = () => <Svg size={38}><rect x="4" y="5" width="16" height="11" rx="2" /><path d="M2 19h20" /></Svg>;
const Phone = () => <Svg size={34}><rect x="7" y="2.5" width="10" height="19" rx="3" /><path d="M10.5 18.5h3" /></Svg>;
const Up = () => <Svg size={22}><path d="M12 19V5M6 11l6-6 6 6" /></Svg>;
const Down = () => <Svg size={22}><path d="M12 5v14M6 13l6 6 6-6" /></Svg>;
const Check = () => <Svg size={34} className="ps-check"><path d="M5 12.5l4.5 4.5L19 7.5" pathLength="1" /></Svg>;

const ERRORS = {
    DAL_TELEFONO: `Quello è un file partito dall’iPhone. Scegli ${ARCHIVIO}.`,
    CHIAVE: 'Quel file ha un’altra password. Esci e aprilo dalla schermata iniziale.',
    ALTRO_ARCHIVIO: 'È un altro archivio: non l’ho unito.',
    VERSIONE: 'Il Mac ha una versione più nuova di URBIOS: aggiorna questo telefono.',
    ILLEGGIBILE: 'Non riesco a leggerlo. Se iCloud lo sta scaricando, riprova tra poco.',
    OCCUPATO: 'Hai qualcosa a metà: salvalo o chiudilo, poi riprova.',
};

// mentre è aperta la finestra di Apple si vede solo la metà alta: lì vanno i passi, senza animazione
const PASSI = [
    <>Tocca <strong>Salva su File</strong></>,
    <>Scegli <strong>iCloud Drive</strong>. Se si apre «iPhone», torna indietro con la freccia</>,
    <>Apri <strong>{CARTELLA}</strong>. Non c’è? Tocca ··· e creala con «Nuova cartella»</>,
    <>Tocca <strong>Salva</strong></>,
];

export const PhoneSync = () => {
    const a = useArchive();
    const { prepare, markSent, take, close, screen } = a.phone;
    const [stato, setStato] = useState('pronto'); // pronto | invio | inviato | ricevo | ricevuto
    const [file, setFile] = useState(null);
    const [esito, setEsito] = useState(null);
    const [errore, setErrore] = useState('');
    const input = useRef(null);
    const db = a.db;

    useEffect(() => {
        let vivo = true;
        setFile(null);
        prepare().then((p) => vivo && setFile(p)).catch((e) => { console.error(e); if (vivo) setErrore('Non riesco a preparare il file.'); });
        return () => { vivo = false; };
    }, [db, stato === 'inviato', prepare]);

    const inviato = async (p) => {
        await markSent(p);
        setStato('inviato');
    };

    // share va chiamato subito, senza attese prima: altrimenti iOS lo rifiuta
    const invia = () => {
        setErrore('');
        const p = file;
        if (!navigator.canShare?.({ files: [p.file] })) {
            downloadBlob(p.file, p.file.name);
            inviato(p);
            return;
        }
        setStato('invio');
        navigator.share({ files: [p.file] }).then(() => inviato(p)).catch((e) => {
            setStato('pronto');
            if (e.name !== 'AbortError') setErrore('Condivisione non riuscita: riprova.');
        });
    };

    const ricevi = async (f) => {
        setErrore('');
        setStato('ricevo');
        try {
            const [res] = await Promise.all([take(f), new Promise((r) => setTimeout(r, 900))]); // il tempo di vedere arrivare
            setEsito({ ...res, righe: [...res.added, ...res.removed.map((x) => `Cancellato: ${x}`)] });
            setStato('ricevuto');
        } catch (e) {
            console.error(e);
            setStato('pronto');
            setErrore(ERRORS[e.code] || 'Non è andata: riprova.');
        }
    };

    const onFile = (e) => {
        const f = e.target.files && e.target.files[0];
        e.target.value = '';
        if (f) ricevi(f);
    };

    const fatto = stato === 'inviato' || stato === 'ricevuto';
    const [titolo, sotto] = {
        pronto: a.dirty ? ['Da mandare al Mac', 'Un tocco, poi «Salva su File» in iCloud Drive.'] : ['Tutto a posto', 'Non c’è niente di nuovo da mandare.'],
        invio: ['Fai così', ''],
        inviato: ['Partito', `Se è in ${CARTELLA}, il Mac lo unisce da solo. La prima volta, sul Mac scegli «Apri il mio archivio».`],
        ricevo: ['Arriva dal Mac', 'Un momento.'],
        ricevuto: esito && [
            esito.changed ? 'Aggiornato' : 'Eri già aggiornato',
            esito.pending ? 'Hai ancora qualcosa da mandare al Mac.' : esito.confirmed ? 'E il Mac ha ricevuto quello che avevi mandato.' : 'Telefono e archivio coincidono.',
        ],
    }[stato];

    return createPortal(
        <div className="ps" role="dialog" aria-modal="true" aria-label="Sincronizza con il Mac" data-stato={stato} data-pending={a.dirty ? 'si' : 'no'}>
            <input ref={input} type="file" accept=".json,application/json" onChange={onFile} className="hidden" />
            <div className="ps-scena" aria-hidden="true">
                <span className="ps-nodo ps-mac"><Mac /></span>
                <span className="ps-filo">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} style={{ '--i': i }} />)}</span>
                <span className="ps-bolla">{fatto ? <Check /> : null}</span>
                <span className="ps-nodo ps-tel"><Phone /></span>
            </div>

            <div className="ps-testo" key={stato} aria-live="polite">
                <h2>{titolo}</h2>
                {sotto && <p>{sotto}</p>}
                {stato === 'ricevuto' && esito.righe.length > 0 && (
                    <ul>{esito.righe.slice(0, 4).map((x, i) => <li key={x} style={{ '--i': i }}>{x}</li>)}{esito.righe.length > 4 && <li style={{ '--i': 4 }}>e altre {esito.righe.length - 4} voci</li>}</ul>
                )}
                {stato === 'invio' && (
                    <ol className="ps-guida">
                        {PASSI.map((x, i) => <li key={i} style={{ '--i': i }}><b>{i + 1}</b><span>{x}</span></li>)}
                    </ol>
                )}
                {stato === 'pronto' && a.dirty && (
                    <ol className="ps-passi">
                        {['Salva su File', 'iCloud Drive', CARTELLA].map((x, i) => <li key={x} style={{ '--i': i }}>{x}</li>)}
                    </ol>
                )}
                {errore && <p className="ps-errore" role="alert">{errore}</p>}
            </div>

            <div className="ps-azioni">
                {screen?.thenExit && stato === 'inviato' ? (
                    <button type="button" className="ps-primo" onClick={a.logout}>Esci</button>
                ) : (
                    <button type="button" className="ps-primo" onClick={invia} disabled={!file || stato === 'invio' || stato === 'ricevo'}>
                        <Up /> {stato === 'inviato' ? 'Manda di nuovo' : 'Invia al Mac'}
                    </button>
                )}
                <button type="button" className="ps-secondo" onClick={() => input.current.click()} disabled={stato === 'invio' || stato === 'ricevo'}><Down /> Prendi dal Mac</button>
                <button type="button" className="ps-chiudi" onClick={close}>{fatto ? 'Fine' : 'Chiudi'}</button>
            </div>
        </div>,
        document.body
    );
};
