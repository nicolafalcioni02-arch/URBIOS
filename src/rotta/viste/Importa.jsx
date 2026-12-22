// Dal testo del paziente al diario: si incolla, si controlla riga per riga, si conferma. Niente entra senza conferma.
import React, { useMemo, useRef, useState } from 'react';
import modello from '../esempi/modello-diario.txt?raw';
import esempioCibo from '../esempi/diario-alimentare.txt?raw';
import esempioSala from '../esempi/diario-allenamento.txt?raw';
import { foodValues } from '../../ai/foodMatcher';
import { ACCETTA, leggiFile, leggiTesto } from '../lettori/index';
import { abbina, cerca, voceDaRiga } from '../lettori/abbina';
import { nuovaRiga, rigaAlimento, rigaEsercizio } from '../lettori/testo';
import { dividiAlimenti } from '../lettori/quantita';
import { leggiEsercizio } from '../lettori/esercizi';
import { archivioAlimenti } from '../logic/dieta';
import { archivioEsercizi, cercaEsercizi } from '../logic/scheda';
import { contestoDiario, descriviSerie, valoriVoce } from '../logic/diario';
import { memoria } from '../logic/memoria';
import { giornoBreve, giornoLungo, GIORNO, isoDi, it, ms, num, oggiIso, plurale } from '../logic/base';
import { Num, Ricerca, Scelta, Sel } from '../ui/parti';
import { Avanti, Indietro, Unisci } from '../ui/icone';

const TIPI = [['alimento', 'Alimento'], ['esercizio', 'Esercizio'], ['nota', 'Nota'], ['peso', 'Peso'], ['seduta', 'Seduta'], ['saltato', 'Saltato'], ['grezzo', 'Testo']];
const PASTI = ['Colazione', 'Spuntino Mattina', 'Pranzo', 'Spuntino Pomeriggio', 'Cena', 'Spuntino Sera', 'Fuori pasto', 'Pasto non indicato'];
const daGuardare = (r) => r.tieni && (r.match?.stato === 'scegli' || r.match?.stato === 'no' || r.tipo === 'grezzo' || (r.tipo === 'alimento' && !(r.grammi > 0) && r.match?.stato !== 'libero') || !r.data);

const rifai = (r, tipo, testo) => {
    const x = { data: r.data, n: r.n, pasto: r.pasto, ora: r.ora, seduta: r.seduta };
    if (tipo === 'alimento') return { ...rigaAlimento(testo, { ...x, pasto: r.pasto || 'Pasto non indicato', seduta: '' }), id: r.id };
    if (tipo === 'esercizio') return { ...rigaEsercizio(testo, { ...x, seduta: r.seduta || 'Allenamento', pasto: '' }, leggiEsercizio(testo, { scheda: true }) || { nome: testo, serie: [] }), id: r.id };
    if (tipo === 'peso') return { ...nuovaRiga({ ...x, pasto: '', seduta: '', tipo, testo, kg: num(String(testo).match(/\d+(?:[.,]\d+)?/)?.[0]) }), id: r.id };
    return { ...nuovaRiga({ ...x, tipo, testo, nota: tipo === 'nota' ? testo : '', seduta: tipo === 'seduta' ? r.seduta || 'Allenamento' : r.seduta }), id: r.id };
};

// «pollo 200g insalata olio»: dopo i grammi ricomincia un altro alimento
const DOPO_GRAMMI = /^(.+?\d\s*(?:g|gr|ml))\s+(?!(?:di|del|della|al|alla|allo|ai|con|in|a|e|o|da|crud[oaie]|cott[oaie])\b)([a-zà-ú]{3,}.*)$/i;
const divise = (r) => { const m = r.tipo === 'alimento' && r.testo.match(DOPO_GRAMMI); return m ? `${m[1]}, ${m[2].trim().split(/\s+/).length <= 3 ? m[2].trim().split(/\s+/).join(', ') : m[2]}` : ''; };
// una virgola aggiunta nel testo di un alimento lo divide in più righe
const riletta = (r, testo) => { const l = r.tipo === 'alimento' ? dividiAlimenti(testo) : [testo]; return l.map((x, i) => ({ ...rifai(r, r.tipo, x), id: i ? `${r.id}-${i}-${x}` : r.id })); };

