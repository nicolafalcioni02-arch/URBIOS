// Hacker mode — le scritture di un terminale: una sola porta, si annullano e si rimettono.
import { useRef } from 'react';

export const useModifiche = ({ db, onUpdateDb, pid, setPid, stampa }) => {
    const annullabili = useRef([]);
    const rifare = useRef([]);
    // v: { lista, id, prima, dopo } · chiave: il campo che identifica (id; il nome per gli alimenti) · base: l'elenco di partenza se nell'archivio è vuoto
    const elenco = (da, v) => (da[v.lista]?.length ? da[v.lista] : v.base || []);
    const chi = (v) => { const k = v.chiave || 'id', nomi = [v.id, v.prima?.[k], v.dopo?.[k]].filter((x) => x !== undefined); return (x) => nomi.includes(x[k]); };
    // oggetto: non è un elenco (i dati dello studio), si riscrive intero
    const metti = (v, valore) => onUpdateDb((prev) => {
        if (v.oggetto) return { ...prev, [v.lista]: valore };
        const l = elenco(prev, v), lui = chi(v);
        const nuova = valore === undefined ? l.filter((x) => !lui(x)) : l.some(lui) ? l.map((x) => (lui(x) ? valore : x)) : v.inTesta ? [valore, ...l] : [...l, valore];
        return { ...prev, [v.lista]: nuova };
    });
    const ora = (v) => (v.oggetto ? db[v.lista] : elenco(db, v).find(chi(v)));
    // il paziente aperto sparisce dall'archivio: il terminale lo lascia
    const lascia = (voci, k) => { if (voci.some((v) => v.lista === 'pazienti' && v[k] === undefined && pid === v.id)) setPid(null); };
    // voci: [{ lista, id, prima, dopo, testo }], annullate tutte insieme
    const registra = (voci) => {
        voci.forEach((v) => metti(v, v.dopo));
        annullabili.current.push({ voci, testo: voci[0].testo });
        rifare.current = [];
    };
    const annulla = () => {
        const u = annullabili.current.pop();
        if (!u) return stampa({ t: 'Non c’è niente da annullare', tono: 'muted' });
        if (u.voci.some((v) => ora(v) !== v.dopo)) {
            annullabili.current = [];
            return stampa({ t: 'È cambiato altrove: non posso annullare', tono: 'warn' });
        }
        u.voci.forEach((v) => metti(v, v.prima));
        rifare.current.push(u);
        lascia(u.voci, 'prima');
        return stampa({ t: `Annullato: ${u.testo}`, tono: 'ok' });
    };
    const rifai = () => {
        const u = rifare.current.pop();
        if (!u || u.voci.some((v) => ora(v) !== v.prima)) {
            rifare.current = [];
            return stampa({ t: 'Non c’è niente da rimettere', tono: 'muted' });
        }
        u.voci.forEach((v) => metti(v, v.dopo));
        annullabili.current.push(u);
        lascia(u.voci, 'dopo');
        return stampa({ t: `Rimesso: ${u.testo}`, tono: 'ok' });
    };
    const elenca = () => stampa(...(annullabili.current.length
        ? annullabili.current.slice(-20).reverse().map((u, i) => ({ t: `${i + 1}. ${u.testo}`, tono: i ? 'muted' : undefined }))
        : [{ t: 'Nessuna modifica in questo terminale', tono: 'muted' }]));
    return { registra, annulla, rifai, elenca };
};
