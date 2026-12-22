// Pannelli brevi: obiettivo, interruzione, ponte con un'AI esterna, scorciatoie.
import React, { useRef, useState } from 'react';
import { memoria } from '../logic/memoria';
import { giornoBreve, it, oggiIso, segno } from '../logic/base';
import { creaPacchetto, USI } from '../logic/ponte';
import { Area, Campo, Num, Pannello, Scelta, Sel } from '../ui/parti';

export const Obiettivo = ({ p, inds, ind, onChiudi, onSalva, onTogli }) => {
    const voci = inds.filter((x) => x.gruppo !== 'alimentazione' && !x.massimale);
    const [quale, setQuale] = useState(ind || voci[0]?.id || 'peso');
    const gia = memoria(p).obiettivi.find((x) => x.ind === quale), x = inds.find((y) => y.id === quale), u = x?.punti[x.punti.length - 1];
    const [bozza, setBozza] = useState({});
    const b = bozza[quale] || { valore: gia?.valore ?? null, entro: gia?.entro || '' };
    const set = (patch) => setBozza({ ...bozza, [quale]: { ...b, ...patch } });
    return (
        <Pannello titolo="Obiettivo" sotto="Un valore scritto da te, accanto a quello misurato." onChiudi={onChiudi} piede={<><button className="rt-b" disabled={!(b.valore > 0)} onClick={() => onSalva({ ind: quale, valore: b.valore, entro: b.entro })}>Salva</button>{gia && <button className="rt-p" onClick={() => onTogli(quale)}>Togli</button>}</>}>
            <form className="rt-modulo" onSubmit={(e) => { e.preventDefault(); if (b.valore > 0) onSalva({ ind: quale, valore: b.valore, entro: b.entro }); }}>
                <button type="submit" hidden />
                <Campo nome="Indicatore"><Sel nome="Indicatore" value={quale} onChange={setQuale} voci={(voci.length ? voci : [{ id: 'peso', nome: 'Peso', unita: 'kg' }]).map((y) => [y.id, `${y.nome}${y.unita ? `, ${y.unita}` : ''}`])} /></Campo>
                <div className="rt-campi"><Campo nome="Valore"><Num key={quale} data-inizio="" nome="Valore" u={x?.unita ?? 'kg'} value={b.valore} onChange={(v) => set({ valore: v })} /></Campo><Campo nome="Entro il" sotto="facoltativo"><input type="date" value={b.entro} onChange={(e) => set({ entro: e.target.value })} /></Campo></div>
                {u && <p className="rt-g">Ultimo valore: {it(u.v, x.dec)} {x.unita}, {giornoBreve(u.t)}.{b.valore > 0 && ` Differenza ${segno(b.valore - u.v, x.dec)} ${x.unita}.`}</p>}
            </form>
        </Pannello>
    );
};

// un periodo da ricordare guardando la linea: una vacanza, uno stop. Solo date e parole di chi scrive.
export const Pausa = ({ p, id, onChiudi, onSalva, onTogli }) => {
    const vecchia = memoria(p).pause.find((x) => x.id === id), [x, setX] = useState(vecchia || { da: oggiIso(), a: '', nota: '' }), ok = x.da && (!x.a || x.a >= x.da);
    return (
        <Pannello titolo="Interruzione" sotto="Un periodo segnato sulla linea del tempo." onChiudi={onChiudi} piede={<><button className="rt-b" disabled={!ok} onClick={() => onSalva(x)}>Salva</button>{vecchia && <button className="rt-p" onClick={() => onTogli(vecchia.id)}>Togli</button>}</>}>
            <form className="rt-modulo" onSubmit={(e) => { e.preventDefault(); if (ok) onSalva(x); }}>
                <button type="submit" hidden />
                <div className="rt-campi"><Campo nome="Dal"><input type="date" value={x.da} onChange={(e) => setX({ ...x, da: e.target.value })} /></Campo><Campo nome="Al" sotto={ok ? 'vuoto = ancora in corso' : 'la fine è prima dell’inizio'}><input type="date" value={x.a} aria-invalid={!ok || undefined} onChange={(e) => setX({ ...x, a: e.target.value })} /></Campo></div>
                <Campo nome="Nota" sotto="facoltativa, si legge sul grafico"><input data-inizio="" value={x.nota} placeholder="vacanza" onChange={(e) => setX({ ...x, nota: e.target.value })} /></Campo>
            </form>
        </Pannello>
    );
};

