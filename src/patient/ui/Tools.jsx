import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, Sheet, Step, Attrezzi, Firma } from './bits.jsx';
import { useRetro } from '../aspetto.js';
import { arr, ymd, toolsOf, addProd } from './logic.js';
import { startBarcode, validEan } from '../barcode.js';
import { lookupEan } from '../foodlookup.js';
import { aChi } from './studio.js';
import { Scena } from './mondo/pezzi.jsx';
import { sferaGiorno } from './mondo/forme.js';

// Strumenti del paziente, salvati nel diario cifrato. Appunti e data del controllo partono solo con «Aggiorna»; la spesa mai.
const Shell = Sheet;
// tra `n` giorni; se cade di sabato o domenica, il lunedì dopo
export const addDays = (n, da = Date.now()) => { const d = new Date(da); d.setDate(d.getDate() + n); const g = d.getDay(); if (g === 0 || g === 6) d.setDate(d.getDate() + (g ? 2 : 1)); return ymd(d.getTime()); };
export const daysTo = (date) => { if (!date) return null; const a = new Date(ymd() + 'T00:00:00'), b = new Date(date + 'T00:00:00'); return Math.round((b - a) / 86400000); };
export const fmtLong = (date) => new Date(date + 'T00:00:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });

// Prossimo controllo: data scelta dal paziente (il professionista non invia appuntamenti)
export const VisitSheet = ({ rt, onClose, schermata }) => {
    const cur = toolsOf(rt.log.get()).visit, [d, setD] = useState(cur || ''), retro = useRetro();
    const segna = (v) => rt.log.update((l) => { toolsOf(l).visit = v || null; });
    const save = async (v) => { await segna(v); onClose(); };
    const n = cur ? daysTo(cur) : null;
    if (schermata) {
        // è URBIOS a dire quanto manca, scrivendolo; sotto si cambia senza chiudere niente
        const testo = n === null || n < 0 ? 'Quando?' : n === 0 ? 'Oggi!!' : n === 1 ? 'Domani!' : n + ' giorni';
        const dida = n === null ? 'Il prossimo controllo' : n < 0 ? 'Era ' + fmtLong(cur) : fmtLong(cur);
        return (
            <Scena t="Controllo" onBack={onClose} classe="sc-controllo" chiave={'ct:' + testo} crea={(k) => sferaGiorno(k, testo)} etichetta={testo}
                dida={dida}
                piede={(
                    <div className="ct-basso">
                        <div className="ct-tra" role="group" aria-label="Tra quanto">{[['2 settimane', 14], ['1 mese', 30], ['2 mesi', 60], ['3 mesi', 90]].map(([l, k]) => <button key={k} type="button" aria-pressed={cur === addDays(k)} onClick={() => segna(addDays(k))}>{l}</button>)}</div>
                        <label className="ct-giorno"><Icon name="calendar" size={20} />Scegli il giorno<input type="date" aria-label="Scegli il giorno" min={ymd()} value={cur || ''} onChange={(e) => segna(e.target.value)} /></label>
                        <button type="button" className="ct-via" disabled={!cur} onClick={() => segna(null)}>Togli la data</button>
                    </div>
                )} />
        );
    }
    return (
        <Shell title="Prossimo controllo" onClose={onClose}>
            {n !== null && n >= 0 && <p className="pt-vd">{n === 0 ? <b>Oggi</b> : <><b>{n}</b><small>{n === 1 ? 'giorno' : 'giorni'}</small></>}</p>}
            {!retro && <p className="pt-domanda">Tra quanto è?</p>}
            <div className="pt-quick pt-quick-4">{[['2 sett', 14], ['1 mese', 30], ['2 mesi', 60], ['3 mesi', 90]].map(([l, k]) => <button key={l} type="button" onClick={() => save(addDays(k))}>{l}</button>)}</div>
            {!retro && <p className="pt-domanda">Oppure scegli il giorno</p>}
            <div className="pt-vdate">
                <input className="pt-input" type="date" aria-label="Data" min={ymd()} value={d} onChange={(e) => setD(e.target.value)} />
                {cur && <button type="button" className="pt-round" aria-label="Togli la data" onClick={() => save(null)}><Icon name="trash" size={20} /></button>}
            </div>
            {d && d !== cur && <button type="button" className="pt-cta" onClick={() => save(d)}>Salva</button>}
        </Shell>
    );
};

// Cose da dire al professionista al prossimo appuntamento
export const NotesSheet = ({ rt, onClose }) => {
    const notes = toolsOf(rt.log.get()).notes, [t, setT] = useState(''), [sure, setSure] = useState(null), retro = useRetro(), campo = useRef(null);
    const studio = rt.scambio?.stato().studio;
    const add = async () => { const x = t.trim().slice(0, 300); if (!x) return; await rt.log.update((l) => { toolsOf(l).notes.push({ t: x, at: Date.now() }); }); setT(''); };
    const del = async (i) => { setSure(null); await rt.log.update((l) => { toolsOf(l).notes.splice(i, 1); }); };
    return (
        <Shell title="Appunti" onClose={onClose}>
            {studio && studio.cosa?.note !== false && <p className="pt-ns-a">Partono quando mandi l’aggiornamento {aChi(studio)}.</p>}
            {notes.map((n, i) => sure === i
                ? <div className="pt-todo is-sure" key={n.at + '-' + i} role="alertdialog" aria-label="Elimina appunto"><span>Eliminare l'appunto? Non si può annullare.</span><div className="pt-todo-c"><button type="button" className="pt-todo-y" onClick={() => del(i)}>Elimina</button><button type="button" className="pt-todo-n" onClick={() => setSure(null)}>Annulla</button></div></div>
                : <div className="pt-todo" key={n.at + '-' + i}><span>{n.t}</span><button type="button" className="pt-todo-x" aria-label="Togli" onClick={() => setSure(i)}><Icon name={retro ? 'close' : 'trash'} size={retro ? 16 : 18} /></button></div>)}
            <div className="pt-ns">
                <textarea ref={campo} className="pt-input pt-todo-in" rows={2} maxLength={300} placeholder="Per la prossima visita…" aria-label="Appunto" value={t} onChange={(e) => setT(e.target.value)} />
                <button type="button" className="pt-note-send" aria-label="Aggiungi" disabled={!t.trim()} onClick={add}><Icon name="send" size={20} /></button>
            </div>
            <Attrezzi campo={campo} valore={t} onValore={setT} max={300} />
        </Shell>
    );
};

// Lista della spesa per i giorni e le persone scelti. Le giornate della dieta si dividono tra i giorni come nella stampa
// (2 giornate su 7 giorni → 4 + 3); se sono più dei giorni richiesti, si usa la media.
export const shopItems = (docs, get, days = 7, people = 1) => {
    const out = [];
    for (const m of docs.filter((d) => d.kind === 'diet')) {
        const map = new Map(), doc = get(m.docId), gs = arr(doc && doc.body && doc.body.giorni), n = Math.max(1, gs.length);
        const times = (i) => (n <= days ? Math.floor(days / n) + (i < days % n ? 1 : 0) : days / n);
        gs.forEach((g, i) => arr(g.pasti).forEach((p) => arr(p.voci).forEach((v) => map.set(v.n, (map.get(v.n) || 0) + (v.g || 0) * times(i)))));
        out.push(...[...map].sort((a, b) => a[0].localeCompare(b[0], 'it')).map(([nm, g]) => ({ k: m.docId + '|' + nm, n: nm, g: Math.ceil(g * people / 10) * 10 })));
        break;
    }
    return out;
};
const qty = (g) => (!g ? '' : g >= 1000 ? String(Math.round(g / 100) / 10).replace('.', ',') + ' kg' : g + ' g');
const eur = (n) => (n || 0).toFixed(2).replace('.', ',') + ' €';
const words = (t) => String(t || '').toLowerCase().split(/[^a-zàèéìòù]+/).filter((w) => w.length >= 3);
const guess = (name, items) => { const w = words(name); let b = null, bs = 0; items.forEach((x) => { const sc = words(x.n).filter((y) => w.some((z) => z.startsWith(y.slice(0, 4)) || y.startsWith(z.slice(0, 4)))).length; if (sc > bs) { bs = sc; b = x.k; } }); return b; };

// Lettura del codice: fotocamera, oppure il numero scritto a mano
export const Scan = ({ onCode }) => {
    const video = useRef(null), stop = useRef(null), [err, setErr] = useState(''), [man, setMan] = useState(false), [txt, setTxt] = useState('');
    useEffect(() => {
        let dead = false;
        startBarcode(video.current, onCode).then((f) => { if (dead) f(); else stop.current = f; }).catch(() => { if (!dead) { setErr('Non riesco ad aprire la fotocamera.'); setMan(true); } });
        return () => { dead = true; if (stop.current) stop.current(); };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    return (
        <div className="pt-sc2">
            {!err && <div className="pt-sc2-v"><video ref={video} muted playsInline /><i /></div>}
            {err && <p className="pt-muted">{err}</p>}
            {!man ? <button type="button" className="pt-link" onClick={() => setMan(true)}>Scrivi il numero</button>
                : <div className="pt-sc2-m"><input className="pt-input" inputMode="numeric" aria-label="Codice a barre" placeholder="Codice a barre" maxLength={14} value={txt} onChange={(e) => setTxt(e.target.value.replace(/\D/g, ''))} /><button type="button" className="pt-cta" disabled={!validEan(txt)} onClick={() => onCode(txt)}>Cerca</button></div>}
        </div>
    );
};

// Ciò che serve sapere del prodotto: valori per 100 g, ingredienti, allergeni. Un allergene che non conosciamo si mostra com'è scritto nel catalogo
const voce = (l) => { const t = l.join(', '); return t.charAt(0).toUpperCase() + t.slice(1); };
// Un punteggio nel formato delle confezioni: la scala a colori col suo voto più grande (NOVA è il solo quadrato col numero)
const Voto = ({ nome, sotto, scala, v, cls = '' }) => (
    <div className={'qu-voto ' + cls}><span><b>{nome}</b><small>{v === null ? 'Non indicato' : sotto}</small></span>{v === null ? null : <i role="img" aria-label={nome + ' ' + v}>{scala.map((x) => <u key={x} className={'c-' + String(x).replace('+', 'p') + (x === v ? ' on' : '')}>{x}</u>)}</i>}</div>
);
const NOVA = ['', 'Poco o per niente lavorato', 'Ingrediente da cucina', 'Lavorato', 'Ultra-lavorato'];
const Facts = ({ i }) => {
    const [sigle, setSigle] = useState(false);
    const f = i.info, { all, tracce, voti } = f, v = (x) => (x == null ? null : String(x).replace('.', ',') + ' g');
    const rows = [['Energia', i.kcal == null ? null : i.kcal + ' kcal'], ['Grassi', v(f.fat)], ['di cui saturi', v(f.sat)], ['Carboidrati', v(f.carb)], ['di cui zuccheri', v(f.sug)], ['Fibre', v(f.fib)], ['Proteine', v(f.pro)], ['Sale', v(f.salt)]].filter((r) => r[1]);
    const strani = [...all.altri, ...tracce.altri];
    return (
        <div className="ps-dati">
            <div className="qu-voti">
                <Voto nome="Nutri-Score" sotto="Qualità nutrizionale" cls="is-nutri" scala={['A', 'B', 'C', 'D', 'E']} v={voti.nutri} />
                <Voto nome="NOVA" sotto={NOVA[voti.nova || 0]} scala={[voti.nova]} v={voti.nova} />
                <Voto nome="Green-Score" sotto="Impatto sull’ambiente" scala={['A+', 'A', 'B', 'C', 'D', 'E', 'F']} v={voti.eco} />
            </div>
            <h3>Allergeni</h3>
            {all.noti.length > 0 && <p>{voce(all.noti)}</p>}
            {tracce.noti.length > 0 && <p>Può contenere: {tracce.noti.join(', ')}</p>}
            {strani.length > 0 && <p>Altri, scritti così: {strani.join(', ')}</p>}
            <small>{all.noti.length || strani.length || tracce.noti.length ? '' : 'Non indicati. '}Controlla l'etichetta</small>
            {rows.length > 0 && <><h3>Per 100 g</h3><dl>{rows.map((r) => <div key={r[0]} className={r[0].startsWith('di cui') ? 'is-s' : ''}><dt>{r[0]}</dt><dd>{r[1]}</dd></div>)}</dl></>}
            <h3>Ingredienti</h3><p>{f.ing || 'Nel catalogo non ci sono in italiano. Guarda l’etichetta.'}</p>
            {voti.additivi.length > 0 && <><h3 className="qu-add">Additivi<button type="button" aria-label="Cosa sono queste sigle" aria-expanded={sigle} onClick={() => setSigle(!sigle)}><Icon name="info" size={22} /></button></h3><p>{voti.additivi.join(', ')}</p>
                {sigle && <p className="qu-sigle" role="status">Ehi, non farti spaventare dalle sigle! La E sta per Europa: è solo il codice con cui gli addetti ai lavori chiamano gli additivi autorizzati. La E300, per dire, è la vitamina C.</p>}</>}
            {/* citazione chiesta dalle condizioni di Open Food Facts. L'indirizzo sta nei crediti (About.jsx), non toccabile: dall'app in Home un link porta fuori e non si torna */}
            <p className="qu-fonte">Fonte: Open Food Facts, licenza ODbL. Dati scritti dagli utenti, solo indicativi: vale sempre il tuo piano.</p>
        </div>
    );
};

// «Qualità», dai Pasti: si inquadra un prodotto e si legge la sua scheda. Non salva niente
export const Qualita = ({ onClose }) => {
    const [p, setP] = useState(undefined), [cerca, setCerca] = useState(false);   // p: undefined = si inquadra | null = non trovato | il prodotto
    const trova = async (ean) => { setCerca(true); setP(await lookupEan(ean)); setCerca(false); };
    return (
        <Shell full cls="ps-foglio" title={p ? p.name : p === null ? 'Non lo trovo' : 'Inquadra il codice'} onClose={onClose}>
            {cerca ? <p className="pt-muted pt-sc2 pt-sc2-l" role="status">Cerco il prodotto…</p> : p === undefined ? <div className="ps-corre"><Scan onCode={trova} /></div> : <>
                {p ? <><p className="ps-sotto">{p.brand || 'Marca non indicata'}</p><div className="ps-corre"><Facts i={p} /></div></>
                    : <p className="gf-vuoto">Forse non è nel catalogo, o manca la connessione.</p>}
                <div className="ps-piede"><button type="button" className="ps-cta" onClick={() => setP(undefined)}>Inquadra un altro</button></div>
            </>}
        </Shell>
    );
};

// Prodotto trovato (o scritto a mano): basta il nome. Prezzo e negozio, se si vuole, per ricordarsi quanto si è speso
const PriceForm = ({ init, items, stores, pick, setPick, onSave, onScan }) => {
    const [name, setName] = useState(init.name), [price, setPrice] = useState(init.price || ''), [store, setStore] = useState(init.store || ''), [key, setKey] = useState(() => init.k || guess(init.name, items) || '');
    const p = parseFloat(String(price).replace(',', '.')), soldi = p > 0 ? Math.round(p * 100) / 100 : null;
    if (pick) return (
        <div className="ps-corre" key="voci"><ul className="ps-esiti">{[{ k: '', n: 'Nessuna' }, ...[...items].sort((a, b) => a.n.localeCompare(b.n, 'it'))].map((x) => <li key={x.k}><button type="button" aria-pressed={x.k === key} onClick={() => { setKey(x.k); setPick(false); }}><b>{x.n}</b>{x.k === key && <Icon name="check" size={20} />}</button></li>)}</ul></div>
    );
    return (<>
        <div className="ps-corre ps-prodotto" key="prodotto">
            {init.miss && <p>Non lo trovo: scrivi il nome</p>}
            <label><small>Nome</small><input className="pt-input" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></label>
            {!init.ean && !init.miss && <button type="button" className="ps-riga-v" onClick={() => onScan(key, { name, price, store })}><b>Leggi il codice a barre</b><Icon name="barcode" size={22} /></button>}
            <button type="button" className="ps-riga-v" onClick={() => setPick(true)}><span>Voce della lista</span><b>{(items.find((x) => x.k === key) || {}).n || 'Nessuna'}</b><Icon name="chev" size={18} /></button>
            <div className="ps-due">
                <label><small>Prezzo, se vuoi</small><input className="pt-input" inputMode="decimal" aria-label="Prezzo in euro, facoltativo" placeholder="0,00 €" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d.,]/g, ''))} /></label>
                <label><small>Negozio</small><input className="pt-input" maxLength={40} list="ps-negozi" value={store} onChange={(e) => setStore(e.target.value)} /></label>
                <datalist id="ps-negozi">{stores.map((x) => <option key={x} value={x} />)}</datalist>
            </div>
            {init.info && <Facts i={init} />}
        </div>
        <div className="ps-piede"><button type="button" className="ps-cta" disabled={!name.trim()} onClick={() => onSave(key, { ean: init.ean || '', name: name.trim(), store: store.trim(), price: soldi, prod: init.ean && init.kcal != null ? { ean: init.ean, n: name.trim().slice(0, 80), br: init.brand || '', kcal: init.kcal, p: (init.info && init.info.pro) || 0, c: (init.info && init.info.carb) || 0, f: (init.info && init.info.fat) || 0 } : null })}>Salva</button></div>
    </>);
};

