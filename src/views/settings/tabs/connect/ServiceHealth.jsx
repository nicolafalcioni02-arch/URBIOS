import React, { useState } from 'react';
import { Btn, Note, Status } from '../../ui/kit';
import { diary } from '../../../../connect/help/diary';

// «Controlla il collegamento»: prova vera di ogni servizio scelto (scrive e rilegge un messaggio a perdere).
export const ServiceHealth = ({ api }) => {
    const [busy, setBusy] = useState(false);
    const [res, setRes] = useState(null);
    const run = async () => {
        setBusy(true); setRes(null);
        let got = [];
        try { got = await api.health(); } catch { got = []; }
        diary.record('controllo', got.map((x) => `${x.host}: ${x.ok ? 'funziona' : 'non funziona'}`).join(', ') || 'non riuscito');
        setRes(got); setBusy(false);
    };
    return (
        <div className="mb-4">
            <Btn variant="secondary" icon="link" disabled={busy} onClick={run}>{busy ? 'Controllo…' : 'Controlla il collegamento'}</Btn>
            {res && res.map((x) => <p key={x.host} className="mt-2"><Status tone={x.ok ? 'ok' : 'bad'}>{x.host}: {x.ok ? 'riceve e riconsegna i messaggi' : 'non risponde o non li conserva'}</Status></p>)}
            {res && !res.some((x) => x.ok) && <Note tone="bad" className="mt-2">Nessun servizio funziona adesso: controlla la connessione a internet, poi riprova o scegline un altro.</Note>}
        </div>
    );
};
