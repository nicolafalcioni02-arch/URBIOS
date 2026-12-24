import { useEffect, useRef, useState } from 'react';
import { useDalPaziente } from './dalPazienteCtx';
import { breve, chiave, numero, segnoEsercizio, segnoPasto } from './datiPaziente';
import { DettaglioEsercizio, DettaglioPasto, Note, UsaCarico } from './Dettagli';
import { aTempo } from '../training/guided/caricoDalPaziente';

// Contenuto del pannello: prima le voci del piano aperto, poi il resto (piani di prima), note e messaggi, peso.

// una voce si apre toccandola; quella chiesta da un segno si apre da sola e si porta in vista
const Voce = ({ k, titolo, sotto, aperta = false, children }) => {
    const { fuoco } = useDalPaziente();
    const [open, setOpen] = useState(aperta);
    const ref = useRef(null);
    useEffect(() => {
        if (fuoco?.k !== k) return undefined;
        setOpen(true);
        const t = setTimeout(() => ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 80);
        return () => clearTimeout(t);
    }, [fuoco, k]);
    return (
        <div ref={ref} className={`dp-voce ${open ? 'open' : ''}`}>
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
                <span>
                    <b>{titolo}</b>
                    <small>{sotto}</small>
                </span>
                <i className="ph ph-caret-down" aria-hidden="true"></i>
            </button>
            {open && <div className="dp-corpo">{children}</div>}
        </div>
    );
};

const Parte = ({ titolo, children }) => (
    <section>
        <h4>{titolo}</h4>
        {children}
    </section>
);

export const DalPazientePanel = () => {
    const dp = useDalPaziente();
    const { dati, tipo, nomi, weeks } = dp;
    const dieta = tipo === 'dieta';
    const tutte = dieta ? dati.pasti : dati.esercizi;
    const nelPiano = [...new Map(nomi.filter(Boolean).map((n) => [chiave(n), n])).entries()];
    const qui = nelPiano.filter(([k]) => tutte.has(k));
    const altre = [...tutte.entries()].filter(([k]) => !nelPiano.some(([x]) => x === k));

    // il carico dal pannello va nella prima settimana, in tutte le sedute che hanno quell'esercizio
    const prima = weeks?.[0];
    const serieDi = (k) => (weeks || []).flatMap((w) => w.days.flatMap((d) => d.exercises.filter((e) => chiave(e.name) === k).flatMap((e) => e.sets)));
    const voce = ([k, nome], inPiano) => {
        const v = tutte.get(k);
        const tempo = !dieta && aTempo(serieDi(k));
        return (
            <Voce key={k} k={k} titolo={nome} sotto={dieta ? segnoPasto(v) : segnoEsercizio(v, tempo)} aperta={inPiano && v.note.length > 0}>
                {dieta ? <DettaglioPasto v={v} /> : <DettaglioEsercizio v={v} tempo={tempo} />}
                {!dieta && inPiano && prima && <UsaCarico v={v} id={`lato|${prima.id}|${k}`} bersaglio={{ weekId: prima.id, nome }} dove={weeks.length > 1 ? ' nella settimana 1' : ''} />}
            </Voce>
        );
    };

    return (
        <div className="dp">
            <header>
                <div>
                    <h3>Dal paziente</h3>
                    <p>ultimo invio {breve(dati.ultimo)}</p>
                </div>
                <button type="button" onClick={dp.chiudi} aria-label="Chiudi">
                    <i className="ph ph-x"></i>
                </button>
            </header>

            <Parte titolo={dieta ? 'Pasti di questo piano' : 'Esercizi di questa scheda'}>
                {qui.map((x) => voce(x, true))}
                {!qui.length && <p className="dp-vuoto">{dieta ? 'Ancora niente sui pasti di questo piano.' : 'Ancora niente sugli esercizi di questa scheda.'}</p>}
            </Parte>

            {altre.length > 0 && (
                <Parte titolo={dieta ? 'Altri pasti registrati' : 'Altri esercizi registrati'}>{altre.map(([k, v]) => voce([k, v.nome], false))}</Parte>
            )}

            {dieta && dati.extra.length > 0 && (
                <Parte titolo="Fuori piano">
                    <ul className="dp-righe">
                        {dati.extra.map((x) => (
                            <li key={x.id}>
                                <span>{x.nome || 'Alimento'}{x.g ? `, ${x.g} g` : ''}</span>
                                <small>{breve(x.data)}{x.kcal ? ` · ${Math.round(x.kcal)} kcal` : ''}</small>
                            </li>
                        ))}
                    </ul>
                </Parte>
            )}

            {dati.generali.length > 0 && (
                <Parte titolo="Note e messaggi">
                    <Note lista={dati.generali} />
                </Parte>
            )}

            {dati.pesi.length > 0 && (
                <Parte titolo="Peso">
                    <ul className="dp-righe">
                        {dati.pesi.slice(0, 4).map((p, i) => {
                            const prec = dati.pesi[i + 1];
                            const d = prec ? Math.round((p.kg - prec.kg) * 10) / 10 : 0;
                            return (
                                <li key={p.data}>
                                    <span>{numero(p.kg)} kg</span>
                                    <small>{breve(p.data)}{d ? ` · ${d > 0 ? '+' : ''}${numero(d)}` : ''}</small>
                                </li>
                            );
                        })}
                    </ul>
                </Parte>
            )}
        </div>
    );
};
