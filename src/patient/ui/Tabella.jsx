import React, { useEffect, useRef, useState } from 'react';
import { arr, currentWeek, dayStatus, daySets, parseDrop, parseSets, testoDrop, testoExtra } from './logic.js';
import { fattoDi, serieFatte } from './muscles.js';

// La scheda in tabella, per chi vuole leggere i dati: l'andamento del mesociclo (una colonna a settimana,
// si tocca per sceglierla), poi una tabella per giorno: il nome dell'esercizio su una riga sua, sotto i numeri in colonna.
// Volutamente semplice: righe e colonne, niente ornamenti.

const numeri = (s) => (String(s || '').replace(/,/g, '.').match(/\d+(\.\d+)?/g) || []).map(Number);
const media = (l) => (l.length ? String(Math.round(l.reduce((a, b) => a + b, 0) / l.length * 2) / 2).replace('.', ',') : '–');   // al mezzo punto: di più sarebbe finto
const esercizi = (week) => arr(week.giorni).flatMap((g) => arr(g.esercizi));

// «4x10» → 4×10; «4 serie: 12 / 10 / 8» → 4×12/10/8
const serieRip = (e) => { const { n, reps } = parseSets(e.serie); return reps ? `${n}×${reps.replace(/\s*\/\s*/g, '/')}` : String(n); };
const COLONNE = [['serie', 'Serie', serieRip], ['carico', 'Kg'], ['pct', '% max'], ['rpe', 'Fatica'], ['tempo', 'Ritmo'], ['rec', 'Pausa']];

// i valori corti stanno su una riga, quelli lunghi vanno a capo tra le parole (o dopo la barra); si spezza solo una parola che non ci starebbe mai
const Valore = ({ v }) => { const t = String(v).replace(/\//g, '/\u200b'); return <td className={t.length <= 8 ? 'corto' : /[^\s\u200b]{13}/.test(t) ? 'lungo' : undefined}>{t}</td>; };

export const Tabella = ({ log, docId, titolo, weeks }) => {
    const [scelta, setW] = useState(() => currentWeek(log, docId, weeks)), meso = useRef(null);
    const w = Math.min(scelta, weeks.length - 1), week = weeks[w];
    // con tante settimane la tabella scorre di lato: quella scelta sta in vista, senza muovere la pagina
    useEffect(() => { const m = meso.current, th = m && m.querySelector('th.on'); if (th) m.scrollLeft = th.offsetLeft - (m.clientWidth - th.offsetWidth) / 2; }, [w]);
    // colonne che il professionista ha compilato almeno una volta: le altre non compaiono
    const colonne = COLONNE.filter(([k]) => weeks.some((x) => esercizi(x).some((e) => e[k])));
    const sedute = Math.max(...weeks.map((x) => arr(x.giorni).length));
    const scarichi = weeks.map((x, i) => (x.scarico ? i + 1 : null)).filter(Boolean);
    const righe = [
        ['Serie', weeks.map((x) => arr(x.giorni).reduce((t, g) => t + daySets(g), 0))],
        ['Fatica', weeks.map((x) => media(esercizi(x).flatMap((e) => numeri(e.rpe))))],
        ['Fatti', weeks.map((x, i) => `${arr(x.giorni).filter((g, d) => dayStatus(log, docId, i, d, g).state === 'done').length}/${arr(x.giorni).length}`)],
    ];
    return (
        <div className="tb">
            <h2>{titolo}</h2>
            <p className="tb-sotto">{weeks.length === 1 ? '1 settimana' : `${weeks.length} settimane`}, {sedute === 1 ? '1 seduta' : `${sedute} sedute`} a settimana{scarichi.length > 0 && <><br />Scarico: settiman{scarichi.length === 1 ? 'a' : 'e'} {scarichi.join(', ').replace(/, (\d+)$/, ' e $1')}</>}</p>

            <div className="tb-meso" ref={meso}>
                <table>
                    <thead><tr><th scope="row">Sett.</th>{weeks.map((x, i) => <th key={i} className={i === w ? 'on' : ''}><button type="button" aria-pressed={i === w} aria-label={`Settimana ${i + 1}${x.scarico ? ', scarico' : ''}`} onClick={() => setW(i)}>{i + 1}</button></th>)}</tr></thead>
                    <tbody>{righe.map(([nome, valori]) => <tr key={nome}><th scope="row">{nome}</th>{valori.map((v, i) => <td key={i} className={i === w ? 'on' : ''} onClick={() => setW(i)}>{v}</td>)}</tr>)}</tbody>
                </table>
            </div>

            {week.nota && <p className="tb-nota">{week.nota}</p>}

            {arr(week.giorni).map((g, d) => {
                const f = fattoDi(log, docId, w, d, g);
                return (
                    <section key={w + '-' + d}>
                        <h3>{g.titolo || `Allenamento ${d + 1}`}{f && <small>{f.testo}</small>}</h3>
                        {g.nota && <p className="tb-nota">{g.nota}</p>}
                        <table className="tb-t">
                            <thead><tr>{colonne.map(([k, l]) => <th key={k} scope="col">{l}</th>)}</tr></thead>
                            {arr(g.esercizi).map((e, i) => {
                                const drop = parseDrop(e.drop), risc = testoExtra(e.risc), defat = testoExtra(e.defat), svolte = arr(f && f.sets[i]);
                                const extra = risc || drop.length > 0 || defat || e.note || svolte.length > 0;
                                return (
                                    <tbody key={i}>
                                        <tr><th scope="rowgroup" colSpan={colonne.length}>{e.nome}{e.ss && <em>Superserie {e.ss}</em>}</th></tr>
                                        <tr>{colonne.map(([k, , come]) => <Valore key={k} v={(come ? come(e) : e[k]) || '–'} />)}</tr>
                                        {extra && <tr className="tb-extra"><td colSpan={colonne.length}>
                                            {risc && <p><b>Riscaldamento:</b> {risc}</p>}
                                            {drop.length > 0 && <p>{testoDrop(drop, parseSets(e.serie).n)}</p>}
                                            {defat && <p><b>Defaticamento:</b> {defat}</p>}
                                            {e.note && <p>{e.note}</p>}
                                            {svolte.length > 0 && <p><b>Fatto:</b> {serieFatte(svolte, e.serie)}</p>}
                                        </td></tr>}
                                    </tbody>
                                );
                            })}
                        </table>
                    </section>
                );
            })}
        </div>
    );
};
