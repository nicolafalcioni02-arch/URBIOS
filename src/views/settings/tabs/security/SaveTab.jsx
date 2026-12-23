import React, { useState } from 'react';
import { useArchive } from '../../../../storage/ArchiveProvider';
import { getAutoMinutes, setAutoMinutes } from '../../../../storage/autoSave';
import { isIos } from '../../../../install'; // su iPhone anche Chrome ha il motore di Safari: non va consigliato
import { Page, Group, Radio, Status } from '../../ui/kit';

// Impostazioni → "Salvataggio automatico"
export const SaveTab = () => {
    const a = useArchive();
    const [auto, setAuto] = useState(String(getAutoMinutes()));
    const [chiedi, setChiedi] = useState(false); // avviso prima di "a ogni modifica"
    const applica = (v) => { setAuto(v); setAutoMinutes(Number(v)); setChiedi(false); };
    // "a ogni modifica" è pensata per Chrome: qui, senza cartella, riempirebbe Download di file
    const scegli = (v) => (v === '-1' ? setChiedi(true) : applica(v));
    return (
        <Page title="Salvataggio automatico" intro="Così non ti devi ricordare di salvare.">
            {a.folderSupported ? (
                <Group title="Già attivo" icon="save">
                    <p className="mb-2"><Status tone="ok">Il tuo browser salva da solo</Status></p>
                    <p className="st-hint">Non devi fare niente: il file è sempre uno solo, con una copia di riserva.</p>
                </Group>
            ) : (
                <>
                    <Group title="Ogni quanto salvare" icon="save">
                        <div className="st-choices" style={{ display: 'grid', gap: 4 }}>
                            <Radio name="auto" value="0" current={auto} onChange={scegli} label="Mai" hint="Salvi tu. Ogni 20 minuti ti ricordo io di farlo." />
                            <Radio name="auto" value="60" current={auto} onChange={scegli} label="Ogni ora" hint="Salva da solo." />
                            <Radio name="auto" value="30" current={auto} onChange={scegli} label="Ogni 30 minuti" hint="Salva da solo." />
                            <Radio name="auto" value="10" current={auto} onChange={scegli} label="Ogni 10 minuti" hint="Salva da solo." />
                            <Radio name="auto" value="-1" current={auto} onChange={scegli} label="A ogni modifica" hint={isIos() ? 'Crea un file a ogni modifica.' : 'Va bene solo con Chrome.'} />
                        </div>
                    </Group>
                    {chiedi && (
                        <section role="alert" className="panel" style={{ marginTop: 14, padding: '22px 24px', border: '2px solid var(--ink)' }}>
                            <b style={{ display: 'block', fontSize: 17, letterSpacing: '-.01em' }}>Meglio non farlo con Safari</b>
                            <p style={{ margin: '6px 0 14px', fontSize: 14, lineHeight: 1.5, color: 'var(--muted)' }}>
                                Ogni modifica crea un file nuovo. In un giorno ne hai centinaia. {isIos() ? 'Scegli un tempo.' : 'Scegli un tempo, oppure usa Chrome.'}
                            </p>
                            <div className="st-btns">
                                <button type="button" className="st-btn is-primary" onClick={() => setChiedi(false)}>Scelgo un tempo</button>
                                <button type="button" className="st-btn is-secondary" onClick={() => applica('-1')}>Lo voglio comunque</button>
                            </div>
                        </section>
                    )}
                    {!isIos() && <section className="panel" style={{ marginTop: 14, padding: '22px 24px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                        <div style={{ flex: '1 1 280px', minWidth: 0 }}>
                            <b style={{ display: 'block', fontSize: 17, letterSpacing: '-.01em' }}>Meglio usare Chrome</b>
                            <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.5, color: 'var(--muted)' }}>
                                Con Safari ogni salvataggio crea un file nuovo, e i file si accumulano. Con Chrome il file è sempre uno solo e si salva da solo. È gratis.
                            </p>
                        </div>
                        <a className="st-btn is-primary" href="https://www.google.com/chrome/" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>Installa Chrome</a>
                    </section>}
                </>
            )}
        </Page>
    );
};
