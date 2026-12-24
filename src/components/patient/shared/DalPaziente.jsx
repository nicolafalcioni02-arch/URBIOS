import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMedia } from '../../../hooks/useCompact';
import { breve, chiave, indice, note } from './datiPaziente';
import { useDalPaziente } from './dalPazienteCtx';
import { annullabili, annullaCarico, scriviCarico } from '../training/guided/caricoDalPaziente';
import { DalPazientePanel } from './DalPazientePanel';
import './dalPaziente.css';

export { DalPazienteCtx } from './dalPazienteCtx';

// «Dal paziente»: il pannello affiancato al piano (colonna su schermi larghi, cassetto o foglio su quelli stretti),
// il richiamo che lo apre e lo stato condiviso con i segni accanto a esercizi e pasti.
// → null finché il paziente non ha mandato niente: tutto il resto allora non compare
export const useStatoDalPaziente = ({ patient, tipo, nomi, weeks, setWeeks }) => {
    const dati = useMemo(() => indice(patient?.dallApp), [patient?.dallApp]);
    const [aperto, setAperto] = useState(false);
    const [fuoco, setFuoco] = useState(null); // { k, t }: la voce da mostrare
    const [messi, setMessi] = useState({}); // carichi appena scritti, per poterli annullare
    // l'aspetto «Nuovo» ha già il menu a sinistra e le sue colonne: lì la terza ci sta solo su schermi molto larghi
    const largo = useMedia(`(min-width: ${document.documentElement.dataset.look === 'nuovo' ? 1500 : 1200}px) and (min-height: 501px)`);
    useEffect(() => setAperto(false), [patient?.id]);
    if (!dati) return null;

    return {
        dati,
        tipo,
        nomi,
        weeks,
        aperto,
        largo,
        fuoco,
        apri: (nome) => {
            setFuoco(nome ? { k: chiave(nome), t: Date.now() } : null);
            setAperto(true);
        },
        chiudi: () => setAperto(false),
        carico: setWeeks && {
            serve: (bersaglio, kg) => scriviCarico(weeks, bersaglio, kg).cambi.length > 0,
            metti: (id, bersaglio, kg) => {
                const r = scriviCarico(weeks, bersaglio, kg);
                setWeeks(r.weeks);
                setMessi((m) => ({ ...m, [id]: { kg, cambi: r.cambi } }));
            },
            messo: (id) => (messi[id] && annullabili(weeks, messi[id].cambi) ? messi[id] : null),
            annulla: (id) => {
                setWeeks((w) => annullaCarico(w, messi[id].cambi));
                setMessi(({ [id]: _, ...m }) => m);
            },
        },
    };
};

// quante note riguardano questo piano: sugli esercizi o sui pasti, più quelle generali
const quanteNote = (dp) => [...(dp.tipo === 'dieta' ? dp.dati.pasti : dp.dati.esercizi).values()].reduce((n, v) => n + v.note.length, dp.dati.generali.length);

export const Richiamo = () => {
    const dp = useDalPaziente();
    if (!dp) return null;
    const n = quanteNote(dp);
    return (
        <p className="dp-richiamo no-print">
            <button type="button" className={dp.aperto ? 'on' : ''} aria-expanded={dp.aperto} onClick={() => (dp.aperto ? dp.chiudi() : dp.apri())}>
                <i className="ph ph-device-mobile" aria-hidden="true"></i>
                <span>Dal paziente</span>
                {n > 0 ? <b>{note(n)}</b> : <small>{breve(dp.dati.ultimo)}</small>}
                <i className="ph ph-caret-right" aria-hidden="true"></i>
            </button>
        </p>
    );
};

export const Lato = () => {
    const dp = useDalPaziente();
    const aperto = !!dp?.aperto;
    useEffect(() => {
        if (!aperto || dp.largo) return undefined;
        const esc = (e) => e.key === 'Escape' && dp.chiudi();
        window.addEventListener('keydown', esc);
        return () => window.removeEventListener('keydown', esc);
    }, [aperto, dp?.largo]); // eslint-disable-line react-hooks/exhaustive-deps
    if (!aperto) return null;
    if (dp.largo)
        return (
            <aside className="dp-lato no-print" aria-label="Dal paziente">
                <DalPazientePanel />
            </aside>
        );
    return createPortal(
        <div className="sheet-back dp-back no-print" onClick={dp.chiudi}>
            <div className="sheet dp-foglio" role="dialog" aria-label="Dal paziente" onClick={(e) => e.stopPropagation()}>
                <DalPazientePanel />
                <button type="button" className="vw-next dp-fatto" onClick={dp.chiudi}>Fatto</button>
            </div>
        </div>,
        document.body
    );
};
