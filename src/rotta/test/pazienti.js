// Pazienti di prova per i test e per guardare la schermata in ogni situazione: un ambito solo, dati esterni, diario, niente.
import cibo from '../esempi/diario-alimentare.txt?raw';
import sala from '../esempi/diario-allenamento.txt?raw';
import { leggiTesto } from '../lettori/index';
import { abbina, voceDaRiga } from '../lettori/abbina';
import { contestoDiario } from '../logic/diario';
import { archivioAlimenti } from '../logic/dieta';
import { archivioEsercizi } from '../logic/scheda';
import { salvaAppunto, salvaEsterno, salvaImportazione, salvaObiettivo } from '../logic/memoria';

export const OGGI = '2026-12-22';
export const importa = (p, testo, db, tieni = () => true) => {
    const c = contestoDiario(p), r = leggiTesto(testo, { oggi: OGGI });
    const righe = abbina(r.righe, { foodDB: archivioAlimenti(db), exDB: archivioEsercizi(db), piano: (d) => (d ? c.alimenti(d) : []), scheda: (d) => (d ? c.esercizi(d) : []) }).filter(tieni);
    return salvaImportazione(p, { formato: r.formato, voci: righe.map(voceDaRiga) }).p;
};
const nome = (p, id, n, c) => ({ ...p, id, nome: n, cognome: c, anagrafica: { ...(p.anagrafica || {}), nome: n, cognome: c } });
export const dieci = (demo) => {
    const db = demo.data || demo, tutto = db.pazienti.find((p) => p.id === 'esempio-pino'), soloVisite = db.pazienti.find((p) => p.id !== 'esempio-pino');
    const estAll = { id: 'e1', ambito: 'allenamento', da: '2026-10-01', a: '', inserito: '2026-10-03', tipo: 'Pesi', sedute: 3, minuti: 60, volume: '', carichi: [{ nome: 'Panca Piana Bilanciere', kg: 60 }], nota: 'Segue il suo allenatore.' };
    const estDieta = { id: 'e2', ambito: 'dieta', da: '2026-09-15', a: '', inserito: '2026-09-20', kcal: 2100, c: 240, p: 130, f: 70, regime: 'Mediterranea', nota: '' };
    const nudo = { ...tutto, allenamento: undefined, rotta: undefined }, senzaPiani = { ...tutto, visite: tutto.visite.map((v) => ({ ...v, dettagli: Object.fromEntries(Object.entries(v.dettagli || {}).filter(([k]) => !k.startsWith('diet'))) })) };
    const pieno = importa(importa(salvaObiettivo(salvaAppunto(tutto, 'Preferisce allenarsi la sera.'), { ind: 'peso', valore: 78, entro: '2027-04-01' }), cibo, db), sala, db);
    return [
        nome(pieno, 't-tutto', 'Aldo', 'Tutto'),
        nome({ ...soloVisite, rotta: undefined }, 't-nutrizione', 'Bianca', 'Nutrizione'),
        nome(senzaPiani, 't-allenamento', 'Carlo', 'Allenamento'),
        nome(salvaEsterno(nudo, estAll), 't-nutri-est', 'Dora', 'Nutrizione Esterno'),
        nome(salvaEsterno(senzaPiani, estDieta), 't-alle-est', 'Elio', 'Allenamento Esterno'),
        nome(importa({ ...nudo, allenamento: undefined }, cibo, db, (r) => r.data <= '2026-12-09'), 't-diario', 'Fulvia', 'Diario Parziale'),
        { id: 't-vuoto', nome: 'Gino', cognome: 'Vuoto', sesso: 'M', dataNascita: '1990-05-01', visite: [], anagrafica: { nome: 'Gino', cognome: 'Vuoto' } },
    ];
};
