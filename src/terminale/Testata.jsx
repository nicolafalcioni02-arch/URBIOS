// Hacker mode — la riga in alto: logo, le linguette dei terminali aperti, salvataggio e i tasti, ciascuno col suo nome.
import React from 'react';
import { UrbiosLogo } from '../brand/UrbiosLogo';
import { Icona } from './icone';

const Tasto = ({ icona, testo, ...rest }) => <button aria-label={testo} title={testo} {...rest}><Icona nome={icona} /><span>{testo}</span></button>;

// una linguetta per terminale: numero e paziente aperto («~» se nessuno). La × chiude il terminale;
// se è l’unico, lascia il paziente
const Linguetta = ({ s, attiva, sola, onScegli, onChiudi, onLascia }) => (
    <span className={`tm-scheda ${attiva ? 'on' : ''}`}>
        <button className="tm-nome" onClick={() => onScegli(s.n)} aria-current={attiva || undefined} title={`Terminale ${s.n} · Alt+${s.n}`}>
            <i>{s.n}</i><b>{s.nome || '~'}</b>{s.esempio && <small>esempio</small>}
        </button>
        {(!sola || s.nome) && (
            <button className="tm-x" onClick={() => (sola ? onLascia() : onChiudi(s.n))} aria-label={sola ? 'Chiudi il paziente' : `Chiudi il terminale ${s.n}`} title={sola ? 'Chiudi il paziente' : 'Chiudi il terminale · Alt+W'}><Icona nome="chiudi" /></button>
        )}
    </span>
);

export const Testata = ({ schede, attiva, demo, daSalvare, onScegli, onChiudi, onNuova, onLascia, onSalva, onColori, onImpostazioni, onAree, onEsci }) => (
    <header className="tm-testa">
        <span className="tm-marchio"><UrbiosLogo size={22} /><span>URBIOS</span></span>
        <nav className="tm-dove" aria-label="Terminali">
            {schede.map((s) => <Linguetta key={s.n} s={s} attiva={s.n === attiva} sola={schede.length === 1} onScegli={onScegli} onChiudi={onChiudi} onLascia={onLascia} />)}
            <button className="tm-piu" onClick={onNuova} aria-label="Nuovo terminale" title="Nuovo terminale · Alt+T">+</button>
        </nav>
        {demo ? <span className="tm-salvato" title="È la demo: non si salva niente">Demo<span>: non si salva</span></span> : (
            <button className="tm-salvato" onClick={onSalva} title="Salva il file archivio"><span className={`tm-punto ${daSalvare ? 'no' : ''}`} />{daSalvare ? 'Salva' : 'Salvato'}</button>
        )}
        <Tasto icona="colori" testo="Colori e carattere" onClick={onColori} />
        <Tasto icona="impostazioni" testo="Impostazioni" onClick={onImpostazioni} />
        <Tasto icona="aree" testo="Cambia area" onClick={onAree} />
        <Tasto icona="esci" testo="Esci" onClick={onEsci} />
    </header>
);
