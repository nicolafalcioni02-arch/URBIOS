// Simula Mac e iPhone sulla stessa cartella di iCloud.  node --test "src/storage/sync/test/*.test.js"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeDir } from './fakeDir.js';
import { save, collect, mergeSources, commit, readSource, buildText } from '../engine.js';
import { merge3 } from '../merge.js';
import { stamp, splitSync } from '../lineage.js';
import { MAIN, readFolder } from '../../folder.js';
import { receive } from '../phone.js';
import { createVault, rewrapPassword } from '../../cryptoVault.js';
import { normalizeDb } from '../../schema.js';

const plain = { master: null, keyBlock: null };
const copy = (x) => structuredClone(x);
const paz = (id, nome, visite = [], extra = {}) => ({ id, nome, cognome: 'Rossi', visite, ...extra });
const visit = (id, data, peso) => ({ id, data, peso });
const start = () => normalizeDb({ pazienti: [paz('1', 'Anna', [visit(10, '2026-01-10', 60)], { note: '' }), paz('2', 'Bruno')], agenda: [{ id: 'a1', titolo: 'Controllo' }] });
const P = (db, id) => db.pazienti.find((p) => p.id === id);

// il Mac: stesso giro che fa l'app (salva; se la cartella è cambiata, unisce)
const mac = (dir, crypt = plain) => ({
    dir, crypt, data: null, sync: {}, mtime: null,
    async create(data) { this.data = data; await this.save(); return this; },
    async open() {
        const f = await (await dir.getFileHandle(MAIN)).getFile();
        const s = await readSource(await f.text(), this.crypt);
        Object.assign(this, { data: s.data, sync: s.sync, mtime: f.lastModified });
        return this;
    },
    async save() { Object.assign(this, await save(this)); },
    edit(fn) { const d = copy(this.data); fn(d); this.data = d; },
    async check() {
        const collected = await collect(this);
        if (!collected.sources.length) return { collected };
        const merged = await mergeSources({ ...this, sources: collected.sources });
        const done = await commit({ ...this, collected, merged });
        Object.assign(this, { data: merged.data, sync: done.sync, mtime: done.mtime, crypt: { ...this.crypt, keyBlock: done.keyBlock } });
        return { collected, merged };
    },
});

// l'iPhone: apre una copia del file, modifica, e «salva» un file (nuovo nome o al posto dell'archivio)
const phone = async (dir, crypt = plain) => {
    const s = await readSource(dir.read(MAIN), crypt);
    return {
        data: s.data, sync: s.sync,
        edit(fn) { const d = copy(this.data); fn(d); this.data = d; return this; },
        async saveAs(name) { this.sync = stamp(this.sync, this.data); dir.put(name, await buildText(this.data, this.sync, crypt)); return this; },
    };
};
const setup = async (crypt) => { const dir = fakeDir(); return { dir, m: await mac(dir, crypt).create(start()) }; };

test('solo l’iPhone ha modificato: arriva tutto, il file si sposta nello Storico', async () => {
    const { dir, m } = await setup();
    (await phone(dir)).edit((d) => { P(d, '1').visite.unshift(visit(20, '2026-02-01', 58)); d.pazienti.push(paz('3', 'Carla')); }).saveAs('URBIOS_telefono.json');
    await new Promise((r) => setTimeout(r, 20));
    const { merged } = await m.check();
    assert.equal(merged.conflicts.length + merged.removals.length, 0);
    assert.deepEqual(P(m.data, '1').visite.map((v) => v.id), [20, 10]);
    assert.ok(P(m.data, '3'));
    assert.equal(dir.read('URBIOS_telefono.json'), undefined);
    assert.ok([...dir.dirs.get('Storico').files.keys()].some((n) => n.startsWith('importato_')));
});

test('modificate cose diverse sui due: restano entrambe', async () => {
    const { dir, m } = await setup();
    const t = await phone(dir);
    m.edit((d) => { P(d, '1').telefono = '333'; });
    await m.save();
    await t.edit((d) => { P(d, '1').email = 'a@b.it'; P(d, '1').visite[0].peso = 59; }).saveAs('tel.json');
    await m.check();
    assert.equal(P(m.data, '1').telefono, '333');
    assert.equal(P(m.data, '1').email, 'a@b.it');
    assert.equal(P(m.data, '1').visite[0].peso, 59);
});

