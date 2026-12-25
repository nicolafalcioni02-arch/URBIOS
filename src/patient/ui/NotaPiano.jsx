import React, { useEffect, useRef, useState } from 'react';
import { Icon, Attrezzi } from './bits.jsx';
import { arr, toolsOf, ymd, fmtDay } from './logic.js';
import { nomeDi } from './studio.js';

// Le note scritte accanto al piano (un pasto, un esercizio): partono con il prossimo aggiornamento.
export const noteSu = (log, tipo, su) => arr(toolsOf(log).notePiano).filter((n) => n.tipo === tipo && n.su === su).sort((a, b) => b.il - a.il);
// Il professionista può aver chiesto di non ricevere note: allora non si propone di scriverne.
export const noteAttive = (rt) => rt.scambio?.stato().studio?.cosa?.note !== false;
const quando = (t) => (ymd(t) === ymd() ? 'oggi' : fmtDay(ymd(t)));

// `onFatto`: chi la apre in un passo tutto suo torna indietro appena la nota è salvata o lasciata.
export const NotaPiano = ({ rt, tipo, su, aperta, onFatto }) => {
    const studio = rt.scambio?.stato().studio, note = noteSu(rt.log.get(), tipo, su);
    const [scrivo, setScrivo] = useState(!!aperta && !note.length), [testo, setTesto] = useState(''), [via, setVia] = useState(null);
    const bozza = useRef(''), campo = useRef(null);
    bozza.current = scrivo ? testo : '';
    const aggiungi = (t) => rt.log.update((l) => { toolsOf(l).notePiano.push({ id: 'n' + Date.now(), il: Date.now(), tipo, su, testo: t.slice(0, 300) }); });
    // chiudendo il foglio senza toccare «Salva» la nota scritta non va persa
    useEffect(() => () => { const t = bozza.current.trim(); if (t) aggiungi(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
    if (!noteAttive(rt)) return null;
    const salva = () => { const t = testo.trim(); if (!t) return; bozza.current = ''; setTesto(''); setScrivo(false); aggiungi(t); onFatto?.(); };
    const annulla = () => { bozza.current = ''; setTesto(''); setScrivo(false); if (!note.length) onFatto?.(); };
    const togli = (id) => { setVia(null); rt.log.update((l) => { const t = toolsOf(l); t.notePiano = t.notePiano.filter((n) => n.id !== id); }); };
    return (
        <section className="np" aria-label={'Note per ' + nomeDi(studio)}>
            {note.map((n) => (via === n.id
                ? <div className="np-n is-via" key={n.id} role="alertdialog" aria-label="Cancella la nota"><p>Cancello la nota?</p><button type="button" className="np-si" onClick={() => togli(n.id)}>Cancella</button><button type="button" className="np-no" onClick={() => setVia(null)}>No</button></div>
                : <div className="np-n" key={n.id}><p>{n.testo}<small>Tua nota, {quando(n.il)}</small></p><button type="button" className="np-x" aria-label="Cancella la nota" onClick={() => setVia(n.id)}><Icon name="trash" size={18} /></button></div>))}
            {scrivo ? (
                <div className="np-f">
                    <textarea ref={campo} className="pt-input" rows={3} maxLength={300} autoFocus aria-label={'Nota per ' + nomeDi(studio)} placeholder={tipo === 'pasto' ? 'Per esempio: troppo abbondante' : 'Per esempio: mi dà fastidio la spalla'} value={testo} onChange={(e) => setTesto(e.target.value)} />
                    <Attrezzi campo={campo} valore={testo} onValore={setTesto} max={300} />
                    <div><button type="button" className="np-si" disabled={!testo.trim()} onClick={salva}>Salva la nota</button><button type="button" className="np-no" onClick={annulla}>Annulla</button></div>
                </div>
            ) : <button type="button" className="np-nuova" onClick={() => setScrivo(true)}><Icon name="note" size={20} />Scrivi una nota per {nomeDi(studio)}</button>}
        </section>
    );
};
