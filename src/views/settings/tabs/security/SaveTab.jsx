import React, { useState } from 'react';
import { useArchive } from '../../../../storage/ArchiveProvider';
import { getAutoMinutes, setAutoMinutes } from '../../../../storage/autoSave';
import { Page, Group, Segmented, Status } from '../../ui/kit';

// Impostazioni → "Salvataggio automatico"
export const SaveTab = () => {
    const a = useArchive();
    const [auto, setAuto] = useState(String(getAutoMinutes()));
    const [chiedi, setChiedi] = useState(false); // avviso prima di "a ogni modifica"
    const applica = (v) => { setAuto(v); setAutoMinutes(Number(v)); setChiedi(false); };
    // "a ogni modifica" è pensata per Chrome: qui, senza cartella, riempirebbe Download di file
    const scegli = (v) => (v === '-1' ? setChiedi(true) : applica(v));
    return (
        <Page title="Salvataggio automatico" intro="URBIOS può salvare da solo il file aggiornato, ogni tanto, quando ci sono modifiche.">
            {a.folderSupported ? (
                <Group title="Già attivo" icon="save">
                    <p className="mb-2"><Status tone="ok">Il tuo browser salva da solo nella cartella Archivio URBIOS</Status></p>
                    <p className="st-hint">Non serve fare altro: le modifiche vanno sempre nello stesso file, con una copia di riserva.</p>
                </Group>
            ) : (
                <>
                    <Group title="Ogni quanto salvare" icon="save">
                        <Segmented options={[['0', 'Mai'], ['-1', 'A ogni modifica'], ['10', '10 minuti'], ['30', '30 minuti'], ['60', '1 ora']]} value={auto} onChange={scegli} />
                        <p className="st-hint" style={{ marginTop: 12 }}>{auto === '0' ? 'Salvi tu, quando vuoi. Ogni 20 minuti ti ricordiamo di farlo.' : auto === '-1' ? 'Pochi secondi dopo ogni modifica il file si scarica da solo. Con questo browser significa un file nuovo ogni volta: tantissimi file in Download.' : `Ogni ${auto === '60' ? 'ora' : auto + ' minuti'}, se ci sono modifiche, il file si scarica da solo.`}</p>
                    </Group>
                    {chiedi && (
                        <section role="alert" className="panel" style={{ marginTop: 14, padding: '22px 24px', border: '2px solid var(--ink)' }}>
                            <b style={{ display: 'block', fontSize: 17, letterSpacing: '-.01em' }}>Questa scelta è pensata per Chrome</b>
                            <p style={{ margin: '6px 0 14px', fontSize: 14, lineHeight: 1.5, color: 'var(--muted)' }}>
                                Con questo browser ogni modifica scarica un file nuovo: dopo una giornata ti ritrovi con centinaia di file in Download. Se non puoi usare Chrome, scegli un intervallo (10 minuti, 30 minuti o 1 ora).
                            </p>
                            <div className="st-btns">
                                <button type="button" className="st-btn is-primary" onClick={() => setChiedi(false)}>Scelgo un intervallo</button>
                                <button type="button" className="st-btn is-secondary" onClick={() => applica('-1')}>La voglio lo stesso</button>
                            </div>
                        </section>
                    )}
                    <section className="panel" style={{ marginTop: 14, padding: '22px 24px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                        <div style={{ flex: '1 1 280px', minWidth: 0 }}>
                            <b style={{ display: 'block', fontSize: 17, letterSpacing: '-.01em' }}>Con Chrome non serve</b>
                            <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.5, color: 'var(--muted)' }}>
                                Con questo browser ogni salvataggio scarica un file nuovo in Download: in poco tempo ti ritrovi con tantissimi file, e il giorno dopo è facile aprire quello sbagliato. Con Chrome (gratis) l’archivio si salva da solo, sempre nello stesso file.
                            </p>
                        </div>
                        <a className="st-btn is-primary" href="https://www.google.com/chrome/" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>Installa Chrome</a>
                    </section>
                </>
            )}
        </Page>
    );
};
