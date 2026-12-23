// Hacker mode — le schermate dello studio che esistono già (agenda, contabilità, Chef), aperte sopra il terminale.
import React from 'react';
import { dateKey } from '../components/agenda/agendaLogic';
import { AgendaView } from '../views/agenda/AgendaView';
import { InvoicesView } from '../invoices/InvoicesView';
import { Chef } from '../chef/Chef';

export const Vista = ({ quale, db, onUpdateDb, onChiudi, onPaziente }) => {
    const qui = { db, onUpdateDb, onBack: onChiudi, onOpenPatient: onPaziente };
    return (
        <div className="tm-vista">
            {quale === 'agenda' ? <AgendaView {...qui} initial={{ date: dateKey(new Date()) }} /> : quale === 'fatture' ? <InvoicesView {...qui} /> : <Chef {...qui} />}
            <button className="tm-torna" onClick={onChiudi}>Torna al terminale</button>
        </div>
    );
};
