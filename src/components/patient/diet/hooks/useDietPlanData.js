import { inMenopausa } from '../../../../logic/womenStatus';
import { useState, useEffect, useRef } from 'react';
import { defaultFoodDB } from '../data/defaultFoodDB';
import { defaultDrv } from '../data/defaultDrv';
import { fixDays } from '../guided/guidedLogic';

// Dati del piano: paziente/visita attiva, calcData, targets, giorni, report, database; autosave sul DB centrale
export const useDietPlanData = ({ db, onUpdateDb, patient, initialVisitId = null }) => {
    // Recupera l'istanza aggiornata del paziente dal DB centrale
    const currentPatient = db?.pazienti?.find((p) => p.id === patient?.id) || patient;
    const listaVisite = currentPatient?.visite || [];

    // NUOVO: Stato per decidere su quale visita stiamo modificando/visualizzando la dieta
    // Di default prende la più recente (indice 0), ma l'utente potrà cambiarla
    const [selectedVisitaId, setSelectedVisitaId] = useState(() => {
        return (initialVisitId && listaVisite.some((v) => v.id === initialVisitId) ? initialVisitId : listaVisite[0]?.id) || null;
    });

    // Trova l'oggetto visita attivo su cui lavorare
    const visitaAttiva = listaVisite.find((v) => v.id === selectedVisitaId) || listaVisite[0] || null;

    // --- Inizializzazione Stati integrati con la visita attiva ---
    // --- Inizializzazione Stati integrati con la visita attiva ---
    // --- Inizializzazione Stati integrati con la visita attiva ---
    // dati di calcolo di partenza per una visita che non ne ha ancora di suoi
    const calcIniziale = () => {
        // Cerca nello storico l'ultima visita reale che contenga almeno un'antropometria
        const ultimaVisitaReale = listaVisite.find((v) => v.dettagli && (v.dettagli.altezza || v.dettagli.cm_vita_min || v.dettagli.peso));

        // Calcolo dell'età reale basata sulla data di nascita (se presente)
        let etaCalcolata = '';
        if (currentPatient?.dataNascita) {
            const oggi = new Date();
            const nascita = new Date(currentPatient.dataNascita);
            etaCalcolata = oggi.getFullYear() - nascita.getFullYear();
            if (oggi.getMonth() < nascita.getMonth() || (oggi.getMonth() === nascita.getMonth() && oggi.getDate() < nascita.getDate())) {
                etaCalcolata--;
            }
        }

        // Estrazione REALE dei dati: se non esistono nel DB, rimangono vuoti ('') o 0
        const sessoReale = currentPatient?.sesso || 'M';
        const pesoReale = parseFloat(visitaAttiva?.peso) || parseFloat(ultimaVisitaReale?.peso) || '';
        const altezzaReale = parseFloat(ultimaVisitaReale?.dettagli?.altezza) || '';
        const vitaReale = parseFloat(ultimaVisitaReale?.dettagli?.cm_vita_min) || '';
        const fianchiReale = parseFloat(ultimaVisitaReale?.dettagli?.cm_fianchi_max) || '';
        const polsoReale = parseFloat(ultimaVisitaReale?.dettagli?.dm_polso) || '';

        return {
            sex: sessoReale,
            age: etaCalcolata,
            weight: pesoReale,
            height: altezzaReale,
            waist: vitaReale,
            hip: fianchiReale,
            wrist: polsoReale,
            fatPct: '', // Vuoto, inseribile a mano o calcolato
            weightTarget: 'actual',
            formula: 'mifflin',
            laf: 1.2, // Coefficiente basale di partenza
            macroTargets: { c: 55, p: 15, f: 30 }, // Azzerati per richiedere impostazione esplicita
            distribution: [
                { id: 1, name: 'Colazione', value: 20 },
                { id: 2, name: 'Spuntino Mattina', value: 10 },
                { id: 3, name: 'Pranzo', value: 35 },
                { id: 4, name: 'Spuntino Pomeriggio', value: 10 },
                { id: 5, name: 'Cena', value: 25 },
            ],
            matrixMode: 'global',
            activeMatrixDayId: null,
            dailyConfigs: {},
        };
    };
    // Se la visita selezionata ha già i suoi dati salvati, usa quelli
    const [calcData, setCalcData] = useState(() => visitaAttiva?.dettagli?.diet_calc_data || calcIniziale());

    const [targets, setTargets] = useState(() => {
        return visitaAttiva?.dettagli?.diet_targets || { kcal: 0, p: 0, c: 0, f: 0, isConfigured: false };
    });

    const [dietDays, setDietDays] = useState(() => {
        return fixDays(visitaAttiva?.dettagli?.diet_plan_data || []);
    });

    const [savedReports, setSavedReports] = useState(() => {
        return visitaAttiva?.dettagli?.diet_saved_reports || [];
    });

    // I dati del paziente restano collegati: l'eta' segue sempre la data di nascita; sesso, peso, altezza, vita, fianchi e polso
    // si riempiono dall'archivio solo se il piano non li ha ancora (cio' che il professionista ha scritto a mano non si tocca).
    const nascita = currentPatient?.dataNascita;
    const sessoP = currentPatient?.sesso;
    const ultimaMisura = listaVisite.find((v) => v.dettagli && (v.dettagli.altezza || v.dettagli.cm_vita_min || v.peso));
    useEffect(() => {
        setCalcData((c) => {
            const next = { ...c };
            const b = nascita ? new Date(nascita) : null;
            if (b && !Number.isNaN(b.getTime())) {
                const o = new Date();
                let eta = o.getFullYear() - b.getFullYear();
                if (o.getMonth() < b.getMonth() || (o.getMonth() === b.getMonth() && o.getDate() < b.getDate())) eta--;
                next.age = eta;
            }
            const fill = (key, val) => {
                if ((next[key] === '' || next[key] == null) && val) next[key] = val;
            };
            if (!next.sex && sessoP) next.sex = sessoP;
            // ogni misura dall'ultimo posto in cui c'è: la visita in sospeso, poi le visite dalla più recente
            const ultimo = (k) => parseFloat(String([currentPatient?.bozza, ...listaVisite.map((v) => ({ peso: v.peso, ...v.dettagli }))].find((d) => parseFloat(d?.[k]))?.[k] ?? '').replace(',', '.')) || '';
            fill('weight', ultimo('peso'));
            fill('height', ultimo('altezza'));
            fill('waist', ultimo('cm_vita_min'));
            fill('hip', ultimo('cm_fianchi_max'));
            fill('wrist', ultimo('dm_polso'));
            return Object.keys(next).every((k) => next[k] === c[k]) ? c : next;
        });
    }, [nascita, sessoP, ultimaMisura?.id, selectedVisitaId, currentPatient?.bozza]);

    // Quando si cambia piano il salvataggio automatico NON deve scrivere i dati del piano precedente dentro quello nuovo:
    // il primo passaggio dopo il cambio viene saltato, il successivo salva già i dati ricaricati.
    const skipAutosave = useRef(false);

    // Ricarica i dati se l'utente cambia la visita attiva dal menù storico
    useEffect(() => {
        if (!visitaAttiva) return;
        skipAutosave.current = true;
        setCalcData(visitaAttiva.dettagli?.diet_calc_data || calcIniziale()); // mai i dati del piano di prima
        setTargets(visitaAttiva.dettagli?.diet_targets || { kcal: 0, p: 0, c: 0, f: 0, isConfigured: false });
        setDietDays(fixDays(visitaAttiva.dettagli?.diet_plan_data || []));
        setSavedReports(visitaAttiva.dettagli?.diet_saved_reports || []);
    }, [selectedVisitaId]);

    // --- Inizializzazione Strutture Globali (Condivise fra tutti i pazienti) ---
    const [foodDB, setFoodDB] = useState(() => (db?.diet_food_db?.length ? db.diet_food_db : defaultFoodDB));
    const [mealLibrary, setMealLibrary] = useState(() => db?.diet_meal_library || []);
    const [dietBook, setDietBook] = useState(() => db?.diet_book || []); // libro delle diete: piani già fatti, riutilizzabili
    const [drvDB, setDrvDB] = useState(() => (db?.diet_drv_db?.length ? db.diet_drv_db : defaultDrv));

    const patientProfile = {
        name: currentPatient ? `${currentPatient.nome} ${currentPatient.cognome}` : 'Paziente Demo',
        gender: calcData.sex === 'M' ? 'Male' : 'Female',
        age: calcData.age || 30,
        weight: calcData.weight || 70,
        pathologies: currentPatient?.patologie || [], // Agganciato al tuo DB reale se presente
        allergies: currentPatient?.allergie || [], // Agganciato al tuo DB reale se presente
        notes: currentPatient?.note || '',
        menopause: inMenopausa(currentPatient),
    };

    // --- Autosave Reattivo sul Database Centrale ---
    useEffect(() => {
        if (!currentPatient?.id || !selectedVisitaId) return;
        if (skipAutosave.current) {
            skipAutosave.current = false;
            return;
        }
        onUpdateDb((prevDb) => {
            const updatedPazienti = prevDb.pazienti.map((p) => {
                if (p.id !== currentPatient.id) return p;
                const nuoveVisite = (p.visite || []).map((v) => {
                    if (v.id !== selectedVisitaId) return v;
                    // un piano su cui si è lavorato ma non ancora "pronto" o consegnato è "Da finire": compare in Nuova visita
                    const lavorato = targets?.isConfigured || !!calcData?.guided?.activity || !!calcData?.guided?.goal || (dietDays || []).some((d) => (d.meals || []).some((m) => m.items?.length));
                    return {
                        ...v,
                        dietStatus: lavorato && (!v.dietStatus || v.dietStatus === 'todo') ? 'draft' : v.dietStatus,
                        ...(lavorato && { dietSavedAt: new Date().toISOString() }), // per ordinare quelle in sospeso
                        dettagli: {
                            ...v.dettagli,
                            diet_calc_data: calcData,
                            diet_targets: targets,
                            diet_plan_data: dietDays,
                            diet_saved_reports: savedReports,
                        },
                    };
                });
                return { ...p, visite: nuoveVisite };
            });
            return { ...prevDb, pazienti: updatedPazienti };
        });
    }, [calcData, targets, dietDays, savedReports, selectedVisitaId]);

    useEffect(() => {
        // Scrive nell'archivio solo ciò che è davvero cambiato (aprire la scheda non deve segnare "modifiche non salvate")
        onUpdateDb((prevDb) => {
            const next = { ...prevDb };
            let changed = false;
            const sync = (key, value, isDefault) => {
                if (prevDb[key] === value) return;
                if (prevDb[key] === undefined && isDefault) return;
                next[key] = value;
                changed = true;
            };
            sync('diet_food_db', foodDB, foodDB === defaultFoodDB);
            sync('diet_meal_library', mealLibrary, mealLibrary.length === 0);
            sync('diet_book', dietBook, dietBook.length === 0);
            sync('diet_drv_db', drvDB, drvDB === defaultDrv || drvDB.length === 0);
            return changed ? next : prevDb;
        });
    }, [foodDB, mealLibrary, drvDB, dietBook]);

    return {
        currentPatient,
        listaVisite,
        selectedVisitaId,
        setSelectedVisitaId,
        visitaAttiva,
        calcData,
        setCalcData,
        targets,
        setTargets,
        dietDays,
        setDietDays,
        savedReports,
        setSavedReports,
        foodDB,
        setFoodDB,
        mealLibrary,
        setMealLibrary,
        drvDB,
        setDrvDB,
        dietBook,
        setDietBook,
        patientProfile,
    };
};
