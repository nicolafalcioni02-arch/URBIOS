// Prove dell'esportazione anonima. Il codice importa senza estensioni: si impacchetta con esbuild (già dentro Vite) e si lancia con Node.
//   npx esbuild src/dataExchange/test/anonymize.test.js --bundle --platform=node --format=cjs --log-level=error | node -
import test from 'node:test';
import assert from 'node:assert/strict';
import { anonymizeDb, defaultAnonOptions, DATE_MODES } from '../anonymize';
import { buildExport } from '../export/bundle';
import { conMemoria, salvaAppunto, salvaEsterno, salvaImportazione, salvaObiettivo } from '../../rotta/logic/memoria';

const ETICHETTA = 'Dati di Rotta (diario, appunti, obiettivi, professionisti esterni)';

// Dati scritti con le stesse funzioni di Rotta, così la prova segue la forma vera. Ogni testo e ogni data compare solo in `rotta`.
const paziente = () => {
    let p = { id: 'p1', nome: 'Prova', cognome: 'Uno', sesso: 'F', dataNascita: '1990-01-01', visite: [{ id: 'v1', data: '2026-03-02', dettagli: { peso: 61 } }] };
    p = salvaImportazione(p, {
        formato: 'testo',
        file: 'diario-di-zia-pina.txt',
        voci: [
            { data: '2031-01-11', tipo: 'nota', nota: 'cena dalla zia Pina a Recanati' },
            { data: '2031-01-12', tipo: 'peso', valore: 60.4, nota: 'pesata in palestra Olimpo' },
        ],
    }).p;
    p = salvaAppunto(p, 'telefonare al marito Gualtiero');
    p = salvaEsterno(p, { id: 'est1', ambito: 'dieta', da: '2031-02-13', a: '2031-03-14', inserito: '2031-04-15', kcal: '1800', regime: 'Vegetariana', nota: 'piano della dott.ssa Brambilla' });
    p = salvaObiettivo(p, { ind: 'peso', valore: 58, entro: '2031-05-16', nota: 'per il matrimonio di Ermenegilda' });
    // date di compilazione riconoscibili: di serie sono quelle di oggi, come la data dell'esportazione
    return conMemoria(p, (m) => ({
        appunti: m.appunti.map((x) => ({ ...x, quando: '2031-06-17' })),
        obiettivi: m.obiettivi.map((x) => ({ ...x, scritto: '2031-07-18' })),
        diario: { ...m.diario, importazioni: m.diario.importazioni.map((x) => ({ ...x, quando: '2031-08-19' })) },
    }));
};
const archivio = () => ({ schemaVersion: 1, utente: {}, pazienti: [paziente(), { id: 'p2', nome: 'Senza', cognome: 'Rotta', visite: [] }], rotta: { ponte: true } });

// tutte le stringhe dentro `rotta`, meno quelle corte e generiche ("dieta", "peso"…)
const stringhe = (x) => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(stringhe) : []);
const segreti = (db) => [...new Set(stringhe(db.pazienti[0].rotta))].filter((s) => s.length >= 10);
const nessuno = (db, uscita, dove) => segreti(db).forEach((s) => assert.ok(!uscita.includes(s), `${dove}: è rimasto «${s}»`));

// dalla scelta più prudente alla più permissiva: `rotta` non deve uscire mai
const OPZIONI = [
    ...DATE_MODES.map((m) => ({ ...defaultAnonOptions(), dates: m.value })),
    { ...defaultAnonOptions(), removeFields: {}, birth: 'keep', dates: 'keep', idMode: 'pseudo', removeFreeText: false, maskIdentifiers: false, includeProfessional: true },
];

test('la prova contiene davvero testi e date di ogni parte di rotta', () => {
    const s = segreti(archivio());
    ['zia-pina', 'Recanati', 'Olimpo', 'Gualtiero', 'Brambilla', 'Ermenegilda', '2031-01-11', '2031-01-12', '2031-02-13', '2031-03-14', '2031-04-15', '2031-05-16', '2031-06-17', '2031-07-18', '2031-08-19'].forEach((x) =>
        assert.ok(s.some((y) => y.includes(x)), `manca ${x}`)
    );
});

test('anonymizeDb toglie rotta dal paziente, lo scrive nel rapporto e tiene il resto', () => {
    OPZIONI.forEach((o) => {
        const db = archivio();
        const r = anonymizeDb(db, o);
        r.db.pazienti.forEach((p) => assert.ok(!('rotta' in p)));
        nessuno(db, JSON.stringify(r), `date: ${o.dates}`);
        assert.equal(r.report.removedFields[ETICHETTA], 1, 'conta solo i pazienti che avevano dati in Rotta');
        assert.equal(r.db.pazienti[0].visite[0].dettagli.peso, 61);
        assert.deepEqual(r.db.rotta, { ponte: true });
    });
});

test('nessun file dell’esportazione anonima contiene testi o date di rotta', () => {
    OPZIONI.forEach((o) =>
        ['none', 'txt', 'doc'].forEach((documents) => {
            const db = archivio();
            const { files } = buildExport(db, { anonymize: o, documents, include: { studio: true } });
            assert.ok(files.some((f) => f.path === 'dati_completi.json'));
            files.forEach((f) => nessuno(db, f.path + f.content, f.path));
            assert.ok(files.find((f) => f.path === 'LEGGIMI.txt').content.includes(ETICHETTA));
        })
    );
});

test('l’originale resta invariato e l’esportazione non anonima conserva rotta', () => {
    const db = archivio();
    const prima = JSON.parse(JSON.stringify(db));
    OPZIONI.forEach((o) => {
        anonymizeDb(db, o);
        buildExport(db, { anonymize: o });
    });
    assert.deepEqual(JSON.parse(JSON.stringify(db)), prima);
    const { data } = JSON.parse(buildExport(db, {}).files.find((f) => f.path === 'dati_completi.json').content);
    assert.deepEqual(data.pazienti[0].rotta, prima.pazienti[0].rotta);
});

test('ciò che arriva dall’app del paziente, le chiavi dello scambio e il numero WhatsApp non escono', () => {
    const db = {
        scambio: { chiavi: [{ id: 'CHIAVE-SEGRETA', seme: 'SEME-SEGRETO', il: 1 }] },
        appPaziente: { telefono: '333 999 8877', nome: 'Studio Gualtiero' },
        utente: {},
        pazienti: [{ ...paziente(), dallApp: { ultimo: 1, note: { n1: { id: 'n1', testo: 'mal di pancia dopo le noci' } }, messaggi: [{ il: 1, testo: 'ci sentiamo, Ermenegilda' }], arrivi: [] } }],
    };
    const segreti = ['CHIAVE-SEGRETA', 'SEME-SEGRETO', '999 8877', 'dopo le noci', 'ci sentiamo'];
    OPZIONI.forEach((o) => {
        const { files } = buildExport(db, { anonymize: o, documents: 'txt', include: { studio: true } });
        files.forEach((f) => segreti.forEach((s) => assert.ok(!f.content.includes(s), `${s} in ${f.path}`)));
    });
    // un'esportazione di pochi pazienti non porta le chiavi di tutti; quella completa sì
    const tutto = (o) => JSON.parse(buildExport(db, o).files.find((f) => f.path === 'dati_completi.json').content).data;
    assert.equal(tutto({ scope: { mode: 'selected', ids: ['p1'] } }).scambio, undefined);
    assert.equal(tutto({}).scambio.chiavi.length, 1);
});
