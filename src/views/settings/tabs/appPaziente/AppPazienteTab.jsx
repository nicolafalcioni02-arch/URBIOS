import React from 'react';
import { InputGroup, TextAreaGroup } from '../../../../components/ui/InputGroup';
import { impostazioniApp, numeroWhatsApp, PREDEFINITE } from '../../../../connect/scambio/studio';
import { Btn, Check, Group, Note, Page, Segmented } from '../../ui/kit';

// «App paziente»: come il paziente ti risponde → db.appPaziente. Viaggia insieme al prossimo piano consegnato.
const COSE = [['allenamenti', 'Allenamenti e carichi'], ['pasti', 'Diario alimentare'], ['pesi', 'Peso'], ['note', 'Note']];
const GIORNI = [['3', '3 giorni'], ['7', '7 giorni'], ['14', '14 giorni'], ['30', '30 giorni']];
// «393331234567» → «+39 333 123 4567»
const leggibile = (n) => (n.startsWith('39') && n.length === 12 ? `+39 ${n.slice(2, 5)} ${n.slice(5, 8)} ${n.slice(8)}` : `+${n}`);

export const AppPazienteTab = ({ db, onUpdateDb }) => {
    const i = impostazioniApp(db);
    const salva = (campi) => {
        // uscire da un campo senza toccarlo non deve segnare l'archivio come modificato
        if (Object.entries(campi).every(([k, v]) => JSON.stringify(i[k]) === JSON.stringify(v))) return;
        onUpdateDb((prev) => ({ ...prev, appPaziente: { ...(prev.appPaziente || {}), ...campi } }));
    };
    const numero = numeroWhatsApp(i.telefono);
    const scritto = String(i.telefono || '').trim();
    const delProfilo = numeroWhatsApp(db.utente?.telefono);
    const studio = [db.utente?.nome, db.utente?.cognome].filter(Boolean).join(' ');
    const cosa = COSE.filter(([k]) => i.cosa[k] !== false).map(([, l]) => l.toLowerCase());

    return (
        <Page title="App paziente" intro="Consegni il piano, il paziente ti risponde su WhatsApp, tu incolli il messaggio in Aggiornamenti. Queste scelte arrivano sul suo telefono con il prossimo piano che gli dai.">
            <Group title="Dove ti risponde" icon="phone">
                <div className="space-y-3">
                    <InputGroup label="Il tuo numero WhatsApp" name="telefono" type="tel" placeholder="333 123 4567" value={i.telefono} onChange={(_, v) => salva({ telefono: v })} />
                    {numero && <p className="st-hint">Il paziente scriverà a <b>{leggibile(numero)}</b>.</p>}
                    {!numero && scritto && <Note tone="warn">Questo non sembra un numero di telefono. Scrivilo per intero, con il prefisso se non è italiano.</Note>}
                    {!scritto && <p className="st-hint">Senza numero il paziente sceglie da sé a chi mandare il messaggio.</p>}
                    {delProfilo && delProfilo !== numero && <Btn variant="secondary" size="sm" onClick={() => salva({ telefono: db.utente.telefono })}>Usa quello del profilo ({leggibile(delProfilo)})</Btn>}
                    <InputGroup label="Il nome che il paziente vede" name="nome" placeholder={studio || 'Il tuo studio'} value={i.nome} onChange={(_, v) => salva({ nome: v.trim() })} />
                </div>
            </Group>

            <Group title="Chiedi come va" hint="Ogni tanto l’app glielo ricorda, solo se c’è qualcosa di nuovo da mandare.">
                <Check label="Ricorda al paziente di aggiornarti" checked={i.richiesta} onChange={(v) => salva({ richiesta: v })} />
                {i.richiesta && (
                    <div className="mt-3 space-y-3">
                        <div>
                            <span className="fld-label">Ogni quanto</span>
                            <Segmented options={GIORNI} value={String(i.ogniGiorni)} onChange={(v) => salva({ ogniGiorni: Number(v) })} />
                        </div>
                        <TextAreaGroup label="Il messaggio che vede" name="testo" rows={2} placeholder={PREDEFINITE.testo} value={i.testo} onChange={(_, v) => salva({ testo: v.trim() })} />
                    </div>
                )}
            </Group>

            <Group title="Cosa farti mandare">
                <div className="st-griglia">
                    {COSE.map(([k, l]) => <Check key={k} label={l} checked={i.cosa[k] !== false} onChange={(v) => salva({ cosa: { ...i.cosa, [k]: v } })} />)}
                </div>
            </Group>

            <Group title="Come lo vede il paziente">
                <div className="st-tel" aria-label="Anteprima">
                    <p className="st-tel-nome">{i.nome || studio || 'Il tuo studio'}</p>
                    {i.richiesta && <p className="st-tel-bolla">{i.testo || PREDEFINITE.testo}</p>}
                    <span className="st-tel-tasto">Manda aggiornamento</span>
                    <p className="st-tel-sotto">
                        {cosa.length ? `Con ${cosa.join(', ')}` : 'Solo il messaggio'}
                        {numero ? ` · a ${leggibile(numero)}` : ''}
                        {i.richiesta ? ` · te lo ricorda ogni ${i.ogniGiorni} giorni` : ''}
                    </p>
                </div>
            </Group>
        </Page>
    );
};
