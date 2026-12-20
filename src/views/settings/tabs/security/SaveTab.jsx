import React, { useState } from 'react';
import { useArchive } from '../../../../storage/ArchiveProvider';
import { getAutoMinutes, setAutoMinutes } from '../../../../storage/autoSave';
import { Page, Group, Note, Select, Status } from '../../ui/kit';

// Impostazioni → "Salvataggio automatico"
export const SaveTab = () => {
    const a = useArchive();
    const [auto, setAuto] = useState(getAutoMinutes());
    return (
        <Page title="Salvataggio automatico" intro="Ogni tanto URBIOS può salvare da solo il file aggiornato, se ci sono modifiche.">
            {a.folderSupported ? (
                <Group title="Già attivo" icon="save">
                    <p className="mb-2"><Status tone="ok">Il tuo browser salva da solo nella cartella Archivio URBIOS</Status></p>
                    <p className="st-hint">Non serve fare altro: le modifiche vanno sempre nello stesso file, con una copia di riserva.</p>
                </Group>
            ) : (
                <Group title="Ogni quanto" icon="save">
                    <Select value={String(auto)} onChange={(v) => { setAuto(Number(v)); setAutoMinutes(Number(v)); }} options={[{ value: '0', label: 'No, salvo io' }, { value: '10', label: 'Ogni 10 minuti' }, { value: '30', label: 'Ogni 30 minuti' }, { value: '60', label: 'Ogni ora' }]} />
                    <Note tone="warn" className="mt-3" title="Meglio usare Chrome">
                        Con questo browser ogni salvataggio scarica un file nuovo nella cartella Download: in poco tempo ti ritrovi con tantissimi file, e il giorno dopo è facile aprire quello sbagliato. Con Chrome (gratis) l'archivio si salva da solo, sempre nello stesso file.{' '}
                        <a href="https://www.google.com/chrome/" target="_blank" rel="noopener noreferrer" className="underline font-semibold">Installa Chrome</a>
                    </Note>
                </Group>
            )}
        </Page>
    );
};