// Gli acquisti segnati: cosa, dove, quando; quanto si è speso conta solo quelli col prezzo
const Buys = ({ buys, onDel }) => {
    const [sure, setSure] = useState(null), spent = buys.reduce((t, b) => t + (b.price || 0), 0);
    const day = (at) => new Date(at).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
    return (<>
        <p className="ps-sotto">{spent > 0 ? `Speso ${eur(spent)} · ` : ''}{buys.length} {buys.length === 1 ? 'acquisto' : 'acquisti'}</p>
        <div className="ps-corre"><ul className="ps-messi">{buys.map((b) => (
            <li key={b.id}><span><b>{b.name}</b><small>{[b.store, day(b.at), b.price ? eur(b.price) : ''].filter(Boolean).join(' · ')}</small></span>
                {sure === b.id ? <><button type="button" onClick={() => setSure(null)}>Annulla</button><button type="button" className="is-si" onClick={() => { setSure(null); onDel(b.id); }}>Elimina</button></>
                    : <button type="button" aria-label={'Togli ' + b.name} onClick={() => setSure(b.id)}>Togli</button>}</li>))}</ul></div>
    </>);
};

// La «i» di un prodotto: ciò che il paziente vuole ricordarsi. Resta sul telefono, come tutta la spesa.
const Appunto = ({ nome, cur, onSave, onClose }) => {
    const [v, setV] = useState(() => ({ marca: '', dove: '', note: '', ...cur })), campo = useRef(null);
    const scrivi = (k, t) => setV((o) => ({ ...o, [k]: t }));
    return (
        <Shell full cls="ps-foglio" title={nome} onClose={onClose}>
            <form className="ps-modulo" onSubmit={(e) => { e.preventDefault(); onSave({ marca: v.marca.trim(), dove: v.dove.trim(), note: v.note.trim() }); }}>
                <div className="ps-corre ps-prodotto">
                    <label><small>Marca</small><input className="pt-input" maxLength={60} value={v.marca} onChange={(e) => scrivi('marca', e.target.value)} /></label>
                    <label><small>Dove prenderlo</small><input className="pt-input" maxLength={60} value={v.dove} onChange={(e) => scrivi('dove', e.target.value)} /></label>
                    <label><small>Note</small><textarea ref={campo} className="pt-input" rows={3} maxLength={300} value={v.note} onChange={(e) => scrivi('note', e.target.value)} /></label>
                    <Attrezzi campo={campo} valore={v.note} onValore={(t) => scrivi('note', t)} max={300} />
                </div>
                <div className="ps-piede"><button type="submit" className="ps-cta">Salva</button></div>
            </form>
        </Shell>
    );
};

