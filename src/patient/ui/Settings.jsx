import React, { useRef, useState } from 'react';
import { Head, Note, Icon, Sheet } from './bits.jsx';
import { getNome, setNome } from './nome.js';
import { About, TEAM, Crediti } from './About.jsx';
import { Informativa } from './informativa.jsx';
import { daysTo } from './Tools.jsx';
import { arr, toolsOf } from './logic.js';
import { shareSummary } from './summaryPdf.js';
import { useRetro, setRetro, RETRO_ATTIVO } from '../aspetto.js';
import { RetroIcon } from './retro/icons.jsx';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';
import { Scena } from './mondo/pezzi.jsx';
import { Pagina, SFERA } from './Pagina.jsx';
import { Backup } from './Backup.jsx';
import { parole } from './mondo/figure/index.js';
import './profilo.css';

export const Settings = ({ rt, onForget, onAct, apri: subito }) => {
    const st = rt.status(), tl = toolsOf(rt.log.get()), dv = daysTo(tl.visit), nn = arr(tl.notes).length, hasDiet = rt.docs.list().some((d) => d.kind === 'diet');
    const rows = [['visit', 'calendar', 'Prossimo controllo', dv === null ? 'Imposta la data' : dv < 0 ? 'Data passata' : dv === 0 ? 'Oggi' : dv === 1 ? 'Domani' : `Tra ${dv} giorni`], ...(hasDiet ? [['shop', 'cart', 'Lista della spesa', 'Dalla tua dieta']] : []), ['notes', 'note', 'Da dire al professionista', nn ? `${nn} appunt${nn === 1 ? 'o' : 'i'}` : 'Scrivi un promemoria']];
    const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
    const send = async () => { if (busy) return; setBusy(true); setMsg(''); try { const r = await shareSummary(rt); if (r === 'saved') setMsg('PDF salvato nei file'); else if (r === 'shared') setMsg('Riassunto inviato'); } catch (e) { setMsg('Non sono riuscito a creare il PDF'); } setBusy(false); };
    const [sure, setSure] = useState(false), [about, setAbout] = useState(false), [pagina, setPagina] = useState(subito ? [subito] : []), [via, setVia] = useState(false), chiesto = useRef(0);
    const retro = useRetro(), I = retro ? RetroIcon : Icon;
    const [nome, setN] = useState(getNome), [bozza, setBozza] = useState(null);
    const salvaNome = (e) => { e.preventDefault(); setNome(bozza); setN(getNome()); setBozza(null); };
    const fogli = (<>
        {about && <About onClose={() => setAbout(false)} />}
        {bozza !== null && (
            <Sheet title="Il tuo nome" onClose={() => setBozza(null)}>
                <form onSubmit={salvaNome}>
                    <input className="pt-input pa-nome-in" autoFocus autoComplete="given-name" autoCapitalize="words" enterKeyHint="done" maxLength={30} placeholder="Nome" aria-label="Il tuo nome" value={bozza} onChange={(e) => setBozza(e.target.value)} />
                    <button type="submit" className="pt-cta">Salva</button>
                </form>
            </Sheet>
        )}
    </>);
    if (!retro) {
        // le pagine che si aprono dalle voci: `pagina` è il percorso fatto, l'ultima è quella che si vede
        const qui = pagina[pagina.length - 1], apri = (p) => { setMsg(''); setPagina([...pagina, p]); }, indietro = () => { setMsg(''); setPagina(pagina.slice(0, -1)); };
        const dal = st.consent?.at ? 'Consenso dato il ' + new Date(st.consent.at).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
        const elimina = async () => { if (via) return; setVia(true); try { await onForget(); } catch { setVia(false); setMsg('Non ci sono riuscito. Riprova.'); } };
        if (qui === 'privacy') return (
            <Scena key="privacy" t="Privacy" onBack={indietro} classe="sc-privacy" dida={dal || undefined}
                piede={<div className="pr-basso"><button type="button" className="an-voce" onClick={() => apri('consenso')}>Come togliere il consenso</button></div>}>
                <div className="pr-testo">
                    {st.consent && rt.consensoDaRinnovare?.() ? <p className="pr-nota">Il testo è cambiato dopo il tuo consenso: questa è la versione di adesso.</p> : null}
                    <Informativa />
                </div>
            </Scena>
        );
        if (qui === 'consenso') return (
            <Pagina key="consenso" t="Togliere il consenso" onBack={indietro}
                righe={['Puoi farlo quando vuoi: basta eliminare tutto da questo telefono.', 'Quello che hai già mandato resta al tuo professionista. Per cancellarlo, chiedi a lui.']}
                tasto={<button type="button" className="ag-cta" onClick={indietro}>Ho capito</button>}
                sotto={<button type="button" className="an-voce" onClick={() => apri('elimina')}>Vai a «Elimina tutto»</button>} />
        );
        if (qui === 'chi') return <Scena key="chi" t="Chi c’è dietro" onBack={indietro} classe="sc-chi">
            <div className="chi"><UrbiosLogo size={96} /><b>{TEAM[0][0]}</b><p>{TEAM[0][1]}</p><h2>{TEAM[1][1]}</h2><ul>{TEAM.slice(1).map(([n]) => <li key={n}>{n}</li>)}</ul></div>
            <Crediti />
            <p className="chi-c">© 2026 Nicola Falcioni. Tutti i diritti riservati.<small>Vietati la copia, la modifica, la distribuzione e ogni altro uso non autorizzati, anche in parte.</small></p>
        </Scena>;
        if (qui === 'backup') return <Backup key="backup" rt={rt} onBack={indietro} />;
        if (qui === 'pdf') return (
            <Pagina key="pdf" t="Riassunto" onBack={indietro}
                righe={['Pesi, pasti, allenamenti e appunti in un PDF.', msg || 'Si apre senza chiave: chi riceve il file può leggerlo.']}
                tasto={<button type="button" className="ag-cta" disabled={busy} onClick={send}><Icon name="share" size={24} />{busy ? 'Preparo…' : 'Condividi'}</button>} />
        );
        if (qui === 'elimina') return (
            <Pagina key="elimina" t="Elimina tutto?" onBack={indietro}
                righe={['Da questo telefono spariscono piano, pesi, pasti, allenamenti e appunti.', 'Il tuo professionista non viene avvisato.']}
                tasto={<button type="button" className="ag-cta" onClick={() => setPagina([])}>No, tieni tutto</button>}
                sotto={<button type="button" className="an-voce is-via" onClick={() => { chiesto.current = Date.now(); apri('davvero'); }}>Elimina tutto</button>} />
        );
        // la seconda conferma; un doppio tocco sulla prima non arriva fin qui
        if (qui === 'davvero') return (
            <Pagina key="davvero" t="Proprio tutto?" onBack={indietro}
                righe={['È l’ultima conferma: poi non si torna indietro.', msg || 'Senza un backup, il diario non si può riavere.']}
                tasto={<button type="button" className="ag-cta" disabled={via} onClick={() => setPagina([])}>No, tieni tutto</button>}
                sotto={<button type="button" className="an-voce is-via" disabled={via} onClick={() => { if (Date.now() - chiesto.current > 700) elimina(); }}>{via ? 'Elimino…' : 'Sì, elimina per sempre'}</button>} />
        );
        // il Profilo: il primo nome in grande (per intero sarebbe illeggibile) e sotto tutte le voci; sui telefoni bassi solo le voci, le biglie verrebbero minuscole
        const scritto = nome.trim().split(/\s+/)[0] || '';
        const voce = (l, onClick, valore) => <button key={l} type="button" onClick={onClick}>{l}{valore ? <em>{valore}</em> : null}<Icon name="chev" size={18} /></button>;
        return (
            <Scena key="io" t="Profilo" classe="sc-info" {...(window.innerHeight <= 600 ? {} : scritto ? parole(scritto) : SFERA)} etichetta={nome || 'URBIOS'} fogli={fogli}>
                <div className="pr-voci">
                    {voce('Nome', () => setBozza(nome), nome || 'Scrivilo')}
                    {voce('Prossimo controllo', () => onAct('visit'), dv === null ? 'Scegli' : dv < 0 ? 'Passato' : rows[0][3])}
                    {voce('Messaggi', () => onAct('messaggi'))}
                    {[['pdf', 'Riassunto da stampare'], ['backup', 'Backup'], ['privacy', 'Privacy'], ['chi', 'Chi c’è dietro'], ['elimina', 'Elimina tutto']].map(([k, l]) => voce(l, () => apri(k)))}
                    {RETRO_ATTIVO && voce('Aspetto retrò', () => setRetro(true))}
                </div>
            </Scena>
        );
    }
    return (
        <div className="pt-prof">
            <Head title="Profilo" />
            <button type="button" className="pa-io" onClick={() => setBozza(nome)}>
                <i aria-hidden="true">{nome ? nome.charAt(0).toUpperCase() : <Icon name="user" size={26} />}</i>
                <span><b>{nome || 'Scrivi il tuo nome'}</b><small>{nome ? 'Compare sul riassunto PDF' : 'Per riconoscere le stampe'}</small></span>
                <Icon name="note" size={20} />
            </button>
            <div className="pt-set" data-win="Pannello di controllo">
                <button type="button" className={'pt-set-r' + (busy ? ' is-busy' : '')} onClick={send} disabled={busy}><I name="doc" size={22} /><b>Riassunto PDF</b><span className="pt-set-e"><Icon name="share" size={20} /></span></button>
                <button type="button" className="pt-set-r" onClick={() => onAct('messaggi')}><I name="qr" size={22} /><b>Messaggi</b><span className="pt-set-e"><Icon name="chev" size={18} /></span></button>
                <button type="button" className="pt-set-r" aria-pressed={retro} onClick={() => setRetro(!retro)}><I name="eye" size={22} /><b>Aspetto retrò</b><span className="pt-set-e"><i className={'pt-switch' + (retro ? ' is-on' : '')} aria-hidden="true" /></span></button>
                <button type="button" className="pt-set-r" onClick={() => setAbout(true)}>{retro ? <RetroIcon name="urbios" /> : <UrbiosLogo size={22} />}<b>URBIOS</b><span className="pt-set-e"><Icon name="chev" size={18} /></span></button>
            </div>
            {msg && <p className="pt-set-n">{msg}</p>}
            {st.consent && <p className="pt-set-n">Consenso dato il {new Date(st.consent.at).toLocaleDateString('it-IT')} (informativa {st.consent.version}).</p>}
            {!sure ? <button type="button" className="pt-set-del" onClick={() => setSure(true)}><I name="trash" size={22} /><b>Elimina tutto</b></button>
                : <div className="pt-set-del-c"><Note tone="bad">Operazione definitiva. Confermi?</Note><div className="pt-btns"><button type="button" className="pt-btn danger pt-set-yes" onClick={onForget}>Sì, elimina tutto</button><button type="button" className="pt-btn ghost" onClick={() => setSure(false)}>Annulla</button></div></div>}
            {fogli}
        </div>
    );
};
