import React from 'react';
import { UrbiosLogo } from '../../../brand/UrbiosLogo.jsx';
import { Clamp } from '../Clamp.jsx';
import { arr, estMinutes } from '../logic.js';
import { RetroIcon } from './icons.jsx';

// Home in aspetto retrò: la scrivania di un vecchio computer. In alto la barra di sistema, al centro UNA finestra con la cosa
// da fare adesso (il nome sta sullo schermo col tramonto), sotto le icone degli strumenti. Stessi dati e azioni di Home.jsx.
const LABEL = { eat: 'Pasti', weight: 'Peso', visit: 'Visita', shop: 'Spesa', notes: 'Appunti' };

export const RetroHome = ({ hero, meal, mealName, hasDiet, empty, tiles, alerts, date, onNav, onAct }) => {
    let win = null;
    if (hero) {
        const part = hero.st.state === 'part', done = hero.st.state === 'done';
        win = {
            file: 'allenamento.exe',
            what: done ? 'Ultimo allenamento' : part ? 'Allenamento iniziato' : 'Prossimo allenamento',
            name: hero.day.titolo,
            status: [`${arr(hero.day.esercizi).length} esercizi`, `${estMinutes(hero.day)} min`],
            go: part ? 'Riprendi' : 'Inizia',
            run: () => onNav({ name: part ? 'live' : 'train', id: hero.meta.docId, w: hero.w, d: hero.di }),
        };
    } else if (hasDiet) {
        win = { file: 'pasto.exe', what: meal ? 'Prossimo pasto' : 'Pasti di oggi', name: mealName || 'Tutto registrato', status: [], go: meal ? 'Registra' : 'Apri la dieta', run: () => onAct('eat') };
    } else if (empty) {
        win = { file: 'posta.exe', what: 'In attesa del piano', name: 'Nessun piano', status: ['Quando il professionista te lo invia compare qui.'] };
    }
    return (
        <div className="rt-home">
            <header className="rt-bar"><span><UrbiosLogo size={18} />URBIOS</span><span>{date}</span></header>
            {alerts}
            {win && (
                <section className="rt-win" data-win={win.file} aria-label={win.what + ': ' + win.name}>
                    <div className="rt-screen">
                        <small>{win.what}</small>
                        <Clamp as="b" lines={3} title={win.what} text={win.name} className={win.name.length > 18 ? 'is-long' : ''} />
                        <div className="rt-logo" aria-hidden="true"><UrbiosLogo /></div>
                    </div>
                    {win.status.length > 0 && <div className="rt-status">{win.status.map((x) => <span key={x}>{x}</span>)}</div>}
                    {win.go && <button type="button" className="rt-go" onClick={win.run}>{win.go}</button>}
                </section>
            )}
            <nav className="rt-icons" aria-label="Azioni rapide">
                {tiles.map((x) => (
                    <button key={x.k} type="button" aria-label={x.q + (x.v ? ' ' + x.v : '')} onClick={() => onAct(x.k)}>
                        <i><RetroIcon name={x.k} />{x.v ? <b>{x.v}</b> : null}</i>
                        <span>{LABEL[x.k] || x.q}</span>
                    </button>
                ))}
            </nav>
        </div>
    );
};
