// Il piano aperto nel programma (dieta di una visita o scheda) → documento da dare al paziente. PURO.
// Lo usano l'invio online (ui/SendAction.jsx) e il piano senza server (offline/).
// `source`: dieta { visit }, training { id, scheda }.
import { dietToDocument } from './dietDoc.js';
import { trainingToDocument } from './trainingDoc.js';
import { buildFoodMap, normName } from '../../components/patient/diet/analysis/drvEngine.js';
import { archivioAlimenti } from '../../rotta/logic/dieta.js';
import { summarizeSets, getMassimali } from '../../components/patient/training/logic/trainingModel.js';
import { oneRmFor, isCardio } from '../../components/patient/training/logic/analysis.js';
import { loadFromPct } from '../../components/patient/training/logic/science/oneRm.js';
import { dayTarget } from '../../components/patient/diet/guided/guidedLogic.js';

export const documentoDaPiano = ({ db, patient, kind, source }) => {
    if (kind === 'diet') {
        let mappa;
        const d = source.visit.dettagli;
        return dietToDocument({
            foodOf: (nome) => (mappa ||= buildFoodMap(archivioAlimenti(db))).get(normName(nome)),
            days: d.diet_plan_data || [], targets: d.diet_targets, targetOf: (g) => dayTarget(g, d.diet_targets), notes: d.diet_notes, supplements: d.diet_supplements,
        });
    }
    return trainingToDocument({
        scheda: source.scheda, summarizeSets, sesso: patient?.sesso, minuti: (nome) => !!nome && !!isCardio({ name: nome }),
        // lo stesso numero che si vede in grigio nella riga della serie
        caricoDi: (nome, pct) => loadFromPct(oneRmFor(getMassimali(patient), nome), parseFloat(String(pct).replace(',', '.')), 0.5),
    });
};
