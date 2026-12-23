// Vitamine e minerali che viaggiano con la dieta, per 100 g di alimento. PURO, lo leggono professionista e paziente.
// L'ordine di MICRO è il formato del testo inviato («v»): si aggiunge solo in coda.
// Un alimento = un solo testo «1,9,0,35»: il documento ha un tetto di elementi (sync/message.js) e le diete sono lunghe.
export const MICRO = [
    ['vitamin_a_retinol_equivalent', 'Vitamina A', 'µg', 'Vitamine'], ['thiamine', 'Vitamina B1', 'mg', 'Vitamine'], ['riboflavin', 'Vitamina B2', 'mg', 'Vitamine'],
    ['niacin', 'Vitamina B3', 'mg', 'Vitamine'], ['pantothenic_acid', 'Vitamina B5', 'mg', 'Vitamine'], ['vitamin_b6', 'Vitamina B6', 'mg', 'Vitamine'], ['biotin', 'Biotina', 'µg', 'Vitamine'],
    ['folate', 'Folati', 'µg', 'Vitamine'], ['vitamin_b12', 'Vitamina B12', 'µg', 'Vitamine'], ['vitamin_c', 'Vitamina C', 'mg', 'Vitamine'], ['vitamin_d', 'Vitamina D', 'µg', 'Vitamine'],
    ['vitamin_e', 'Vitamina E', 'mg', 'Vitamine'], ['vitamin_k', 'Vitamina K', 'µg', 'Vitamine'],
    ['calcium', 'Calcio', 'mg', 'Minerali'], ['phosphorus', 'Fosforo', 'mg', 'Minerali'], ['magnesium', 'Magnesio', 'mg', 'Minerali'], ['potassium', 'Potassio', 'mg', 'Minerali'],
    ['sodium', 'Sodio', 'mg', 'Minerali'], ['iron', 'Ferro', 'mg', 'Minerali'], ['zinc', 'Zinco', 'mg', 'Minerali'], ['copper', 'Rame', 'mg', 'Minerali'], ['manganese', 'Manganese', 'mg', 'Minerali'],
    ['selenium', 'Selenio', 'µg', 'Minerali'], ['iodine', 'Iodio', 'µg', 'Minerali'],
];
const num = (x) => { const n = parseFloat(String(x ?? '').replace(',', '.')); return n > 0 ? n : 0; };

// valori (un alimento del database) → testo; '' se il database non sa nulla
export const microTesto = (food) => {
    const v = MICRO.map(([k]) => String(+num(food && food[k]).toPrecision(3)));
    while (v.length && v[v.length - 1] === '0') v.pop();
    return v.join(',');
};

// testo → [{ nome, unita, gruppo, q }] per i grammi dati; gli zeri (= dato assente) non si mostrano
export const microPer = (testo, grammi) => String(testo || '').split(',').slice(0, MICRO.length)
    .map((x, i) => ({ nome: MICRO[i][1], unita: MICRO[i][2], gruppo: MICRO[i][3], q: (num(x) * num(grammi)) / 100 }))
    .filter((x) => x.q > 0);