test('stesso dato cambiato su entrambi: resta quello del Mac, l’altro è nello Storico', async () => {
    const { dir, m } = await setup();
    const t = await phone(dir);
    m.edit((d) => { P(d, '1').visite[0].peso = 61; });
    await m.save();
    await t.edit((d) => { P(d, '1').visite[0].peso = 57; }).saveAs('tel.json');
    await m.check();
    assert.equal(P(m.data, '1').visite[0].peso, 61);
    const kept = [...dir.dirs.get('Storico').files].find(([n]) => n.startsWith('importato_'))[1].text;
    assert.match(kept, /57/);
});

test('note scritte su entrambi: si tengono tutte e due', async () => {
    const { dir, m } = await setup();
    const t = await phone(dir);
    m.edit((d) => { P(d, '1').note = 'Intollerante al lattosio, confermato.'; });
    await m.save();
    await t.edit((d) => { P(d, '1').note = 'Allergia alle noci riferita in visita oggi.'; }).saveAs('tel.json');
    await m.check();
    assert.match(P(m.data, '1').note, /lattosio/);
    assert.match(P(m.data, '1').note, /noci/);
});

test('cancellato sull’iPhone: sparisce anche dal Mac, ma resta nello Storico', async () => {
    const { dir, m } = await setup();
    await (await phone(dir)).edit((d) => { d.pazienti = d.pazienti.filter((p) => p.id !== '2'); d.agenda = []; }).saveAs('tel.json');
    const { merged } = await m.check();
    assert.equal(merged.removals.length, 2);
    assert.equal(P(m.data, '2'), undefined);
    assert.equal(m.data.agenda.length, 0);
    const before = [...dir.dirs.get('Storico').files].find(([n]) => n.startsWith('prima_di_unire_') && !n.includes('aperto'))[1].text;
    assert.match(before, /Controllo/);
    assert.match(before, /Bruno/);
});

test('cancellazione: un secondo file con la copia vecchia non la riporta indietro', async () => {
    const { dir, m } = await setup();
    await (await phone(dir)).edit((d) => { d.agenda = []; }).saveAs('a.json');
    dir.put('b.json', await buildText(start(), undefined, plain));
    await m.check();
    assert.equal(m.data.agenda.length, 0);
});

test('file dell’iPhone nello Storico: restano gli ultimi 30, gli altri file importati non si toccano', async () => {
    const { dir, m } = await setup();
    const h = await dir.getDirectoryHandle('Storico', { create: true });
    const old = (i) => `importato_2020-01-01T00-00-${String(i).padStart(2, '0')}-000Z_URBIOS_iphone_x.json`;
    for (let i = 0; i < 35; i++) h.put(old(i), '{}');
    h.put('importato_2019-01-01T00-00-00-000Z_copia-mia.json', '{}');
    await (await phone(dir)).edit((d) => { d.agenda = []; }).saveAs('URBIOS_iphone_nuovo.json');
    await m.check();
    const kept = [...h.files.keys()].filter((n) => n.includes('_URBIOS_iphone_'));
    assert.equal(kept.length, 30);
    assert.ok(kept.some((n) => n.endsWith('URBIOS_iphone_nuovo.json')));
    assert.ok(!kept.includes(old(5)) && kept.includes(old(6)));
    assert.ok(h.files.has('importato_2019-01-01T00-00-00-000Z_copia-mia.json'));
});

test('troppi pazienti spariti in un colpo: non si cancella nessuno', async () => {
    const { dir, m } = await setup();
    m.edit((d) => { d.pazienti.push(paz('3', 'Carla'), paz('4', 'Dario')); });
    await m.save();
    await (await phone(dir)).edit((d) => { d.pazienti = []; }).saveAs('tel.json');
    const { merged } = await m.check();
    assert.equal(m.data.pazienti.length, 4);
    assert.equal(merged.kept.length, 4);
});

