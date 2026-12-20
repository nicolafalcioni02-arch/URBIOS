import React, { useState } from 'react';
import { ExportSection } from './ExportSection';
import { ImportSection } from './ImportSection';
import { Page, Segmented, Group, Note, Select } from '../../ui/kit';
import { useArchive } from '../../../../storage/ArchiveProvider';
import { getAutoMinutes, setAutoMinutes } from '../../../../storage/autoSave';
import { stripExample } from '../../../../storage/example/example'; // il paziente di esempio non si esporta

// Impostazioni → "Importa ed esporta"
export const DataExchangeTab = ({ db, onUpdateDb }) => {
    const [part, setPart] = useState('export');
    const a = useArchive();
    const [auto, setAuto] = useState(getAutoMinutes());
    return (
        <Page title="Importa ed esporta" intro="Porta i dati dove ti servono (Excel, Word, ricerca) o unisci dati da altri file. Tutto resta sul tuo dispositivo.">
            {!a.folderSupported && !a.ephemeral && (
                <Group title="Salvataggio automatico" icon="save" hint="Ogni tanto URBIOS scarica da solo il file aggiornato, se ci sono modifiche.">
                    <Select value={String(auto)} onChange={(v) => { setAuto(Number(v)); setAutoMinutes(Number(v)); }} options={[{ value: '0', label: 'No, salvo io' }, { value: '10', label: 'Ogni 10 minuti' }, { value: '30', label: 'Ogni 30 minuti' }, { value: '60', label: 'Ogni ora' }]} />
                    <Note tone="warn" className="mt-3" title="Meglio usare Chrome">
                        Con questo browser ogni salvataggio scarica un file nuovo nella cartella Download: in poco tempo ti ritrovi con tantissimi file, e il giorno dopo è facile aprire quello sbagliato. Con Chrome (gratis) l'archivio si salva da solo, sempre nello stesso file. <a href="https://www.google.com/chrome/" target="_blank" rel="noopener noreferrer" className="underline font-semibold">Installa Chrome</a>
                    </Note>
                </Group>
            )}
            <div className="mb-5">
                <Segmented
                    options={[
                        ['export', 'Esporta'],
                        ['import', 'Importa'],
                    ]}
                    value={part}
                    onChange={setPart}
                />
            </div>
            {part === 'export' ? <ExportSection db={stripExample(db)} /> : <ImportSection db={db} onUpdateDb={onUpdateDb} />}
        </Page>
    );
};
