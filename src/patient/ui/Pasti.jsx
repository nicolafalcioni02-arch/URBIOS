import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Sheet } from './bits.jsx';
import { NotaPiano, noteSu, noteAttive } from './NotaPiano.jsx';
import { Titolo, Punti, Lato, Tasto, Comandi } from './mondo/pezzi.jsx';
import { Palco } from './mondo/Mondo.jsx';
import { tazza, ciotola, mela, luna } from './mondo/forme.js';
import { tipoPasto } from './Disegni.jsx';
import { arr, mealKcal, mealKey, ymd, dietDayToday, toolsOf } from './logic.js';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';

const FORME = { colazione: ['tazza', tazza], pranzo: ['ciotola', ciotola], spuntino: ['mela', mela], cena: ['luna', luna], altro: ['ciotola', ciotola] };

// I pasti di oggi, uno per volta: ognuno è una forma di bollicine. Tenendo premuto si apre il pasto, da confermare,
// cambiare o completare; «Dieta» apre il piano completo con storico e macro.
export const Pasti = ({ rt, onMeal, onExtra, onTutta }) => {
    const meta = rt.docs.list().find((d) => d.kind === 'diet'), doc = meta && rt.docs.get(meta.docId);
    const giorni = arr(doc && doc.body && doc.body.giorni), log = rt.log.get(), date = ymd();
    const di = Math.max(0, Math.min(giorni.length - 1, meta ? dietDayToday(log, meta.docId, giorni, date) : 0)), pasti = arr(giorni[di] && giorni[di].pasti);
    const chiave = (i) => mealKey(meta && meta.docId, di, i, date);
    const primo = () => Math.max(0, pasti.findIndex((_, i) => !log.meals[chiave(i)]));
    const [scelto, setScelto] = useState(primo), [nota, setNota] = useState(null);
    if (!pasti.length) return (
        <div className="mo"><div className="pf-firma mo-firma"><UrbiosLogo size={26} /><b>URBIOS</b></div><Titolo t="Pasti" sotto={meta ? 'Nessun pasto oggi' : 'In attesa della dieta'} /><Palco chiave="mela" crea={mela} etichetta="Una mela" /><div className="mo-basso" /></div>
    );
    const i = Math.min(scelto, pasti.length - 1), meal = pasti[i], rec = log.meals[chiave(i)], [nomeForma, forma] = FORME[tipoPasto(meal.nome)] || FORME.altro;
    const note = noteSu(log, 'pasto', meal.nome).length;
    const apri = () => onMeal({ docId: meta.docId, d: di, m: i });
    const conferma = () => onMeal({ docId: meta.docId, d: di, m: i, conferma: true });   // confermato, si torna alla sfera più piena
    const annulla = () => rt.log.update((l) => { delete l.meals[chiave(i)]; });
    const cambiaGiorno = () => { const n = (di + 1) % giorni.length; setScelto(0); rt.log.update((l) => { toolsOf(l).dietDay = { date: ymd(), docId: meta.docId, d: n }; }); };
    return (
        <div className="mo mo-pasti">
            <div className="pf-firma mo-firma"><UrbiosLogo size={26} /><b>URBIOS</b></div>
            <Titolo t={meal.nome} sotto={rec ? rec.kcal + ' kcal, segnato' : mealKcal(meal) + ' kcal'} />
            {giorni.length > 1 && <button type="button" className="mo-pillola" aria-label={'Giorno di dieta: ' + giorni[di].titolo + '. Tocca per cambiare'} onClick={cambiaGiorno}>{giorni[di].titolo}</button>}
            <Palco chiave={nomeForma} crea={forma} etichetta={meal.nome} />
            <div className="mo-basso">
                <Punti etichetta="Pasti di oggi" voci={pasti.map((p, k) => ({ nome: p.nome, fatto: !!log.meals[chiave(k)] }))} i={i} onScegli={setScelto} />
                <Comandi
                    sinistra={[noteAttive(rt) ? <Lato key="n" icona="note" nome="Nota" segno={note ? String(note) : ''} onClick={() => setNota(meal.nome)} /> : <span key="s" className="mo-lato" aria-hidden="true" />, <Lato key="t" icona="calendar" nome="Dieta" onClick={onTutta} />]}
                    destra={[<Lato key="f" icona="plus" nome="Fuori piano" onClick={() => onExtra({ names: pasti.map((p) => p.nome) })} />, rec ? <Lato key="x" icona="close" nome="Annulla" onClick={annulla} /> : <span key="x" className="mo-lato" aria-hidden="true" />]}>
                    {rec ? <Tasto key="ok" icona="check" nome="Pasto segnato: apri" sotto="Segnato" onTocco={apri} /> : <Tasto key="si" icona="check" nome={'Apri e conferma ' + meal.nome} onTenuto={conferma} />}
                </Comandi>
            </div>
            {nota !== null && createPortal(<Sheet title={'Nota su ' + nota} onClose={() => setNota(null)}><div className="sch-foglio"><NotaPiano key={nota} rt={rt} tipo="pasto" su={nota} aperta /></div></Sheet>, document.body)}
        </div>
    );
};
