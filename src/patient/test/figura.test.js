// Il sesso nella scheda ricevuta (sceglie la figura dei muscoli): si accetta solo M o F.
import test from 'node:test';
import assert from 'node:assert/strict';
import { apri, impacchetta } from '../../connect/offline/formato.js';

const scheda = (body) => ({ v: 1, t: 'doc.put', ref: 'r'.repeat(22), docId: 'c1.' + 'a'.repeat(22), kind: 'training', rev: 1, parentRev: 0, title: 'Forza', at: 1, body: { settimane: [], ...body } });

test('il sesso arriva con la scheda: solo M o F, e senza va bene lo stesso', async () => {
    assert.equal((await apri(await impacchetta([scheda({ sesso: 'F' })])))[0].body.sesso, 'F');
    assert.equal((await apri(await impacchetta([scheda({})])))[0].body.sesso, undefined);
    await assert.rejects(async () => apri(await impacchetta([scheda({ sesso: '<b>' })])), /PIANO_NON_VALIDO/);
});
