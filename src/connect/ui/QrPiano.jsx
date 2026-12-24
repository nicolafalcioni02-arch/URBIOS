import React, { useEffect, useState } from 'react';
import qrcode from 'qrcode-generator';
import { preparaPiani } from '../offline/prepara';
import { pezziQr, PEZZO } from '../offline/formato';
import './qrPiano.css';

// Pagina stampata «Il tuo piano sul telefono»: i QR che l'app del paziente inquadra. Nessun servizio di scambio.
const PER_FOGLIO = 9, PEZZO_MAX = 1400;   // oltre, i quadretti diventano troppo fitti per un telefono

// Disegno SVG di un QR; `testo` = un carattere per byte.
const Qr = ({ testo, label }) => {
    const qr = qrcode(0, 'M');
    qr.addData(testo, 'Byte');
    qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return <svg viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" role="img" aria-label={label}><path d={d} fill="#000" /></svg>;
};
const inCaratteri = (bytes) => { let t = ''; for (const x of bytes) t += String.fromCharCode(x); return t; };
// l'app paziente sta accanto a quella del professionista (…/professionista/ → …/paziente/): nessun indirizzo nel codice
const indirizzoApp = () => (typeof location !== 'undefined' && location.protocol === 'https:' && /\/professionista\//.test(location.pathname)
    ? new URL('../paziente/', location.href).href : null);

// le stesse icone dei tasti dell'app, così il paziente le riconosce
const ICONE = {
    home: <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
    user: <><circle cx="12" cy="8" r="3.6" /><path d="M5 20c.6-3.6 3.6-5.6 7-5.6s6.4 2 7 5.6" /></>,
    qr: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><path d="M14 14h2v2M20 14v6h-4M14 20h.01" /></>,
};
const Passo = ({ n }) => <svg className="qp-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONE[n]}</svg>;

export const QrPiano = ({ db, patient, piani }) => {
    const [stato, setStato] = useState(null);
    const chiave = piani.map((p) => `${p.kind}:${p.kind === 'diet' ? p.source.visit.id : p.source.id}`).join('|');
    useEffect(() => {
        let via = false;
        if (!piani.length) { setStato({ errore: 'Non c’è ancora un piano da portare sul telefono.' }); return undefined; }
        preparaPiani({ db, patient, piani })
            .then((bytes) => {
                const max = Math.max(PEZZO, Math.ceil(bytes.length / PER_FOGLIO));
                if (via) return;
                setStato(max > PEZZO_MAX ? { errore: 'Questo piano è troppo lungo per un foglio di QR: dallo al paziente con «Copia il piano per l’app».' } : { pezzi: pezziQr(bytes, max) });
            })
            .catch((e) => { if (!via) setStato({ errore: e?.message === 'PIANO_TROPPO_GRANDE' ? 'Il piano è troppo grande per l’app.' : 'Non sono riuscito a preparare i QR: ' + (e?.message || 'errore') }); });
        return () => { via = true; };
    }, [db, patient, chiave]); // eslint-disable-line react-hooks/exhaustive-deps

    const app = indirizzoApp(), n = stato?.pezzi?.length || 0;
    const cosa = [piani.some((p) => p.kind === 'diet') && 'la dieta', piani.some((p) => p.kind === 'training') && 'l’allenamento'].filter(Boolean).join(' e ');
    return (
        <div className="qp">
            <h1>Il tuo piano sul telefono</h1>
            <ol>
                <li>Apri l’app <b>URBIOS</b> sul telefono.</li>
                <li>Tocca la casetta <Passo n="home" /> <b>Oggi</b>, poi <Passo n="user" /> <b>Profilo</b>, poi <Passo n="qr" /> <b>Aggiungi</b>.
                    <small>La prima volta, con l’app ancora vuota, tocca subito <b>Inquadra il piano</b>.</small></li>
                {n > 1 ? <>
                    <li>Tieni fermo il telefono sopra un quadrato finché compare <b>«Preso 1 di {n}»</b>.</li>
                    <li>Passa al quadrato successivo, uno alla volta, finché compare <b>«Fatto!»</b>.</li>
                </> : <li>Tieni fermo il telefono sopra il quadrato{cosa ? ' (dentro c’è ' + cosa + ')' : ''} finché compare <b>«Fatto!»</b>.</li>}
            </ol>
            <p className="qp-alt">Non ci riesci? Chiedimi di mandarti il piano in un messaggio.</p>
            {stato?.errore && <p className="qp-errore">{stato.errore}</p>}
            {!stato && <p>Preparo i QR…</p>}
            {n > 0 && <div className={'qp-griglia ' + (n === 1 ? 'n1' : n <= 4 ? 'n2' : 'n3')}>
                {stato.pezzi.map((p, i) => (
                    <figure key={i}><Qr testo={inCaratteri(p)} label={`QR ${i + 1} di ${n}`} />{n > 1 && <figcaption>{i + 1} di {n}</figcaption>}</figure>
                ))}
            </div>}
            {app && <div className="qp-app"><Qr testo={app} label="QR per aprire l’app" /><p><b>Non hai ancora l’app?</b> Inquadra questo con la fotocamera del telefono.<br />{app}</p></div>}
        </div>
    );
};
