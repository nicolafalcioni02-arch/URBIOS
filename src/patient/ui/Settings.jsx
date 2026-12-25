import React, { useState } from 'react';
import { Head, Note, Icon, Sheet } from './bits.jsx';
import { getNome, setNome } from './nome.js';
import { About, Team, Crediti } from './About.jsx';
import { Informativa } from './informativa.jsx';
import { daysTo } from './Tools.jsx';
import { arr, toolsOf } from './logic.js';
import { shareSummary } from './summaryPdf.js';
import { useRetro, setRetro, RETRO_ATTIVO } from '../aspetto.js';
import { RetroIcon } from './retro/icons.jsx';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';
import { Scena, Lato, Tasto, Comandi } from './mondo/pezzi.jsx';
import { sferaGiorno } from './mondo/forme.js';
import { parole } from './mondo/figure/index.js';
import './profilo.css';

const SFERA = { chiave: 'sfera-giorno', crea: sferaGiorno, etichetta: 'URBIOS' };
// Una pagina che chiede o spiega una cosa sola: URBIOS sopra, poche righe, un tasto nero, sotto una voce leggera
const Pagina = ({ t, onBack, righe, tasto, sotto }) => (
    <Scena t={t} onBack={onBack} classe="sc-pagina" {...SFERA} piede={(
        <div className="pr-basso">
            {righe.map((r) => <p key={r}>{r}</p>)}
            {tasto}
            {sotto || null}
        </div>
    )} />
);

export const Settings = ({ rt, onLock, onForget, onAct }) => {
    const st = rt.status(), tl = toolsOf(rt.log.get()), dv = daysTo(tl.visit), nn = arr(tl.notes).length, hasDiet = rt.docs.list().some((d) => d.kind === 'diet');
    const rows = [['visit', 'calendar', 'Prossimo controllo', dv === null ? 'Imposta la data' : dv < 0 ? 'Data passata' : dv === 0 ? 'Oggi' : dv === 1 ? 'Domani' : `Tra ${dv} giorni`], ...(hasDiet ? [['shop', 'cart', 'Lista della spesa', 'Dalla tua dieta']] : []), ['notes', 'note', 'Da dire al professionista', nn ? `${nn} appunt${nn === 1 ? 'o' : 'i'}` : 'Scrivi un promemoria']];
    const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
    const send = async () => { if (busy) return; setBusy(true); setMsg(''); try { const r = await shareSummary(rt); if (r === 'saved') setMsg('PDF salvato nei file'); else if (r === 'shared') setMsg('Riassunto inviato'); } catch (e) { setMsg('Non sono riuscito a creare il PDF'); } setBusy(false); };
    const [sure, setSure] = useState(false), [about, setAbout] = useState(false), [pagina, setPagina] = useState([]), [via, setVia] = useState(false);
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
        // «Informazioni» e le sue pagine: `pagina` è il percorso fatto, l'ultima è quella che si vede
        const qui = pagina[pagina.length - 1], apri = (p) => { setMsg(''); setPagina([...pagina, p]); }, indietro = () => { setMsg(''); setPagina(pagina.slice(0, -1)); };
        const dal = st.consent?.at ? 'Consenso dato il ' + new Date(st.consent.at).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
        const elimina = async () => { if (via) return; setVia(true); try { await onForget(); } catch { setVia(false); setMsg('Non ci sono riuscito. Riprova.'); } };
        if (qui === 'info') return (
            <Scena key="info" t="Informazioni" onBack={indietro} classe="sc-info" {...SFERA}>
                <div className="pr-voci">
                    {[['privacy', 'Privacy'], ['pdf', 'Riassunto da stampare'], ['chi', 'Chi c’è dietro'], ['elimina', 'Elimina tutto']].map(([k, l]) => <button key={k} type="button" onClick={() => apri(k)}>{l}<Icon name="chev" size={18} /></button>)}
                </div>
            </Scena>
        );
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
        if (qui === 'chi') return <Scena key="chi" t="Chi c’è dietro" onBack={indietro} classe="sc-chi"><div className="pf-firma"><UrbiosLogo size={34} /><b>URBIOS</b></div><Team /><Crediti /></Scena>;
        if (qui === 'pdf') return (
            <Pagina key="pdf" t="Riassunto" onBack={indietro}
                righe={['Pesi, pasti, allenamenti e appunti in un PDF.', msg || 'Si apre senza chiave: chi riceve il file può leggerlo.']}
                tasto={<button type="button" className="ag-cta" disabled={busy} onClick={send}><Icon name="share" size={24} />{busy ? 'Preparo…' : 'Condividi'}</button>} />
        );
        if (qui === 'elimina') return (
            <Pagina key="elimina" t="Elimina tutto?" onBack={indietro}
                righe={['Da questo telefono spariscono piano, pesi, pasti, allenamenti e appunti. Non si può annullare.', msg || 'Il tuo professionista non viene avvisato.']}
                tasto={<button type="button" className="ag-cta" disabled={via} onClick={() => setPagina([])}>No, tieni tutto</button>}
                sotto={<button type="button" className="an-voce is-via" disabled={via} onClick={elimina}>{via ? 'Elimino…' : 'Elimina tutto'}</button>} />
        );
        // solo il primo nome, come nel saluto: per intero diventerebbe illeggibile
        const scritto = nome.trim().split(/\s+/)[0] || '';
        const lato = (key, icona, label, onClick, segno) => <Lato key={key} icona={icona} nome={label} segno={segno} onClick={onClick} />;
        const tra = dv === null || dv < 0 ? '' : dv === 0 ? 'Oggi' : dv === 1 ? '1 g' : dv + ' gg';
        // come la Home: il nome in grande e in basso i tasti tondi, con «Messaggi» al centro
        return (
            <Scena key="io" t="Profilo" classe="sc-profilo" {...(scritto ? parole(scritto) : SFERA)} etichetta={nome || 'URBIOS'} fogli={fogli}
                scelte={<div className="pf-firma"><UrbiosLogo size={26} /><b>URBIOS</b></div>}
                piede={(
                    <div className="mo-basso pf-basso">
                        <Comandi
                            sinistra={[lato('n', 'user', 'Nome', () => setBozza(nome)), lato('v', 'calendar', 'Controllo', () => onAct('visit'), tra)]}
                            destra={[lato('r', 'share', 'Riassunto', () => apri('pdf')), lato('b', 'lock', 'Blocca', onLock)]}>
                            <Tasto icona="chat" nome="Messaggi" onTocco={() => onAct('messaggi')} />
                        </Comandi>
                        <div className="pf-link">
                            <button type="button" onClick={() => apri('info')}>Informazioni</button>
                            {RETRO_ATTIVO && <button type="button" onClick={() => setRetro(true)}>Aspetto retrò</button>}
                        </div>
                    </div>
                )} />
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
                <button type="button" className="pt-set-r" onClick={onLock}><I name="lock" size={22} /><b>Blocca</b></button>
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
