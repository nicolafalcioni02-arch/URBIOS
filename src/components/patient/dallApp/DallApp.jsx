import React, { useEffect, useMemo, useState } from 'react';
import { allenamenti, giornate, haDati, pesi, tutteLeNote } from '../../../connect/scambio/letture';
import { daLeggere, segnaLetto } from '../../../connect/scambio/smista';
import { numeroWhatsApp } from '../../../connect/scambio/studio';
import { copiaPiano } from '../../../connect/ui/copiaPiano';
import { pianiDaStampare } from '../../reports/printCenter/catalog';
import { isExample } from '../../../storage/example/example';
import { Allenamenti, Diario, Note, Peso } from './Elenchi';
import { quando } from './formati';
import './dallApp.css';

// Scheda del paziente, sezione «Dall'app»: ciò che il paziente ha mandato, e come ridargli piano e dati.
// Aprirla segna letti gli aggiornamenti.
export const DallApp = ({ db, patient, onUpdateDb, readOnly = false, onUsaPeso, onApriAggiornamenti }) => {
    const d = patient.dallApp;
    const dati = useMemo(() => ({ pesi: pesi(d), allenamenti: allenamenti(d), giorni: giornate(d), note: tutteLeNote(d) }), [d]);
    const [tab, setTab] = useState(() => (dati.pesi.length ? 'peso' : dati.allenamenti.length ? 'allenamenti' : dati.giorni.length ? 'diario' : dati.note.length ? 'note' : 'peso'));
    const [esito, setEsito] = useState(null);
    const scrive = !readOnly && !!onUpdateDb;

    const nuovi = daLeggere(patient);
    useEffect(() => {
        if (scrive && nuovi) onUpdateDb((prev) => segnaLetto(prev, patient.id));
    }, [patient.id, nuovi]); // eslint-disable-line react-hooks/exhaustive-deps

    if (!haDati(d))
        return (
            <div className="da">
                <div className="panel da-niente">
                    <span className="da-segno"><i className="ph ph-device-mobile"></i></span>
                    <h3>Ancora niente dall’app</h3>
                    <ol>
                        <li><b>Consegna il piano</b> con il QR nella stampa, o con «Copia il piano per l’app».</li>
                        <li><b>Il paziente ti risponde</b> dall’app: un messaggio con un codice, su WhatsApp.</li>
                        <li><b>Copialo e incollalo</b> in Aggiornamenti: finisce qui da solo.</li>
                    </ol>
                    {onApriAggiornamenti && <button type="button" className="vw-next" onClick={onApriAggiornamenti}><i className="ph ph-clipboard-text"></i>Apri Aggiornamenti</button>}
                </div>
            </div>
        );

    const chat = numeroWhatsApp(patient.cellulare);
    const copia = () => {
        if (isExample(patient)) return setEsito({ errore: 'È il paziente di esempio: con un paziente vero qui copi il piano insieme al suo diario.' });
        setEsito({ attesa: true });
        copiaPiano({ db, patient, piani: pianiDaStampare([], { patient, db }), conDati: true, onUpdateDb: scrive ? onUpdateDb : undefined })
            .then(setEsito).catch((e) => setEsito({ errore: e?.message || 'Copia non riuscita.' }));
        return undefined;
    };
    const linguette = [['peso', 'Peso'], ['allenamenti', 'Allenamenti'], ['diario', 'Diario'], ['note', 'Note']];

    return (
        <div className="da">
            <div className="da-testa">
                <p>Ultimo aggiornamento <b>{quando(d.ultimo)}</b></p>
                {onApriAggiornamenti && <button type="button" className="vw-chip" onClick={onApriAggiornamenti}><i className="ph ph-clipboard-text"></i>Aggiornamenti</button>}
            </div>
            {d.buco && <p className="da-avviso"><i className="ph ph-warning"></i><span>Un invio precedente non è arrivato: può mancare qualcosa di quel periodo.</span></p>}
            {d.tagliato && <p className="da-avviso"><i className="ph ph-warning"></i><span>Il diario non stava tutto in un messaggio: prima del {new Date(d.tagliato + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })} può mancare qualcosa.</span></p>}

            <div className="seg da-seg" role="tablist">
                {linguette.map(([id, l]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{l}</button>)}
            </div>

            <div className="da-corpo" key={tab}>
                {tab === 'peso' && <Peso dati={dati.pesi} onUsaPeso={onUsaPeso} />}
                {tab === 'allenamenti' && <Allenamenti dati={dati.allenamenti} />}
                {tab === 'diario' && <Diario giorni={dati.giorni} />}
                {tab === 'note' && <Note dati={dati.note} />}
            </div>

            <div className="da-azioni">
                <button type="button" className="vw-next" onClick={copia} disabled={!!esito?.attesa}>
                    <i className={esito?.copiato ? 'ph ph-check' : 'ph ph-copy'}></i>{esito?.copiato ? 'Copiato: ora incollalo tu nella chat' : 'Copia piano e dati per il paziente'}
                </button>
                {chat && <a className="vw-back" href={`https://wa.me/${chat}`} target="_blank" rel="noopener noreferrer"><i className="ph ph-whatsapp-logo"></i>WhatsApp</a>}
            </div>
            <p className="da-nota">Ha cambiato telefono o perso i dati? Mandagli questo messaggio: con la sua passphrase riavrà piano e diario.</p>
            {esito?.ripristino?.parziale && <p className="da-avviso"><i className="ph ph-info"></i><span>Nel messaggio ci sono gli allenamenti degli ultimi {esito.ripristino.giorni} giorni e i pasti degli ultimi {esito.ripristino.giorniPasti}. Il resto resta qui.</span></p>}
            {esito?.errore && <p className="da-avviso" role="alert"><i className="ph ph-warning"></i><span>{esito.errore}</span></p>}
            {esito?.testo && <><textarea className="fld da-testo" readOnly value={esito.testo} aria-label="Messaggio da copiare" onFocus={(e) => e.target.select()} /><button type="button" className="vw-chip" onClick={(e) => { const t = e.currentTarget.previousElementSibling; t.focus(); t.select(); }}>Seleziona tutto</button></>}
        </div>
    );
};
