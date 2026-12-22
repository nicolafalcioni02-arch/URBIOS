import React, { useState } from 'react';

export const Tasti = ({ onChiudi }) => (
    <div className="sheet-back" onClick={onChiudi}>
        <div className="sheet rt-tasti" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Scorciatoie">
            <h3>Senza mouse</h3>
            <dl>
                {[['Inizia a scrivere', '83,4 · 80 kg in 12 settimane · −200 · prot 1,8 · un nome'], ['↑ ↓', 'Tira la linea'], ['← →', 'Sfoglia le versioni passate'], ['Invio', 'Prova la proposta, poi conferma'], ['Esc', 'Scarta la bozza'], ['Spazio', 'Peso o Carico'], ['Pag ↑ ↓ oppure ⌥ ↑ ↓', 'Paziente prima o dopo'], ['⌘ Z', 'Annulla l’ultima conferma']].map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}
            </dl>
            <button className="rt-no" autoFocus onClick={onChiudi}>Chiudi</button>
        </div>
    </div>
);

// stesso formato di paziente che crea la schermata Pazienti
export const NuovoPaziente = ({ onChiudi, onCrea }) => {
    const [f, setF] = useState({ nome: '', cognome: '', sesso: 'M' });
    const ok = f.nome.trim() && f.cognome.trim();
    return (
        <div className="sheet-back" onClick={onChiudi}>
            <form className="sheet rt-nuovo" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === 'Escape' && onChiudi()} onSubmit={(e) => { e.preventDefault(); if (ok) onCrea({ id: Math.random().toString().slice(2, 8), nome: f.nome.trim(), cognome: f.cognome.trim(), sesso: f.sesso, dataNascita: '', status: 'Attivo', visite: [] }); }}>
                <h3>Nuovo paziente</h3>
                <input className="fld" autoFocus placeholder="Nome" aria-label="Nome" value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} />
                <input className="fld" placeholder="Cognome" aria-label="Cognome" value={f.cognome} onChange={(e) => setF({ ...f, cognome: e.target.value })} />
                <div className="seg">{[['M', 'Maschio'], ['F', 'Femmina']].map(([x, t]) => <button key={x} type="button" className={f.sesso === x ? 'on' : ''} aria-pressed={f.sesso === x} onClick={() => setF({ ...f, sesso: x })}>{t}</button>)}</div>
                <button className="rt-si" disabled={!ok}>Inizia la linea</button>
            </form>
        </div>
    );
};
