import React, { useEffect, useRef, useState } from 'react';
import { liquido } from './mondo/forme.js';
import { AuthShell, Icon } from './bits.jsx';

// Informativa e consensi distinti (SEC-95/96). TESTO DA FAR REVISIONARE da un consulente privacy/DPO prima dell'uso reale.
export const Consent = ({ onContinue }) => {
    const [read, setRead] = useState(false), [prog, setProg] = useState(0), box = useRef(null);
    const onScroll = (e) => { const el = e.currentTarget, m = el.scrollHeight - el.clientHeight; setProg(m > 0 ? Math.min(1, el.scrollTop / m) : 1); if (el.scrollTop + el.clientHeight >= el.scrollHeight - 8) setRead(true); };
    const more = () => { const el = box.current; if (el) el.scrollBy({ top: el.clientHeight * 0.8, behavior: 'smooth' }); };
    const [c, setC] = useState({ terms: false, sync: false });
    const set = (k) => (e) => setC({ ...c, [k]: e.target.checked });
    useEffect(() => { liquido.livello = .12 + (read ? .2 : 0) + (c.terms ? .3 : 0) + (c.sync ? .3 : 0); }, [read, c]);
    return (
        <AuthShell step={1} title="Prima di iniziare" fit>
            <div className="pt-card pt-waiver" tabIndex={0} aria-label="Condizioni di utilizzo">
                <i className="pt-waiver-p" style={{ '--p': read ? 1 : prog }} aria-hidden="true" />
                <div className="pt-waiver-t" onScroll={onScroll} ref={(el) => { box.current = el; if (el && el.scrollHeight <= el.clientHeight + 8 && !read) setRead(true); }}>
                    <p><b>1. Trattamento dei dati.</b> Il professionista identifica l'utente tramite un codice anonimo. Il nome che l'utente può scrivere nell'applicazione resta solo su questo dispositivo e non viene mai trasmesso. I documenti restano cifrati sul dispositivo e sono protetti dalla passphrase scelta dall'utente. L'utente può revocare il consenso ed eliminare ogni dato dal dispositivo in qualsiasi momento, dal Profilo.</p>
                    <p><b>2. Come arrivano i documenti.</b> Il professionista li consegna in uno di questi modi: un codice QR stampato con il piano, oppure un messaggio che l'utente copia e incolla nell'applicazione. In questi due casi il contenuto <b>non è cifrato</b>: chi ha in mano il foglio o il messaggio può leggerlo, e la sua riservatezza dipende da come viene consegnato e conservato. Se invece il professionista usa un proprio servizio di scambio, i documenti viaggiano con cifratura end-to-end (AES-256-GCM, scambio ibrido X25519 + ML-KEM, firme Ed25519). L'utente aggiunge solo piani ricevuti dal proprio professionista. Sul dispositivo i dati restano cifrati, con una chiave ricavata dalla passphrase (PBKDF2-SHA256, 600.000 iterazioni). Nessun sistema informatico può essere dichiarato immune da rischi.</p>
                    <p><b>3. Natura dell'applicazione.</b> L'applicazione è un mero strumento informatico, paragonabile a un programma di videoscrittura, che consente di consultare i documenti trasmessi dal professionista e di tenere un diario personale. URBIOS non presta prestazioni sanitarie o professionali, non fornisce diagnosi, cure o prescrizioni e non interviene nel rapporto tra utente e professionista.</p>
                    <p><b>4. Responsabilità del professionista.</b> URBIOS non esercita alcun controllo, vigilanza o verifica sui professionisti che utilizzano il servizio. Piani alimentari, schede di allenamento e ogni altro contenuto visualizzato nell'applicazione sono redatti e trasmessi esclusivamente dal professionista, che ne è l'unico responsabile quanto a correttezza, adeguatezza e sicurezza. URBIOS non ne ha conoscenza e non risponde in alcun modo del loro contenuto né dell'uso che ne viene fatto.</p>
                    <p><b>5. Salute e attività fisica.</b> Prima di avviare o modificare un regime alimentare o un'attività fisica l'utente è tenuto a consultare il proprio medico, in particolare in presenza di patologie, gravidanza, allergie o intolleranze. In caso di dolore, malessere o sintomi anomali l'utente deve interrompere l'attività e rivolgersi a un professionista. L'utente utilizza l'applicazione e svolge ogni attività a proprio rischio.</p>
                    <p><b>6. Calcoli automatici.</b> Calorie, volumi di carico, liste della spesa, confronti e statistiche sono stime puramente indicative, elaborate su tabelle generiche e sui dati inseriti dall'utente; possono contenere errori e non costituiscono valori clinici.</p>
                    <p><b>7. Passphrase e dispositivo.</b> L'utente è l'unico responsabile della custodia della passphrase e della sicurezza del proprio dispositivo. In caso di smarrimento della passphrase non è possibile recuperare i dati.</p>
                    <p><b>8. Assenza di garanzie.</b> L'applicazione è software libero, pubblicato su GitHub e fornito «così com'è», senza garanzie di alcun genere, espresse o implicite. Non si garantisce l'assenza di errori o interruzioni né la corretta ricezione dei documenti o la conservazione dei dati.</p>
                    <p><b>9. Limitazione di responsabilità.</b> Nella misura massima consentita dalla legge, URBIOS, i suoi autori, collaboratori e consulenti non rispondono di alcun danno, diretto o indiretto, patrimoniale o non patrimoniale, a persone o cose (ivi inclusi danni alla salute, perdita di dati, lucro cessante e danno morale), derivante dall'uso o dall'impossibilità di usare l'applicazione o dai contenuti trasmessi dal professionista.</p>
                    <p><b>10. Accettazione.</b> L'utilizzo dell'applicazione comporta la lettura e l'integrale accettazione delle presenti condizioni.</p>
                </div>
                {!read && <button type="button" className="pt-waiver-d" aria-label="Scorri" onClick={more}><Icon name="down" size={20} /></button>}
            </div>
            <label className={'pt-check' + (read ? ' is-rd' : ' is-off')}><input type="checkbox" disabled={!read} checked={c.terms} onChange={set('terms')} /><span>Ho letto e accetto le condizioni di utilizzo.</span></label>
            <label className={'pt-check' + (read ? ' is-rd' : ' is-off')}><input type="checkbox" disabled={!read} checked={c.sync} onChange={set('sync')} /><span>Autorizzo la ricezione dei documenti dal mio professionista, che restano solo sul mio telefono.</span></label>
            <button type="button" className="pt-cta" disabled={!(read && c.terms && c.sync)} onClick={() => onContinue(c)}>Continua</button>
        </AuthShell>
    );
};
