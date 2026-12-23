import React from 'react';
import { Group } from '../../../ui/kit';
import { InputGroup } from '../../../../../components/ui/InputGroup';
import { TITOLI, titoloProf } from '../../../../../logic/titolo';

export const PersonalDataSection = ({ localUser, updateUser }) => {
    return (
        <Group title="Dati anagrafici" icon="user">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InputGroup label="Nome" value={localUser.nome} name="nome" onChange={updateUser} />
                <InputGroup label="Cognome" value={localUser.cognome} name="cognome" onChange={updateUser} />
                <div>
                    <span className="fld-label">Titolo</span>
                    <div className="flex gap-2 flex-wrap mt-1.5">
                        {TITOLI.map((t) => (
                            <button key={t} type="button" onClick={() => updateUser('titolo', t)} className="vw-chip" aria-pressed={titoloProf(localUser) === t} style={{ boxShadow: 'none', ...(titoloProf(localUser) === t && { background: 'var(--ink)', color: 'var(--paper)', borderColor: 'var(--ink)' }) }}>{t}</button>
                        ))}
                    </div>
                </div>
                <InputGroup label="Data di nascita" type="date" value={localUser.data_nascita} name="data_nascita" onChange={updateUser} />
                <InputGroup label="Luogo di nascita" value={localUser.luogo_nascita} name="luogo_nascita" onChange={updateUser} />
                <InputGroup label="Codice fiscale" value={localUser.codice_fiscale} name="codice_fiscale" onChange={updateUser} />
                <InputGroup label="Indirizzo residenza" value={localUser.indirizzo_residenza} name="indirizzo_residenza" onChange={updateUser} />
                <InputGroup label="Telefono" type="tel" value={localUser.telefono} name="telefono" onChange={updateUser} />
                <InputGroup label="Email personale" type="email" value={localUser.email} name="email" onChange={updateUser} />
                <InputGroup label="PEC personale" type="email" value={localUser.pec_personale} name="pec_personale" onChange={updateUser} />
                <InputGroup
                    label="Firma digitale (testo)"
                    placeholder="Es. Firmato digitalmente da..."
                    value={localUser.firma_digitale}
                    name="firma_digitale"
                    onChange={updateUser}
                />
            </div>
        </Group>
    );
};
