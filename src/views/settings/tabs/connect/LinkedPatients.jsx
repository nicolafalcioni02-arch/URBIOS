import React, { useState } from 'react';
import { Group, Btn, Note, Status } from '../../ui/kit';
import { PairPatient } from './PairPatient';
import { diary } from '../../../../connect/help/diary';

// Elenco dei pazienti collegati (o da ricollegare) e avvio di un nuovo collegamento.
export const LinkedPatients = ({ db, api, onUpdateDb }) => {
    const [pairing, setPairing] = useState(false);
    const [msg, setMsg] = useState(null);
    const patients = ((db && db.pazienti) || []).filter((p) => !p.esempio);
    const linked = api.peers.list();
    // da collegare: chi non lo è mai stato e chi ha perso il collegamento («da ricollegare»)
    const toLink = patients.filter((p) => !p.connessione || !linked.some((x) => x.pid === p.connessione.pid));
    const setLink = (id, conn) => onUpdateDb((prev) => ({ ...prev, pazienti: (prev.pazienti || []).map((p) => { if (p.id !== id) return p; const { connessione, ...rest } = p; return conn ? { ...rest, connessione: conn } : rest; }) }));
    const unlink = async (p) => {
        const r = await api.peers.unlink(p.connessione.pid);
        diary.record('scollega', r && r.notified ? 'paziente scollegato e avvisato' : 'paziente scollegato, avviso non consegnato');
        setLink(p.id, null);
        setMsg(r && r.notified ? { text: 'Paziente scollegato e avvisato.' } : { text: 'Paziente scollegato da qui. Non sono riuscito ad avvisarlo: la sua app resterà collegata finché non elimina il collegamento da sé.', tone: 'warn' });
    };
    return (
        <Group title="Pazienti collegati" icon="link">
            {patients.filter((p) => p.connessione).map((p) => {
                const peer = linked.find((x) => x.pid === p.connessione.pid);
                return (
                    <div key={p.id} className="st-row">
                        <span>{`${p.cognome || ''} ${p.nome || ''}`.trim()}{' '}
                            {peer ? <Status tone="ok">collegato{peer.queued ? ` · ${peer.queued} in uscita` : ''}</Status> : <Status tone="warn">da ricollegare</Status>}</span>
                        <Btn variant="ghost" onClick={() => unlink(p)}>Scollega</Btn>
                    </div>
                );
            })}
            {msg && <Note tone={msg.tone || 'ok'}>{msg.text}</Note>}
            {!pairing && <div className="st-btns mt-3"><Btn icon="plus" disabled={!toLink.length} onClick={() => { setMsg(null); setPairing(true); }}>Collega un paziente</Btn></div>}
            {pairing && <PairPatient api={api} patients={toLink} onClose={() => setPairing(false)} onLinked={(id, pid) => setLink(id, { pid, collegatoIl: Date.now() })} />}
        </Group>
    );
};