test('cancellato da una parte ma modificato dall’altra: torna', async () => {
    const { dir, m } = await setup();
    const t = await phone(dir);
    m.edit((d) => { d.pazienti = d.pazienti.filter((p) => p.id !== '2'); });
    await m.save();
    await t.edit((d) => { P(d, '2').note = 'richiamare'; }).saveAs('tel.json');
    const { merged } = await m.check();
    assert.equal(P(m.data, '2').note, 'richiamare');
    assert.equal(merged.recovered.length, 1);
});

test('cancellato sul Mac, l’iPhone non l’aveva toccato: resta cancellato', async () => {
    const { dir, m } = await setup();
    const t = await phone(dir);
    m.edit((d) => { d.pazienti = d.pazienti.filter((p) => p.id !== '2'); });
    await m.save();
    await t.edit((d) => { d.agenda.push({ id: 'a2', titolo: 'Nuovo' }); }).saveAs('tel.json');
    await m.check();
    assert.equal(P(m.data, '2'), undefined);
    assert.equal(m.data.agenda.length, 2);
});

test('l’iPhone SOSTITUISCE l’archivio coprendo il lavoro del Mac: si recupera', async () => {
    const { dir, m } = await setup();
    const t = await phone(dir);
    m.edit((d) => { d.pazienti.push(paz('4', 'Dario')); });
    await m.save();
    await t.edit((d) => { d.pazienti.push(paz('5', 'Elena')); }).saveAs(MAIN);
    await m.check();
    assert.ok(P(m.data, '4'), 'lavoro del Mac');
    assert.ok(P(m.data, '5'), 'lavoro dell’iPhone');
    // e lo stesso se nel frattempo URBIOS sul Mac era chiuso
    const d2 = fakeDir();
    const a = await mac(d2).create(start());
    const t2 = await phone(d2);
    a.edit((d) => { d.pazienti.push(paz('4', 'Dario')); });
    await a.save();
    await t2.edit((d) => { d.pazienti.push(paz('5', 'Elena')); }).saveAs(MAIN);
    const reopened = await mac(d2).open();
    await reopened.check();
    assert.ok(P(reopened.data, '4') && P(reopened.data, '5'));
});

test('due file dallo stesso iPhone uno dopo l’altro: niente doppioni né domande inutili', async () => {
    const { dir, m } = await setup();
    const t = await phone(dir);
    await t.edit((d) => { d.pazienti.push(paz('3', 'Carla', [visit(30, '2026-03-01', 70)])); }).saveAs('tel1.json');
    await m.check();
    await t.edit((d) => { P(d, '3').visite[0].peso = 71; }).saveAs('tel2.json');
    const { merged } = await m.check();
    assert.equal(merged.conflicts.length + merged.removals.length, 0);
    assert.equal(m.data.pazienti.filter((p) => p.nome === 'Carla').length, 1);
    assert.equal(P(m.data, '3').visite[0].peso, 71);
});

test('salvare con la cartella cambiata si ferma, non sovrascrive', async () => {
    const { dir, m } = await setup();
    await (await phone(dir)).edit((d) => { d.pazienti.push(paz('3', 'Carla')); }).saveAs(MAIN);
    const before = dir.read(MAIN);
    m.edit((d) => { d.agenda = []; });
    await assert.rejects(m.save(), { code: 'CAMBIATO' });
    assert.equal(dir.read(MAIN), before);
});

test('file incompleto (iCloud sta scaricando): non si tocca nulla', async () => {
    const { dir, m } = await setup();
    const half = dir.read(MAIN).slice(0, 80);
    dir.put(MAIN, half);
    await assert.rejects(m.check(), { code: 'ILLEGGIBILE' });
    assert.equal(dir.read(MAIN), half);
});

test('archivio di un altro studio nella cartella: non si mescola', async () => {
    const { dir, m } = await setup();
    const other = await mac(fakeDir()).create(normalizeDb({ pazienti: [paz('99', 'Zeno')] }));
    dir.put('altro.json', other.dir.read(MAIN));
    const { collected } = await m.check();
    assert.deepEqual(collected.foreign, ['altro.json']);
    assert.equal(P(m.data, '99'), undefined);
    assert.ok(dir.read('altro.json'));
    dir.put(MAIN, other.dir.read(MAIN));
    await assert.rejects(m.check(), { code: 'ALTRO_ARCHIVIO' });
});

