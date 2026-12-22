// Registro dei lettori del diario. Un formato nuovo = un modulo con questa forma, aggiunto a LETTORI:
//   testo:   { id, nome, estensioni, riconosce(testo) → 0…1, leggi(testo, { oggi, primoGiorno }) → { righe, avvisi } }
//   binario: { id, nome, estensioni, binario: true, riconosceDati(arrayBuffer) → bool, leggiDati(arrayBuffer) → { righe, avvisi } }
import testo from './testo';
import csv from './csv';
import pdfApp from './pdfApp';

export const LETTORI = [csv, testo, pdfApp];
export const ACCETTA = LETTORI.flatMap((l) => l.estensioni.map((e) => `.${e}`)).join(',');

export const leggiTesto = (t, ctx) => {
    const l = LETTORI.filter((x) => !x.binario).map((x) => ({ x, p: x.riconosce(t) })).sort((a, b) => b.p - a.p)[0].x;
    return { formato: l.nome, id: l.id, ...l.leggi(t, ctx) };
};
export const leggiFile = async (file, ctx) => {
    if (file.size > 8e6) throw new Error('File troppo grande: al massimo 8 MB.');
    const dati = await file.arrayBuffer();
    if (/\.pdf$/i.test(file.name) || new TextDecoder('latin1').decode(dati.slice(0, 5)) === '%PDF-') {
        const l = LETTORI.find((x) => x.binario && x.riconosceDati(dati));
        if (!l) throw new Error('Di questo PDF non si legge il testo da qui. Aprilo, copia il testo e incollalo.');
        return { formato: l.nome, id: l.id, ...l.leggiDati(dati) };
    }
    let t = new TextDecoder('utf-8').decode(dati);
    if (t.includes('\ufffd')) t = new TextDecoder('windows-1252').decode(dati);
    if (/[\u0000-\u0008]/.test(t.slice(0, 2000))) throw new Error('Questo file non è un testo. Formati letti: .txt, .csv, PDF dell’app paziente.');
    return { testo: t, ...leggiTesto(t, ctx) };
};