// Chiusa: ciò che ha scritto, il tratto, ciò che è stato capito. Aperta: si corregge, si sposta, si unisce.
const Riga = ({ r, prima, foodDB, exDB, set, cambia, unisci, date }) => {
    const m = r.match, dubbia = daGuardare(r), [su, setSu] = useState(false), [cercaSu, setCercaSu] = useState(false), [testo, setTesto] = useState(r.testo);
    React.useEffect(() => setTesto(r.testo), [r.testo]);
    const scegli = (x) => { set({ match: x ? { ...m, stato: 'ok', scelta: x } : { ...m, stato: 'libero', scelta: null } }); setCercaSu(false); };
    const alternative = m?.stato === 'libero' ? [] : [...new Map([m?.scelta, ...(m?.alternative || [])].filter(Boolean).map((a) => [a.name, a])).values()].slice(0, 2);
    const kcal = r.tipo === 'alimento' && m?.stato === 'ok' && r.grammi > 0 ? valoriVoce({ per100: foodValues(m.scelta), grammi: r.grammi }).kcal : null;
    const capito = { peso: () => `peso ${it(r.kg, 1)} kg`, nota: () => 'nota', grezzo: () => 'non capito, resta come testo', saltato: () => `${r.pasto || r.seduta || 'Allenamento'}, segnato come saltato`, seduta: () => [r.seduta, r.minuti && `${r.minuti} min`, r.rpe && `RPE ${it(r.rpe, 1)}`].filter(Boolean).join(', '),
        esercizio: () => [m?.stato === 'ok' ? m.scelta.name : r.nome, descriviSerie(r.serie) || (r.minuti ? `${r.minuti} min` : 'serie non lette'), r.km && `${it(r.km, 1)} km`].filter(Boolean).join(', '),
        alimento: () => [m?.stato === 'ok' ? m.scelta.name : r.nome, r.grammi > 0 ? `${r.occhio ? 'circa ' : ''}${it(r.grammi)} g` : 'senza grammi', kcal !== null && `${it(kcal)} kcal`].filter(Boolean).join(', ') }[r.tipo]?.() || '';
    return (
        <li className={`${r.tieni ? '' : 'via'} ${dubbia ? 'guarda' : ''}`}>
            <div className="chiusa">
                <input type="checkbox" checked={r.tieni} aria-label={`Tieni la riga: ${r.testo}`} title="Tieni o scarta" onChange={(e) => set({ tieni: e.target.checked })} />
                <button className="rt-n" aria-expanded={su} onClick={() => setSu(!su)}><span>{r.testo}</span><b>{capito}</b></button>
            </div>
            {!su && r.tieni && (m?.stato === 'scegli' || m?.stato === 'no') && <div className="rt-parole">{divise(r) && <button className="rt-p" title={divise(r)} onClick={() => cambia(riletta(r, divise(r)))}>Dividi in {divise(r).split(',').length}</button>}{alternative.map((a) => <button key={a.name} className="rt-p" onClick={() => scegli(a)}>{a.name}</button>)}<button className="rt-p" onClick={() => { setSu(true); setCercaSu(true); }}>{alternative.length ? 'Altro' : 'Cerca nell’archivio'}</button></div>}
            {su && (
                <div className="rt-dentro">
                    <input aria-label="Testo scritto dal paziente" value={testo} onChange={(e) => setTesto(e.target.value)} onBlur={() => testo.trim() && testo !== r.testo && cambia(riletta(r, testo.trim()))} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
                    <div className="rt-parole">
                        <Sel nome="Che cos’è" value={r.tipo} voci={TIPI} onChange={(t) => cambia(rifai(r, t, r.testo))} />
                        {r.tipo === 'alimento' && <Num nome={`Grammi di ${r.nome}`} u="g" value={r.grammi} onChange={(v) => set({ grammi: v, occhio: false, senzaUnita: false })} />}
                        {r.tipo === 'peso' && <Num nome="Peso riportato" u="kg" value={r.kg} onChange={(v) => set({ kg: v })} />}
                        {r.tipo !== 'peso' && <Sel nome="Pasto o seduta" value={r.seduta ? '__s' : r.pasto || ''} onChange={(v) => (v === '__s' ? set({ seduta: r.seduta || 'Allenamento', pasto: '' }) : set({ pasto: v, seduta: '' }))} voci={[['', 'Tutto il giorno'], ...PASTI.map((x) => [x, x]), ...(r.pasto && !PASTI.includes(r.pasto) ? [[r.pasto, r.pasto]] : []), ['__s', r.seduta || 'Allenamento']]} />}
                        <Sel nome="Giorno" value={r.data || ''} onChange={(v) => set({ data: v || null, dataPresunta: undefined })} voci={[...(r.data ? [] : [['', 'Senza data']]), ...date.map((x) => [x, giornoBreve(x, false)])]} />
                        {prima && <button className="rt-ic" title="Unisci alla riga sopra" aria-label="Unisci alla riga sopra" onClick={unisci}><Unisci /></button>}
                    </div>
                    {(r.tipo === 'alimento' || r.tipo === 'esercizio') && <div className="rt-parole">{cercaSu ? <Ricerca autoFocus nome="Cerca nell’archivio" segnaposto={r.nome} cerca={(q) => (r.tipo === 'alimento' ? cerca(q, foodDB, 7) : cercaEsercizi(q, exDB, 7))} onScegli={scegli} /> : <button className="rt-p" onClick={() => setCercaSu(true)}>{m?.stato === 'ok' ? 'Cambia abbinamento' : 'Cerca nell’archivio'}</button>}{m?.stato !== 'libero' && <button className="rt-p" onClick={() => scegli(null)}>Resta testo</button>}</div>}
                    {(r.nota || r.misura || r.senzaUnita) && <p className="rt-g">{[r.misura && `da «${r.misura}»`, r.senzaUnita && 'unità non scritta', r.nota].filter(Boolean).join(', ')}</p>}
                </div>
            )}
        </li>
    );
};

