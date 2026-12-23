import React from 'react';

// Il sesso entra in quasi tutte le formule: se manca in anagrafica i calcoli usano quelle maschili, e va detto.
export const sexKnown = (patient) => /^[mf]/i.test(String(patient?.sesso || ''));

export const SexMissing = ({ patient, onPick }) =>
    sexKnown(patient) ? null : (
        <div className="fld-warn" style={{ marginBottom: 14 }} role="alert">
            Sesso non indicato: le formule stanno usando quelle maschili.
            {onPick && (
                <span className="flex gap-2 mt-2">
                    {[['M', 'Maschio'], ['F', 'Femmina']].map(([v, l]) => (
                        <button key={v} type="button" className="vw-chip" onClick={() => onPick('sesso', v)}>{l}</button>
                    ))}
                </span>
            )}
        </div>
    );
