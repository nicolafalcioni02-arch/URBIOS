import React from 'react';

// Annuncio dell'ultimo aggiornamento in cima all'elenco pazienti. Per il prossimo: cambia `id` e le voci.
const ANNUNCIO = {
    id: '2026-12-visite-e-aggancio',
    titolo: 'Aggiornamento: visite, salute femminile e terapie',
    voci: [
        'La salute femminile è un passo a sé, subito dopo l\'anamnesi: situazione, dati, sintomi con le note, storia. Puoi aggiungere dati e sintomi tuoi.',
        'Anche la visita di controllo parte dall\'anamnesi.',
        '«Salva visita» salva e torna a «Che visita è?», senza aprire altro.',
        'La dieta prende i dati dall\'ultima visita: con «Cambia» ne scegli un\'altra.',
        'La situazione scelta guida anche i riferimenti nutrizionali, la domanda di URBIOS AI e gli esami di gravidanza (nascosti per gli uomini e in menopausa).',
        'Da due visite in su, «Ciclo e valori nel tempo» mette a confronto la situazione con peso ed esami.',
        'La situazione ormonale entra nella sezione Ricerca. I risultati indicano associazioni, non cause.',
        'Integratori e farmaci hanno un elenco con dose e date, analizzabile nella sezione Ricerca.',
        'Le circonferenze destra e sinistra restano visibili quando torni sul passo.',
        'Corretto «Metabolismo glucidico».',
    ],
};

export const UpdateBanner = ({ db, onUpdateDb }) => {
    if (db.annuncioVisto === ANNUNCIO.id) return null;
    return (
        <div className="panel mb-4 rise" role="status">
            <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-[15px] text-[color:var(--ink)]">{ANNUNCIO.titolo}</h3>
                <button onClick={() => onUpdateDb((prev) => ({ ...prev, annuncioVisto: ANNUNCIO.id }))} className="vw-chip !h-8 text-[12.5px] flex-none">
                    Ho capito
                </button>
            </div>
            <ul className="list-disc pl-5 mt-2 space-y-1 text-[13.5px] leading-snug text-[color:var(--muted)]">
                {ANNUNCIO.voci.map((v) => (
                    <li key={v}>{v}</li>
                ))}
            </ul>
        </div>
    );
};
