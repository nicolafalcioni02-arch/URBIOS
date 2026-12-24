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
                <li>Apri l’app <b>URBIOS</b>.</li>
                <li>Tocca <b>Inquadra il piano</b>.</li>
                <li>{n > 1 ? <>Inquadra i <b>{n} quadrati</b> uno alla volta, da vicino, in qualsiasi ordine.</> : <>Inquadra il quadrato qui sotto{cosa ? ': dentro c’è ' + cosa : ''}.</>}</li>
            </ol>
            {stato?.errore && <p className="qp-errore">{stato.errore}</p>}
            {!stato && <p>Preparo i QR…</p>}
            {n > 0 && <div className={'qp-griglia n' + Math.min(n, 3)}>
                {stato.pezzi.map((p, i) => (
                    <figure key={i}><Qr testo={inCaratteri(p)} label={`QR ${i + 1} di ${n}`} />{n > 1 && <figcaption>{i + 1} di {n}</figcaption>}</figure>
                ))}
            </div>}
            {app && <div className="qp-app"><Qr testo={app} label="QR per aprire l’app" /><p><b>Non hai ancora l’app?</b> Inquadra questo con la fotocamera del telefono.<br />{app}</p></div>}
        </div>
    );
};
