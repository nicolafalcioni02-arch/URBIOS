// Pannelli brevi: obiettivo, appunto, ponte con un'AI esterna, scorciatoie.
import React, { useRef, useState } from 'react';
import { memoria } from '../logic/memoria';
import { giornoBreve, it, segno } from '../logic/base';
import { creaPacchetto, USI } from '../logic/ponte';
import { Area, Campo, FONDO, Num, Pannello, Scelta, Sel } from '../ui/parti';

export const Obiettivo = ({ p, inds, ind, onChiudi, onSalva, onTogli }) => {
    const voci = inds.filter((x) => x.gruppo !== 'alimentazione' && !x.massimale);
    const [quale, setQuale] = useState(ind || voci[0]?.id || 'peso');
    const gia = memoria(p).obiettivi.find((x) => x.ind === quale), x = inds.find((y) => y.id === quale), u = x?.punti[x.punti.length - 1];
    const [bozza, setBozza] = useState({});
    const b = bozza[quale] || { valore: gia?.valore ?? null, entro: gia?.entro || '' };
    const set = (patch) => setBozza({ ...bozza, [quale]: { ...b, ...patch } });
    return (
        <Pannello titolo="Obiettivo" sotto="Un valore scritto da te, accanto a quello misurato." onChiudi={onChiudi} piede={<><button className="rt-b pieno" disabled={!(b.valore > 0)} onClick={() => onSalva({ ind: quale, valore: b.valore, entro: b.entro })}>Salva</button>{gia && <button className="rt-b" onClick={() => onTogli(quale)}>Togli</button>}</>}>
            <form className="rt-modulo" onSubmit={(e) => { e.preventDefault(); if (b.valore > 0) onSalva({ ind: quale, valore: b.valore, entro: b.entro }); }}>
                <button type="submit" hidden />
                <Campo nome="Indicatore"><Sel nome="Indicatore" value={quale} onChange={setQuale} voci={(voci.length ? voci : [{ id: 'peso', nome: 'Peso', unita: 'kg' }]).map((y) => [y.id, `${y.nome}${y.unita ? `, ${y.unita}` : ''}`])} /></Campo>
                <div className="rt-due"><Campo nome="Valore"><Num key={quale} data-inizio="" nome="Valore" u={x?.unita ?? 'kg'} value={b.valore} onChange={(v) => set({ valore: v })} /></Campo><Campo nome="Entro il" sotto="facoltativo"><input type="date" value={b.entro} onChange={(e) => set({ entro: e.target.value })} /></Campo></div>
                {u && <p className="rt-fonte">Ultimo valore: {it(u.v, x.dec)} {x.unita}, {giornoBreve(u.t)}.{b.valore > 0 && ` Differenza ${segno(b.valore - u.v, x.dec)} ${x.unita}.`}</p>}
            </form>
        </Pannello>
    );
};

export const Appunto = ({ inizio = '', onChiudi, onSalva }) => {
    const [t, setT] = useState(inizio);
    return (
        <Pannello titolo="Appunto" sotto="Testo libero, resta nello storico del paziente." onChiudi={onChiudi} piede={<button className="rt-b pieno" disabled={!t.trim()} onClick={() => onSalva(t.trim(), 'scritto da te')}>Salva</button>}>
            <div className="rt-modulo"><Area data-inizio="" aria-label="Appunto" value={t} onChange={setT} righe={6} /></div>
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
                <label className="rt-interruttore"><input type="checkbox" checked={attivo} onChange={(e) => onAttiva(e.target.checked)} /><span>{attivo ? 'Acceso' : 'Spento'}<small>Del paziente non esce niente: né dati, né misure, né diario.</small></span></label>
                {attivo && (
                    <>
                        <Scelta nome="Uso" voci={USI.map((x) => [x.id, x.nome])} value={uso} onChange={(v) => { setUso(v); setCopiato(null); }} />
                        <Campo nome={u.id === 'studio' ? 'La domanda' : 'Il testo'} sotto="Senza nomi, luoghi, numeri o condizioni di salute."><Area value={t} onChange={(v) => { setT(v); setCopiato(null); }} righe={3} placeholder={u.esempio} aria-invalid={pac?.errore ? true : undefined} /></Campo>
                        {pac?.errore && <p className="rt-errore" role="alert">{pac.errore}</p>}
                        {pac?.testo && <><p className="rt-et">Esattamente ciò che verrà copiato</p><pre ref={pre} tabIndex={0}>{pac.testo}</pre><button type="button" className="rt-b" onClick={copia}>Copia</button>{copiato && <p className="rt-fonte" role="status">{copiato}</p>}</>}
                        <Campo nome="La risposta" sotto="Diventa un appunto di testo. Non modifica piani, schede o calcoli."><Area value={r} onChange={setR} righe={3} /></Campo>
                        <button type="button" className="rt-b" disabled={!r.trim() || !p} onClick={() => onNota(r.trim(), 'risposta di un’AI esterna, incollata da te')}>Salva come appunto</button>
                    </>
                )}
            </div>
        </Pannello>
    );
};

const TASTI = [['⌘K', 'cercare un paziente, aprire qualsiasi cosa, scrivere «peso 82,4»'], ['1 2 3 4', 'quadro, alimentazione, allenamento, diario'], ['V', 'nuova visita'], ['C', 'calcoli'], ['E', 'dato di un professionista esterno'], ['I', 'importare il diario'], ['P', 'stampa'], ['⌘Z', 'annullare l’ultima modifica'], ['Alt ↑ ↓', 'paziente precedente o successivo'], ['Esc', 'chiudere il pannello']];
export const Tasti = ({ onChiudi }) => (
    <Pannello titolo="Scorciatoie" sotto="Ogni scorciatoia ha anche il suo pulsante." onChiudi={onChiudi}>
        <dl className="rt-tasti">{TASTI.map(([k, t]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{t}</dd></div>)}</dl>
        <p className="rt-fonte">{FONDO}</p>
    </Pannello>
);
