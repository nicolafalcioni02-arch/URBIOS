import React, { useState } from 'react';
import { Icon } from '../bits.jsx';

// La scheda in aspetto retrò: UNA finestra. In alto la settimana (frecce) e il giorno (linguette), poi gli esercizi in righe
// come un elenco di file, in fondo il tasto per cominciare. Stessi dati di TrainDetail.jsx.
// Senza onBack è la prima schermata di «Schede» (sopra la barra delle applicazioni); `azioni` = tasti a destra del titolo.
export const RetroScheda = ({ titolo, weeks, w, setW, days, d, setD, stati, righe, min, done, tot, azione, onBack, onStart, azioni }) => {
    const [open, setOpen] = useState(null);
    const vai = (fn, n) => { setOpen(null); fn(n); };
    return (
        <div className={'rt-scheda' + (onBack ? '' : ' is-tab')}>
            <header className="rt-bar rt-sk-bar">{onBack && <button type="button" aria-label="Indietro" onClick={onBack}><Icon name="back" size={18} /></button>}<b>{titolo}</b>{azioni}</header>
            <section className="rt-win rt-sk" data-win="scheda.lst" aria-label={titolo}>
                {weeks.length > 1 && (
                    <div className="rt-sk-w" role="group" aria-label="Settimana">
                        <button type="button" aria-label="Settimana prima" disabled={w === 0} onClick={() => vai(setW, w - 1)}><Icon name="back" size={18} /></button>
                        <b>Settimana {w + 1} di {weeks.length}{weeks[w].scarico ? ' (scarico)' : ''}</b>
                        <button type="button" aria-label="Settimana dopo" className="is-next" disabled={w === weeks.length - 1} onClick={() => vai(setW, w + 1)}><Icon name="back" size={18} /></button>
                    </div>
                )}
                {days.length > 1
                    ? <div className="rt-sk-d" role="tablist">{days.map((x, i) => <button key={i} type="button" role="tab" aria-selected={i === d} className={i === d ? 'is-on' : ''} onClick={() => vai(setD, i)}>{stati[i].state === 'done' && <Icon name="check" size={14} />}{x.titolo}</button>)}</div>
                    : <b className="rt-sk-t">{days[0].titolo}</b>}
                <p className="rt-sk-s">{righe.length} esercizi, {min} minuti, {done} serie fatte su {tot}</p>
                <ol key={w + '-' + d}>
                    {righe.map((r, i) => (
                        <li key={i} className={(open === i ? 'is-open' : '') + (r.fatte >= r.n ? ' is-done' : '')}>
                            <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                                <i>{r.fatte >= r.n ? <Icon name="check" size={16} /> : i + 1}</i>
                                <span><b>{r.ss ? r.ss + ' · ' : ''}{r.nome}</b><small>{r.info.map((x) => <em key={x}>{x}</em>)}</small></span>
                                <u aria-hidden="true"><Icon name="chev" size={16} /></u>
                            </button>
                            {open === i && <div className="rt-sk-x">{r.dettagli}</div>}
                        </li>
                    ))}
                </ol>
                <button type="button" className="rt-go" onClick={onStart}>{azione}</button>
            </section>
        </div>
    );
};
