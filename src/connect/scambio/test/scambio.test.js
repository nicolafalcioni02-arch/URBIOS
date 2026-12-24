import test from 'node:test';
import assert from 'node:assert/strict';
import { b64u } from '../../crypto/bytes.js';
import { nuovaChiave, assicuraChiave, chiaviDi } from '../chiavi.js';
import { vociStudio, leggiStudio, numeroWhatsApp, impostazioniApp } from '../studio.js';
import { sigillaRapporto, trovaRapporti, apriRapporto } from '../rapporto.js';
import { chiaveRipristino, sigillaRipristino, apriRipristino } from '../ripristino.js';
import { pulisci } from '../validare.js';
import { unisciRapporto, diarioPerRipristino } from '../unisci.js';
import { pidDi, pskDi } from '../chiavi.js';

const chiave = nuovaChiave(1), db = { scambio: { chiavi: [chiave] }, pazienti: [{ id: 'p1', nome: 'Mario' }, { id: 'p2' }], appPaziente: { telefono: '333 123 4567', nome: 'Studio Rossi' } };
const studio = (id = 'p1') => leggiStudio({ ...vociStudio({ db, chiave, pid: pidDi(id), psk: pskDi(chiave, id) }), visto: {} });
const ORA = Date.parse('2027-03-05');
const dati = (extra = {}) => ({ v: 1, seq: 1, il: Date.parse('2026-12-20'), dal: null, pesi: [{ data: '2026-12-19', kg: 70.5 }], note: [{ id: 'g1', il: 1, tipo: 'generale', testo: 'Tutto bene' }], ...extra });

test('rapporto: lo apre solo l’archivio giusto e arriva al paziente giusto', async () => {
    const testo = 'Ciao!\n' + await sigillaRapporto({ studio: studio(), dati: dati() }) + ' a presto';
    assert.ok(!testo.includes('Tutto bene'));
    const [bytes] = trovaRapporti(testo);
    const r = await apriRapporto(db, bytes);
    assert.equal(r.patientId, 'p1');
    assert.equal(r.dati.note[0].testo, 'Tutto bene');
    await assert.rejects(apriRapporto({ ...db, scambio: { chiavi: [nuovaChiave()] } }, bytes), /NON_SI_APRE/);
    await assert.rejects(apriRapporto({ ...db, pazienti: [{ id: 'altro' }] }, bytes), /PAZIENTE_SCONOSCIUTO/);
    for (const i of [1, 10, 1200, bytes.length - 1]) {
        const rotto = bytes.slice(); rotto[i] ^= 1;
        await assert.rejects(apriRapporto(db, rotto), undefined, 'byte ' + i);
    }
    await assert.rejects(apriRapporto(db, bytes.subarray(0, bytes.length - 40)));
});

test('rapporto: più messaggi incollati insieme; anche con righe spezzate', async () => {
    const a = await sigillaRapporto({ studio: studio('p1'), dati: dati() }), b = await sigillaRapporto({ studio: studio('p2'), dati: dati() });
    const spezzato = a.replace(/(.{60})/g, '$1\n');
    const l = trovaRapporti(`[10:00] Mario: ${spezzato}\n[10:01] Anna: ${b}\nok`);
    assert.equal(l.length, 2);
    assert.deepEqual([(await apriRapporto(db, l[0])).patientId, (await apriRapporto(db, l[1])).patientId], ['p1', 'p2']);
    assert.equal(trovaRapporti('nessun codice qui').length, 0);
});

test('dati ostili: campi ignoti, chiavi pericolose e testi enormi vengono tolti', () => {
    const d = pulisci(JSON.parse('{"pasti":[{"id":"__proto__","data":"2026-01-01"},{"id":"a|0|0|2026-01-01","data":"2026-01-01","pasto":"<img src=x>","kcal":-5,"male":1}],"pesi":[{"data":"ieri","kg":1},{"data":"2026-01-01","kg":9999}],"note":[{"id":"g1","testo":"' + 'x'.repeat(5000) + '"}],"rp":{"pub":"corta","salt":"x"}}'));
    assert.equal(d.pasti.length, 1);
    assert.equal(d.pasti[0].male, undefined);
    assert.equal(d.pasti[0].kcal, undefined);
    assert.equal(d.pesi.length, 0);
    assert.equal(d.note[0].testo.length, 600);
    assert.equal(d.rp, null);
});