export const AiEsterna = ({ p, db, attivo, onAttiva, onChiudi, onNota }) => {
    const [uso, setUso] = useState('studio'), [t, setT] = useState(''), [r, setR] = useState(''), [copiato, setCopiato] = useState(null), pre = useRef(null);
    const pac = t.trim() ? creaPacchetto({ uso, testo: t, paziente: p, db }) : null, u = USI.find((x) => x.id === uso);
    const copia = async () => { try { await navigator.clipboard.writeText(pac.testo); setCopiato('Copiato. Incollalo nell’AI che usi.'); } catch { const s = window.getSelection(), g = document.createRange(); g.selectNodeContents(pre.current); s.removeAllRanges(); s.addRange(g); setCopiato('Testo selezionato: copialo dalla tastiera.'); } };
    return (
        <Pannello titolo="AI esterna" sotto="Copia e incolla a mano, senza collegamenti. Domande generali di studio o testi da riscrivere." onChiudi={onChiudi}>
            <div className="rt-modulo">
                <label className="rt-spunta"><input type="checkbox" checked={attivo} onChange={(e) => onAttiva(e.target.checked)} /><span>{attivo ? 'Acceso' : 'Spento'}<small>Del paziente non esce niente: né dati, né misure, né diario.</small></span></label>
                {attivo && (
                    <>
                        <Scelta nome="Uso" voci={USI.map((x) => [x.id, x.nome])} value={uso} onChange={(v) => { setUso(v); setCopiato(null); }} />
                        <Campo nome={u.id === 'studio' ? 'La domanda' : 'Il testo'} sotto="Senza nomi, luoghi, numeri o condizioni di salute."><Area value={t} onChange={(v) => { setT(v); setCopiato(null); }} righe={3} placeholder={u.esempio} aria-invalid={pac?.errore ? true : undefined} /></Campo>
                        {pac?.errore && <p className="rt-errore" role="alert">{pac.errore}</p>}
                        {pac?.testo && <><p className="rt-et">Esattamente ciò che verrà copiato</p><pre ref={pre} tabIndex={0}>{pac.testo}</pre><button type="button" className="rt-p" onClick={copia}>Copia</button>{copiato && <p className="rt-g" role="status">{copiato}</p>}</>}
                        <Campo nome="La risposta" sotto="Diventa una nota di testo. Non modifica piani, schede o calcoli."><Area value={r} onChange={setR} righe={3} /></Campo>
                        <button type="button" className="rt-p" disabled={!r.trim() || !p} onClick={() => onNota(r.trim(), 'risposta di un’AI esterna, incollata da te')}>Salva come nota</button>
                    </>
                )}
            </div>
        </Pannello>
    );
};

const TASTI = [
    ['Sul grafico', [['un tocco', 'sceglie «allora»: ogni riga mostra allora, oggi e la differenza'], ['trascinare', 'sceglie un intervallo'], ['la maniglia dopo oggi', 'traccia uno scenario: valore in verticale, data in orizzontale'], ['la maniglia sulle kcal', 'il conto al contrario, dall’energia al valore'], ['le barre in basso', 'aprono il piano o la scheda di allora'], ['il nome di una riga', 'la porta in primo piano, in grande'], ['due dita di lato', 'scorrono il tempo; con Ctrl o pizzicando cambia il periodo']]],
    ['Scrivendo', [['peso 81,2 vita 88', 'la visita di oggi, anche intera'], ['plica addome 18', 'una plica, in millimetri'], ['2100 kcal', 'un dato di un altro professionista'], ['corsa 3 volte 45 min', 'lo stesso, per l’allenamento'], ['un testo incollato', 'il diario del paziente, da confermare']]],
    ['Tasti', [['↑ ↓ Invio', 'nella lista, scegliere e aprire'], ['← →', 'sul paziente, «allora» alla data prima o dopo'], ['Alt ← →', 'paziente precedente o successivo'], ['Alt 1 … 5', 'andamento, misure, piano, scheda, diario'], ['⌘K', 'cercare o scrivere'], ['⌘Z', 'annullare'], ['⌘P', 'stampare ciò che si guarda'], ['Esc', 'tornare indietro, fino alla lista']]],
];
export const Tasti = ({ onChiudi }) => (
    <Pannello titolo="Gesti e tasti" sotto="Ogni cosa ha anche il suo comando visibile." onChiudi={onChiudi}>
        {TASTI.map(([n, l]) => <section key={n}><h3>{n}</h3><dl className="rt-tasti">{l.map(([k, t]) => <div key={k}><dt>{k}</dt><dd>{t}</dd></div>)}</dl></section>)}
    </Pannello>
);
