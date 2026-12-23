// Limiti di buon senso delle misure: fuori di qui quasi sempre è un errore di battitura (519 kg, altezza in metri).
// Sono larghi apposta, bambini compresi: avvisano, non bloccano. Vale la prima riga che combacia col nome del campo.
const LIMITI = [
    [/^peso$/, 2, 300, 'kg'],
    [/^altezza$/, 45, 230, 'cm'],
    [/^cm_collo$/, 15, 70, 'cm'],
    [/^cm_/, 30, 220, 'cm'],
    [/^circ_/, 7, 120, 'cm'],
    [/^pl_/, 1, 80, 'mm'],
    [/^dm_omero$/, 3, 12, 'cm'],
    [/^dm_femore$/, 4, 16, 'cm'],
    [/^dm_polso$/, 3, 25, 'cm'],
    [/^dm_/, 10, 65, 'cm'],
    [/^pa_max$/, 60, 260, 'mmHg'],
    [/^pa_min$/, 30, 160, 'mmHg'],
    [/^hr$/, 25, 230, 'bpm'],
    [/^spo2$/, 50, 100, '%'],
    [/^ore_sonno$/, 0, 24, 'ore'],
    [/^biva_rz$/, 100, 1200, 'Ω'],
    [/^biva_xc$/, 5, 150, 'Ω'],
];
const scritto = (n) => String(n).replace('.', ',');

// '' se il valore va bene (o il campo non ha limiti), altrimenti la frase da mostrare
export const valoreDubbio = (campo, valore) => {
    const testo = String(valore ?? '').trim();
    const limite = LIMITI.find(([re]) => re.test(campo));
    if (!limite || !testo) return '';
    const v = Number(testo.replace(',', '.'));
    const [, min, max, unita] = limite;
    if (!Number.isFinite(v)) return 'Non è un numero.';
    if (v >= min && v <= max) return '';
    return `Valore insolito: di solito tra ${scritto(min)} e ${scritto(max)} ${unita}.`;
};

// Elenco di ciò che conviene ricontrollare prima di salvare una visita
export const valoriDubbi = (visita, pesoPrima, nome = (k) => k) => {
    const righe = Object.keys(visita || {}).filter((k) => valoreDubbio(k, visita[k])).map((k) => `${nome(k)}: ${scritto(visita[k])}. ${valoreDubbio(k, visita[k])}`);
    const nuovo = parseFloat(String(visita?.peso ?? '').replace(',', '.'));
    const prima = parseFloat(String(pesoPrima ?? '').replace(',', '.'));
    if (nuovo && prima && !valoreDubbio('peso', nuovo) && Math.abs(nuovo - prima) / prima > 0.2)
        righe.push(`Peso: ${scritto(nuovo)} kg, molto diverso dall’ultima visita (${scritto(prima)} kg).`);
    return righe;
};
