// Ciò che il paziente di esempio «ha mandato» dall'app: inventato, ma ricavato dai suoi piani, così nomi e carichi tornano.
// Passa dalla stessa pulizia e unione dei dati veri. Niente chiavi: non serve a ridare il diario a nessuno.
import { unisciRapporto } from '../../connect/scambio/unisci.js';
import { pulisci } from '../../connect/scambio/validare.js';

const UN_GIORNO = 86400000;
const data = (giorni, da) => new Date(Date.parse(da) + giorni * UN_GIORNO).toISOString().slice(0, 10);
const alle = (d, ore = 19) => Date.parse(`${d}T${String(ore).padStart(2, '0')}:00:00`);

// le prime settimane della scheda aperta, seduta per seduta, coi carichi prescritti
const allenamenti = (patient) => {
    const a = patient.allenamento || {};
    const scheda = (a.schede || []).find((s) => s.id === a.attiva);
    if (!scheda) return [];
    return scheda.weeks.slice(0, 3).flatMap((w, wi) => w.days.map((day, di) => {
        const d = data(wi * 7 + di * 2 + 6, scheda.data);
        return {
            id: `${scheda.id}|${wi}|${di}|${d}`, data: d, scheda: scheda.titolo, giorno: day.title, sett: wi + 1, min: 58 + di * 4 + wi,
            esercizi: day.exercises.map((e, i) => ({
                n: e.name, i,
                serie: e.sets.filter((s) => !s.tipo).map((s, k, tutte) => {
                    const ultima = k === tutte.length - 1;
                    const kg = parseFloat(s.load) || 0;
                    const numeri = String(s.reps).match(/\d+/g) || [];
                    const serie = { reps: +numeri[ultima ? 0 : numeri.length - 1] || 0, rpe: (parseFloat(s.rpe) || 7) + (ultima ? 1 : 0) };
                    if (kg) serie.kg = kg;
                    if (wi === 2 && di === 0 && i === 0 && ultima) serie.note = 'Spalla destra un po’ tesa nell’ultima serie';
                    return serie;
                }),
            })),
        };
    }));
};

// una settimana di diario sul piano in corso, con una sostituzione
const pasti = (patient, inizio) => {
    const visita = (patient.visite || []).find((v) => v.dietStatus === 'active') || (patient.visite || []).find((v) => v.dettagli?.diet_plan_data);
    const giorno = visita?.dettagli?.diet_plan_data?.[0];
    if (!giorno) return [];
    return Array.from({ length: 6 }, (_, n) => data(n, inizio)).flatMap((d, n) => giorno.meals.map((m, mi) => {
        const voci = m.items.map((it) => ({ n: it.name, g: Number(it.weight), b: 100, kcal: it.kcal }));
        if (mi === 1 && n % 2 === 0 && voci[0]) Object.assign(voci[0], { was: voci[0].n, n: 'Pere, fresche, con buccia', kcal: 41 });
        return {
            id: `${visita.id}|0|${mi}|${d}`, data: d, giorno: giorno.title, pasto: m.title, voci,
            kcal: Math.round(voci.reduce((t, v) => t + (v.kcal * v.g) / v.b, 0)),
        };
    }).filter((_, mi) => mi !== 3 || n % 3 !== 0)); // lo spuntino ogni tanto salta
};

const nota = (id, d, tipo, su, testo) => ({ id, il: alle(d, 18), tipo, su, testo });

export const dallAppEsempio = (patient) => {
    const scheda = (patient.allenamento?.schede || []).find((s) => s.id === patient.allenamento?.attiva);
    if (!scheda) return undefined;
    const fine = data(27, scheda.data);
    const dati = pulisci({
        seq: 1,
        il: alle(fine, 20),
        messaggio: 'Buongiorno! In allenamento mi trovo bene. Lo spuntino del pomeriggio al lavoro a volte lo salto.',
        allenamenti: allenamenti(patient),
        pasti: pasti(patient, data(20, scheda.data)),
        extra: [{ id: 'es-extra-1', data: data(23, scheda.data), nome: 'Pizza margherita', g: 300, kcal: 810, quando: 'Cena' }],
        pesi: [[6, 84.4], [13, 84.1], [20, 83.5], [27, 83.2]].map(([g, kg]) => ({ data: data(g, scheda.data), kg })),
        note: [
            nota('es-n1', data(12, scheda.data), 'esercizio', 'Squat', 'Ginocchio a posto, l’ultimo carico è salito bene'),
            nota('es-n2', data(16, scheda.data), 'esercizio', 'Lat Machine', 'La macchina della mia palestra ha scatti da 5 kg'),
            nota('es-n3', data(22, scheda.data), 'pasto', 'Pranzo', 'In ufficio la porzione di pasta è tanta, a volte ne avanzo'),
            nota('es-n4', data(24, scheda.data), 'pasto', 'Spuntino Mattina', 'Preferisco le pere alle mele'),
            nota('es-n5', data(25, scheda.data), 'generale', '', 'Dormo meglio, circa 7 ore e mezza'),
        ],
    });
    // già «letto»: un dato inventato non deve comparire tra le novità da guardare
    return { ...unisciRapporto(null, dati, dati.il).dallApp, letto: dati.il };
};