test('unione: si aggiunge, non si raddoppia, un messaggio vecchio non sovrascrive, i buchi si vedono', () => {
    const uno = unisciRapporto(null, pulisci(dati()), ORA);
    assert.equal(uno.nuovi.pesi, 1);
    const due = unisciRapporto(uno.dallApp, pulisci(dati()), ORA);
    assert.ok(due.doppio);
    const nuovo = unisciRapporto(uno.dallApp, pulisci(dati({ seq: 2, il: Date.parse('2026-12-27'), pesi: [{ data: '2026-12-19', kg: 71 }, { data: '2026-12-26', kg: 70 }] })), ORA);
    assert.equal(nuovo.nuovi.pesi, 1);
    assert.equal(nuovo.dallApp.pesi['2026-12-19'].kg, 71);
    const vecchio = unisciRapporto(nuovo.dallApp, pulisci(dati({ il: Date.parse('2026-12-10'), pesi: [{ data: '2026-12-19', kg: 1 + 50 }] })), ORA);
    assert.equal(vecchio.dallApp.pesi['2026-12-19'].kg, 71);
    const salto = unisciRapporto(uno.dallApp, pulisci(dati({ seq: 5, il: Date.parse('2027-03-01'), dal: '2027-02-15' })), ORA);
    assert.ok(salto.buco && salto.dallApp.buco);
    const tutto = unisciRapporto(salto.dallApp, pulisci(dati({ seq: 6, il: Date.parse('2027-03-02'), dal: null })), ORA);
    assert.equal(tutto.dallApp.buco, false);
});

test('ripristino: solo con la passphrase di allora', async () => {
    const rp = await chiaveRipristino('la mia passphrase', undefined, 1000);
    const { dallApp } = unisciRapporto(null, pulisci(dati({ rp })), ORA);
    assert.deepEqual(dallApp.rp, rp);
    const s = studio(), box = await sigillaRipristino({ rp, psk: b64u.dec(s.k), pid: s.pid, diario: diarioPerRipristino(dallApp, { now: Date.parse('2026-12-24') }) });
    const d = await apriRipristino({ box, passphrase: 'la mia passphrase', psk: s.k, pid: s.pid, iterazioni: 1000 });
    assert.equal(d.pesi[0].kg, 70.5);
    await assert.rejects(apriRipristino({ box, passphrase: 'un’altra passphrase', psk: s.k, pid: s.pid, iterazioni: 1000 }), /PASSPHRASE/);
    await assert.rejects(apriRipristino({ box, passphrase: 'la mia passphrase', psk: s.k, pid: studio('p2').pid, iterazioni: 1000 }), /PASSPHRASE/);
});

test('impostazioni e numero di telefono', () => {
    assert.equal(numeroWhatsApp('333 123 4567'), '393331234567');
    assert.equal(numeroWhatsApp('+39 333-1234567'), '393331234567');
    assert.equal(numeroWhatsApp('0041 79 123 45 67'), '41791234567');
    assert.equal(numeroWhatsApp('123'), '');
    assert.equal(impostazioniApp({}).ogniGiorni, 7);
    assert.equal(studio().tel, '393331234567');
    assert.throws(() => leggiStudio({ t: 'studio', v: 1, pk: 'x' }));
});

test('la chiave dell’archivio si crea una volta sola', () => {
    let salvato = { pazienti: [] };
    const aggiorna = (f) => { salvato = f(salvato); };
    const prima = salvato, a = assicuraChiave(prima, aggiorna), b = assicuraChiave(prima, aggiorna);
    assert.equal(chiaviDi(a)[0].seme, chiaviDi(b)[0].seme);
    let altro = { pazienti: [] };
    assicuraChiave(altro, (f) => { altro = f(altro); });
    assert.notEqual(chiaviDi(altro)[0].seme, chiaviDi(a)[0].seme);
    assert.equal(chiaviDi(salvato).length, 1);
    const sola = { pazienti: [] };
    assert.equal(assicuraChiave(sola, null), sola);
});

test('orologio avanti e messaggi ostili: non congelano l’archivio e non lo svuotano', () => {
    const vero = unisciRapporto(null, pulisci(dati()), ORA).dallApp;
    const avanti = unisciRapporto(vero, pulisci(dati({ seq: 2, il: Date.parse('2030-01-01'), pesi: [{ data: '2030-01-01', kg: 60 }] })), ORA);
    assert.equal(avanti.dallApp.pesi['2030-01-01'], undefined);
    const dopo = unisciRapporto(avanti.dallApp, pulisci(dati({ seq: 3, il: ORA + 3600000, pesi: [{ data: '2027-03-05', kg: 68 }] })), ORA + 7200000);
    assert.equal(dopo.dallApp.seq, 3);
    const pasto = (i, data) => ({ id: `a|0|${i}|${data}`, data, pasto: 'x', voci: [] });
    const mio = unisciRapporto(null, pulisci(dati({ pasti: [pasto(1, '2027-03-01')] })), ORA).dallApp;
    const piena = unisciRapporto(mio, pulisci(dati({ seq: 2, il: ORA - 1000, pasti: Array.from({ length: 4000 }, (_, i) => pasto(i + 10, '2027-03-04')) })), ORA).dallApp;
    assert.ok(piena.pasti['a|0|1|2027-03-01']);
    assert.equal(Object.keys(piena.pasti).length, 4000);
});

test('un invio accorciato si segnala', () => {
    const r = unisciRapporto(null, pulisci(dati({ dal: '2027-02-01', tagliato: '2027-02-01' })), ORA);
    assert.equal(r.dallApp.tagliato, '2027-02-01');
});
