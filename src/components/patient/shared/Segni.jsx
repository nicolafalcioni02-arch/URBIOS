import { useState } from 'react';
import { useDalPaziente } from './dalPazienteCtx';
import { chiave, segnoEsercizio, segnoPasto } from './datiPaziente';
import { DettaglioEsercizio, DettaglioPasto, UsaCarico } from './Dettagli';
import { aTempo } from '../training/guided/caricoDalPaziente';

// I segni accanto alle righe del piano. Compaiono solo se per quel nome il paziente ha mandato qualcosa.

const Riga = ({ v, testo, inline, apri, dettaglio, children }) => {
    const [open, setOpen] = useState(false);
    return (
        <div className="dp-segno no-print">
            <button type="button" className="dp-ultima" aria-expanded={inline ? open : undefined} title="Vedi cosa ha mandato il paziente" onClick={(e) => { e.stopPropagation(); if (inline) setOpen(!open); else apri(); }}>
                {v.note.length > 0 && <i className="dp-punto" aria-hidden="true"></i>}
                {testo}
            </button>
            {children}
            {inline && open && <div className="dp-dettaglio">{dettaglio}</div>}
        </div>
    );
};

// `bersaglio` (weekId + exId o nome): dove «Usa … kg» scrive. `inline`: il dettaglio si apre lì (dentro fogli e finestre)
export const SegnoEsercizio = ({ nome, serie, bersaglio, onUsa, inline = false }) => {
    const dp = useDalPaziente();
    const v = dp?.dati.esercizi.get(chiave(nome));
    if (!v) return null;
    const tempo = aTempo(serie);
    const id = bersaglio && `riga|${bersaglio.weekId}|${bersaglio.exId || chiave(nome)}|${bersaglio.dayIndex ?? ''}`;
    return (
        <Riga v={v} testo={segnoEsercizio(v, tempo)} inline={inline} apri={() => dp.apri(nome)} dettaglio={<DettaglioEsercizio v={v} tempo={tempo} />}>
            {(bersaglio || onUsa) && <UsaCarico v={v} id={id} bersaglio={bersaglio} onUsa={onUsa} serie={serie} />}
        </Riga>
    );
};

export const SegnoPasto = ({ nome, inline = false }) => {
    const dp = useDalPaziente();
    const v = dp?.dati.pasti.get(chiave(nome));
    if (!v) return null;
    return <Riga v={v} testo={segnoPasto(v)} inline={inline} apri={() => dp.apri(nome)} dettaglio={<DettaglioPasto v={v} />} />;
};

// solo il punto, dove non c'è posto per altro (i pasti a linguette del telefono): c'è una nota
export const PuntoPasto = ({ nome }) => {
    const dp = useDalPaziente();
    return dp?.dati.pasti.get(chiave(nome))?.note.length ? <i className="dp-punto" aria-label="con una nota del paziente"></i> : null;
};

// solo testo, per le righe che sono già un tasto (elenco sul telefono)
export const TestoEsercizio = ({ nome, serie }) => {
    const dp = useDalPaziente();
    const v = dp?.dati.esercizi.get(chiave(nome));
    if (!v) return null;
    return (
        <span className="dp-testo">
            {v.note.length > 0 && <i className="dp-punto" aria-hidden="true"></i>}
            {segnoEsercizio(v, aTempo(serie))}
        </span>
    );
};
