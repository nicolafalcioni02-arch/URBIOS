import React, { useState } from 'react';
import { Area, Campo, Pannello, Scelta } from '../ui/parti';

// Nuovo paziente o dati di base: ciò che serve ai calcoli e ciò che va avuto sotto gli occhi scrivendo un piano. Il resto dell'anagrafica resta nei suoi campi, intatto.
const SCRITTI = [['allergie', 'Allergie e intolleranze'], ['patologie', 'Patologie'], ['farmaci', 'Farmaci e integratori'], ['obiettivo', 'Cosa chiede'], ['note', 'Note']];
const testo = (x) => (Array.isArray(x) ? x.map((y) => y?.nome || y).join(', ') : String(x || ''));
export const Paziente = ({ p, onChiudi, onSalva }) => {
    const [d, setD] = useState({ nome: p?.nome || '', cognome: p?.cognome || '', sesso: p?.sesso || '', dataNascita: p?.dataNascita || '', cellulare: p?.cellulare || '' });
    const [scritti, setScritti] = useState({}); // solo i campi davvero toccati
    const set = (k) => (e) => setD({ ...d, [k]: e?.target ? e.target.value : e });
    const ok = d.nome.trim() || d.cognome.trim();
    const invia = (e) => { e.preventDefault(); if (ok) onSalva(p ? { ...d, ...scritti } : { id: Math.random().toString().slice(2, 8), ...d, ...scritti, nome: d.nome.trim(), cognome: d.cognome.trim(), sesso: d.sesso || 'M', status: 'Attivo', visite: [] }); };
    return (
        <Pannello titolo={p ? 'Dati del paziente' : 'Nuovo paziente'} sotto="Bastano il nome o il cognome. Sesso e data di nascita servono alle formule." onChiudi={onChiudi} piede={<button className="rt-b" form="rt-paz" disabled={!ok}>{p ? 'Salva' : 'Crea'}</button>}>
            <form id="rt-paz" onSubmit={invia} className="rt-modulo">
                <Campo nome="Nome"><input data-inizio value={d.nome} onChange={set('nome')} autoComplete="off" /></Campo>
                <Campo nome="Cognome"><input value={d.cognome} onChange={set('cognome')} autoComplete="off" /></Campo>
                <div className="rt-campo"><span>Sesso nelle formule</span><Scelta nome="Sesso" voci={[['F', 'Femmina'], ['M', 'Maschio']]} value={d.sesso} onChange={set('sesso')} /></div>
                <Campo nome="Data di nascita"><input type="date" max={new Date().toLocaleDateString('en-CA')} value={d.dataNascita || ''} onChange={set('dataNascita')} /></Campo>
                <Campo nome="Telefono"><input type="tel" value={d.cellulare} onChange={set('cellulare')} autoComplete="off" /></Campo>
                {SCRITTI.map(([k, n]) => <Campo key={k} nome={n}><Area righe={1} value={scritti[k] ?? testo(p?.[k])} onChange={(x) => setScritti({ ...scritti, [k]: x })} /></Campo>)}
            </form>
        </Pannello>
    );
};
