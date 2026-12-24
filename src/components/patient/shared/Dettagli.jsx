import { useState } from 'react';
import { useDalPaziente } from './dalPazienteCtx';
import { breve, caricoUltimo, fraseSerie, numero, sostituzioni, volte } from './datiPaziente';

// Pezzi del dettaglio di un esercizio o di un pasto: uguali nel pannello e accanto alle righe.

export const Note = ({ lista, quante = 3 }) => {
    const [tutte, setTutte] = useState(false);
    return (
        <>
            <ul className="dp-note">
                {(tutte ? lista : lista.slice(0, quante)).map((n, i) => (
                    <li key={i}>
                        <p>{n.testo}</p>
                        <small>{[breve(n.data), n.serie && `serie ${n.serie}`, n.tipo === 'messaggio' && 'messaggio'].filter(Boolean).join(' · ')}</small>
                    </li>
                ))}
            </ul>
            {lista.length > quante && (
                <button type="button" className="dp-altro" onClick={() => setTutte(!tutte)}>
                    {tutte ? 'Meno' : `Tutte (${lista.length})`}
                </button>
            )}
        </>
    );
};

export const DettaglioEsercizio = ({ v, tempo }) => (
    <>
        {v.ultimo && (
            <dl>
                <dt>Ultima volta, {breve(v.ultimo.data)}</dt>
                <dd>{fraseSerie(v.ultimo.serie, tempo)}{v.ultimo.rpe ? ` · RPE ${numero(v.ultimo.rpe)}` : ''}</dd>
                <dt>In tutto</dt>
                <dd>{v.volte === 1 ? '1 seduta' : `${v.volte} sedute`}{v.massimo ? ` · massimo ${numero(v.massimo)} kg` : ''}</dd>
            </dl>
        )}
        {v.note.length > 0 && <Note lista={v.note} />}
    </>
);

export const DettaglioPasto = ({ v }) => (
    <>
        {v.registrati > 0 && (
            <dl>
                <dt>Registrato</dt>
                <dd>{volte(v.registrati)}{v.kcal ? ` · media ${v.kcal} kcal` : ''}</dd>
                {sostituzioni(v).length > 0 && (
                    <>
                        <dt>Ha sostituito</dt>
                        {sostituzioni(v).map((x) => (
                            <dd key={`${x.da}|${x.a}`}>{x.da} <i className="ph ph-arrow-right" aria-label="con"></i> {x.a}{x.n > 1 ? ` (${volte(x.n)})` : ''}</dd>
                        ))}
                    </>
                )}
            </dl>
        )}
        {v.note.length > 0 && <Note lista={v.note} />}
    </>
);

const giaScritto = (serie, kg) => serie?.filter((s) => !s.tipo).every((s) => parseFloat(String(s.load ?? '').replace(',', '.')) === kg);

// Scrive i kg solo quando si tocca; poi si può annullare. `onUsa`: l'editor scrive da sé (e ha il suo annulla)
export const UsaCarico = ({ v, id, bersaglio, dove = '', onUsa, serie }) => {
    const dp = useDalPaziente();
    const kg = caricoUltimo(v);
    if (!dp || !kg) return null;
    if (onUsa)
        return giaScritto(serie, kg) ? null : (
            <button type="button" className="dp-usa" onClick={(e) => { e.stopPropagation(); onUsa(kg); }}>
                Usa {numero(kg)} kg{dove}
            </button>
        );
    if (!dp.carico) return null;
    const messo = dp.carico.messo(id);
    if (messo)
        return (
            <span className="dp-messo" role="status">
                <i className="ph ph-check" aria-hidden="true"></i> {numero(messo.kg)} kg inseriti
                <button type="button" onClick={(e) => { e.stopPropagation(); dp.carico.annulla(id); }}>Annulla</button>
            </span>
        );
    if (!dp.carico.serve(bersaglio, kg)) return null;
    return (
        <button type="button" className="dp-usa" onClick={(e) => { e.stopPropagation(); dp.carico.metti(id, bersaglio, kg); }}>
            Usa {numero(kg)} kg{dove}
        </button>
    );
};