// La spesa è una schermata dei Pasti (`schermata`); il retrò la tiene nel suo foglio.
export const ShopSheet = ({ rt, docs, onClose, schermata }) => {
    const tl = toolsOf(rt.log.get()), cfg = tl.cfg, shop = tl.shop, buys = arr(tl.buys), stores = arr(tl.stores);
    const items = shopItems(docs, rt.docs.get, cfg.days, cfg.people);
    // Riordino ritardato: la riga spuntata resta dov'è per 250 ms, poi scende in fondo con una dissolvenza
    const [pick, setPick] = useState(false), [want, setWant] = useState(''), [come, setCome] = useState(false), [su, setSu] = useState(null), [back, setBack] = useState(null), [lag, setLag] = useState(null), tm = useRef(0), [view, setView] = useState(null);   // view: null | 'scan' | 'load' | { form }
    useEffect(() => () => clearTimeout(tm.current), []);
    const setCfg = async (patch) => { await rt.log.update((l) => { Object.assign(toolsOf(l).cfg, patch); }); };
    const tog = async (k) => {
        setLag(k); clearTimeout(tm.current); tm.current = setTimeout(() => setLag(null), 250);
        await rt.log.update((l) => { const s = toolsOf(l).shop; if (s[k]) delete s[k]; else s[k] = 1; });
    };
    const found = async (code) => { setView('load'); const p = await lookupEan(code), d = back ? { price: back.form.price, store: back.form.store, ...(p ? {} : { name: back.form.name }) } : {}; setBack(null); setView({ form: { ...(p || { ean: code, name: '', miss: true }), ...d, k: want } }); };
    const leave = () => { setView(back); setBack(null); };
    // ogni acquisto va nel registro; se corrisponde a una voce della lista, quella risulta anche presa
    const savePrice = async (k, rec) => {
        const { prod, ...buy } = rec;
        await rt.log.update((l) => {
            const t = toolsOf(l); t.buys = [{ id: Date.now(), k, ...buy, at: Date.now() }, ...arr(t.buys)].slice(0, 300);
            // il prodotto entra negli alimenti dell'app; se è collegato a una voce della dieta, quella parte da lui
            if (prod) { addProd(l, prod); if (k) t.links[k.split('|').slice(1).join('|')] = prod.ean; }
            if (k) t.shop[k] = 1;
            if (rec.store) t.stores = [rec.store, ...arr(t.stores).filter((x) => x !== rec.store)].slice(0, 5);
        });
        setView(null); setPick(false);
    };
    const delBuy = async (id) => { await rt.log.update((l) => { const t = toolsOf(l); t.buys = arr(t.buys).filter((b) => b.id !== id); }); };
    const on = (x) => (lag === x.k ? !shop[x.k] : !!shop[x.k]);
    const rows = [...items].sort((a, b) => (on(a) - on(b)) || a.n.localeCompare(b.n, 'it'));
    const info = tl.info;
    const annota = async (nome, v) => { await rt.log.update((l) => { const t = toolsOf(l).info; if (v.marca || v.dove || v.note) t[nome] = v; else delete t[nome]; }); setSu(null); };
    const titolo = pick ? 'Voce della lista' : view === 'buys' ? 'Acquisti' : view && view.form ? 'Prodotto' : view ? 'Codice a barre' : 'Spesa';
    const indietro = pick ? () => setPick(false) : view === 'scan' ? leave : view && view !== 'load' ? () => setView(null) : undefined;
    // scansione, scheda del prodotto e acquisti
    const vista = view === 'scan' ? <div className="ps-corre"><Scan onCode={found} /><button type="button" className="sp-link" onClick={() => { setBack(null); setView({ form: { ean: '', name: '', k: want, ...(back && back.form) } }); }}>Aggiungi a mano</button></div>
        : view === 'load' ? <p className="pt-muted pt-sc2-l" role="status">Cerco il prodotto…</p>
        : view === 'buys' ? <Buys buys={buys} onDel={delBuy} />
        : view && view.form ? <PriceForm init={view.form} items={items} stores={stores} pick={pick} setPick={setPick} onSave={savePrice} onScan={(k, d) => { setWant(k); setBack({ form: { ...view.form, ...d, k } }); setView('scan'); }} />
        : null;
    const elenco = items.length === 0 ? <p className="pt-muted">Quando riceverai la dieta, qui troverai gli alimenti da comprare.</p> : <>
        <button type="button" className="sp-per" aria-expanded={come} onClick={() => setCome(!come)}>{cfg.days} {cfg.days === 1 ? 'giorno' : 'giorni'} · {cfg.people} {cfg.people === 1 ? 'persona' : 'persone'}<Icon name="chev" size={14} /></button>
        {come && <div className="pt-shop-r">
            <span><em>Giorni</em><Step value={cfg.days} onChange={(v) => setCfg({ days: v })} step={1} min={1} max={30} label="Per quanti giorni" /></span>
            <span><em>Persone</em><Step value={cfg.people} onChange={(v) => setCfg({ people: v })} step={1} min={1} max={8} label="Per quante persone" /></span>
        </div>}
        {rows.map((x) => <div key={x.k} className={'sp-riga' + (shop[x.k] ? ' is-on' : '') + (lag === x.k ? ' is-lag' : '')}>
            <button type="button" className="sp-presa" aria-pressed={!!shop[x.k]} onClick={() => tog(x.k)}><span><Icon name="check" size={16} /></span><b>{x.n}</b><small>{qty(x.g)}</small></button>
            <button type="button" className={'sp-i' + (info[x.n] ? ' has' : '')} aria-label={'Dettagli di ' + x.n + (info[x.n] ? ', scritti' : '')} onClick={() => setSu(x.n)}><Icon name="info" size={22} /></button>
        </div>)}
        {buys.length > 0 && <button type="button" className="sp-link" onClick={() => setView('buys')}>Acquisti</button>}
    </>;
    const scansiona = items.length > 0 && <div className="sp-piede"><button type="button" onClick={() => { setWant(''); setView('scan'); }}><Icon name="barcode" size={20} />Scansiona</button></div>;
    const appunto = su !== null && <Appunto nome={su} cur={info[su]} onSave={(v) => annota(su, v)} onClose={() => setSu(null)} />;
    if (schermata) return (
        <div className="mo sc sp">
            <Firma />
            <header className="sc-h">
                <button type="button" className="sc-indietro" aria-label="Indietro" onClick={onClose}><Icon name="back" /></button>
                <h1>Spesa</h1>
            </header>
            <div className="sp-corpo">{elenco}</div>
            {scansiona}
            {createPortal(<>
                {vista && <Shell full cls="ps-foglio" title={titolo} onClose={() => { setPick(false); setBack(null); setView(null); }} onBack={indietro}>{vista}</Shell>}
                {appunto}
            </>, document.body)}
        </div>
    );
    return (
        <>
            <Shell full={!!vista} cls={vista ? 'ps-foglio' : 'is-spesa'} title={titolo} onClose={onClose} onBack={indietro}>{vista || <>{elenco}{scansiona}</>}</Shell>
            {appunto}
        </>
    );
};