test('file vecchio senza storia (nessun antenato): si aggiunge soltanto', async () => {
    const { dir, m } = await setup();
    const old = start();
    old.pazienti = [P(old, '1'), paz('8', 'Franco')];
    old.agenda = [];
    dir.put('vecchio.json', await buildText(old, undefined, plain));
    const { merged } = await m.check();
    assert.equal(merged.removals.length, 0);
    assert.ok(P(m.data, '2') && P(m.data, '8'));
    assert.equal(m.data.agenda.length, 1);
});

test('due pazienti diversi con lo stesso codice: restano due', () => {
    const base = start();
    const a = copy(base), b = copy(base);
    a.pazienti.push(paz('7', 'Gina'));
    b.pazienti.push(paz('7', 'Ivo'));
    const r = merge3(base, a, b);
    assert.deepEqual(r.data.pazienti.map((p) => p.nome), ['Anna', 'Bruno', 'Gina', 'Ivo']);
    assert.equal(new Set(r.data.pazienti.map((p) => p.id)).size, 4);
});

test('il collegamento con l’app paziente resta quello del dispositivo', () => {
    const r = merge3(undefined, { connect: { mode: 'online' } }, { connect: { mode: 'offline' } });
    assert.equal(r.data.connect.mode, 'online');
    assert.equal(r.conflicts.length, 0);
});

test('archivio cifrato: unione, copie illeggibili senza chiave, password cambiata sull’iPhone', async () => {
    const v = await createVault('password-lunga');
    const crypt = { master: v.master, keyBlock: v.keyBlock };
    const { dir, m } = await setup(crypt);
    const t = await phone(dir, crypt);
    await t.edit((d) => { d.pazienti.push(paz('3', 'Carla')); });
    const newKeys = await rewrapPassword(v.keyBlock, v.master, 'nuova-password');
    t.sync = { ...stamp(t.sync, t.data), keysRev: 1 };
    dir.put('tel.json', await buildText(t.data, t.sync, { ...crypt, keyBlock: newKeys }));
    await m.check();
    assert.ok(P(m.data, '3'));
    assert.equal(m.crypt.keyBlock.pwd.wrapped, newKeys.pwd.wrapped);
    for (const [, f] of [...dir.dirs.get('Storico').files, ...dir.files]) assert.doesNotMatch(f.text, /Carla|Bruno/);
    // chiave diversa: l'archivio non si tocca
    const w = await createVault('altra-password');
    const foreign = await buildText(t.data, t.sync, { master: w.master, keyBlock: w.keyBlock });
    dir.put(MAIN, foreign);
    await assert.rejects(m.check(), { code: 'CHIAVE' });
    assert.equal(dir.read(MAIN), foreign);
});

test('due Mac: convergono e smettono di riscriversi', async () => {
    const { dir, m: a } = await setup();
    const b = await mac(dir).open();
    a.edit((d) => { d.agenda.push({ id: 'da-a', titolo: 'A' }); });
    b.edit((d) => { d.agenda.push({ id: 'da-b', titolo: 'B' }); });
    await a.save();
    await b.check();
    await a.check();
    const text = dir.read(MAIN);
    await b.check();
    await a.check();
    assert.equal(dir.read(MAIN), text);
    assert.deepEqual(a.data, b.data);
    assert.equal(a.data.agenda.length, 3);
});

// Giri a caso: qualunque sia l'ordine, ciò che è stato aggiunto e non cancellato di proposito c'è sempre.
test('mille mosse a caso su Mac e iPhone: nessuna voce persa', async () => {
    let seed = 7;
    const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
    const { dir, m } = await setup();
    const expected = new Set(m.data.agenda.map((x) => x.id));
    let t = await phone(dir);
    let dirtyPhone = [];
    for (let i = 0; i < 1000; i++) {
        const move = rnd(6);
        const id = `x${i}`;
        const add = (d) => { d.agenda.push({ id, titolo: id }); };
        if (move === 0) { m.edit(add); expected.add(id); await m.save().catch(async () => { await m.check(); await m.save(); }); }
        if (move === 1) { t.edit(add); dirtyPhone.push(id); }
        if (move === 2) { await t.saveAs(`tel${i}.json`); dirtyPhone.forEach((x) => expected.add(x)); dirtyPhone = []; }
        if (move === 3) { await t.saveAs(MAIN); dirtyPhone.forEach((x) => expected.add(x)); dirtyPhone = []; }
        if (move === 4) await m.check();
        if (move === 5 && !dirtyPhone.length) t = await phone(dir);
    }
    await m.check();
    const have = new Set(m.data.agenda.map((x) => x.id));
    assert.deepEqual([...expected].filter((x) => !have.has(x)), []);
});

