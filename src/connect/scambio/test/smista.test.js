import test from 'node:test';
import assert from 'node:assert/strict';
import { nuovaChiave, pidDi, pskDi } from '../chiavi.js';
import { vociStudio, leggiStudio } from '../studio.js';
import { sigillaRapporto } from '../rapporto.js';
import { apriMessaggi, applicaRapporti, conNovita, segnaLetto, ultimiArrivi, daLeggere } from '../smista.js';

const chiave = nuovaChiave(1);
const db = () => ({ scambio: { chiavi: [chiave] }, pazienti: [{ id: 'p1', nome: 'Mario', cognome: 'Rossi' }, { id: 'p2', nome: 'Anna' }] });
const msg = (id, extra) => sigillaRapporto({ studio: leggiStudio({ ...vociStudio({ db: db(), chiave, pid: pidDi(id), psk: pskDi(chiave, id) }), visto: {} }), dati: { v: 1, seq: 1, il: Date.parse('2026-12-20'), dal: null, ...extra } });

test('smista più messaggi, segnala doppi ed errori, e i pallini si spengono', async () => {
    const a = await msg('p1', { pesi: [{ data: '2026-12-19', kg: 70 }], messaggio: 'tutto ok' });
    const b = await msg('p1', { seq: 2, il: Date.parse('2026-12-21'), pesi: [{ data: '2026-12-21', kg: 69 }] });
    const c = await msg('p2', { note: [{ id: 'g1', il: 5, tipo: 'generale', testo: 'ciao' }] });
    const estraneo = await msg('altro', {});
    const aperti = await apriMessaggi(db(), `[9:00] ${b}\n[9:01] ${a} ciao\n${c}\n${estraneo}\n${a.slice(0, 200)}`);
    assert.deepEqual(aperti.map((x) => x.errore).filter(Boolean), ['PAZIENTE_SCONOSCIUTO', 'NON_SI_APRE']);

    const r = applicaRapporti(db(), aperti, Date.parse('2026-12-23'));
    assert.equal(r.esiti.length, 2);
    const mario = r.esiti.find((e) => e.patientId === 'p1');
    assert.deepEqual([mario.nuovi.pesi, mario.doppio, mario.buco, mario.messaggi], [2, false, false, ['tutto ok']]);
    assert.equal(r.db.pazienti[0].dallApp.seq, 2);
    assert.equal(conNovita(r.db).length, 2);
    assert.equal(ultimiArrivi(r.db).length, 3);
    assert.equal(ultimiArrivi(r.db).find((x) => x.messaggio).messaggio, 'tutto ok');

    const ancora = applicaRapporti(r.db, aperti, Date.parse('2026-12-24'));
    assert.ok(ancora.esiti.every((e) => e.doppio));
    assert.equal(ancora.db, r.db);

    const letto = segnaLetto(r.db, 'p1', 500);   // anche con l'orologio indietro il pallino si spegne
    assert.ok(!daLeggere(letto.pazienti[0]) && daLeggere(letto.pazienti[1]));
    assert.equal(segnaLetto(letto, 'p1'), letto);
});

test('testo senza messaggi: non succede niente', async () => {
    assert.deepEqual(await apriMessaggi(db(), 'ciao, a domani'), []);
});
