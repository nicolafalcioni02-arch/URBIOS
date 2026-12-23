// Hacker mode: tutto il lavoro da tastiera, come in un terminale. Qui i terminali aperti (le linguette in alto) e ciò
// che è di tutti: impostazioni, colori, agenda e contabilità. Il lavoro di ognuno sta in Sessione.jsx; i comandi in comandi.js.
import React, { useRef, useState } from 'react';
import './terminale.css';
import { nomePaziente } from '../rotta/logic/comando';
import { SettingsModal } from '../views/settings/SettingsModal';
import { useArchive } from '../storage/ArchiveProvider';
import { isExample } from '../storage/example/example';
import { BENVENUTO, Sessione } from './Sessione';
import { Testata } from './Testata';
import { Vista } from './Vista';
import { Aspetto } from './Aspetto';
import { Conferma } from './Conferma';
import { preferenze, variabili } from './stile';
import { ok, sotto } from './testo';

const MASSIMO = 9; // Alt+1 … Alt+9

export const Terminale = ({ db, onUpdateDb, onSwitchArea, onExit }) => {
    const { dirty, ephemeral } = useArchive();
    const [schede, setSchede] = useState(() => [{ n: 1, pid: null, iniziale: BENVENUTO }]);
    const [attiva, setAttiva] = useState(1);
    const [impostazioni, setImpostazioni] = useState(false); // true, o la sezione da aprire
    const [vista, setVista] = useState(null); // 'agenda' | 'fatture' | 'ricette': le schermate dello studio, aperte qui sopra
    const [colori, setColori] = useState(false); // il riquadro "Colori e carattere"
    const [sopra, setSopra] = useState(null);
    const [daChiudere, setDaChiudere] = useState(null); // il numero del terminale in attesa di conferma
    const [chiesta, setChiesta] = useState(null); // una conferma chiesta da un comando (elimina, annulla fattura…)
    const api = useRef(null);
    const pref = preferenze(db);
    const cambiaStile = (cosa) => onUpdateDb((prev) => ({ ...prev, terminale: cosa && { ...prev.terminale, ...cosa } }));
    const paziente = (pid) => (db.pazienti || []).find((x) => x.id === pid) || null;
    const mettiPaziente = (n, pid) => setSchede((l) => l.map((x) => (x.n === n ? { ...x, pid } : x)));

    // come le finestre di un terminale: il primo numero libero, e restano in ordine
    const nuova = (pid = null) => {
        if (schede.length >= MASSIMO) return `Sono già aperti ${MASSIMO} terminali: chiudine uno`;
        let n = 1;
        while (schede.some((x) => x.n === n)) n += 1;
        const chi = paziente(pid);
        const iniziale = [chi ? ok(`Terminale ${n} · ${nomePaziente(chi)}`) : sotto(`Terminale ${n} · apri <nome> per un paziente, aiuto per i comandi`)];
        setSchede([...schede, { n, pid, iniziale }].sort((a, b) => a.n - b.n));
        setAttiva(n);
        return null;
    };
    const chiudi = (n) => {
        if (schede.length === 1) return 'È l’unico terminale aperto: per chiudere l’archivio scrivi esci';
        setDaChiudere(n);
        return null;
    };
    const togli = (n) => {
        const i = schede.findIndex((x) => x.n === n), resto = schede.filter((x) => x.n !== n);
        setDaChiudere(null);
        setSchede(resto);
        if (n === attiva) setAttiva(resto[Math.min(i, resto.length - 1)].n);
    };
    const vai = (n) => (schede.some((x) => x.n === n) ? (setAttiva(n), null) : `Il terminale ${n} non è aperto`);
    const chiedi = ({ nuovo, pid, vai: quale, chiudi: questo }) => (nuovo ? nuova(pid) : questo ? chiudi(attiva) : vai(quale));
    const tasti = (e) => {
        if (!e.altKey || e.ctrlKey || e.metaKey) return;
        const n = +(e.code.match(/^Digit([1-9])$/)?.[1] || 0);
        if (e.code === 'KeyT') nuova();
        else if (e.code === 'KeyW' && schede.length > 1) chiudi(attiva);
        else if (n && schede.some((x) => x.n === n)) setAttiva(n);
        else return;
        e.preventDefault();
    };

    const linguette = schede.map((x) => { const p = paziente(x.pid); return { n: x.n, nome: p && nomePaziente(p), esempio: isExample(p) }; });

    const chiusura = linguette.find((x) => x.n === daChiudere);

    return (
        <>
            <div className="tm" style={variabili(pref)} onKeyDown={tasti}>
                <Testata
                    schede={linguette} attiva={attiva} demo={ephemeral} daSalvare={dirty}
                    onScegli={(n) => (n === attiva ? api.current?.fuoco() : setAttiva(n))} onChiudi={chiudi} onNuova={() => nuova()} onLascia={() => api.current?.lancia('chiudi')}
                    onSalva={() => api.current?.lancia('salva')} onColori={() => setColori(!colori)}
                    onImpostazioni={() => setImpostazioni(true)} onAree={onSwitchArea} onEsci={onExit}
                />

                <div className="tm-corpo">
                    {schede.map((x) => (
                        <Sessione
                            key={x.n} db={db} onUpdateDb={onUpdateDb} attiva={x.n === attiva} coperta={!!(impostazioni || vista || daChiudere || chiesta)}
                            pid={x.pid} onPid={(pid) => mettiPaziente(x.n, pid)} iniziale={x.iniziale} sopra={sopra} api={api}
                            onImpostazioni={setImpostazioni} onVista={setVista} onColori={() => setColori(true)} onStile={cambiaStile}
                            onTerminale={chiedi} onExit={onExit}
                            onConferma={(c, si, no) => setChiesta({ ...c, onSi: () => { setChiesta(null); si(); }, onNo: () => { setChiesta(null); no(); } })}
                        />
                    ))}
                    {colori && <Aspetto pref={pref} onCambia={cambiaStile} onReset={() => cambiaStile(null)} onChiudi={() => { setColori(false); api.current?.fuoco(); }} />}
                </div>
                {chiesta && <Conferma {...chiesta} />}
                {chiusura && (
                    <Conferma
                        domanda={`Chiudo il terminale ${chiusura.n}${chiusura.nome ? ` (${chiusura.nome})` : ''}?`}
                        nota={`Quello che c’è sullo schermo si perde.${chiusura.nome ? ' La cartella resta in archivio.' : ''}`}
                        onSi={() => togli(chiusura.n)} onNo={() => setDaChiudere(null)}
                    />
                )}
            </div>

            <div ref={setSopra} />
            {impostazioni && <SettingsModal db={db} onUpdateDb={onUpdateDb} initial={impostazioni} onClose={() => setImpostazioni(false)} />}
            {vista && <Vista quale={vista} db={db} onUpdateDb={onUpdateDb} onChiudi={() => setVista(null)} onPaziente={(id) => { setVista(null); mettiPaziente(attiva, id); }} />}
        </>
    );
};