test('prima volta dall’iPhone: nella cartella ci sono solo i suoi file, il Mac parte da quelli', async () => {
    const dir = fakeDir();
    let data = start();
    let sync = stamp({}, data);
    dir.put('URBIOS_iphone_2026-01-01_10-00-00.json', await buildText(data, sync, plain));
    data = copy(data);
    data.pazienti.push(paz('3', 'Carla'));
    sync = stamp(sync, data);
    dir.put('URBIOS_iphone_2026-01-02_10-00-00.json', await buildText(data, sync, plain));

    assert.match((await readFolder(dir)).testo, /Carla/);
    const m = await mac(dir).open();
    await m.check();
    assert.equal(m.data.pazienti.length, 3);
    assert.deepEqual([...dir.files.keys()].filter((n) => n.startsWith('URBIOS_iphone_')), []);

    const back = receive({ data, sync, base: undefined, incoming: await readSource(dir.read(MAIN), plain) });
    assert.equal(back.data.pazienti.length, 3);
    assert.equal(back.pending, false);
});

test('cartella senza archivio, o con un file dell’iPhone ancora a metà: non si inventa niente', async () => {
    const dir = fakeDir();
    await assert.rejects(readFolder(dir), { code: 'VUOTA' });
    dir.put('URBIOS_iphone_2026-01-01_10-00-00.json', '{"format": "urb');
    await assert.rejects(readFolder(dir), { code: 'VUOTA' });
    assert.ok(!dir.files.has(MAIN));
});

test('aggiornamenti dall’app letti su due dispositivi: si tengono tutti', () => {
    const rec = (il, seq, extra) => ({ v: 1, seq, ultimo: il, allenamenti: {}, pasti: {}, extra: {}, pesi: {}, note: {}, messaggi: [{ il, testo: `messaggio ${seq}` }], arrivi: [{ il, seq, su: il, n: {} }], ...extra });
    const primo = rec(100, 1, { pesi: { '2026-12-01': { data: '2026-12-01', kg: 70 } } });
    const base = start();
    P(base, '1').dallApp = primo;
    base.appPaziente = { testo: 'Ehi, come va? Aggiornami su tutto quanto!' };
    const mio = copy(base), suo = copy(base);
    const su = (db, r) => { const d = P(db, '1').dallApp; Object.assign(d, { seq: r.seq, ultimo: r.ultimo, pesi: { ...d.pesi, ...r.pesi }, messaggi: [...d.messaggi, ...r.messaggi], arrivi: [...d.arrivi, ...r.arrivi] }); };
    su(mio, rec(200, 2, { pesi: { '2026-12-08': { data: '2026-12-08', kg: 69 } } }));
    su(suo, rec(300, 3, { pesi: { '2026-12-15': { data: '2026-12-15', kg: 68 } } }));
    P(suo, '1').dallApp.letto = 300;
    mio.appPaziente.testo = 'Allora, come procede questa settimana di lavoro?';
    suo.appPaziente.testo = 'Com’è andata? Scrivimi due righe quando puoi.';

    for (const b of [base, undefined]) {
        const { data } = merge3(b, mio, suo);
        const d = P(data, '1').dallApp;
        assert.deepEqual(Object.keys(d.pesi).sort(), ['2026-12-01', '2026-12-08', '2026-12-15']);
        assert.deepEqual(d.arrivi.map((a) => a.seq), [1, 2, 3]);
        assert.equal(d.messaggi.length, 3);
        assert.deepEqual([d.seq, d.ultimo, d.letto], [3, 300, 300]);
        assert.equal(data.appPaziente.testo, mio.appPaziente.testo);
    }
});