export const Importa = ({ p, db, demo, inizio = '', file: primoFile, onChiudi, onImporta }) => {
    const [testo, setTesto] = useState(inizio), [righe, setRighe] = useState(null), [info, setInfo] = useState(null), [errore, setErrore] = useState(''), [filtro, setFiltro] = useState('tutte'), [mod, setMod] = useState(false), [quante, setQuante] = useState(14), [copiato, setCopiato] = useState('');
    const file = useRef(null), foodDB = archivioAlimenti(db), exDB = archivioEsercizi(db);
    const ctx = useMemo(() => { const c = contestoDiario(p); return { foodDB, exDB, piano: (d) => (d ? c.alimenti(d) : []), scheda: (d) => (d ? c.esercizi(d) : []) }; }, [p, foodDB, exDB]);
    const mostra = (r, nome = '') => { if (!r.righe.length) { setErrore('Qui dentro non c’è niente da leggere.'); return; } setErrore(''); setInfo({ formato: r.formato, avvisi: r.avvisi, file: nome }); setRighe(abbina(r.righe, ctx)); setFiltro('tutte'); setQuante(14); };
    const apriFile = async (f) => { if (!f) return; try { mostra(await leggiFile(f, { oggi: oggiIso() }), f.name); } catch (e) { setErrore(e.message || 'File non letto.'); } };
    // testo incollato nella riga o file trascinato: si legge subito, senza un passaggio in più
    React.useEffect(() => { if (primoFile) apriFile(primoFile); else if (inizio.trim()) mostra(leggiTesto(inizio, { oggi: oggiIso() })); }, []); // eslint-disable-line react-hooks/exhaustive-deps
    const set = (id) => (patch) => setRighe((l) => l.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    const cambia = (id) => (n) => setRighe((l) => l.flatMap((r) => (r.id === id ? abbina([].concat(n), ctx) : [r])));
    const unisci = (id) => () => setRighe((l) => { const i = l.findIndex((r) => r.id === id); if (i < 1) return l; const su = l[i - 1], n = abbina([rifai(su, su.tipo, `${su.testo} ${l[i].testo}`)], ctx)[0]; return [...l.slice(0, i - 1), n, ...l.slice(i + 1)]; });

    if (!righe)
        return (
            <>
            <div className="sx rt-importa">
                <h1>Incolla il diario di {p.nome}</h1>
                <p className="rt-g">Va bene come l’ha scritto: alimentazione, allenamento o tutti e due. Prima di entrare si controlla riga per riga.</p>
                <textarea autoFocus aria-label="Testo del diario" value={testo} onChange={(e) => setTesto(e.target.value)} placeholder={'Lunedì 7 dicembre\nColazione: yogurt 125 g, una mela\nPranzo: riso 80 g, pollo 150 g\nPalestra: panca 4x8 60 kg'} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { if (e.dataTransfer.files[0]) { e.preventDefault(); apriFile(e.dataTransfer.files[0]); } }} />
                {errore && <p className="rt-errore" role="alert">{errore}</p>}
                {demo && <p className="rt-g">Due diari di prova: <button className="rt-p" onClick={() => setTesto(esempioCibo)}>alimentazione</button> <button className="rt-p" onClick={() => setTesto(esempioSala)}>allenamento</button></p>}
                {mod && <div className="rt-modellotesto"><pre tabIndex={0}>{modello}</pre><button className="rt-p" onClick={async () => { try { await navigator.clipboard.writeText(modello); setCopiato('Copiato.'); } catch { setCopiato('Copia non riuscita: seleziona il testo e copialo.'); } }}>Copia il modello</button><button className="rt-p" onClick={() => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([modello], { type: 'text/plain' })); a.download = 'diario.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }}>Salva come .txt</button>{copiato && <span role="status">{copiato}</span>}</div>}
            </div>
            <aside className="dx rt-lato"><section className="rt-dafare">
                <h2>Leggi il testo</h2>
                <button className="rt-b largo" disabled={!testo.trim()} onClick={() => mostra(leggiTesto(testo, { oggi: oggiIso() }))}>Leggi</button>
                <button className="voce" onClick={() => file.current.click()}><Avanti size={18} /><span>Apri un file<small>.txt, .csv o il PDF dell’app paziente</small></span></button><input ref={file} type="file" hidden accept={ACCETTA} onChange={(e) => { apriFile(e.target.files[0]); e.target.value = ''; }} />
                <button className="voce" aria-expanded={mod} onClick={() => setMod(!mod)}><Avanti size={18} /><span>Modello per il paziente</span></button>
                <button className="voce" onClick={onChiudi}><Avanti size={18} /><span>Lascia perdere</span></button>
                <p className="piccolo">Tutto resta su questo dispositivo.</p>
            </section></aside>
            </>
        );

    const tenute = righe.filter((r) => r.tieni), dubbie = righe.filter(daGuardare), incerte = tenute.filter((r) => r.match?.stato === 'scegli' && r.match.scelta), senzaData = tenute.filter((r) => !r.data).length;
    const conta = (t) => tenute.filter((r) => r.tipo === t).length;
    const date0 = [...new Set(righe.map((r) => r.data).filter(Boolean))].sort();
    // si può spostare una riga su qualsiasi giorno del periodo, più uno prima e uno dopo
    const date = date0.length ? Array.from({ length: Math.min(400, Math.round((ms(date0[date0.length - 1]) - ms(date0[0])) / GIORNO) + 3) }, (_, i) => isoDi(ms(date0[0]) + (i - 1) * GIORNO)) : [oggiIso()];
    const lista = filtro === 'dubbie' ? dubbie : righe, giorni = [...new Set(lista.map((r) => r.data))].sort((a, b) => (a || '').localeCompare(b || ''));
    const gia = date0.filter((x) => memoria(p).diario.voci.some((v) => v.data === x));
    const spostaGiorno = (da, a) => a && setRighe((l) => l.map((r) => (r.data === da ? { ...r, data: a, dataPresunta: undefined } : r)));
    const spostaTutto = (a) => { if (!a) return; const k = ms(a) - ms(date0[0]); setRighe((l) => l.map((r) => (r.data ? { ...r, data: isoDi(ms(r.data) + k) } : r))); };
    return (
        <>
        <div className="sx rt-importa conferma">
            <button className="rt-p rt-ritorno" onClick={() => setRighe(null)}><Indietro size={16} />Torna al testo</button>
            <h1>{plurale(date0.length, 'giorno', 'giorni')}, {plurale(tenute.length, 'riga', 'righe')}. <small>{[['alimento', 'alimento', 'alimenti'], ['esercizio', 'esercizio', 'esercizi'], ['nota', 'nota', 'note'], ['peso', 'peso', 'pesi'], ['saltato', 'saltato', 'saltati'], ['grezzo', 'non capita', 'non capite']].filter(([t]) => conta(t)).map(([t, a, b]) => plurale(conta(t), a, b)).join(', ')}.</small></h1>
            <div className="rt-parole">
                {dubbie.length > 0 && <Scelta nome="Righe mostrate" voci={[['tutte', 'Tutte'], ['dubbie', `Da guardare (${dubbie.length})`]]} value={filtro} onChange={setFiltro} />}
                {incerte.length > 0 && <button className="rt-p" onClick={() => setRighe((l) => l.map((r) => (r.tieni && r.match?.stato === 'scegli' && r.match.scelta ? { ...r, match: { ...r.match, stato: 'ok' } } : r)))}>Accetta il primo abbinamento per {plurale(incerte.length, 'riga', 'righe')}</button>}
                {info.avvisi.length > 0 && date0.length > 0 && <label className="rt-primo">Primo giorno <input type="date" value={date0[0]} max={oggiIso()} onChange={(e) => spostaTutto(e.target.value)} /></label>}
            </div>
            <div className="rt-g">{info.avvisi.filter((a) => !/^Alcune date/.test(a)).map((a) => <p key={a}>{a}</p>)}{gia.length > 0 && <p>Il diario ha già voci per {gia.slice(0, 4).map((x) => giornoBreve(x, false)).join(', ')}{gia.length > 4 ? ` e ${plurale(gia.length - 4, 'altro giorno', 'altri giorni')}` : ''}: queste si aggiungono, non le sostituiscono.</p>}</div>
            {filtro === 'dubbie' && !dubbie.length && <p className="rt-g">Non c’è altro da guardare.</p>}
            {giorni.slice(0, quante).map((g) => (
                <section key={g || 'senza'} className="rt-giornata">
                    <header><h2>{g ? giornoLungo(g) : 'Senza data'}</h2>{(!g || lista.some((r) => r.data === g && r.dataPresunta)) && <><small>{g ? 'data ricavata' : 'scegli il giorno'}</small><input type="date" aria-label="Cambia la data di questo giorno" value={g || ''} max={oggiIso()} onChange={(e) => spostaGiorno(g, e.target.value)} /></>}</header>
                    <ul>{lista.filter((r) => r.data === g).map((r) => <Riga key={r.id} r={r} prima={righe.indexOf(r) > 0 && filtro === 'tutte'} foodDB={foodDB} exDB={exDB} date={date} set={set(r.id)} cambia={cambia(r.id)} unisci={unisci(r.id)} />)}</ul>
                </section>
            ))}
            {giorni.length > quante && <button className="rt-p" onClick={() => setQuante(quante + 21)}>Mostra altri giorni ({giorni.length - quante})</button>}
        </div>
        <aside className="dx rt-lato"><section className="rt-dafare rt-conferma">
            <h2>Pronte</h2>
            <p className="grande">{tenute.length}<span>{tenute.length === 1 ? 'riga' : 'righe'}</span></p>
            <p>{senzaData > 0 ? `${plurale(senzaData, 'riga è', 'righe sono')} senza data: scegline una o scarta.` : dubbie.length ? `${plurale(dubbie.length, 'riga', 'righe')} da guardare: lasciate così entrano come testo, fuori dai totali.` : 'Tutte le righe sono state capite.'}</p>
            <button className="rt-b largo" disabled={!tenute.length || senzaData > 0} onClick={() => onImporta({ formato: info.formato, file: info.file, voci: tenute.map(voceDaRiga) })}>Salva nel diario</button>
            <button className="voce" onClick={onChiudi}><Avanti size={18} /><span>Lascia perdere</span></button>
            <p className="piccolo">Si annulla in blocco in qualsiasi momento.</p>
        </section></aside>
        </>
    );
};
