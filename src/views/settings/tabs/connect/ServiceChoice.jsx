import React, { useState } from 'react';
import { Radio, Field } from '../../ui/kit';
import { CHOICES, choiceOf } from '../../../../connect/transport/services';

// Scelta del servizio di scambio (D-20): la fa il professionista, niente è preselezionato. `value` = db.connect.relayUrl.
export const ServiceChoice = ({ value, onChange }) => {
    const [mine, setMine] = useState(choiceOf(value) === 'mio');
    const picked = mine ? 'mio' : choiceOf(value);
    const pick = (id) => { setMine(id === 'mio'); onChange(CHOICES.find((c) => c.id === id).url || ''); };
    return (
        <fieldset className="mb-4">
            <legend className="fld-label">Servizio di scambio: chi trasporta i messaggi</legend>
            <p className="st-hint mb-2">Porta i piani, già cifrati, dal tuo dispositivo al telefono del paziente e non può leggerli. È un servizio di altri, senza garanzie: scegli tu quale usare.</p>
            {CHOICES.map((c) => <Radio key={c.id} name="servizio" value={c.id} current={picked} onChange={pick} label={c.label} hint={c.hint} />)}
            {picked === 'mio' && <Field className="max-w-md mt-2" label="Indirizzo (https:// oppure wss://; due wss:// separati da uno spazio)" value={value} onChange={(e) => onChange(e.target.value)} placeholder="wss://…" autoComplete="off" spellCheck={false} />}
        </fieldset>
    );
};
