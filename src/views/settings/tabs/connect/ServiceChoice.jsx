import React from 'react';
import { Field } from '../../ui/kit';

// Indirizzo del servizio di scambio: solo per chi ne ha uno proprio (D-22). `value` = db.connect.relayUrl.
export const ServiceChoice = ({ value, onChange }) => (
    <fieldset className="mb-4">
        <legend className="fld-label">Servizio di scambio: chi trasporta i messaggi</legend>
        <p className="st-hint mb-2">Serve solo se vuoi che i piani arrivino da soli, e devi averne uno tuo (con un contratto sul trattamento dei dati). Senza, usa il QR stampato col piano o «Copia il piano per l'app».</p>
        <Field className="max-w-md" label="Indirizzo (https:// oppure wss://; due wss:// separati da uno spazio)" value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://…" autoComplete="off" spellCheck={false} />
    </fieldset>
);
